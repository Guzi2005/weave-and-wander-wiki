// Dimensions are in centimetres before fitting to the stylised avatar.
export const clocheFields=[
  ['clocheHeight','帽冠高度',12,17,.1,14,'cm'],
  ['clocheBrim','帽檐宽度',1.5,5,.1,3.6,'cm'],
  ['clochePitch','帽檐下倾',15,70,1,49,'°'],
  ['clocheTurn','单侧翻檐',0,1,.01,.54,''],
  ['clocheBand','饰带宽度',1.2,4,.1,2.7,'cm'],
  ['clocheBow','折结大小',0,1.25,.05,1,''],
  ['clocheAngle','饰结方位',-100,100,1,53,'°']
];
export const clocheColors=[
  ['clocheFelt','帽身','#276363'],['clocheRibbon','饰带','#133038'],
  ['clocheEdge','滚边','#173f42'],['clocheInside','里衬','#c6a477'],
  ['clochePin','饰扣','#d7aa62']
];
export const clocheDefaults=Object.fromEntries([
  ...clocheFields.map(([key,,,,,value])=>[key,value]),
  ...clocheColors.map(([key,,value])=>[key,value])
]);
export const clocheLooks=[
  ['孔雀青',clocheDefaults],
  ['杏橙',{...clocheDefaults,clocheFelt:'#ce7442',clocheRibbon:'#9c4328',clocheEdge:'#ad552e',
    clocheInside:'#efd8b9',clochePin:'#efc689',clocheBrim:2.6,clocheTurn:.8,clocheAngle:22,clocheBand:2.3}],
  ['雾蓝',{...clocheDefaults,clocheFelt:'#8195ad',clocheRibbon:'#bc94a7',clocheEdge:'#4f637c',
    clocheInside:'#dfd3cb',clochePin:'#e0cdad',clocheBrim:4.7,clochePitch:34,clocheTurn:.1,clocheAngle:-46,clocheBand:3.5}],
  ['酒红',{...clocheDefaults,clocheFelt:'#852f43',clocheRibbon:'#401a2a',clocheEdge:'#5b1f33',
    clocheInside:'#cca997',clochePin:'#e5ba73',clochePitch:58,clocheTurn:.32,clocheBow:.85}]
];
export function clocheParameters(input={}){
  const p={...clocheDefaults};
  for(const [key,,lo,hi] of clocheFields){
    const value=input[key];
    if(value!=null&&value!==''&&Number.isFinite(+value))p[key]=Math.max(lo,Math.min(hi,+value));
  }
  for(const [key] of clocheColors)if(/^#[0-9a-f]{6}$/i.test(input[key]))p[key]=input[key];
  return p;
}
