import drawings from './kashubian-paths.json' with {type:'json'};

// Editorial subjects group the Polish captions; only the latter appear on the chart.
export const kashubianRoot={id:'WW-PAT-PL-KASZUBY',title:'卡舒比刺绣',native:'Haft kaszubski',kindPL:'album'};
const source='https://www.app.muzeum.lebork.pl/etnografia/haft-kaszubski-2/';
export const kashubianSheet={
  id:'WW-IMG-PL-KASZUBY',title:'卡舒比刺绣纹样图表',category:'图像',record_type:'object',status:'已整理',revision:1,
  collection_id:'pl-kashubian-embroidery',
  tagIds:['world-616'],native:'Haft kaszubski',source:{site_id:'muzeum-lebork',language:'pl',site:'Muzeum w Lęborku',title:kashubianRoot.native,url:source,regionHref:'#/region/world-616',regionLabel:'波兰',accessed:'2026-12-29'},
  media:[{role:'source',label:'Haft kaszubski',path:'/assets/patterns/kashubia/haft.jpg',originalUrl:'https://www.app.muzeum.lebork.pl/files/gallery/621/haft.jpg',width:1840,height:2560}]
};
const labels={
  tulipan:['郁金香','Tulipan'],niezapominajka:['勿忘我','Niezapominajka'],pak:['花苞','Pąk'],
  dzwonek:['铃铛花','Dzwonek'],modrak:['矢车菊','Modrak'],koniczynka:['三叶草','Koniczynka'],
  slonecznik:['向日葵','Słonecznik'],margaretka:['雏菊','Margaretka'],bratek:['三色堇','Bratek'],
  lilia:['百合','Lilia'],gozdzik:['香石竹','Goździk'],roza:['玫瑰','Róża'],
  wasy:['卷须','Wąsy'],wisienka:['樱桃','Wisienka'],granat:['石榴果','Owoc granatu'],
  oset:['蓟叶','Liść ostu'],dab:['橡树叶','Liść dębu'],asparagus:['天门冬','Asparagus'],
  zuk:['甲虫','Żuk'],'pawie-oczko':['孔雀眼','Pawie oczko'],pszczolka:['蜜蜂','Pszczółka'],
  'ptasi-dziobek':['鸟喙','Ptasi dziobek'],motylek:['蝴蝶','Motylek'],
  plomyk:['火苗','Płomyk'],gwiazda:['星形','Gwiazda'],palmeta:['棕榈叶饰','Palmeta'],
  rozeta:['团花','Rozeta'],serce:['心形','Serce'],sloneczko:['太阳','Słoneczko'],
  x1:['第 1 行第 8 图',''],x2:['第 3 行第 7 图','']
};
const subjects=[
  ['flowers','花卉纹','tulipan pak dzwonek niezapominajka modrak koniczynka slonecznik margaretka bratek lilia gozdzik roza'],
  ['plants','枝叶与果实纹','wasy wisienka granat oset dab asparagus'],
  ['animals','小型构件','zuk pawie-oczko pszczolka sloneczko'],
  ['ornaments','其他题名','ptasi-dziobek motylek plomyk gwiazda palmeta rozeta serce'],
  ['unnamed','原图未题名','x1 x2']
];
const nodes=[kashubianRoot];
const code=s=>kashubianRoot.id+'-'+s.toUpperCase();
export const kaszubianEntries=new Map();
for(const [key,title,list] of subjects){
  const group={id:code('group-'+key),title,kindPL:'group',parent:kashubianRoot.id};
  nodes.push(group);
  for(const family of list.split(' ')){
    const [title,native]=labels[family];
    const familyNode={id:code(family),title,native,kindPL:'family',parent:group.id};
    nodes.push(familyNode);
    const variants=drawings.filter(p=>p.family===family);
    variants.forEach(({row,column,layers,rect},i)=>{
      const stamp='pl-kaszuby-'+row+'-'+column;
      const name=title+(variants.length>1?' · '+(i+1):'');
      const original=family==='dzwonek'&&row===1?'Dzwonki':native;
      const paths=layers.map(([fill,path])=>`<path fill="${fill}" d="${path}"/>`).join('');
      const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" width="640" height="640">${paths}</svg>`;
      const cover='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
      nodes.push({id:code('r'+row+'c'+column),title:name,native:original,kindPL:'variant',parent:familyNode.id,cover,stamp,row,column,rect});
      kaszubianEntries.set(stamp,{key:stamp,name,aspect:1,ink:layers[0][0],layers});
      familyNode.cover??=cover;
      group.cover??=cover;
      kashubianRoot.cover??=cover;
    });
  }
}
export const kashubianNodes=nodes;
