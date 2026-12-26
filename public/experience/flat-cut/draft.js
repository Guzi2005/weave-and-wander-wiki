export const parts={body:'衣身',sleeve:'袖片',gusset:'腋下插片',band:'袖口'};
export const presets={
  long:['乌克兰长衬衫',{height:164,chest:68,hem:84,width:93,length:58,join:56,insert:13,cuff:47,slit:6,vent:0,closed:true,square:false,open:false,color:'#fff9eb'}],
  short:['短罩衫',{height:51,chest:92,hem:98,width:105,length:52,join:52,insert:10,cuff:50,slit:7,vent:28,closed:true,square:true,open:false,color:'#bcd6d7'}],
  coat:['对襟外衣',{height:111,chest:85,hem:106,width:77,length:49,join:62,insert:14,cuff:55,slit:8,vent:35,closed:false,square:true,open:true,color:'#829bb7'}]
};
export const specs={
 body:{height:['衣长',49,172],chest:['身片宽',42,98],hem:['下摆宽',46,114],vent:['侧缝开衩 %',0,75],slit:['开襟深度（档）',2,10]},
 sleeve:{length:['袖长',26,58],width:['袖片宽',32,116],join:['接袖总长',32,64]},
 gusset:{insert:['插片边长',7,16]},
 band:{cuff:['袖口围',18,68]}
};
export const schema='ww-flat-cut-1';
export function draft(key='long'){
  return {schema,key,...presets[key][1],cross:[]};
}
// Straight cut with positive ease. Take measurements from the fixed dress form.
export function sizedBlock(key,body){
  const p=draft(key),ease=key==='coat'?24:key==='short'?20:16;
  p.chest=Math.ceil((Math.max(body.bust,body.waist)+ease)/2);
  p.hem=Math.max(p.chest+4,Math.ceil((body.hip+ease)/2));
  p.height=Math.round(body.height*({long:.71,short:.34,coat:.54})[key]);
  p.join=Math.min(54,Math.round(body.bust*.46));
  p.insert=Math.round(body.bust*.095);
  p.width=p.join+2*p.insert;
  p.length=Math.max(26,Math.min(58,Math.round(body.arm-(p.chest-body.shoulder)/2-(p.closed?5:0))));
  p.cuff=Math.round(body.bust*.25)+3;
  return p;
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
