import {geographicId,geography} from './geography.js';
import {loadInto} from './lithuania-map.js';
import {titleTags} from './title-tags.js';

const country=['立陶宛','#/region/world-440'];
// LNM 展览 230000007427109 的逐页展签。旧县与旧乡单独成链，不套用现行县界。
const historic={
  5:['旧 Švenčionys 县'],6:['旧 Švenčionys 县','旧 Dūkštas 乡'],
  8:['旧 Ukmergė 县','旧 Šešuoliai 乡'],10:['旧 Ukmergė 县'],11:['旧 Ukmergė 县'],
  12:['旧 Švenčionys 县','旧 Švenčionys 乡'],13:['旧 Švenčionys 县'],
  18:['旧 Švenčionys 县','旧 Švenčionėliai 乡'],19:['旧 Švenčionys 县','旧 Ceikiniai 乡'],
  20:['旧维尔纽斯县'],22:['旧 Švenčionys 县','旧 Kaltanėnai 乡'],
  32:['旧 Trakai 县','旧 Semeliškės 乡'],33:['旧 Vilnius-Trakai 县','旧 Paberžė 乡']
};
// District 依展签。第 42、44 页不拼接单件制作地异文中的地名。
const divisions={
  2:'Švenčionys 区',3:'伊格纳利纳区',4:'乌捷纳区',14:'莫莱泰区',16:'伊格纳利纳区',
  17:'Švenčionys 区',21:'伊格纳利纳区',23:'希拉莱区',24:'Varėna 区',30:'莫莱泰区',
  34:'Plungė 区',35:'希拉莱区',36:'马热伊基艾区',37:'泰尔希艾区',38:'泰尔希艾区',
  39:'Plungė 区',40:'Plungė 区',41:'Plungė 区',42:'里塔瓦斯区',43:'克莱佩达区',
  44:'Kretinga 区',45:'马热伊基艾区',46:'马热伊基艾区',47:'Šakiai 区',48:'Skuodas 区',
  49:'Akmenė 区',50:'凯希亚多里斯区',51:'Skuodas 区'
};
const locality={26:'泰尔希艾',27:'帕兰加一带',28:'维尔纽斯',29:'维尔纽斯',45:'Viekšniai 一带'};
const noLocality=new Set([5,13,20,50]);

function locationFor({place,slide,shelf,record}){
  const path=[country];
  const role=place?.role||'馆藏国家';
  const area=geographicId(place?.href);
  const county=geography(area)?.county?.name;
  if(county&&!historic[slide])path.push([county,place.href]);
  const levels=[...(historic[slide]||[])];
  if(divisions[slide]){
    levels.push(divisions[slide]);
    // apyl. 按馆录原拼写保留，不将旧辖区推作今天的乡镇。
    const parts=record.creationLocation?.title?.split(', ')||[];
    const local=parts.find(name=>name.endsWith(' apyl.'));
    if(local&&slide!==42&&slide!==44)levels.push(local);
  }
  if(slide&&place&&!noLocality.has(slide)){
    levels.push(locality[slide]||place.city.split(', ')[0]);
  }
  for(const name of levels)path.push([name,shelf+'&tag='+encodeURIComponent(name)]);
  // 馆录只到国家时，向上取站内 M49 分区，不以馆址补制作地。
  if(path.length===1)path.unshift(['北欧','#/region/world-subregion-154']);
  return {path,role,area,county,place:path.at(-1)[0]};
}

export function matchesToolTag(row,tag){
  return row.tags.includes(tag)||locationFor(row).path.some(([name])=>name===tag);
}

export function placeTags(row,heading=false){
  const {role,path}=locationFor(row);
  return '<span data-geo-path class="'+(heading?'limis-place':'mp-card-tags')+'" role="group" aria-label="'+role+'" title="'+role+'">'+titleTags(path)+'</span>';
}

export function toolMap(row){
  const {role,area,county,place}=locationFor(row);
  const mapRole=historic[row.slide]&&county?'现行区划':role;
  return '<template data-source-site><figure class="lt-map-location" data-tool-map="'+(area||'')+
    '" data-role="'+mapRole+'" data-place="'+(county||place)+'" aria-label="'+mapRole+'在立陶宛的位置"></figure></template>';
}

export function mountToolMaps(root){
  const shell=root.closest('.rm-shell,.research-article-layout')||root;
  for(const map of shell.querySelectorAll('[data-tool-map]:not([data-lt-visible])')){
    const {toolMap:area,role,place}=map.dataset;
    loadInto(map,'county',area,{area,role,place,county:area?place:''});
  }
}
