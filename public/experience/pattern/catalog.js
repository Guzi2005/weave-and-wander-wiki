import plates from './lt-op-layers.json' with {type:'json'};
import {labels} from '../../library/lt-op-sources.js';
import {kaszubianEntries} from '../../library/kashubian.js';
import {clothEntry,pixelSvg} from './pixels.js';
import {motifStamps} from '../sansheng/stamps.js';
import {weavePaths} from '../ribbon/weave.js';

// Vector and loom recipes use stable keys. Cropped sources carry validated pixel data.
const cache=new Map();
export const catalog=Object.entries(motifStamps).map(([key,m])=>{
  const c=m.chart;
  const code=c?.id.slice(7).replace('-upper',' 上部').replace('-flower',' 花枝');
  const name=c?'图版 '+code+' · '+m.name:m.name;
  const aspect=c?c.rows.length/(c.rows[0].length*c.pitchX):1;
  return {key,name,aspect,ink:c?.palette[1]??m.ink??'#b33a31',paper:c?.palette[0]};
});
export const plateEntries=new Map(plates.map(([key,art])=>[key,{...art,name:labels[key]}]));
const entries=new Map([...catalog.map(row=>[row.key,row]),...kaszubianEntries,...plateEntries]);
export const entry=(key,pixels)=>pixels?{name:pixels.name,aspect:pixels.h/pixels.w,ink:'#161616'}:entries.get(key)??clothEntry(key);
export const stampInfo=m=>entry(m.key,m.pixels);
function paths(key){
  if(!cache.has(key)){
    const m=motifStamps[key];
    const paths=m.chart?weavePaths(m.chart,true).paths.slice(1):m.paths;
    cache.set(key,paths.map((path,i)=>({path,even:!m.chart&&!m.nonzero,ink:i?m.chart?.palette[i+1]:null})).filter(p=>p.path));
  }
  return cache.get(key);
}
export function placed(u,key,scale=72,pixels){
  const {aspect,ink}=entry(key,pixels),x=u.w/2,y=u.h/2;
  const r=Math.min(u.w,u.h/aspect)*scale/200;
  return {type:'stamp',key,...(pixels?{pixels}:{}),color:ink,group:0,points:[x-r,y,x+r,y]};
}
export function stampScale(u,m,next){
  const [x,y,a,b]=m.points,length=Math.hypot(a-x,b-y);
  const current=100*length/Math.min(u.w,u.h/stampInfo(m).aspect);
  if(next===undefined)return Math.round(current*10)/10;
  const ratio=next/current;
  m.points=m.points.map((v,i)=>{
    const mid=i%2?(y+b)/2:(x+a)/2;
    return mid+(v-mid)*ratio;
  });
}
function matrix(m){
  const [x,y,a,b]=m.points;
  const {aspect}=stampInfo(m),dx=(a-x)/200,dy=(b-y)/200;
  return [dx,dy,-dy*aspect,dx*aspect,(a+x)/2,(b+y)/2];
}
function art(m){
  const {paper,layers}=entry(m.key);
  if(layers)return layers.map(([fill,path],i)=>({path,slot:fill===layers[0][0]?m.color:fill,even:false}));
  const parts=paths(m.key).map(({path,even,ink})=>({path,even,slot:ink??m.color}));
  if(m.paper&&paper)parts.unshift({path:'M-100 -100H100V100H-100Z',slot:paper});
  return parts;
}
export function stampSvg(m){
  if(!entries.has(m.key))return pixelSvg({mark:m,matrix:matrix(m)});
  return '<g transform="matrix('+matrix(m).join(' ')+')">'+art(m).map(({slot,path,even})=>
    '<path fill="'+slot+'" fill-rule="'+(even?'evenodd':'nonzero')+'" d="'+path+'"/>').join('')+'</g>';
}

// Expand horizontal, vertical and relative chart commands before rotating them.
// The catalogue uses only M L H V Q C Z, with relative h/v/l in woven charts.
export function stampLayers(m,point,clip){
  const [a,b,c,d,e,f]=matrix(m);
  const at=(x,y)=>point(a*x+c*y+e,b*x+d*y+f);
  if(!entries.has(m.key)){
    const xy=(x,y)=>at(x,y).split(' ').map(Number);
    const [ox,oy]=xy(0,0),[xx,yx]=xy(100,0),[xy1,yy]=xy(0,100);
    const pixel={mark:m,matrix:[(xx-ox)/100,(yx-oy)/100,(xy1-ox)/100,(yy-oy)/100,ox,oy]};
    const path='M'+at(-100,-100)+'L'+at(100,-100)+'L'+at(100,100)+'L'+at(-100,100)+'Z';
    return [{pixel,clip,path,slot:m.color}];
  }
  return art(m).map(({path,slot,even})=>{
    let x=0,y=0,x0=0,y0=0,cmd,out='';
    const t=path.match(/[A-Za-z]|-?(?:\d*\.)?\d+/g);
    for(let i=0;i<t.length;){
      if(/[a-z]/i.test(t[i]))cmd=t[i++];
      const op=cmd.toUpperCase(),rel=cmd!==op;
      if(op==='Z'){out+='Z';x=x0;y=y0;cmd=null;continue}
      if(op==='H'||op==='V'){
        if(op==='H')x=(rel?x:0)+Number(t[i++]);else y=(rel?y:0)+Number(t[i++]);
        out+='L'+at(x,y);continue;
      }
      if(!['M','L','Q','C'].includes(op))throw Error('未知纹样路径');
      out+=op;
      const n=op==='C'?3:op==='Q'?2:1;
      for(let j=0;j<n;j++){
        x=(rel?x:0)+Number(t[i++]);y=(rel?y:0)+Number(t[i++]);
        out+=(j?' ':'')+at(x,y);
      }
      if(op==='M'){x0=x;y0=y;cmd='L'}
    }
    return {slot,path:out,clip,even};
  });
}
