export const parts={body:'衣身',sleeve:'袖片',gusset:'腋下插片',band:'袖口'};
export const presets={
  long:['乌克兰长衬衫',{height:164,chest:68,hem:84,width:93,length:58,join:56,insert:13,cuff:47,slit:6,vent:0,closed:true,square:false,open:false,color:'#fff9eb'}],
  short:['短罩衫',{height:51,chest:92,hem:98,width:105,length:52,join:52,insert:10,cuff:50,slit:7,vent:28,closed:true,square:true,open:false,color:'#bcd6d7'}],
  coat:['对襟外衣',{height:111,chest:85,hem:106,width:77,length:49,join:62,insert:14,cuff:55,slit:8,vent:35,closed:false,square:true,open:true,color:'#829bb7'}]
};
export const specs={
 body:{height:['衣长',49,172],chest:['身片宽',64,98],hem:['下摆宽',68,114],vent:['侧缝开衩 %',0,75],slit:['开襟深度（档）',2,10]},
 sleeve:{length:['袖长',26,58],width:['袖片宽',70,116],join:['接袖总长',46,64]},
 gusset:{insert:['插片边长',7,16]},
 band:{cuff:['袖口围',47,68]}
};
export const schema='ww-flat-cut-1';
export function draft(key='long'){
  return {schema,key,...presets[key][1],cross:[]};
}
export function parseDraft(obj){
  if(obj?.schema!==schema||!Object.hasOwn(presets,obj.key))throw Error('请选择平裁编辑器导出的 JSON');
  const p=draft(obj.key);
  for(const [key,[,lo,hi]] of Object.entries(Object.assign({},...Object.values(specs)))){
    if(!Number.isInteger(obj[key])||obj[key]<lo||obj[key]>hi)throw Error('裁片尺寸超出范围');
    p[key]=obj[key];
  }
  for(const key of ['open','square','closed']){
    if(typeof obj[key]!=='boolean')throw Error('缝合设置无效');
    p[key]=obj[key];
  }
  if(typeof obj.color!=='string'||!/^#[a-f\d]{6}$/i.test(obj.color)||!Array.isArray(obj.cross)
     ||obj.cross.some(id=>typeof id!=='string'||!Object.hasOwn(parts,id)))throw Error('布料设置无效');
  p.color=obj.color;p.cross=[...new Set(obj.cross)];
  return p;
}
export const ratio=(a,b)=>(a/b).toFixed(2)+' ∶ 1';
