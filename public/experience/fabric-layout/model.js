import {readGraph,start} from '../flat-cut/graph.js';
import {parseAtles} from '../atles/fabric.js';
import {validateProject} from '../plaid/weave.js';
import {parsePattern} from '../sansheng/recipe.js';

export const styles={chapan:'袷袢',seediq:'赛德克短上衣',atayal:'泰雅长衣',coat:'对襟外衣',short:'短罩衫',long:'长衬衫'};
export const params={x:['横移',-200,200],y:['纵移',-200,200],scale:['花幅 %',25,300],angle:['花向 °',-180,180]};
export const stock=()=>({cloth:null,x:0,y:0,scale:100,angle:0,mirror:false});
export function groupOf(piece){
  if(piece.name.endsWith('里布'))return '里布';
  if(/缘$|包边$|挑花带$|袖口$/.test(piece.name))return '缘饰';
  return '面布';
}
export function targets(paper,i,scope){
  const p=paper.pieces[i],peer=/^[左右]/.test(p.name)?(p.name[0]==='左'?'右':'左')+p.name.slice(1):null;
  return paper.pieces.flatMap((q,j)=>i===j||scope==='layer'&&groupOf(p)===groupOf(q)||scope==='pair'&&peer===q.name?[j]:[]);
}
export function newLayout(input){
  const paper=readGraph(typeof input==='string'&&Object.hasOwn(styles,input)?start(input):input);
  if(!paper.pieces.length||paper.toga||paper.source?.preset==='ua-tucked-skirt')throw Error('此纸样暂不支持分片配布');
  return {schema:'ww-fabric-layout',version:1,paper,parts:paper.pieces.map(stock)};
}
export function clothSource(data){
  switch(data?.schema){
    case 'ww-atles':return parseAtles(data);
    case 'ww-plaid':return {schema:'ww-plaid',version:1,project:validateProject(data.project)};
    case 'ww-tessellation':return parsePattern(data);
    case 'plain':if(typeof data.color==='string'&&/^#[0-9a-f]{6}$/i.test(data.color))return {schema:'plain',color:data.color};
  }
  throw Error('无法读取布样');
}
export function readLayout(data){
  if(data?.schema!=='ww-fabric-layout'||data.version!==1)throw Error('无法读取配布方案');
  const d=newLayout(data.paper);
  if(!Array.isArray(data.parts)||data.parts.length!==d.parts.length)throw Error('纸样与配布方案的裁片数量不同');
  d.parts=data.parts.map(v=>{
    if(typeof v?.mirror!=='boolean')throw Error('裁片朝向错误');
    const part={cloth:v.cloth===null?null:clothSource(v.cloth),mirror:v.mirror};
    for(const [key,[,min,max]] of Object.entries(params)){
      if(!Number.isFinite(v[key])||v[key]<min||v[key]>max)throw Error('对花参数越界');
      part[key]=v[key];
    }
    return part;
  });
  if(typeof data.preview==='string'&&data.preview.length<=160000&&/^data:image\/webp;base64,[a-z0-9+/]+=*$/i.test(data.preview))d.preview=data.preview;
  return d;
}

// Flow the exact paper outlines into rows without shrinking individual parts.
// Working coordinates only affect the desk. Seams and grain remain unchanged.
export function arrange(boxes,w,h){
  if(!boxes.length)return [];
  const padding=13,caption=24;
  const middle=boxes.length/2;
  const paired=Number.isInteger(middle)&&boxes.slice(0,middle).every((b,i)=>
    b.side==='左'&&boxes[i+middle].side==='右'&&b.kind===boxes[i+middle].kind);
  function place(scale){
    const rows=[];let row;
    for(const [index,b] of boxes.entries()){
      const width=Math.max(46,b.w*scale+padding),height=b.h*scale+caption+padding;
      if(!row||row.w+width>w||(paired&&index===middle&&rows.length===1&&row.w*2>w)){row={w:0,h:0,items:[]};rows.push(row)}
      row.items.push({...b,width,height,left:row.w});row.w+=width;row.h=Math.max(row.h,height);
    }
    return {rows,height:rows.reduce((n,r)=>n+r.h,0)};
  }
  let lo=0,hi=Math.min(w/Math.max(...boxes.map(b=>b.w)),h/Math.max(...boxes.map(b=>b.h)));
  for(let n=0;n<20;n++){
    const m=(hi+lo)/2,r=place(m);
    if(r.height<=h&&r.rows.every(a=>a.w<=w))lo=m;else hi=m;
  }
  const scale=lo||Math.min(1,hi),{rows,height}=place(scale);
  let y=(h-height)/2;
  return rows.flatMap(r=>{
    const top=y;y+=r.h;
    return r.items.map(b=>({...b,scale,left:b.left+(w-r.w+b.width-b.w*scale)/2,top:top+(r.h-caption-b.h*scale)/2}));
  });
}
