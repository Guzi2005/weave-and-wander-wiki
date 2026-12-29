import {cuts,nurseryCuts,pressCuts,kitchenCuts,cambridgeCuts} from './glue-cuts.js';

// Shared furniture stays outside page.pieces and the wardrobe editor.
function collection(source,items){
  return items.map(cut=>({...cut,kind:'prop',furniture:source,tabs:[],caption:'',note:null}));
}
export const furniture=[
  ...collection('library',cuts),...collection('nursery',[...nurseryCuts,...pressCuts]),
  ...collection('kitchen',kitchenCuts),...collection('cambridge',cambridgeCuts)
];
const index=new Map(furniture.map(piece=>[piece.id,piece]));
export const furnitureById=id=>index.get(id);
const scales={library:.67,nursery:1.04,press:1.55,kitchen:.52,cambridge:.78};
export function propScale(p,scale){
  if(!p.furniture)return scale;
  if(p.id==='u-1')return .55;
  return scales[p.sheet||p.furniture]??scale;
}

// Starting positions on the 760 × 940 stage, not positions transcribed from the book.
export function furnitureStart(p){
  if(p.sheet==='press')return {x:160,y:335};
  const nursery=p.furniture==='nursery',n=Number(p.id.match(/\d+/)[0]);
  if(p.furniture==='kitchen'){
    if(n===35)return {x:550,y:750};
    const at={x:100+(n%5)*140,y:160+Math.floor((n-1)/5)*93};
    if(n<9)at.behind=true;
    return at;
  }
  if(p.furniture==='cambridge'){
    if(n===1)return {x:380,y:870,behind:true};
    if(n>=11&&n<=14)return {x:n<13?110:650,y:n===11||n===14?355:140,behind:true};
    if(n>=18)return {x:n===18?144:616,y:370,behind:true};
    return {x:185+n%3*185,y:825-p.box[3]*propScale(p)/2};
  }
  if(nursery&&n===1)return {x:158,y:205,behind:true};
  if(!nursery&&n===16)return {x:380,y:780,behind:true};
  if((nursery?[4,13]:[17,18,19,20,21,22,24,31]).includes(n))
    return {x:140+(n%3)*240,y:n%2?145:330,behind:true};
  if(nursery)return {x:205+n%3*175,y:855-p.box[3]*propScale(p)/2};
  if([1,2,3,6,30].includes(n)){
    const x=n===1?380:n===2||n===6?142:617;
    return {x,y:855-p.box[3]*propScale(p)/2};
  }
  return {x:125+(n%5)*126,y:n%2?490:640};
}

const sheets={library:'glue-furniture',nursery:'glue-nursery',press:'glue-press',kitchen:'glue-kitchen',cambridge:'glue-cambridge'};
const images=new Map(),pending=new Map();
export const furnitureImage=p=>images.get(p.sheet||p.furniture);
function loadSheet(source){
  if(images.has(source))return images.get(source);
  if(!pending.has(source)){
    const img=new Image();
    img.src='/library/stickers/'+sheets[source]+'.webp';
    pending.set(source,img.decode().then(()=>images.set(source,img)).finally(()=>pending.delete(source)));
  }
  return pending.get(source);
}
export function loadFurniture(state,group){
  const items=state?state.props.map(a=>furnitureById(a.id)).filter(Boolean)
    :furniture.filter(p=>!group||p.furniture===group);
  const sources=new Set(items.map(p=>p.sheet||p.furniture));
  return Promise.all(Array.from(sources,loadSheet));
}
