export const finishes={plain:'原色',gold:'烫金',silver:'烫银',laser:'镭射'};
export const motifs={
  elder:['仰望',[]],wave:['招手',[]],nap:['打盹',[]],
  spool:['线轴',['#208a85','#fff1b8','#6fc6b2']],yarn:['毛线球',['#ed6960','#ffb48a']],
  star:['四角星',['#237f73']],button:['纽扣',['#ffc476','#a04938']],paw:['猫爪',['#b15238']],
  needle:['针线',['#436877','#e96b5a']],flower:['梅花',['#df6757','#ffdf9b']],diamond:['菱花',['#206861','#f5d48a']],
  heart:['爱心',['#e56c65']],dot:['圆点',['#fff8d2']]
};
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const wrap=(x,n)=>((x%n)+n)%n;
export const color=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
const number=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
export const layer=name=>({name,visible:true,mode:'wrap',finish:'plain',palette:null,items:[]});
export function item(key,x,y,size,angle=0){
  return {key,x,y,size,angle,finish:'inherit',parts:[]};
}
export function preset(index=0){
  const paper=layer('点缀'),cast=layer('主角');
  if(index===0){
    cast.items=[item('elder',7.2,7.5,13.6),item('wave',26.4,7.5,13.9),item('nap',45,7.5,15)];
    paper.items=[item('spool',16.8,7.5,6.8,-12),item('star',36,7.5,4.4),item('yarn',55.8,7.5,6.8)];
  }else if(index===1){
    cast.items=[item('elder',8,7.5,14),item('nap',38,7.5,15)];
    paper.items=[item('yarn',22.5,7.5,9),item('spool',53,7.5,9,16)];
  }
  return {schema:'ww-tape',version:1,transmission:0,width:15,length:60,bg:['#9fdfcf','#ffdd98','#fffaf0'][index],texture:['check','stripe','none'][index],
    palette:['#247c73','#ed7160','#ffcd76','#fff1c8','#544b77'],layers:index===2?[cast]:[paper,cast],assets:{}};
}
export function original(doc,key){return Object.hasOwn(motifs,key)?motifs[key][1]:doc.assets[key]?.colors||[]}
export function title(doc,key){return Object.hasOwn(motifs,key)?motifs[key][0]:doc.assets[key]?.name||'纹样'}
export function resolvePart(doc,l,m,i){
  const part=m.parts[i],palette=l.palette||doc.palette;
  const fill=part?.color;
  const finish=[part?.finish,m.finish,l.finish].find(v=>v&&v!=='inherit')||'plain';
  return {fill:color(fill)?fill:palette[fill]||original(doc,m.key)[i],finish};
}
export function copies(doc,l,m){
  if(l.mode==='cut')return [0];
  const r=m.size*.72;
  const start=Math.ceil((-r-m.x)/doc.length),end=Math.floor((doc.length+r-m.x)/doc.length);
  return Array.from({length:end-start+1},(_,i)=>(start+i)*doc.length);
}
export function arrange(doc,l,mode){
  const items=[...l.items].sort((a,b)=>a.x-b.x);
  if(!items.length)return;
  const spacing=doc.length/items.length;
  const gap=(doc.length-items.reduce((a,b)=>a+b.size,0))/items.length;
  let cursor=gap/2;
  for(const [i,m] of items.entries()){
    if(mode==='row')m.y=doc.width/2;
    if(mode==='even')m.x=(i+.5)*spacing;
    if(mode==='gap'){m.x=cursor+m.size/2;cursor+=gap+m.size}
  }
}
export function resize(doc,w,n){
  for(const l of doc.layers)for(const m of l.items){
    m.size=clamp(m.size*w/doc.width,.5,Math.min(200,n*3));
    m.x=clamp(m.x*n/doc.length,-m.size/2,n+m.size/2);
    m.y=clamp(m.y*w/doc.width,-m.size/2,w+m.size/2);
  }
  doc.width=w;doc.length=n;
}
const validList=(v,n)=>Array.isArray(v)&&v.length<=n;
const validPalette=v=>validList(v,32)&&v.length&&v.every(color);
const validFinish=v=>v==='inherit'||Object.hasOwn(finishes,v);
export function parseTape(input){
  const bad=()=>{throw Error('纸胶带配方或尺寸无效')};
  if(input?.schema!=='ww-tape'||input.version!==1||!number(input.width,5,100)||!number(input.length,10,500)||
    !color(input.bg)||!['check','stripe','none','dot'].includes(input.texture)||!validPalette(input.palette)||
    !validList(input.layers,20)||!input.layers.length||!input.assets||typeof input.assets!=='object'||Array.isArray(input.assets))bad();
  const d=structuredClone(input);
  if(d.transmission===undefined)d.transmission=0;
  if(!number(d.transmission,0,100))bad();
  for(const [key,asset] of Object.entries(d.assets)){
    if(!/^m[0-9a-f-]+$/.test(key)||typeof asset.name!=='string'||asset.name.length>120||!validList(asset.colors,32)||!asset.colors.every(color)||
      typeof asset.src!=='string'||!/^data:image\/(?:webp|png|jpeg|svg\+xml);base64,[a-zA-Z0-9+/]+=*$/.test(asset.src))bad();
  }
  for(const l of d.layers){
    if(typeof l.name!=='string'||l.name.length>60||!validList(l.items,80)||!['wrap','cut'].includes(l.mode)||!Object.hasOwn(finishes,l.finish)||
       typeof l.visible!=='boolean'||l.palette!==null&&!validPalette(l.palette))bad();
    for(const m of l.items){
      if(typeof m.key!=='string'||!Object.hasOwn(motifs,m.key)&&!Object.hasOwn(d.assets,m.key)||
        !number(m.size,.5,Math.min(200,d.length*3))||!number(m.x,-1000,1000)||!number(m.y,-1000,1000)||
        !number(m.angle,-180,180)||!validFinish(m.finish)||!validList(m.parts,32))bad();
      for(const p of m.parts)if(p&&(!validFinish(p.finish)||!(p.color===null||color(p.color)||Number.isInteger(p.color)&&number(p.color,0,31))))bad();
    }
  }
  if(d.preview&&!/^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/.test(d.preview))bad();
  return d;
}
