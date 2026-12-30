// Display dimensions inferred from the photograph. Not measurements of a surviving hat.
export const furFields=[
  ['furSize','头围',44,64,.5,51,'cm'],['furOval','长宽比',.9,1.32,.01,1.12,''],
  ['furHeight','冠高',9,27,.1,13.7,'cm'],['furFlare','顶口宽度比',.72,1.35,.01,1.12,''],
  ['furShoulder','顶缘圆角',.5,5,.1,3.7,'cm'],['furDome','顶面鼓瘪',-2,4,.1,1.2,'cm'],
  ['furArch','前额弧高',0,3.8,.1,2.8,'cm'],['furPeak','尖顶增高',2,15,.5,8,'cm'],
  ['furFold','折伏程度',0,1,.01,.78,''],['furCuff','外翻高度',0,8,.1,0,'cm'],
  ['furDepth','下压深度',-1,2,.1,0,'cm'],['furTilt','向右倾斜',-22,22,1,15,'°'],
  ['furLength','毛长',3,36,.5,7,'mm'],['furDensity','密度',.35,1.6,.05,1,'×'],
  ['furGauge','粗细',.4,2,.05,1,'×'],['furCurl','卷曲',0,1,.01,.62,''],
  ['furLock','成束',0,1,.01,.66,''],['furFlow','毛流方向',-180,180,1,28,'°'],
  ['furLoft','蓬松度',.15,1,.01,.74,''],['furSheen','光泽',0,1,.01,.24,'']
];
export const furColors=[['furRoot','毛根','#c9b9a7'],['furTip','毛尖','#fffaf0'],['furLining','内里','#a3907d']];
export const furCrowns=[['round','圆肩平顶'],['point','尖顶'],['fold','折顶']];
export const furPiles=[
  ['短密绒',{furLength:5,furDensity:1.25,furCurl:.14,furGauge:.8,furLock:.22,furLoft:.63,furSheen:.18}],
  ['细卷毛',{furLength:7,furDensity:1,furCurl:.62,furGauge:1,furLock:.66,furLoft:.74,furSheen:.24}],
  ['长蓬毛',{furLength:28,furDensity:.85,furCurl:.24,furGauge:.95,furLock:.46,furLoft:.78,furSheen:.37}]
];
export const furDefaults=Object.fromEntries([['furCrown','round'],...furFields.map(([k,,,,,v])=>[k,v]),...furColors.map(([k,,v])=>[k,v])]);
export function furParameters(input={}){
  const p={...furDefaults};
  for(const [k,,lo,hi] of furFields)if(input[k]!=null&&input[k]!==''&&Number.isFinite(+input[k]))p[k]=Math.min(hi,Math.max(lo,+input[k]));
  for(const [k] of furColors)if(/^#[0-9a-f]{6}$/i.test(input[k]))p[k]=input[k];
  if(furCrowns.some(([v])=>v===input.furCrown))p.furCrown=input.furCrown;
  return p;
}
