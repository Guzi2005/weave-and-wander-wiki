import {glassParams} from './lighting.js';
import {SEED_SECOND,seedParams} from './seeds.js';

export const layer=(type,color='#eddfbd',scale=4,amount=.7)=>({type,color,scale,amount,enabled:true});
const base={
  stone:[.32,0,.08,0],glass:[.12,0,.75,0],amber:[.22,0,.48,0],metal:[.24,.94,0,0],
  ceramic:[.23,0,.03,0],earthenware:[.89,0,0,0],wood:[.62,0,0,0],pearl:[.32,.08,.09,.86],
  lacquer:[.16,.09,0,0],plastic:[.3,0,.05,0],resin:[.31,0,.46,.04],
};
export function materialNodes(bead){
  if(bead.finish)return bead.finish;
  let [roughness,metal,transmit,nacre]=base[bead.material],gem=glassParams(bead,bead.material);
  const layers=[];
  if(bead.transmit!==undefined||bead.clarity!==undefined)transmit=gem.transmit;
  if(bead.gloss!==undefined)roughness=Math.max(.04,1-gem.gloss);
  if(gem.frost)roughness=Math.min(1,roughness+.75*gem.frost);
  if(gem.speckle)layers.push(layer('pore','#281f16',8,gem.speckle));
  if(gem.marrow)layers.push(layer('cloud','#ffefd3',3,gem.marrow*.66));
  if(gem.sparkle)layers.push(layer('fleck','#fff1ba',8,gem.sparkle));
  if(bead.material==='earthenware')layers.push(layer('pore','#522e22',14,.48));
  if(bead.material==='wood'&&bead.shape!=='seed')layers.push(layer('grain','#40190b',7,.55));
  if(bead.shape==='seed')roughness=Math.max(.04,1-seedParams(bead).gloss);
  return {layers,surface:{roughness,metal,transmit,nacre,glow:0}};
}
export function newSeed(){return crypto.getRandomValues(new Uint32Array(1))[0];}
export const canVary=bead=>bead.shape==='round'||bead.shape==='oval';
export function setRandomForm(bead,enabled){
  const next={...bead};
  if(!canVary(bead))return next;
  if(enabled){
    if(!bead.randomForm)Object.assign(next,{randomForm:true,seed:newSeed(),variation:.52});
  }else if(bead.randomForm){
    delete next.randomForm;delete next.seed;delete next.variation;delete next.locked;
  }
  return next;
}
// Low order lobes in the local bead frame. Keep the drill axis and both
// contact points fixed, including when the material is rolled on the cord.
export function formWarp(bead){
  const v=bead.variation??.52;
  const s=bead.seed>>>0;
  const a=(Math.imul(s,0x9e3779b1)>>>0)*Math.PI/2147483648;
  const b=(Math.imul(s^0xa93f,0x85ebca6b)>>>0)*Math.PI/2147483648;
  const c=Math.cos(a),d=Math.sin(a),e=Math.cos(b),f=Math.sin(b);
  return (x,y,z)=>{
    const along=1-x*x,local=c*y+d*z,across=c*z-d*y;
    const r=1+v*(.145*x*e+.085*(local*local-across*across)+.07*local*across*f+.05*Math.sin(4*x+b)*along);
    return [y*r+.1*v*along*(d+x*f),z*r+.1*v*along*(c+x*e)];
  };
}
export function instantiate(bead){
  return (['baroque','seed'].includes(bead.shape)||bead.randomForm)&&!bead.locked?{...bead,seed:newSeed()}:{...bead};
}
// Smooth low-frequency lobes vary independently along the growth axis and
// around the equator. The end points stay fixed at the strand spacing.
export function pearlPoint(bead,x,y,z){
  const a=(bead.seed??37)*.000173,b=(bead.seed??37)*.00381,v=bead.variation??.68;
  const r=1+v*(.16*Math.sin(4*x+1.3*y+a)+.1*Math.cos(5*y+3*z+b)+.055*Math.sin(7*z+3*x+b+a)+.14*x*Math.cos(a));
  return [x,y*r+v*.12*Math.sin(4*x+b)*(1-x*x),z*r*.89];
}
const cloud=layer('cloud','#e5e3bf',3,.34);
const examples=[
  ['turquoise','铁线绿松石','stone','#35a79d',[cloud,layer('vein','#443328',2.4,.86)],{roughness:.42}],
  ['lapis','金星青金石','stone','#193b82',[layer('cloud','#90a7de',4,.32),layer('fleck','#f9ca61',6,.95)]],
  ['agate','缠丝玛瑙','stone','#8e3824',[layer('bands','#ffe6bc',6,.91)],{transmit:.27}],
  ['eye','镶蚀眼纹','stone','#432522',[layer('eye','#f3ddb3',3,1),layer('stripe','#ebd5ab',2,.94)],{roughness:.51},'oval'],
  ['coral','红珊瑚','stone','#c43824',[layer('cloud','#ffa377',4,.28),layer('pore','#8b2720',8,.16)]],
  ['malachite','孔雀石','stone','#094d40',[layer('malachite','#73d29a',7,.93)]],
  ['jade','青白玉','stone','#91b59b',[layer('cloud','#fcf8de',3,.78)],{roughness:.39,transmit:.35}],
  ['tiger','虎眼石','stone','#532409',[layer('fiber','#ffc653',7,.95)]],
  ['silver','錾花旧银','metal','#aeb4b4',[layer('eye','#34353c',5,.88),layer('stripe','#504f51',2,.75)],{roughness:.36},'tube'],
  ['brass','鎏金隔片','metal','#d99d44',[],{roughness:.21},'disc'],
  ['amber','金绞蜜','amber','#cc6611',[layer('cloud','#ffdc80',4,.69)],{transmit:.56}],
  ['pearl','巴洛克珍珠','pearl','#eee1d7',[],{nacre:.89},'baroque'],
  ['porcelain','青花瓷','ceramic','#efeade',[layer('bands','#184787',3,.93)]],
  ['clay','粗砂陶','earthenware','#b5603d',[layer('pore','#462016',10,.78),layer('pore','#ffdab5',6,.38)]],
  ['wood','棕榈木','wood','#aa6740',[layer('grain','#401604',6,.78)],{},'tube'],
  ['glass','湖蓝琉璃','glass','#3298b0',[layer('cloud','#8befe0',3,.31)],{transmit:.84}],
  ['frost','雾粉玻璃','glass','#f0a5bd',[],{roughness:.82,transmit:.5}],
  ['resin','渐变树脂','plastic','#dd6299',[layer('gradient','#ffd75e',2,1)],{roughness:.19}],
  ['gold','洒金漆','lacquer','#681d16',[layer('fleck','#ffd063',5,.94)]],
  ['crystal','白水晶','glass','#d8edf1',[],{roughness:.065,transmit:1.46},'brilliant'],
  ['tourmaline','西瓜碧玺','glass','#278c79',[layer('gradient','#f05280',3.8,1)],{roughness:.1,transmit:.94},'emerald'],
  ['amethyst','紫水晶','stone','#61308c',[layer('cloud','#ba8abe',2,.46)],{roughness:.14,transmit:.79},'pearCut'],
  ['moonstone','月光石','stone','#799cce',[layer('cloud','#e8f1fa',2.5,.86),layer('fiber','#adeaff',3,.62)],{nacre:.93,roughness:.28,transmit:.56}],
  ['rose','粉晶','stone','#e490ad',[layer('cloud','#ffdfdf',3.3,.78),layer('vein','#ffe2dc',1.6,.22)],{roughness:.24,transmit:.69}],
  ['goldstone','蓝金砂','glass','#15367e',[layer('fleck','#efca73',11,1),layer('fleck','#fff2c2',18,.72)],{roughness:.19,transmit:.29}],
  ['bubble','虹彩玻璃','glass','#edaed6',[layer('gradient','#68dcf3',2.8,.92),layer('bubbles','#fff8e5',3.7,.95)],{roughness:.09,transmit:1.28,nacre:.9}],
  ['rutile','金发晶','glass','#d89442',[layer('cloud','#fff0b9',2.7,.44),layer('rutile','#ffdb72',5.2,1)],{roughness:.17,transmit:.85}],
  ['blue-agate','蓝纹玛瑙','stone','#83add6',[layer('bands','#f4eff5',7,.91),layer('bands','#edf4ff',15,.58)],{roughness:.26,transmit:.27}],
  ['glow','夜光料','plastic','#a2dfc1',[],{glow:.76}],
];
export const STUDIO_PRESETS=examples.map(([id,name,material,color,layers,params,shape='round'])=>{
  const bead={shape,material,color,size:10};
  if(shape==='baroque')Object.assign(bead,{seed:18421,variation:.72});
  return {id:'studio-'+id,name,kind:'preset',bead:{...bead,finish:{layers,surface:{...materialNodes(bead).surface,...params}}}};
});
export const SEED_PRESETS=[
  ['seed-brown','深褐种子','#3d2618',10,{seedShape:.55,hilum:.30,boundary:0,gloss:.46,second:SEED_SECOND,seed:18421,variation:.12}],
  ['seed-red','红黑双色种子','#b1231c',8,{form:{id:'base-seed',length:.5,depth:1,taper:0},seedShape:.20,hilum:.50,boundary:.34,gloss:.78,second:SEED_SECOND,seed:18422,variation:.08}],
].map(([id,name,color,size,extra])=>{
  const bead={shape:'seed',material:'wood',color,size,...extra};
  return {id:'studio-'+id,name,kind:'preset',bead:{...bead,finish:{layers:[],surface:materialNodes(bead).surface}}};
});
