// Ukrainian gathered skirt with a waistband, two rectangular body panels,
// two side seams and horizontal tucks framing applied ribbon trim.
// Proportions follow wearing photographs, not measured garments.
export const uaPreset='ua-tucked-skirt';
export const seamAllowance=1;
export const uaSkirtSize={finishedWidth:82,finishedLength:76};
export const uaWaistSize={finishedLength:68,finishedHeight:6};
export const uaCutInfo={
  key:uaPreset,
  label:'乌克兰 · 横折抽褶裙',
  name:'乌克兰横折抽褶裙',
  group:'乌克兰',
  variety:'绿裙 · 单道酒红带 / 黑裙 · 双道红带',
  note:'两片矩形裙身，两侧缝，裙腰抽褶接腰头，含缝份与横向缝褶。按图比例估算，非实测。'
};
// WW-UKR-001-C02. Measurements are normalised to the archived model.
export const warp=['#07313b','#302e40','#07313b','#998451'],repeats=28;
export const warpWidths=[3,2,3,2];
// Four straight widths, broad front gathers and finer back gathers.
// Kyiv, Актуальні проблеми сучасного дизайну (2023), vol. 1 p.239.
// Width is estimated for this reconstruction, not an object measurement.
export const stripeWidth=68;
const creases=[.655,.678,.701,.787,.810,.833];
export const stripeLength=1.109,returnDepth=.005;
export function stripeRows(){
 const rows=[];
 const station=v=>rows.push([v,0,1]);
 let i=0;
 for(const t of creases){
  while(i/64<t-.009)station(i++/64);
  // Material order: rise over the lip, turn under, return to the stitch.
  rows.push([t-.008,0,1],[t-.004,.001,1.05],[t,.005,1.12],
   [t+.001,.003,.96],[t+.001-returnDepth/stripeLength,.001,.8],
   [t+.001-returnDepth/stripeLength,-.001,.76],[t+.003,-.002,.79],[t+.008,0,1]);
  while(i/64<=t+.009)i++;
 }
 while(i<=64)station(i++/64);
 return rows;
}
export const uaCutColors={
  stripe:{cloth:warp[0]},
  green:{cloth:'#296257',ribbon:'#98133e'},
  black:{cloth:'#262329',ribbon:'#d01632'}
};
export const uaCutVariants={
  stripe:{key:'stripe',label:'条纹罩裙 · 黄紫绿',fabric:'墨绿、灰紫、墨绿、暗金 · 28 组',ribbons:[],tucks:creases.map(t=>t*76)},
  green:{
    key:'green',
    label:'绿裙 · 酒红饰带',
    fabric:'绿色裙身 · 单道酒红饰带',
    ribbons:[{name:'酒红饰带',offset:53,height:1.7,color:uaCutColors.green.ribbon}],
    tucks:[48,50.5,55.5,58]
  },
  black:{
    key:'black',label:'黑裙 · 双道红饰带',fabric:'黑色裙身 · 双道红饰带',
    ribbons:[{name:'上红饰带',offset:51.7,height:1.2,color:uaCutColors.black.ribbon},
      {name:'下红饰带',offset:54.3,height:1.2,color:uaCutColors.black.ribbon}],
    tucks:[47,49.5,56.5,59]
  }
};
export const uaTuckHeight=2;
export function tuckPlan(key,params={}){
 if(key==='stripe'){
  const length=76,allowance=2*returnDepth*length/stripeLength;
  const marks=creases.map((v,i)=>({y:1+v*length+i*allowance,h:allowance}));
  return {marks,length,allowance,height:length+2+marks.length*allowance};
 }
 if(!['green','black'].includes(key))key='green';
 const black=key==='black',length=76*(params.uaLength??1),scale=76/1.09;
 const depth=(params.uaDepth??1/scale)*scale,allowance=2*depth;
 const axis=(params.uaLevel??.7)*length,marks=[],tucks=[];
 for(const side of [-1,1]){
  const count=Math.max(0,Math.min(3,(side<0?params.uaAbove:params.uaBelow)??2));
  for(let i=0;i<count;i++){
   const y=axis+side*((black?.049:.036)+(side<0?count-1-i:i)*(params.uaGap??.034))*scale;
   marks.push({y:y+1+tucks.length*allowance,h:allowance});
   tucks.push(y);
  }
  if(side<0)for(const offset of black?[-.019,.019]:[0]){
   const h=(black?.017:.024)*scale;
   marks.push({y:1+axis+offset*scale+tucks.length*allowance-h/2,h,color:uaCutColors[key].ribbon});
  }
 }
 return {marks,length,allowance,height:length+2+tucks.length*allowance};
}
export function cutParams(source){
 const keys=['uaLength','uaFull','uaGather','uaLevel','uaAbove','uaBelow','uaDepth','uaGap'];
 if(!source?.cut)return {};
 const values=source.cut.split(',').map(Number);
 return Object.fromEntries(keys.map((k,i)=>[k,values[i]]).filter(([,v])=>Number.isFinite(v)));
}
export function skirtMarks(key,h,params){
 const plan=tuckPlan(key,params),scale=h/plan.height;
 return plan.marks.map(m=>({...m,y:m.y*scale,h:m.h*scale}));
}
// The skirt starts below the shoulders on the doll and keeps its waist seam
// close to the natural waist after grading onto the adult forms.
const waistDrop=52;

export function uaPresetVariant(preset){
  if(preset===uaPreset+'-stripe')return 'stripe';
  if(preset===uaPreset||preset===uaPreset+'-green')return 'green';
  if(preset===uaPreset+'-black')return 'black';
  return null;
}
export function uaColorway(value='green'){
  if(value&&typeof value==='object')value=value.variant??value.colorway??'green';
  const key=String(value||'green').toLowerCase();
  if(key==='stripe'||key===uaPreset+'-stripe')return 'stripe';
  if(key==='black'||key==='red'||key===uaPreset+'-black')return 'black';
  return 'green';
}
export function uaTuckedSkirtRecipe(value='green'){
  const key=uaColorway(value),variant=uaCutVariants[key];
  const pieces=[],seams=[];
  const gap=10,rowLimit=200;
  let cursorX=0,cursorY=0,rowHeight=0;
  const add=(name,points,place,px,py,color)=>{
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const minX=Math.min(...xs),minY=Math.min(...ys);
    const w=Math.max(...xs)-minX,h=Math.max(...ys)-minY;
    if(cursorX&&cursorX+w>rowLimit){cursorX=0;cursorY+=rowHeight+gap;rowHeight=0}
    const shifted=points.map(([x,y])=>[x-minX+cursorX,y-minY+cursorY]);
    cursorX+=w+gap;rowHeight=Math.max(rowHeight,h);
    return pieces.push({name,points:shifted,place,x:px,y:py,color})-1;
  };
  const join=(a,ae,b,be,flip=false)=>seams.push({a:[a,ae],b:[b,be],flip});
  const rect=(w,h)=>[[0,0],[w,0],[w,h],[0,h]];
  const params=typeof value==='object'?value:{},plan=tuckPlan(key,params);
  const cutW=uaSkirtSize.finishedWidth*(params.uaFull??1)+2*seamAllowance;
  const cutH=plan.height;
  const waistCutW=uaWaistSize.finishedLength/2+2*seamAllowance;
  const waistCutH=uaWaistSize.finishedHeight+2*seamAllowance;
  const cloth=uaCutColors[key].cloth;
  const striped=key==='stripe',count=striped?4:2;
  const panel=rect(striped?stripeWidth*(params.uaFull??1)+2*seamAllowance:cutW,cutH);
  const names=striped?['左前','右前','左后','右后']:['前','后'];
  names.forEach((label,i)=>add(label+'裙片',panel,i<count/2?'front':'back',0,waistDrop,cloth));
  const band=rect(waistCutW,waistCutH);
  if(striped)band.splice(3,0,[waistCutW/2,waistCutH]);
  add('前腰头',band,'front',0,waistDrop-waistCutH,cloth);
  add('后腰头',band,'back',0,waistDrop-waistCutH,cloth);
  const half=count/2;
  for(let i=0;i<count;i++){
    join(i,0,count+Math.floor(i/half),1+half-i%half,true);
    if(i%half)join(i-1,1,i,3,true);
  }
  join(0,3,half,3);
  join(half-1,1,count-1,1);
  join(count,1,count+1,1);
  join(count,half+2,count+1,half+2);
  return {
    name:key==='stripe'?'黄紫绿条纹罩裙':uaCutInfo.name,
    source:{
      group:uaCutInfo.group,
      preset:uaPreset,
      variant:key,
      fabric:variant.fabric,
      trim:variant.ribbons.map(r=>r.name).join('、'),
      tucks:key==='stripe'?'两组各三道横折':`上 ${params.uaAbove??2} 折，下 ${params.uaBelow??2} 折，虚线对折、实线相缝，每折用布 ${+plan.allowance.toFixed(2)} cm`,
      seamAllowance:seamAllowance+' cm 缝份已计入裁片',
      ...(striped?{note:'四幅直布拼接，腰口抽褶，前疏后密。按照片推演，非实测。'}:params.uaLength?{cut:['uaLength','uaFull','uaGather','uaLevel','uaAbove','uaBelow','uaDepth','uaGap'].map(k=>params[k]).join(',')}:{note:uaCutInfo.note})
    },
    pieces,
    seams
  };
}
// Alias kept descriptive for callers that name recipes by editor preset.
export const uaCutRecipe=uaTuckedSkirtRecipe;
