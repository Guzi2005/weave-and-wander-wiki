import * as T from '../vendor/three/build/three.module.js';
import {armSectionAt,wearableGLB} from './garment-patterns-model.js';

export const sarafanSpecs=[
  ['length','裙长',75,110,1],['front','单前幅',30,44,.5],['back','后幅',30,52,.5],
  ['fore','前楔底弧',10,42,1],['rear','后楔底弧',20,68,1],
  ['strap','肩带长',40,60,1],['band','肩带宽',2,6,.5],['trim','襟宽',2,10,.5]
];
export const sarafanPresets=[
  {id:'indigo',label:'蓝地红襟',params:{color:'#14275d',trimColor:'#a75b52',shirt:'#fcf4e6',edge:'#edc098',stripe:false}},
  {id:'kirillov',label:'基里洛夫',params:{color:'#793073',trimColor:'#d99467',shirt:'#e8364d',edge:'#718446',stripe:true}},
  {id:'brocade',label:'红地金缘',params:{color:'#a42632',trimColor:'#d4a44f',shirt:'#fff5da',edge:'#f1dc91',stripe:false}}
];
export const sarafanDefaults={length:100,front:35.5,back:36,fore:23,rear:43,strap:50,band:3,trim:6,...sarafanPresets[0].params};
const {sin,cos,PI}=Math;
export function sarafanRecipe(input={}){
  const p={...sarafanDefaults};
  for(const [key,,min,max,step] of sarafanSpecs){
    const n=Number(input[key]);
    if(Number.isFinite(n))p[key]=T.MathUtils.clamp(Math.round(n/step)*step,min,max);
  }
  for(const key of ['color','trimColor','shirt','edge'])if(/^#[0-9a-f]{6}$/i.test(input[key]))p[key]=input[key];
  p.stripe=input.stripe===true;
  const top=p.front*2+p.back;
  return {schema:'ww-node-recipe-v1',id:'sarafan',group:'garment-patterns',label:'萨拉凡',model:'sarafan',
    image:'/assets/node-styles/sarafan.webp',record_id:'WW-LOC-03954',parameters:p,
    pattern:{unit:'cm',allowance:0,top,hem:top+2*(p.fore+p.rear),
      source:{front:35.5,back:36,length:100},estimated:['fore','rear','strap','band','trim'],
      panels:['front','back','fore','rear','strap'].map(key=>({key,count:key==='back'?1:2,
        ...(['fore','rear'].includes(key)?{radius:p.length,arc:p[key]}:
          key==='strap'?{width:p.band,length:p.strap}:{width:p[key],length:p.length})}))}};
}

export function sarafanDrawing(input={},active=''){
  const {parameters:p,pattern}=sarafanRecipe(input);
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
      const k=.83+.16*Math.abs(normals.getZ(i))-.09*normals.getX(i)*Math.sign(normals.getZ(i));
      shade.push(k,k,k);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(shade,3));
    const material=new T.MeshBasicMaterial({color,vertexColors:true,side:T.DoubleSide});
    const mesh=new T.Mesh(g,material);
    mesh.name=name;group.add(mesh);
    return mesh;
  }
  function rings(name,color,profile){
    surface(name,color,48,profile.length-1,(u,t)=>{
      const [y,x,z,w,d]=profile[Math.round(t*(profile.length-1))];
      return [x+w*sin(2*PI*u),y,z+d*cos(2*PI*u)];
    });
  }
  rings('Rubakha',p.shirt,[[1.938,0,0,.094,.094],[1.907,0,0,.131,.101],[1.843,0,0,.174,.136],[1.797,0,0,.19,.145],
    [1.70,0,0,.199,.148],[1.55,0,0,.188,.139],[1.44,0,0,.18,.125]]);
  for(const sign of [-1,1]){
    const sleeve=[[1.894,sign*.119,0,.011,.025],[1.858,sign*.134,0,.042,.065]];
    for(const y of [1.82,1.78,1.76,1.71,1.64,1.56,1.46,1.38,1.32,1.29,1.26,1.21]){
      const [,x,z,w,d]=armSectionAt(y),ease=y<1.3?.009:.026;
      sleeve.push([y,sign*x,z,w+ease,d+ease]);
    }
    rings('SarafanSleeve',p.shirt,sleeve);
    rings('SarafanCuff',p.trimColor,sleeve.slice(-2).map(([y,x,z,w,d])=>[y,x,z,w+.002,d+.002]));
  }
  const top=1.708-(p.strap-50)*.004,drop=p.length*.0137;
  function cross(t){return pattern.top+2*t*(p.fore+p.rear)}
  function position(a,t,offset=0){
    const fullness=(cross(t)-107)*.00118;
    const drape=.012*t*(1-cos(12*a))+.004*t*sin(21*a);
    const radius=.206+.047*Math.min(1,t*4)+fullness+drape+offset;
    return [sin(a)*radius,top-drop*t,.01+cos(a)*(.158+fullness*.78+.043*Math.min(1,t*4)+drape+offset)];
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
    const [bx,,bz]=position(.58*sign*107/pattern.top,0);
    const route=new T.CatmullRomCurve3([[bx,top-.015,bz+.004],[sign*.104,1.821,.131],
      [sign*.105,1.91,.065],[sign*.107,1.931,0],[sign*.099,1.905,-.069],
      [sign*.068,1.826,-.135],[sign*.024,top-.012,-.153]].map(v=>new T.Vector3(...v)));
    surface('strap',active==='strap'?'#f3ca85':p.color,4,38,(u,t)=>{
      const q=route.getPointAt(t);return [q.x+(u-.5)*p.band*.012,q.y,q.z];
    });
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
  return group;
}
export function sarafanGLB(input){
  const {parameters}=sarafanRecipe(input);
  return wearableGLB(buildSarafan(parameters),'sarafan',parameters);
}
