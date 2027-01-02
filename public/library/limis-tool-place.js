import {geographicId,geography} from './geography.js';
import {loadInto} from './lithuania-map.js';
import {titleTags} from './title-tags.js';

const country=['立陶宛','#/region/world-440'];
const historic={5:'旧 Švenčionys 县',13:'旧 Švenčionys 县',20:'旧维尔纽斯县'};
const districts={Molėtai:'莫莱泰区',Ceikiniai:'旧 Ceikiniai 乡',Klaipėda:'克莱佩达区'};

function locationFor({place,slide,shelf}){
  const path=[country];
  const role=place?.role||'馆藏国家';
  const area=geographicId(place?.href);
  const county=geography(area)?.county?.name;
  if(county)path.push([county,place.href]);
  if(historic[slide])path.push([historic[slide]]);
  else if(slide&&place){
    const [city,district]=place.city.split(', ');
    if(district)path.push([districts[district]||district]);
    path.push([city==='Vilnius'?'维尔纽斯':city,shelf+'&tag='+encodeURIComponent(place.city)]);
  }
  return {path,role,area,county,place:path.at(-1)[0]};
}

export function placeTags(row){
  const {role,path}=locationFor(row);
  return '<span class="mp-card-tags" aria-label="'+role+'" title="'+role+'">'+titleTags(path)+'</span>';
}

export function toolMap(row){
  const {role,area,county,place}=locationFor(row);
  return '<template data-source-site><figure class="lt-map-location" data-tool-map="'+(area||'')+
    '" data-role="'+role+'" data-place="'+(county||place)+'" aria-label="'+role+'在立陶宛的位置"></figure></template>';
}

export function mountToolMaps(root){
  const shell=root.closest('.rm-shell,.research-article-layout')||root;
  for(const map of shell.querySelectorAll('[data-tool-map]:not([data-lt-visible])')){
    const {toolMap:area,role,place}=map.dataset;
    loadInto(map,'county',area,{area,role,place,county:area?place:''});
  }
}
