import {capDefaults,capSpecs,embroiderySpecs} from './povoynik.js';
import {costume} from './russian-costume.js';
import {museumDrawing,shirtDrawing} from './sarafan-sheets.js';
import {makeBrocade,makeRubakha,buildPovoynik} from './sarafan-ensemble.js';
import * as T from '../vendor/three/build/three.module.js';
import {wearableGLB} from './garment-patterns-model.js';

import {dressMotion} from './sarafan-motion.js';
export const sarafanSpecs=[
  ['length','裙长',75,110,1],['front','单前幅',30,44,.5],['back','后幅',30,52,.5],
  ['fore','前楔底弧',10,42,1],['rear','后楔底弧',20,68,1],
  ['strap','肩带长',40,60,1],['band','肩带宽',2,6,.5],['trim','襟宽',2,10,.5]
];
export const museumSpecs=[
  ['length','裙长',85,115,1],['shoulder','肩带宽',4,9,.5],['sweep','单楔底弧',20,44,1],
  ['trim','单侧襟带',3,9,.5],['buttons','襟扣',10,36,1]
];
export const shirtSpecs=[['sleeve','袖长',45,60,1],['sleeveWidth','袖幅',36,50,1],['skirtLength','下身长',49,79,1],['cuff','袖缘宽',2,6,.5]];
export {capSpecs,embroiderySpecs};
export const motionSpecs=[['gap','层间距',2,12,1,'mm'],['swing','回摆',0,100,1,'%']];
export const pleatSpec=['fold','褶量',0,100,1,'%'];
export const sarafanPresets=[
  {id:'indigo',label:'蓝地红襟',params:{color:'#14275d',trimColor:'#a75b52',shirt:'#fcf4e6',edge:'#edc098',stripe:false}},
  {id:'kirillov',label:'基里洛夫',params:{color:'#793073',trimColor:'#d99467',shirt:'#e8364d',edge:'#718446',stripe:true}},
  {id:'brocade',label:'红地金缘',params:{museum:true,cap:true,length:110,shoulder:6,sweep:36,trim:7,buttons:26,
    color:'#af252b',trimColor:'#c9a477',shirt:'#fff9ef',edge:'#ead4a3',stripe:false}}
];
export const sarafanDefaults={length:100,front:35.5,back:36,fore:23,rear:43,strap:50,band:3,trim:6,...sarafanPresets[0].params};
const {sin,cos,PI}=Math;
export function sarafanRecipe(input={}){
  const p={...sarafanDefaults,sleeve:56,sleeveWidth:44,skirtLength:57,cuff:4,
    fold:65,...capDefaults,gap:6,swing:62,
    wrap:input.wrap!==false,collision:input.collision!==false,outerShirt:input.outerShirt===true,
    cap:input.cap===true,capOnly:input.capOnly===true,noShirt:input.noShirt===true,
    museum:input.museum===true,shirtOnly:input.shirtOnly===true};
  if(p.museum){
    for(const k of ['fore','rear','strap','band'])delete p[k];
    Object.assign(p,sarafanPresets[2].params,{cap:typeof input.cap==='boolean'?input.cap:!p.shirtOnly});
  }
  if(p.capOnly)p.cap=true;
  if(p.shirtOnly)p.noShirt=false;
  for(const [key,,min,max,step] of [...(p.museum?museumSpecs:sarafanSpecs),...shirtSpecs,...capSpecs,...embroiderySpecs,...motionSpecs,pleatSpec]){
    const n=Number(input[key]);
    if(Number.isFinite(n))p[key]=T.MathUtils.clamp(Math.round(n/step)*step,min,max);
  }
  for(const key of ['color','trimColor','shirt','edge','gold','velvet','ribbon','braid'])if(/^#[0-9a-f]{6}$/i.test(input[key]))p[key]=input[key];
  p.stripe=!p.museum&&input.stripe===true;
  const rubakha={unit:'cm',source:'Гусева, рис. 40',estimated:true,panels:[
    ['chest','前上身',38,28,1],['spine','后上身',38,32,1],['sleeve','袖',p.sleeveWidth,p.sleeve,2],
    ['gusset','腋片',11,11,2],['skirt','下身',37,p.skirtLength,4],['neck','领条',80,7,1],['cuff','袖口',p.sleeveWidth,p.cuff,2]
  ].map(([key,label,width,length,count])=>({key,label,width,length,count}))};
  const top=p.front*2+p.back;
  return {schema:'ww-node-recipe-v1',id:'sarafan',group:'garment-patterns',label:'萨拉凡',model:'sarafan',
    image:'/assets/node-styles/sarafan.webp',record_id:'WW-LOC-03954',parameters:p,
    rubakha,
    pattern:p.museum?{
      unit:'cm',allowance:0,top,hem:top+12*p.sweep,
      source:{'Гр.Б-1611':[110,270],'В-740':[87,110],...(p.cap?{'В-2990':[7,19]}:{})},
      estimated:['front','back','shoulder','sweep','trim','buttons','sleeve'],
      panels:[{key:'front',count:2,width:p.front,length:p.length},{key:'back',count:1,width:p.back,length:p.length},
        {key:'wedge',count:12,radius:p.length-18,arc:p.sweep}]
    }:{unit:'cm',allowance:0,top,hem:top+2*(p.fore+p.rear),
      source:{front:35.5,back:36,length:100},estimated:['fore','rear','strap','band','trim'],
      panels:['front','back','fore','rear','strap'].map(key=>({key,count:key==='back'?1:2,
        ...(['fore','rear'].includes(key)?{radius:p.length,arc:p[key]}:
          key==='strap'?{width:p.band,length:p.strap}:{width:p[key],length:p.length})}))}};
}

export function sarafanDrawing(input={},active=''){
  const {parameters:p,pattern,rubakha}=sarafanRecipe(input);
  if(p.shirtOnly)return shirtDrawing(rubakha.panels,active);
  if(p.museum)return museumDrawing(p,pattern,active);
  let x=4;
  const shapes=pattern.panels.map(({key,count,width,length,radius:r,arc})=>{
    const w=arc?r*sin(arc/r):width,h=arc?r:length;
    const d=arc?'M0 0V'+r+' A'+r+' '+r+' 0 0 0 '+w+' '+r*cos(arc/r)+'Z':'M0 0h'+w+'v'+h+'H0Z';
    const label={front:'前幅',back:'后幅',fore:'前楔',rear:'后楔',strap:'肩带'}[key];
    const part='<g transform="translate('+x+' 12)" data-panel="'+key+'"><title>'+label+'</title>'+
      '<path d="'+d+'" stroke="#254754" stroke-width=".22" fill="'+(key===active?'#f3ca85':'#dce9ec')+'"/>'+
      (key==='front'?'<path d="M0 0h'+p.trim/2+'v'+h+'H0Z" fill="'+p.trimColor+'"/>':'')+
      '<text y="-4">'+label+' × '+count+'</text><text y="'+(p.length+7)+'">'+
      (arc?'弧 '+arc:width+' × '+length)+'</text></g>';
    x+=Math.max(w,23)+6;
    return part;
  }).join('');
  const h=p.length+32;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+x+'cm" height="'+h+'cm" viewBox="0 0 '+x+' '+h+'" font-family="sans-serif" font-size="3.5" fill="#254754">'+shapes+
    '<text x="4" y="'+(h-3)+'">cm　净样 · 成对镜裁　楔边 '+p.length+'　上口 '+pattern.top+'　下摆 '+pattern.hem+'</text></svg>';
}

// The pattern is in centimetres. Fit its changing panel shares to the avatar's elliptical sections.
export function buildSarafan(input={},active=''){
  const {parameters:p,pattern}=sarafanRecipe(input);
  const group=new T.Group();
  group.name='Sarafan';
  function surface(name,color,cols,rows,point){
    const coords=[],indices=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      coords.push(...point(i/cols,j/rows));
      if(i&&j){
        const n=j*(cols+1)+i,a=n-cols-2;
        indices.push(a,n,a+1,a,n-1,n);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setIndex(indices);g.computeVertexNormals();
    // The portrait viewer is unlit. Bake the same soft fabric shading into the exported mesh.
    const normals=g.attributes.normal,shade=[];
    for(let i=0;i<normals.count;i++){
      const k=.64+.34*Math.abs(normals.getZ(i))-.19*normals.getX(i)*Math.sign(normals.getZ(i));
      shade.push(k,k,k);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(shade,3));
    const material=new T.MeshBasicMaterial({color,vertexColors:true,side:T.DoubleSide});
    const mesh=new T.Mesh(g,material);
    mesh.name=name;group.add(mesh);
    return mesh;
  }
  if(p.cap)group.add(buildPovoynik(p.velvet,p));
  if(p.capOnly)return group.children[0];
  if(!p.noShirt)makeRubakha(surface,p,active);
  if(p.shirtOnly)return dressMotion(group,p);
  if(p.museum){
    makeBrocade(surface,p,pattern,active);
    return dressMotion(group,p);
  }
  const top=1.708-(p.strap-50)*.004,drop=p.length*.0137;
  function cross(t){return pattern.top+2*t*(p.fore+p.rear)}
  function position(a,t,offset=0){
    const fullness=(cross(t)-107)*.00118;
    const drape=p.fold*.00032*t*(1-cos(12*a+.6*sin(5*a)+t)+.38*sin(19*a));
    const radius=Math.max(.206+.047*Math.min(1,t*4)+fullness,.21+.108*Math.min(1,t*2.15))+drape+offset;
    return [sin(a)*radius,top-drop*t,.01+cos(a)*(Math.max(.173+fullness*.78+.043*Math.min(1,t*4),.171+.07*Math.min(1,t*2.3))+drape+offset)];
  }
  const tint=key=>key===active?'#f3ca85':p.color;
  for(const sign of [-1,1]){
    for(const [key,start,end] of [
      ['front',()=>0,()=>p.front],['fore',()=>p.front,t=>p.front+t*p.fore],
      ['rear',t=>p.front+t*p.fore,t=>p.front+t*(p.fore+p.rear)],
      ['back',t=>p.front+t*(p.fore+p.rear),t=>cross(t)/2]
    ]){
      surface(key,tint(key),30,42,(u,t)=>position(sign*2*PI*T.MathUtils.lerp(start(t),end(t),u)/cross(t),t));
    }
    // Both ends follow the same elliptical boundary as the skirt, even after resizing.
    const span=p.band*.012,front=.58*107/pattern.top,back=PI-Math.max(.16,span/.40);
    const paths=Array.from({length:13},(_,i)=>{
      const d=span*(i/12-.5),angle=d/(Math.max(.21,.206+(pattern.top-107)*.00118));
      const start=position(sign*(front+angle),0),end=position(sign*(back-angle),0);
      return new T.CatmullRomCurve3([start,[sign*(.108+d),1.817,.146],
        [sign*(.114+d),1.913,.078],[sign*(.114+d),1.942,0],[sign*(.103+d),1.91,-.078],
        [sign*(.078+d),1.817,-.146],end].map(v=>new T.Vector3(...v)));
    });
    surface('strap',tint('strap'),12,44,(u,t)=>paths[Math.round(u*12)].getPoint(t).toArray());
  }
  function strip(name,color,center,width,level){
    surface(name,color,8,44,(u,t)=>position(center+(u-.5)*2*PI*width/cross(t),t,level));
  }
  if(p.stripe)for(let i=1;i<24;i++){
    strip('Warp',i%2?p.trimColor:p.edge,i*PI/12,i%2?1.65:.58,.002);
  }
  strip('Placket',p.trimColor,0,p.trim,.004);
  strip('Braid',p.edge,0,.68,.006);
  for(const [from,to,color] of [[0,1.4,p.trimColor],[p.length-2.3,p.length,p.edge]]){
    surface('Facing',color,240,2,(u,t)=>position(2*PI*u,T.MathUtils.lerp(from,to,t)/p.length,.007));
  }
  return dressMotion(group,p);
}
export function sarafanGLB(input){
  const {parameters}=sarafanRecipe(input);
  return wearableGLB(buildSarafan(parameters),parameters.capOnly?'povoynik':parameters.shirtOnly?'rubakha':'sarafan',parameters);
}

export function costumeRecipe(id,input={}){
  const data=sarafanRecipe(input),meta=costume[id];
  const {label,group,ru,number,source,size,period,tags,materials}=meta;
  const recipe={schema:data.schema,id,label,group,model:id,image:'/assets/node-styles/'+id+'.webp',
    parameters:data.parameters,metadata:{ru,number,source,size,period,tags,materials,region:'world-643'}};
  if(id!=='sarafan')recipe.record_id=id==='povoynik'?'WW-GRM-V-2990':'WW-FIT-RUBAKHA';
  if(id==='rubakha')recipe.pattern=data.rubakha;
  if(id==='sarafan')Object.assign(recipe,{pattern:data.pattern,rubakha:data.rubakha});
  return recipe;
}
