import {includeMapBooks} from './map-sources.js';
import {reviewUpdateKey} from './ai-reviews.js';
import {hasPermission} from './account-permissions.js';

let activeId=null;
let generation=0;
let pending=null;
const seenWhileLoading=new Set();

async function entries(){
  const [response,{createAssetPreview},{deriveLibrary,LIBRARY_KEYS},{LIBRARY_TAGS},{includePrintBook}]=await Promise.all([
    fetch('/api/library/bootstrap',{cache:'no-store'}),
    import('./asset-preview.js'),import('./library-store.js'),import('./tag-vocabulary.js'),import('./uyghur-print-book.js')
  ]);
  if(!response.ok)throw new Error('书目读取失败');
  const {data,state={}}=await response.json();
  includePrintBook(data);
  includeMapBooks(data);
  const snapshot=new Map(Object.entries(LIBRARY_KEYS).map(([field,key])=>[key,state[field]]));
  data.records=deriveLibrary(data,LIBRARY_TAGS,(key,fallback)=>snapshot.get(key)??fallback,state.autosaves).records;
  return createAssetPreview(data).bookReviewEntries();
}

function paint(){
  const badge=document.getElementById('pending-review-count');
  if(!badge)return;
  badge.hidden=pending===null;
  badge.textContent=pending===null?'':String(pending.size);
  if(pending!==null)badge.setAttribute('aria-label',pending.size+' 个待验收章节');
}

async function refresh(){
  const ticket=++generation;
  seenWhileLoading.clear();
  try{
    const {pendingBookReviews}=await import('./review-queue.js');
    const books=await pendingBookReviews(entries());
    if(ticket!==generation)return;
    pending=new Set(books.flatMap(book=>book.rows.map(row=>row.hash)));
    for(const hash of seenWhileLoading)pending.delete(hash);
  }catch{
    if(ticket!==generation)return;
    pending=null;
  }
  paint();
}

export function syncReviewCount(user){
  const id=hasPermission(user,'reviews')?user.id:null;
  if(id===activeId)return;
  activeId=id;
  generation++;
  pending=null;
  paint();
  if(id)void refresh();
}
window.addEventListener('storage',event=>{
  if(activeId && event.key===reviewUpdateKey && event.newValue){
    seenWhileLoading.add(event.newValue);
    pending?.delete(event.newValue);
    paint();
  }
});
window.addEventListener('pageshow',event=>{if(event.persisted && activeId)void refresh();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden && activeId)void refresh();});
