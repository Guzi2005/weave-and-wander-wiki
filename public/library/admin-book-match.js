import {bookSeries,matchBooks,side,coverSignature} from './book-match.js';

function previewSignature(image){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=side;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,side,side);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,0,0,side,side);
  return coverSignature(ctx.getImageData(0,0,side,side).data,4);
}
function element(tag,text){
  const node=document.createElement(tag);
  node.textContent=text||'';
  return node;
}
function cards(rows){
  const list=element('div');
  list.className='bk-hits';
  for(const row of rows){
    const link=element('a');
    link.href='/#/asset/'+encodeURIComponent(row.id);
    link.target='_blank';
    link.rel='noopener';
    if(row.cover){
      const image=element('img');
      image.alt='';
      image.src=row.cover;
      image.onerror=()=>image.remove();
      link.append(image);
    }
    const body=element('div');
    body.append(element('strong',row.title+' ↗'));
    const details=[row.author,row.publisher,row.year,row.volume&&'册次 '+row.volume].filter(Boolean);
    if(details.length)body.append(element('small',details.join(' · ')));
    if(row.isbn)body.append(element('small','ISBN '+row.isbn));
    if(row.reasons.length)body.append(element('b',row.reasons.join(' · ')));
    link.append(body);
    list.append(link);
  }
  return list;
}
function query(form,source){
  const fields=form.elements;
  const titles=[fields.chinese.value,fields.foreign.value].map(s=>s.trim());
  const authors=[...form.querySelectorAll('#contributors .bk-row input:nth-child(2)')].map(input=>input.value);
  const images=[form.querySelector('#preview-slot canvas'),source()].filter(Boolean);
  return {titles,authors,isbn:fields.isbn.value,covers:images.map(previewSignature),
    ...bookSeries(titles[0]||titles[1],fields.series.value.trim(),fields.volume.value.trim())};
}

export function mountBookMatch(form,api,source){
  const host=form.querySelector('#book-match');
  const feedback=form.querySelector('#series-holdings');
  let books,timer;
  function update(){
    if(!books)return;
    const {matches,related}=matchBooks(books,query(form,source));
    host.replaceChildren();
    host.hidden=!matches.length&&!related.length;
    if(matches.length){
      host.append(element('strong','可能已收录 · 请核对封面与版次'),cards(matches));
    }
    if(related.length){
      const same=element('details');
      same.append(element('summary','同系列或共用书号 · 已收录 '+related.length+' 册'),cards(related));
      same.open=!matches.length;
      host.append(same);
    }
    feedback.replaceChildren();
    if(!host.hidden){
      const jump=element('button',matches.length?'可能已收录，查看比对结果 ↑':'查看同系列或共用书号的馆藏 ↑');
      jump.className='bk-add';
      jump.type='button';
      jump.onclick=()=>host.focus();
      feedback.append(jump);
    }
  }
  function schedule(){
    clearTimeout(timer);
    timer=setTimeout(update,220);
  }
  async function refresh(){
    books=null;
    host.hidden=false;
    host.textContent='正在载入馆藏索引…';
    feedback.replaceChildren();
    try{
      books=await api('/api/admin/books/index');
      const series=[...new Set(books.map(b=>b.series).filter(Boolean))];
      form.querySelector('#series-names').replaceChildren(...series.map(name=>new Option(name,name)));
      update();
    }catch{
      host.textContent='即时查重暂不可用，提交时会再次比对。';
      const retry=element('button','重试');
      retry.type='button';retry.className='bk-add';retry.onclick=refresh;
      host.append(retry);
    }
  }
  form.addEventListener('input',event=>{
    if(event.target.matches('[name=chinese],[name=foreign],[name=isbn],[name=series],[name=volume],#contributors input'))schedule();
  });
  refresh();
  return {schedule,refresh};
}

// The server has compared the encoded images against the current catalogue.
// Confirm only these specific records, without changing or merging any of them.
export function reviewMatches(matches,payload){
  const dialog=document.querySelector('#review-matches');
  const draft=element('div');
  draft.className='bk-draft';
  if(payload.cover){
    const image=element('img');
    image.alt='新书封面';
    image.src='data:image/webp;base64,'+payload.cover.cut;
    draft.append(image);
  }
  draft.append(element('strong','待建 · '+[payload.bookTitles.chinese,payload.bookTitles.foreign,payload.volume,payload.edition.year].filter(Boolean).join(' · ')));
  dialog.querySelector('.bk-compare').replaceChildren(draft,cards(matches));
  dialog.returnValue='';
  return new Promise(resolve=>{
    dialog.addEventListener('close',()=>resolve(dialog.returnValue==='create'),{once:true});
    dialog.showModal();
  });
}
