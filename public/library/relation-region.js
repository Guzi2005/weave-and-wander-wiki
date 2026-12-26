import world from './world-m49.json' with {type:'json'};
import countryNames from './country-names.json' with {type:'json'};
import names from './atlas-names.json' with {type:'json'};
import {adminCountries} from './adm1.js';
import {geography,geographicId,recordHref} from './geography.js';
import {loadEthnoRegions} from './ethno-regions.js';
import {loadLithuaniaLayer} from './lithuania-map.js';
import {chinaDivision} from './china-prefectures.js';
import {sichuanDivision} from './sichuan-divisions.js';
import {guizhouDivision} from './guizhou-divisions.js';
import {geometryPath} from './region-map.js';

const kinds=new Set(['region','division','ethnoRegion','ichCountry','worldMap']);
const layers=new Map();
let japan;
async function japanPath(id){
  japan??=fetch(new URL('./japan-boundaries.svg',import.meta.url))
    .then(response=>response.text()).then(text=>new DOMParser().parseFromString(text,'image/svg+xml'))
    .catch(error=>{japan=null;throw error});
  return (await japan).getElementById('jp-'+id)?.getAttribute('d');
}
function layer(key){
  if(!layers.has(key)){
    const url=new URL('/library/'+key+'.geo.json',import.meta.url);
    layers.set(key,fetch(url).then(response=>{
      if(!response.ok)throw Error('地域边界加载失败');
      return response.json();
    }).catch(error=>{layers.delete(key);throw error}));
  }
  return layers.get(key);
}

function outline(geometries){
  if(!geometries.length)return '';
  let south=90,north=-90;
  for(const g of geometries){
    const polygons=g.type==='Polygon'?[g.coordinates]:g.coordinates;
    for(const [ring] of polygons)for(const [,lat] of ring){
      south=Math.min(south,lat);north=Math.max(north,lat);
    }
  }
  const ratio=Math.cos((south+north)*Math.PI/360);
  const project=([lon,lat])=>[lon*ratio,-lat];
  return geometries.map(g=>geometryPath(g,project,4)).join(' ');
}
// Only the graph thumbnail uses the main island. Offshore groups would
// otherwise determine the scale and centre of this very small glyph.
export function regionGlyph(id,geometry){
  if(id==='460000'&&geometry.type==='MultiPolygon'&&geometry.coordinates.length){
    const area=([ring])=>Math.abs(ring.slice(1).reduce((sum,[x,y],i)=>sum+ring[i][0]*y-ring[i][1]*x,0));
    const island=geometry.coordinates.reduce((a,b)=>area(a)>area(b)?a:b);
    return outline([{type:'Polygon',coordinates:island}]);
  }
  return outline([geometry]);
}
async function featurePath(source,key,id){
  const feature=(await source).features.find(f=>String(f.properties[key])===id);
  return feature?regionGlyph(id,feature.geometry):'';
}
// County and prefecture boundaries are stored under their parent, not
// necessarily the first four digits (directly administered counties).
function chinaLayer(id){
  if(/^\d{2}0000$/.test(id))return 'china';
  if(id==='610622')return 'yanchuan';
  const row=chinaDivision(id)||sichuanDivision(id)||guizhouDivision(id);
  if(!row)return;
  const folder=({'510000':'sichuan','520000':'guizhou','511100':'sichuan','513400':'sichuan','522700':'guizhou'})[row.parent]||'china-divisions';
  return folder+'/'+row.parent;
}
function administrativeLevel(id,type,reference){
  if(/^\d{9}$/.test(id))return 4;
  if(/^\d{6}$/.test(id)||chinaDivision(id)){
    if(/^\d{2}0000$/.test(id))return 1;
    const unit=chinaDivision(id);
    if(unit)return unit.level==='city'?2:3;
    return id.endsWith('00')?2:3;
  }
  if(/^world-392-\d+$/.test(id))return id.length>12?2:1;
  if(type==='adm1'||reference)return 1;
  if(/^world-\d{3}$/.test(id)&&!type||id==='#/regions')return 0;
}
async function worldPath(country){
  const {loadAtlasWorld}=await import('./atlas-map-view.js');
  const {countries}=await loadAtlasWorld();
  return country?countries.find(c=>c.m49Code===country.m49Code)?.d:countries.map(c=>c.d).join(' ');
}

// Resolve only the exact place. A country outline would misidentify its settlements.
export function regionInfo(node,title){
  if(node.lithuaniaLayer){
    const layer=node.lithuaniaLayer;
    return {lines:[title],ethnographic:layer==='ethnic',shape:async()=>{
      const {features}=await loadLithuaniaLayer(layer);
      // The ethnographic layer also contains park overlays, not regions.
      return outline(features.filter(f=>f.properties.id).map(f=>f.geometry));
    }};
  }
  if(!kinds.has(node.kind))return;
  if(node.shapeLayer)return {lines:[title,...(node.alternateNames||[])],ethnographic:/(-ethnography|latvia-lands)$/.test(node.shapeLayer),
    shape:()=>featurePath(layer(node.shapeLayer),'id',node.shapeId)};
  if(node.members&&!node.geoHref)return {lines:[title]};
  if(node.geoHref)node={...node,href:node.geoHref};
  const href=node.href.startsWith('#/asset/')?recordHref(node.href.slice(8)):node.href.replace('#/atlas/region/','#/region/');
  const [id,type,slug]=href.replace(/^#\/region\//,'').split('/');
  const code=id.match(/^world-(\d{3})$/)?.[1];
  const lookup=code||({'中国':'156','阿联酋':'784'})[title];
  const country=(!type||node.kind==='ichCountry'||href==='#/regions')&&
    world.countries.find(c=>lookup?c.m49Codes.includes(lookup):c.name===title);
  const parts=title.match(/^(.+\p{Script=Han})[（( ]+([^\p{Script=Han}）)]+)[）)]?$/u);
  const main=parts?.[1]||title;
  let key=geographicId(href)||id,shape,english,local=[];
  const reference=geography(key)?.mapReference;
  if(reference){
    english=parts?.[2];
    local=[reference.native];
    shape=()=>featurePath(layer(reference.country),'id',reference.id);
  }else if(country){
    const entry=countryNames[country.isoAlpha2];
    english=entry?.en;local=Object.values(entry?.local||{});
    shape=()=>worldPath(country);
  }else if(/^world-392-\d+$/.test(id)){
    shape=()=>japanPath(id.slice(10));
  }else if(href.startsWith('#/ethnic/ethnic-07-liangshan-')&&main.endsWith('地区')){
    shape=()=>featurePath(layer('sichuan/513400'),'name',main.slice(0,-2)+'县');
  }else if(node.kind==='worldMap'){
    shape=()=>worldPath();
  }else if(id==='ethno'){
    key='ethno:'+type;
    shape=async()=>outline((await loadEthnoRegions()).units.filter(u=>u.tags.includes(type)).map(u=>u.geometry));
  }else if(/^\d{6}$/.test(id)||chinaDivision(id)){
    shape=async()=>{
      const file=chinaLayer(id);
      if(file)return featurePath(layer(file),'adcode',id);
      const unit=(await loadEthnoRegions()).units.find(u=>String(u.adcode)===id);
      return unit?regionGlyph(id,unit.geometry):'';
    };
  }else if(code==='440'&&['adm1','ethno'].includes(type)){
    local=[geography(key)?.county?.nativeName];
    shape=()=>featurePath(loadLithuaniaLayer(type==='adm1'?'county':'ethnic'),'id',key);
  }else if(type==='adm1'&&adminCountries[code]){
    const admin=adminCountries[code];
    const row=admin.rows.find(r=>r.id.toLowerCase()===slug)||admin.rows.find(r=>r.name===main);
    if(row){
      key=row.id;english=row.nameEn;
      shape=()=>featurePath(layer(admin.key),'id',key);
    }
  }
  const lines=[main,english||names.en[key],names.native[key],...local,parts?.[2],...(node.alternateNames||[])];
  const ethnographic=node.regionLevel!=='macro'&&(node.kind==='ethnoRegion'||id==='ethno'||type==='ethno');
  return {lines:[...new Set(lines.filter(Boolean))],shape,reference,ethnographic,level:country?0:administrativeLevel(id,type,reference)};
}
