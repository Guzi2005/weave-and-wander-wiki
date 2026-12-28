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
export const uaCutColors={
  green:{cloth:'#296257',ribbon:'#98133e'},
  black:{cloth:'#262329',ribbon:'#d01632'}
};
export const uaCutVariants={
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
  if(preset===uaPreset||preset===uaPreset+'-green')return 'green';
  if(preset===uaPreset+'-black')return 'black';
  return null;
}
export function uaColorway(value='green'){
  if(value&&typeof value==='object')value=value.variant??value.colorway??'green';
  const key=String(value||'green').toLowerCase();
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
  const front=add('前裙片',rect(cutW,cutH),'front',0,waistDrop,cloth);
  const back=add('后裙片',rect(cutW,cutH),'back',0,waistDrop,cloth);
  // Two waistband halves are joined at the sides and gathered to the skirt top.
  const frontWaist=add('前腰头',rect(waistCutW,waistCutH),'front',0,waistDrop-waistCutH,cloth);
  const backWaist=add('后腰头',rect(waistCutW,waistCutH),'back',0,waistDrop-waistCutH,cloth);
  join(front,1,back,1);
  join(front,3,back,3);
  // Skirt top edge (left to right) meets the reversed waistband lower edge.
  join(front,0,frontWaist,2,true);
  join(back,0,backWaist,2,true);
  join(frontWaist,1,backWaist,1);
  join(frontWaist,3,backWaist,3);
  return {
    name:uaCutInfo.name,
    source:{
      group:uaCutInfo.group,
      preset:uaPreset,
      variant:key,
      fabric:variant.fabric,
      trim:variant.ribbons.map(r=>r.name).join('、'),
      tucks:`上 ${params.uaAbove??2} 折，下 ${params.uaBelow??2} 折，虚线对折、实线相缝，每折用布 ${+plan.allowance.toFixed(2)} cm`,
      seamAllowance:seamAllowance+' cm 缝份已计入裁片',
      ...(params.uaLength?{cut:['uaLength','uaFull','uaGather','uaLevel','uaAbove','uaBelow','uaDepth','uaGap'].map(k=>params[k]).join(',')}:{note:uaCutInfo.note})
    },
    pieces,
    seams
  };
}
// Alias kept descriptive for callers that name recipes by editor preset.
export const uaCutRecipe=uaTuckedSkirtRecipe;
