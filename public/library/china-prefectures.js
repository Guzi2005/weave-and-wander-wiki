import {locality,mappedCounty} from './localities.js';
import directory from './china-divisions/directory.json' with {type:'json'};
import {breadcrumbHTML} from './breadcrumb.js';

import ningbo from './china-divisions/ningbo.json' with {type:'json'};
import counties from './china-divisions/counties.json' with {type:'json'};
export const chinaDivisions=[...directory,...ningbo,...counties];
const byId=new Map(chinaDivisions.map(row=>[row.id,row]));
const children=new Map();
for(const row of chinaDivisions){
  if(!children.has(row.parent))children.set(row.parent,[]);
  children.get(row.parent).push(row);
}
export const chinaDivision=id=>byId.get(String(id));
export const chinaChildren=id=>children.get(String(id))||[];

// Keep the administrative directory separate from the partial township layer.
export const hasMappedChildren=id=>children.has(id)||mappedCounty(id);
export function chinaMapParents(id){
  const county=locality(id)?.mapped?locality(id).parent:null;
  const code=county||id;
  const city=chinaDivision(code)?.parent;
  const province=chinaDivision(city)?.parent||city||code.slice(0,2)+'0000';
  return [...new Set([province,city||code.slice(0,4)+'00',county].filter(Boolean))].filter(parent=>parent!==id);
}

export async function loadChinaChildren(id,options){
  id=String(id);
  const special=({'511100':'sichuan','513400':'sichuan','522700':'guizhou'})[id];
  if(!special&&!hasMappedChildren(id))return {type:'FeatureCollection',features:[]};
  const folder=special||({'510000':'sichuan','520000':'guizhou'})[id]||'china-divisions';
  // Lazy modules also run under /library-<version>/, which has no dynamic boundary files.
  const response=await fetch(new URL('../library/'+folder+'/'+id+'.geo.json',import.meta.url),options);
  if(!response.ok)throw new Error('未能载入下辖地区边界');
  const geo=await response.json();
  if(folder!=='china-divisions'&&!special){
    for(const feature of geo.features){
      const props=feature.properties;
      const row=chinaDivision(props.adcode);
      if(!row)continue;
      Object.assign(props,{adcode:row.id,level:row.level,parent:id,label:props.label||props.centroid||props.center});
    }
  }
  return geo;
}

export function chinaDivisionArticle(id,knowledge){
  const row=chinaDivision(id);
  if(!row)return '';
  const city=chinaDivision(row.parent);
  const province=city?.name||knowledge?.provinceMap.get(row.parent)?.name;
  if(!province)return '';
  const parentHref='#/region/'+row.parent;
  const taiwan=row.parent==='710000';
  const kind=taiwan?(row.name.endsWith('县')?'县':'市'):
    row.parent==='820000'?(row.name==='路凼填海区'?'填海区':'堂区'):
    row.parent==='810000'?'地区':row.level==='district'||row.level==='county'?'县级行政区':'地级行政区';
  const source=taiwan?'<a href="https://data.gov.tw/dataset/7442">直辖市、县市界线</a> · <a href="https://github.com/dkaoster/taiwan-atlas">Taiwan Atlas（2021）</a>':
    '<a href="https://geo.datav.aliyun.com/areas_v3/bound/'+row.parent+'_full.json">阿里云 DataV 地理小工具 · '+province+'下辖区域边界</a>';
  return breadcrumbHTML(['地图','#/atlas'],['中国地域索引','#/regions'],...(city?[[knowledge.provinceMap.get(city.parent)?.name||city.parent,'#/region/'+city.parent]]:[]),[province,parentHref],row.name)+
    '<h1>'+row.name+'</h1><dl class="ich-facts"><dt>所属地域</dt><dd><a href="'+parentHref+'">'+province+'</a></dd>'+
    '<dt>地域类型</dt><dd>'+kind+'</dd><dt>图资区划代码</dt><dd>'+(row.sourceCode||id)+'</dd></dl>'+
    '<p class="sc-division-source">区划与边界来源：'+source+'。</p>';
}
