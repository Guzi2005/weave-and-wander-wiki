import {settings as skirtSettings} from '../../library/ua-dress.js';
import {normalizeToga} from '../../library/toga-model.js';
import {draft,parseDraft,presets} from './draft.js';
import {seediqRecipe} from './seediq.js';
import {readClothStudy} from './chapan-cloth.js';
import {chapanRecipe} from './chapan.js';
import {atayalRecipe} from './atayal.js';
import {uaTuckedSkirtRecipe,uaPresetVariant} from './ua-cut.js';

export const schema='ww-flat-cut-2';
export const placements={front:'身前',back:'身后',L:'左臂',R:'右臂',flat:'平放'};
const patterns=['diamond','cross'];
export const empty=()=>({schema,name:'自由平裁',pieces:[],seams:[]});
export function bounds(points){
  const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  return {x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};
}
export function piece(points,name='裁片',place='front',x=0,y=0,color='#d0e0da'){
  return {points,name,place,x,y,color,cross:false};
}
const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const between=(a,b,c)=>!turn(a,b,c)&&a.every((v,i)=>(c[i]-v)*(c[i]-b[i])<=0);
export function simple(v){
  const n=v.length;
  if(n<3||n>80)return false;
  let area=0;
  for(let i=0;i<n;i++){
    const a=v[i],b=v[(i+1)%n],next=v[(i+2)%n];
    if(Math.hypot(a[0]-b[0],a[1]-b[1])<.4||between(a,b,next)||between(b,next,a))return false;
    area+=turn([0,0],a,b);
    for(let j=i+2;j<n;j++){
      if(i===0&&j===n-1)continue;
      const c=v[j],d=v[(j+1)%n];
      if(between(a,b,c)||between(a,b,d)||between(c,d,a)||between(c,d,b)||
        turn(a,b,c)*turn(a,b,d)<0&&turn(c,d,a)*turn(c,d,b)<0)return false;
    }
  }
  return Math.abs(area)>4;
}
export const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
export function findSeam(g,e){return g.seams.findIndex(s=>same(s.a,e)||same(s.b,e))}
export function sew(g,a,b,flip=true){
  for(const e of [a,b])if(!Array.isArray(e)||e.length!==2||!e.every(Number.isInteger)||!g.pieces[e[0]]?.points[e[1]])throw Error('缝边不存在');
  if(same(a,b)||findSeam(g,a)>=0||findSeam(g,b)>=0)throw Error('请选两条尚未缝合的不同边');
  g.seams.push({a:a.slice(),b:b.slice(),flip});
}
export function removePiece(g,i){
  g.pieces.splice(i,1);
  g.seams=g.seams.filter(s=>s.a[0]!==i&&s.b[0]!==i);
  for(const {a,b} of g.seams)for(const e of [a,b])if(e[0]>i)e[0]--;
}
export function split(g,[i,k]){
  const p=g.pieces[i].points;
  if(findSeam(g,[i,k])>=0)throw Error('先拆开这条缝，再分段');
  const next=p.slice();
  next.splice(k+1,0,p[k].map((x,j)=>(x+p[(k+1)%p.length][j])/2));
  if(!simple(next))throw Error('边过短或顶点过多');
  g.pieces[i].points=next;
  for(const {a,b} of g.seams)for(const e of [a,b])if(e[0]===i&&e[1]>k)e[1]++;
}
export function atayalBlock(recipe=atayalRecipe()){
  const g=empty();
  g.name=recipe.name;
  for(const p of recipe.pieces){
    const cut=piece(p.points.map(a=>a.slice()),p.name,p.place,p.x,p.y,p.color);
    if(p.pattern)cut.pattern=p.pattern;
    g.pieces.push(cut);
  }
  for(const {a,b,flip} of recipe.seams)sew(g,a,b,flip);
  g.source={...recipe.source};
  if(recipe.atles)g.atles=readClothStudy(recipe.atles);
  return g;
}
export function fromBlock(p){
  const g=empty();g.name=presets[p.key][0];
  const add=(v,name,place,x,y,group)=>{
    const obj=piece(v,name,place,x,y,p.color);
    obj.cross=p.cross.includes(group);
    return g.pieces.push(obj)-1;
  };
  const a=p.join/2,b=p.chest/2,h=p.height,l=p.length,w=p.width,t=p.insert;
  const hem=p.hem/2,stop=h-(h-a-t)*p.vent/100;
  const at=y=>b+(hem-b)*Math.max(0,(y-a)/(h-a));
  const step=Math.max(b,hem)+10;
  const halves=[];
  for(const sign of [-1,1]){
    const side=sign<0?'L':'R',label=sign<0?'左':'右';
    const offset=sign<0?0:step;
    const [front,back]=['front','back'].map((place,i)=>{
      const v=[[0,0],[b*.48,0],[b,0],[b,a],[at(a+t),a+t]];
      if(p.vent)v.push([at(stop),stop]);
      v.push([hem,h],[0,h],[0,a*p.slit/10]);
      const index=add(v.map(([u,y])=>[offset+i*step*2+(sign<0?step-10-u:u),y]),label+(i?'后片':'前片'),place,sign*Math.max(b,hem)/2,0,'body');
      return index;
    });
    halves.push([front,back]);
    const join=(i,k,m,n,flip=false)=>sew(g,[i,k],[m,n],flip);
    join(front,1,back,1);join(front,4,back,4);
    const X=step*4+6,Y=sign<0?0:l+36;
    const arm=(pts,name,y,group)=>add(pts.map(([u,v])=>[X+u,Y+v]),label+name,side,0,y,group);
    const sleeve=arm([[0,0],[w/2,0],[w,0],[w,t],[w,l],[0,l],[0,t]],'袖',0,'sleeve');
    join(front,2,sleeve,0,true);join(back,2,sleeve,1);
    join(sleeve,3,sleeve,5,true);
    if(p.closed){
      const c=p.cuff;
      const band=arm([[0,l+6],[c,l+6],[c,l+12],[0,l+12]],'袖口',l,'band');
      join(sleeve,4,band,0,true);join(band,1,band,3,true);
    }
    const u=w+9;
    const insert=(v,name)=>add(v.map(([x,y])=>[X+u+x,Y+y]),label+name,'front',sign*23,27,'gusset');
    if(p.square){
      const q=insert([[0,0],[t,0],[t,t],[0,t]],'腋片');
      join(front,3,q,0);join(back,3,q,1,true);
      join(sleeve,2,q,2);join(sleeve,6,q,3);
    }else{
      const q=insert([[0,0],[t,0],[0,t]],'前腋片');
      const r=insert([[t+4,t+4],[t+4,4],[4,t+4]],'后腋片');
      join(front,3,q,0);join(back,3,r,0);
      join(sleeve,6,q,2);join(sleeve,2,r,2,true);join(q,1,r,1);
    }
  }
  for(const i of [0,1]){
    const m=halves[0][i],n=halves[1][i],end=g.pieces[m].points.length;
    if(i||!p.open)sew(g,[m,end-2],[n,end-2],false);
    if(i)sew(g,[m,end-1],[n,end-1],false);
  }
  return g;
}
// One straight selvedge and one half-ellipse. Keep a sampled boundary for
// conversion to ordinary editable cut pieces. SVG uses the exact arc.
export function togaBlock(parameters={},x=0,y=0){
  const toga=normalizeToga(parameters);
  const points=Array.from({length:49},(_,i)=>[
    x+toga.length*(1-Math.cos(Math.PI*i/48))/2,
    y+(i===48?0:toga.depth*Math.sin(Math.PI*i/48))
  ]);
  return {...empty(),name:'托加',toga,pieces:[piece(points,'托加 · 整幅','front',0,0,toga.color)]};
}
export const start=k=>k==='blank'?empty():k==='toga'?togaBlock():k==='seediq'?atayalBlock(seediqRecipe()):k==='chapan'?atayalBlock(chapanRecipe()):k==='atayal'?atayalBlock():uaPresetVariant(k)?atayalBlock(uaTuckedSkirtRecipe(uaPresetVariant(k))):fromBlock(draft(k));
// The long shirt defaults to light linen. Persist material overrides even
// after the garment is renamed or fitted to another mannequin.
export const linenRigidity=.18;
// Adult editing master in centimetres. Old recipes with no form still
// use the doll grid. Only the preview copy is graded for a different host.
export function adultShirt(){
  return {...fromBlock({...draft('long'),height:111,chest:50,hem:62,
    width:68,length:44,join:38,insert:9,cuff:24}),form:'female'};
}
export const clothRigidity=g=>g.rigidity??(g.name===presets.long[0]?linenRigidity:.5);
export function frontSlit(g){
  const halves=g.pieces.flatMap((p,i)=>p.place==='front'&&p.points.length>=8?[i]:[]);
  if(halves.length!==2)return false;
  const [a,b]=halves.map(i=>[i,g.pieces[i].points.length-2]);
  return g.seams.some(s=>(same(s.a,a)&&same(s.b,b)||same(s.b,a)&&same(s.a,b))&&!s.flip)&&
    ![a,b].some(([i,k])=>findSeam(g,[i,k+1])>=0);
}
// Only the sleeve and gusset dimensions are documented in the reference.
// Start the remaining panels from the adult block, not the doll's grid.
export function referenceSleeves(){
  const g=fromBlock({...draft('long'),width:60,length:50,insert:15,join:44,
    cuff:24,height:116,chest:50,hem:62});
  g.form='female';
  g.rigidity=linenRigidity;
  g.name='女子衬衫 · Рубаха женская（60 × 50 直袖）';
  return g;
}
export const wearDefaults={L:0,R:0,spread:0,drop:0};
export function readGraph(raw){
  if(raw?.schema==='ww-node-recipe-v1'&&raw.id==='ua-tucked-skirt'&&raw.parameters){
    const p=skirtSettings(raw.parameters);
    return atayalBlock(uaTuckedSkirtRecipe({...p,variant:p.uaBlack}));
  }
  if(raw?.schema==='ww-node-recipe-v1'&&raw.id==='toga'&&raw.parameters)return togaBlock(raw.parameters);
  if(raw?.schema==='ww-flat-cut-1')return readGraph(fromBlock(parseDraft(raw)));
  const fail=()=>{throw Error('无效的平裁配方')};
  if(raw?.schema!==schema||!Array.isArray(raw.pieces)||raw.pieces.length>40||!Array.isArray(raw.seams)||raw.seams.length>1600)fail();
  const g=empty();
  const num=x=>Number.isFinite(x)&&Math.abs(x)<=10000;
  g.name=String(raw.name).slice(0,40);
  if(raw.form!==undefined){
    if(!['female','male','child'].includes(raw.form))fail();
    g.form=raw.form;
  }
  if(raw.wear!==undefined){
    if(!raw.wear||typeof raw.wear!=='object'||Array.isArray(raw.wear))fail();
    g.wear={...wearDefaults};
    for(const [key,value] of Object.entries(raw.wear)){
      if(!Object.hasOwn(wearDefaults,key)||!Number.isFinite(value)||value<0||value>100)fail();
      g.wear[key]=value;
    }
  }
  if(raw.fastened!==undefined){
    if(typeof raw.fastened!=='boolean')fail();
    g.fastened=raw.fastened;
  }
  if(raw.rigidity!==undefined){
    if(!Number.isFinite(raw.rigidity)||raw.rigidity<0||raw.rigidity>1)fail();
    g.rigidity=raw.rigidity;
  }
  for(const p of raw.pieces){
    if(!Array.isArray(p.points)||p.points.length>80||!p.points.every(a=>Array.isArray(a)&&a.length===2&&a.every(num))||
      !simple(p.points)||!num(p.x)||!num(p.y)||typeof p.place!=='string'||!Object.hasOwn(placements,p.place)||
      typeof p.color!=='string'||!/^#[0-9a-f]{6}$/i.test(p.color))fail();
    const cut={...piece(p.points.map(a=>a.slice()),String(p.name).slice(0,36),p.place,p.x,p.y,p.color),cross:!!p.cross};
    if(p.pattern!==undefined){
      if(!patterns.includes(p.pattern))fail();
      cut.pattern=p.pattern;
    }
    g.pieces.push(cut);
  }
  if(raw.toga){
    if(g.pieces.length!==1||raw.seams.length)fail();
    const {x,y}=bounds(g.pieces[0].points);
    return {...togaBlock(raw.toga,x,y),name:g.name};
  }
  for(const {a,b,flip} of raw.seams){
    sew(g,a,b,!!flip);
  }
  if(raw.atles!==undefined)g.atles=readClothStudy(raw.atles);
  if(raw.source!==undefined){
    if(!raw.source||typeof raw.source!=='object'||Array.isArray(raw.source))fail();
    const entries=Object.entries(raw.source);
    if(entries.length>8||entries.some(([k,v])=>!k||k.length>30||typeof v!=='string'||v.length>120))fail();
    g.source=Object.fromEntries(entries);
  }
  return g;
}

// Size the preview copy only. Seams point to edge indices, which grading preserves.
const fitSizes={doll:[1.955,.68,.58],child:[1.13,.435,.38],female:[1.32,.50,.44],male:[1.44,.56,.52]};
export function fitGraph(graph,target){
  const source=graph.form||'doll';
  if(graph.toga||source===target)return graph;
  // Gathered cuffs grade at the wrist independently of sleeve fullness.
  // Values are fitting allowances, not measurements from the source drawing.
  const wrist={doll:47,child:20,female:24,male:27};
  const [length,width,arm]=fitSizes[target].map((n,i)=>n/fitSizes[source][i]);
  return {...graph,...(graph.source?.preset==='ua-tucked-skirt'?{cutScale:[width,length]}:{}),pieces:graph.pieces.map(p=>{
    if(p.place==='flat')return p;
    const sleeve=p.place==='L'||p.place==='R',sy=sleeve?arm:length;
    const {x,y,w,h}=bounds(p.points);
    // Leave room for the stylized wrist when grading the short cuff pieces.
    const gathered=sleeve&&h<=9&&p.y>0&&p.name.endsWith('袖口')&&graph.name===presets.long[0];
    const sx=gathered?wrist[target]/wrist[source]:sleeve&&target==='doll'&&h<=8&&w>=18?Math.max(width,62/w):width;
    return {...p,x:p.x*width,y:p.y*sy,points:p.points.map(([u,v])=>[x+(u-x)*sx,y+(v-y)*sy])};
  })};
}
