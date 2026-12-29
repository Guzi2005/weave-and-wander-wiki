import {displayTitle,titleTags} from './title-tags.js';
import {nodeV1,nodeSnapshot} from './node-contract.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {downloadMenu} from './asset-detail-ui.js';
import {lineIcon} from './line-icons.js?v=download-types';
import {createShelf} from '../experience/shelf-store.js';
import {readRecipe} from '../experience/recipe-node.js';
import {validateProject} from '../experience/plaid/weave.js';
import {fromPatchPreset,makePatchwork} from '../experience/plaid/patchwork.js';

const references={
  brocade:{
    name:'织锦 · 壮锦八角边饰',colors:['#f4f0de','#205f41','#91b284','#932e34','#353644'],
    bookId:'WW-BIB-ZJWSYJ-2023',
    source:cover=>`<a href="#/asset/WW-BIB-ZJWSYJ-2023"><img src="${esc(cover||'/library/book-covers/lark-reczz28iey2SLSzD.webp')}" alt="壮锦纹饰研究封面">路琼《壮锦纹饰研究》封面边饰</a>`,
    controls:[['repeat','横向单元',3,12,7],['border','边带行数',1,4,2]]
  },
  bangdian:{
    name:'邦典 · 五幅拼接',colors:['#25242a','#dba15e','#e4be9d','#8a2727'],
    source:'<a href="#/research/websites/entries/warpandweft">Warped and Wefted</a> · <a href="https://warpandweft.club/portfolio-item/other-tibetan-item-27/" target="_blank" rel="noreferrer">Other Tibetan Item 27 ↗</a><p>Tibetan or Sherpa Pangden · 109 × 85 cm</p>',
    controls:[['count','幅数',2,8,5],['offset','交错纱数',0,64,25],['seam','拼缝',0,6,2]]
  }
};
const fabric=['texture','织纹强度',0,100,65];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const cover=id=>'/assets/node-styles/'+id+'.webp';
export const textileFamily={id:'node-textiles',kind:'nodes',title:'织锦与邦典',cover:cover('brocade'),
  children:Object.entries(references).map(([id,ref])=>({id:'node-'+id,kind:'nodes',title:ref.name,cover:cover(id),entry:{id}}))};

// Pixel coordinates are yarn intersections. Repeat a stepped octagon with
// paired diamond outlines, bounded by the smaller contrasting guard bands.
function brocade(p){
  const canvas=document.createElement('canvas');
  const unit=48,guard=14*p.border;
  canvas.width=p.repeat*unit*4;canvas.height=(unit+guard*2+8)*4;
  const ctx=canvas.getContext('2d');
  for(let y=0;y<canvas.height/4;y++){
    const dy=Math.abs(y+.5-canvas.height/8);
    for(let x=0;x<canvas.width/4;x++){
      let color=0;
      if(dy>=28){
        const a=Math.abs(x%24-11.5),b=Math.abs((dy-28)%14-7);
        color=b>5?1:a+b<2?0:a+b<4?3:a+b<6?4:a+b<8?2:(x+y)%3?1:2;
      }else{
        const a=Math.abs(x%unit-23.5),b=dy;
        const d=Math.max(a,b,(a+b)*.7),diamond=a+b;
        if(d<23)color=d>=21?1:d>=19?2:d>=18?0:d>=16?1:
          diamond<3?3:diamond<5?0:diamond<8?1:diamond<10?2:diamond<12?0:
          diamond<14?1:Math.abs(a-b)<2?2:(a<2||b<2)?0:1;
        else if(a>19&&b>19&&a+b>42)color=2;
      }
      ctx.fillStyle=p.colors[color];ctx.fillRect(x*4,y*4,4,4);
      const vertical=(x+y)%2;
      ctx.fillStyle=`rgba(0,0,0,${p.texture*.0025})`;
      ctx.fillRect(x*4,y*4,vertical?1:4,vertical?4:1);
      ctx.fillStyle=`rgba(255,255,255,${p.texture*.0013})`;
      ctx.fillRect(x*4+1,y*4+1,vertical?1:3,vertical?3:1);
    }
  }
  return canvas;
}

const bands=[[0,3],[1,10],[0,2],[3,1],[2,1],[0,11],[1,1],[3,2],[0,5],[2,9],[0,3],[3,1],[0,10],[1,1],[3,8],[0,4],[1,1],[3,1]];
function apron(p){
  const base=fromPatchPreset(0);
  const weft=bands.map(([index,width])=>({color:p.colors[index],width}));
  const panels=Array.from({length:p.count},(_,i)=>{
    const custom=p.inserts[i];
    return {name:'裁片 '+(i+1),width:1.28,offset:(i%2?p.offset:0)+Math.floor(i/2)*Math.round(p.offset*.1),
      type:custom&&!custom.stripes?'fabric':'stripe',
      fabric:{...(custom&&!custom.stripes?custom:{...base.panels[0].fabric,weft:custom?.stripes||weft}),texture:p.texture/100}};
  });
  return makePatchwork({...base,panels,seam:p.seam});
}
const specs=id=>[...references[id].controls,fabric];
function defaults(id){
  return {colors:[...references[id].colors],...Object.fromEntries(specs(id).map(([key,,,,v])=>[key,v])),...(id==='bangdian'?{inserts:{}}:{})};
}
export function parseTextileNode(node,id){
  const p=node?.parameters;
  if(node?.schema!==nodeV1.schema||node.model!=='woven-textile'||node.id!==id||!Object.hasOwn(references,id)||
    !Array.isArray(p?.colors)||p.colors.length!==references[id].colors.length||
    p.colors.some(c=>typeof c!=='string'||!/^#[a-f0-9]{6}$/i.test(c)))throw Error('请选择该图样的配方 JSON。');
  const result=defaults(id);
  result.colors=p.colors.slice();
  for(const [key,,min,max] of specs(id)){
    if(!Number.isInteger(p[key])||p[key]<min||p[key]>max)throw Error('织物参数超出范围。');
    result[key]=p[key];
  }
  if(id==='bangdian'){
    for(let i=0;i<result.count;i++){
      const panel=p.inserts?.[i];
      if(panel?.stripes){
        const {weft}=validateProject({...fromPatchPreset(0).panels[0].fabric,weft:panel.stripes});
        result.inserts[i]={stripes:weft};
      }else if(panel)result.inserts[i]=validateProject(panel);
    }
  }
  return result;
}
function page(id,cover){
  const {title,path}=displayTitle(references[id].name);
  const ref=references[id];
  const downloads=downloadMenu(`<a href="#" data-fabric-save="png">${lineIcon('drawings')}图纸 PNG</a>
    <a href="#" data-fabric-save="json">${lineIcon('download-recipe')}配方 JSON</a>`);
  return `<article class="shell-band-page textile-node">
    ${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],...(id==='bangdian'?[['围裙','#/asset/node-aprons'],['邦典','#/asset/node-bangdian-aprons']]:[['织锦','#/asset/node-textiles']]),title)}
    <header class="ap-detail-heading"><h1>${title}</h1>${downloads}</header><div class="mp-asset-links">${titleTags(path)}</div>
    <div class="shell-band-editor"><div class="ap-stage" data-fabric-preview></div>
      <fieldset><legend>${id==='brocade'?'边饰':'拼幅'}</legend>
      <div data-fabric-colors></div>
      ${specs(id).map(([key,label,min,max,v])=>`<label>${label}<input type="range" data-fabric-param="${key}" min="${min}" max="${max}" value="${v}"><output>${v}</output></label>`).join('')}
      <div data-fabric-drawer></div>
      <button data-fabric-reset>还原</button>
      <button data-fabric-load>载入配方</button><input hidden type="file" accept=".json" data-textile-file>
      <div role="status" data-textile-status></div></fieldset></div>
    <template data-source-site><div class="rm-toc-site node-object"><small>图样参考</small>${ref.bookId?ref.source(cover):ref.source}</div></template>
  </article>`;
}

function textileRecipe(id){
  const read=node=>parseTextileNode(node,id);
  return Object.freeze({...nodeV1,read,write(parameters){
    const node=nodeSnapshot({id,label:references[id].name,model:'woven-textile',parameters});
    node.parameters=read(node);
    return node;
  }});
}

function mount(root,signal,id,recipe){
  const find=s=>root.querySelector(s),preview=find('[data-fabric-preview]'),drawer=find('[data-fabric-drawer]');
  let p=defaults(id),active=0;
  const rows=[];
  try{
    for(const row of createShelf().list()){
      try{
        const {payload:r}=readRecipe(row.payload);
        if(r.colors||r.stripes||(id==='bangdian'&&r.project))rows.push({name:row.name,recipe:r});
      }catch{/* Other drawing formats do not supply yarn. */}
    }
  }catch{/* The source reconstruction also works without local storage. */}
  const paint=()=>preview.replaceChildren(id==='brocade'?brocade(p):apron(p));
  const canInsert=r=>id==='bangdian'&&(r.project||r.stripes?.length<=32);
  function controls(){
    find('[data-fabric-colors]').innerHTML=p.colors.map((c,i)=>`<input type="color" value="${c}" data-dye="${i}" aria-label="纱色 ${i+1}">`).join('');
    for(const input of root.querySelectorAll('[data-fabric-param]')){
      input.value=p[input.dataset.fabricParam];input.nextElementSibling.value=input.value;
    }
    drawer.innerHTML=rows.length||Object.keys(p.inserts||{}).length?`<strong>抽屉</strong>
      ${rows.some(r=>canInsert(r.recipe))||Object.keys(p.inserts||{}).length?`<div>${Array.from({length:p.count},(_,i)=>`<button data-panel="${i}" aria-pressed="${i===active}">第 ${i+1} 幅</button>`).join('')}${p.inserts[active]?'<button data-clear-panel>恢复本幅</button>':''}</div>`:''}
      ${rows.map(({name,recipe},i)=>`<button data-fabric-use="${i}">${recipe.project?'拼入格纹':'套用配色'} · ${esc(name)}</button>${recipe.stripes&&canInsert(recipe)?`<button data-insert-stripes="${i}">拼入条带 · ${esc(name)}</button>`:''}`).join('')}`:'';
  }
  const file=find('[data-textile-file]'),status=find('[data-textile-status]');
  file.addEventListener('change',async()=>{
    const source=file.files[0];if(!source)return;
    try{
      if(source.size>1024*1024)throw Error('配方文件过大。');
      const data=JSON.parse(await source.text());
      if(signal.aborted)return;
      p=recipe.read(data);active=0;controls();paint();status.textContent='';
    }catch(e){status.textContent=e.message;}
    finally{file.value='';}
  },{signal});
  root.addEventListener('input',({target:t})=>{
    if(t.hasAttribute('data-dye'))p.colors[t.dataset.dye]=t.value;
    else if(t.dataset.fabricParam){
      p[t.dataset.fabricParam]=Number(t.value);t.nextElementSibling.value=t.value;
      if(t.dataset.fabricParam==='count'){
        active=Math.min(p.count-1,active);controls();
      }
    }else return;
    paint();
  },{signal});
  root.addEventListener('click',e=>{
    const t=e.target.closest('button,a');
    if(!t)return;
    if(t.hasAttribute('data-fabric-load'))return file.click();
    if(t.dataset.fabricSave){
      e.preventDefault();
      const type=t.dataset.fabricSave,a=document.createElement('a');
      const node=recipe.write(p);
      a.href=type==='png'?preview.firstChild.toDataURL():'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(node,null,2));
      a.download=id+'.'+type;a.click();t.closest('details').open=false;return;
    }
    if(t.hasAttribute('data-fabric-reset')){p=defaults(id);active=0;}
    else if(t.hasAttribute('data-panel'))active=Number(t.dataset.panel);
    else if(t.hasAttribute('data-clear-panel'))delete p.inserts[active];
    else if(t.hasAttribute('data-insert-stripes')){
      const {stripes}=rows[t.dataset.insertStripes].recipe;
      const total=stripes.reduce((n,b)=>n+b.weight,0);
      p.inserts[active]={stripes:stripes.map(b=>({color:b.color,width:Math.max(1,Math.round(72*b.weight/total))}))};
    }else if(t.hasAttribute('data-fabric-use')){
      const r=rows[t.dataset.fabricUse].recipe;
      if(r.project)p.inserts[active]=r.project;
      else{
        const colors=r.colors||r.stripes.map(b=>b.color);
        p.colors=p.colors.map((_,i)=>colors[i%colors.length]);
      }
    }else return;
    controls();paint();
  },{signal});
  controls();paint();
}
export const textileEditors=Object.keys(references).map(id=>{
  const recipe=textileRecipe(id);
  return [id,{recipe,bookId:references[id].bookId,page:(_,cover)=>page(id,cover),mount:(root,signal)=>mount(root,signal,id,recipe)}];
});
