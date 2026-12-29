import {cuts,nurseryCuts} from './glue-cuts.js';

// Shared furniture stays outside page.pieces and the wardrobe editor.
function collection(source,items){
  return items.map(cut=>({...cut,kind:'prop',furniture:source,tabs:[],caption:'',note:null}));
}
export const furniture=[...collection('library',cuts),...collection('nursery',nurseryCuts)];
const index=new Map(furniture.map(piece=>[piece.id,piece]));
export const furnitureById=id=>index.get(id);
export const propScale=(p,scale)=>p.furniture==='nursery'?1.04:p.furniture ? .67 : scale;

// Starting positions on the 760 × 940 stage, not positions transcribed from the book.
export function furnitureStart(p){
  const nursery=p.furniture==='nursery',n=Number.parseInt(p.id.slice(nursery?9:5),10);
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

const sheets={library:'glue-furniture',nursery:'glue-nursery'};
const images=new Map(),pending=new Map();
export const furnitureImage=p=>images.get(p.furniture);
function loadSheet(source){
  if(images.has(source))return images.get(source);
  if(!pending.has(source)){
    const img=new Image();
    img.src='/library/stickers/'+sheets[source]+'.webp';
    pending.set(source,img.decode().then(()=>images.set(source,img)).finally(()=>pending.delete(source)));
  }
  return pending.get(source);
}
export function loadFurniture(state){
  if(state&&!state.props.some(a=>furnitureById(a.id)))return Promise.resolve();
  return Promise.all(Object.keys(sheets).map(loadSheet));
}
