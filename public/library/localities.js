import data from './china-divisions/localities.json' with {type:'json'};
import {breadcrumbHTML} from './breadcrumb.js';

export const localities=data.places;
const index=new Map(localities.map(row=>[row.id,row]));
export const locality=id=>index.get(id);
export const placesIn=id=>localities.filter(row=>row.parent===id);
export const projectPlaces=id=>localities.filter(row=>row.projects.includes(id));
export const mappedCounty=id=>placesIn(id).some(row=>row.mapped);
export const mapSource='https://github.com/rooma1989/china_geo_data/tree/9ed8e0121f1ef050d92a83ab489e3bc718915e3b';

export function localWorks(id){
  const rows=locality(id)?[locality(id)]:placesIn(id);
  const works=[...new Set(rows.flatMap(row=>row.projects))].map(key=>({
    title:data.projects[key],href:'#/research/techniques/china/'+key
  }));
  if(rows.some(row=>row.projects.includes('14478')))works.push({title:'余姚土布',href:'#/asset/WW-PAT-CN-JIANGNAN-YUYAO'});
  return works;
}

export function localityArticle(row,lookup){
  const trail=[];
  for(let parent=lookup(row.parent);parent;parent=lookup(parent.parent)){
    trail.unshift([parent.name,'#/region/'+parent.id]);
    if(!parent.parent)break;
  }
  const [name,href]=trail.at(-1);
  const village=row.id.length===12;
  return breadcrumbHTML(['地图','#/atlas'],['中国地域索引','#/regions'],...trail,row.name)+
    '<h1>'+row.name+'</h1><dl class="ich-facts"><dt>所属地域</dt><dd><a href="'+href+'">'+name+'</a></dd>'+
    '<dt>地域类型</dt><dd>'+(village?'村级':row.name.includes('街道')?'街道':row.name.endsWith('乡')?'乡':'镇')+'</dd>'+
    '<dt>统计用区划代码</dt><dd><a href="https://github.com/modood/Administrative-divisions-of-China/blob/master/dist/'+
    (village?'villages':'streets')+'.csv">'+row.id.padEnd(12,'0')+'</a>（2023）</dd></dl>';
}
