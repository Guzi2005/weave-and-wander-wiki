// One continuous length per side, folded across the shoulder.
export function seediqRecipe(){
 const pieces=[],seams=[];
 for(const s of [-1,1]){
  const x=s<0?0:83;
  const points=[[0,0],[35,0],[35,24],[35,76],[35,100],[0,100],[0,58],[6,55],[9,50],[6,45],[0,42]];
  pieces.push({name:(s<0?'左':'右')+'前后通幅',place:'front',points:points.map(([u,v])=>[x+(s<0?35-u:u),v]),x:s*17.5,y:0,color:'#a03839',pattern:'cross'});
 }
 for(let i=0;i<2;i++){
  const x=i*83;
  pieces.push({name:(i?'右':'左')+'直袖',place:i?'R':'L',points:[[x,108],[x+52,108],[x+52,158],[x,158]],x:0,y:0,color:'#b63134',pattern:'cross'});
  seams.push({a:[i,1],b:[i,3],flip:true},{a:[i,2],b:[i+2,0],flip:i===0},{a:[i+2,1],b:[i+2,3],flip:true});
 }
 seams.push({a:[0,10],b:[1,10],flip:false});
 return {name:'赛德克族女子长袖短上衣',pieces,seams,source:{collection:'20060300008',group:'赛德克族',note:'两幅对折，后中缝止于圆领。按馆图估算，非实测。'}};
}
