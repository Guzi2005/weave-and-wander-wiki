import {fuPlaces} from './fu-places.js';
import world from './world-m49.json' with {type:'json'};
import japan from './japan-boundaries.json' with {type:'json'};
import latvia from './latvia-lands.geo.json' with {type:'json'};
import ireland from './ireland-provinces.geo.json' with {type:'json'};
import poland from './poland-ethnography.geo.json' with {type:'json'};
import russia from './russia-ethnography.geo.json' with {type:'json'};
import belarus from './belarus-ethnography.geo.json' with {type:'json'};
import {regions as dressRegions} from './estonian-regions.js';
import {adminCountries,divisionHref} from './adm1.js';
import {divisions} from './technique-catalog.js';
import {chinaChildren} from './china-prefectures.js';
import {sichuanChildren} from './sichuan-divisions.js';
import {guizhouChildren,townsIn} from './guizhou-divisions.js';
import {ethnicBranches} from './ethnic-branches.js';
import {liangshanId,localBranches,localityEntries} from './liangshan-regions.js';
import {worldPeoples} from './world-peoples.js';
import {costumeLocalities} from './costume-localities.js';
import {hasGreg,gregLabel} from './greg.js';

const continents=['亚洲','欧洲','非洲','美洲','大洋洲','南极洲'];
import {latgalePlaces} from './latgale-places.js';
const themes={poland,belarus,russia,latvia,ireland};
const kinds={adm1:'行政区划',ethno:'民族志区域',area:'地理区域',historical:'历史文化地区',place:'地方与聚落'};
const mapLink=(country,layer,region)=>'#/atlas?'+new URLSearchParams({country,layer,...(region?{region,focus:'1'}:{})});

// Directory nodes have their own identity so a country can expand in the
// atlas without replacing its ordinary entry or its semantic graph.
export function atlasTree(graph,directory,entry){
  function branch(key,title,members,landing,kind='directory'){
    const node=directory(key,title,members,landing);
    Object.assign(node,{kind,exhaustive:true});
    if(kind==='region')node.geoHref=landing;
    if(graph.get(landing)?.alternateNames)node.alternateNames=graph.get(landing).alternateNames;
    return node;
  }
  function place(key,title,href,children=[]){
    return children.length?branch(key,title,children,href,'region'):entry(href,title,null,'region');
  }
  function chinaUnit({id,name}){
    const rows=[...chinaChildren(id),...sichuanChildren(id),...guizhouChildren(id),...townsIn(id),...divisions.filter(r=>r.local&&r.parent===id)];
    const children=[...new Map(rows.map(r=>[r.id,r])).values()].map(chinaUnit);
    return place('cn-'+id,name,'#/region/'+id,children);
  }
  const nodes=[...graph.values()];
  const local=nodes.filter(n=>n.kind==='region'&&n.href.startsWith('#/region/'));
  function country(row){
    const code=row.m49Code,key='country-'+code,href='#/region/world-'+code;
    const admin=adminCountries[code];
    const atlas=admin?.key||({'156':'china','392':'japan','440':'lithuania'})[code]||'world-'+code;
    const buckets=new Map();
    function add(kind,items){
      if(!items.length)return;
      if(!buckets.has(kind))buckets.set(kind,new Map());
      for(const n of items)buckets.get(kind).set(n.href,n);
    }
    if(code==='156'){
      const provinces=local.filter(n=>/^#\/region\/\d{2}0000$/.test(n.href))
        .map(n=>({id:n.href.slice(-6),name:n.label})).sort((a,b)=>a.id.localeCompare(b.id));
      add('adm1',provinces.map(chinaUnit));
      const tags=nodes.filter(n=>n.kind==='ethnoRegion');
      add('地理大区',tags.filter(n=>n.regionLevel==='macro'));
      add('ethno',tags.filter(n=>n.regionLevel!=='macro'));
      add('地方索引',[branch('liangshan-localities','凉山地区',localityEntries.map(r=>
        entry('#/ethnic/'+r.id,r.name+'地区',null,'region')),'#/ethnic/'+liangshanId)]);
    }
    if(code==='392'){
      const unit=r=>place('jp-'+r.code,r.name,href+'-'+r.code,
        japan.filter(c=>c.code.length>r.code.length&&c.code.startsWith(r.code)).map(unit));
      add('adm1',japan.filter(r=>r.code.length===2).map(unit));
    }
    if(admin)add('adm1',admin.rows.map(r=>place(key+'-'+r.id,r.name,divisionHref(code,r))));
    for(const kind of Object.keys(kinds))add(kind,local.filter(n=>n.href.startsWith(href+'/'+kind+'/')));
    const theme=themes[atlas];
    if(theme){
      const layer=atlas==='latvia'?'culture':atlas==='ireland'?'provinces':'ethnic';
      const file=atlas==='latvia'?'latvia-lands':atlas==='ireland'?'ireland-provinces':atlas+'-ethnography';
      add(layer==='provinces'?'传统省份':'ethno',theme.features.map(({properties:r})=>{
        const n=entry(mapLink(atlas,layer,r.id),r.name,null,'region');
        return Object.assign(n,{shapeId:r.id,shapeLayer:file,alternateNames:[r.nativeName].filter(Boolean)});
      }));
    }
    if(atlas==='estonia')add('服饰分区',dressRegions.map(([id,title])=>{
      const n=entry(mapLink(atlas,'dress',id),title.split(' · ')[0],null,'region');
      return Object.assign(n,{shapeId:id,shapeLayer:'estonia-dress',alternateNames:title.split(' · ').slice(1)});
    }));
    if(atlas==='latvia')add('服饰著录地',latgalePlaces.filter(p=>p.id!=='LVL').map(p=>{
      const n=entry(p.href,p.name,null,'region');
      n.alternateNames=[p.nativeName,p.key];
      if(!p.lon)Object.assign(n,{shapeId:p.id,shapeLayer:'latvia-textilebase'});
      return n;
    }));
    if(costumeLocalities[atlas])add('服饰地点',costumeLocalities[atlas].map((r,i)=>{
      const n=entry(mapLink(atlas,'costume',atlas+'-costume-'+i),r.name,null,'region');
      n.alternateNames=[r.nativeName].filter(Boolean);
      return n;
    }));
    if(['latvia','estonia'].includes(atlas))add('服饰与影像地点',fuPlaces.filter(p=>p.country===atlas).map(p=>entry(p.href,p.name,null,'region')));
    const methodKeys={'服饰与影像地点':'fu','服饰著录地':'textilebase','地方索引':'local','地理大区':'macro','服饰分区':'dress','服饰地点':'costume','传统省份':'provinces'};
    const methods=[...buckets].map(([kind,children])=>{
      const id=methodKeys[kind]||kind;
      const layer=id==='adm1'?(code==='440'?'counties':'admin'):id==='ethno'?(atlas==='latvia'?'culture':'ethnic'):id;
      const landing=['area','historical','place','macro','local'].includes(id)||code==='100'&&id==='ethno'?
        (code==='156'?'#/regions':href):mapLink(atlas,layer);
      const method=branch(key+'-'+id,kinds[kind]||kind,[...children.values()],landing);
      if(code==='440'&&(id==='adm1'||id==='ethno'))method.lithuaniaLayer=id==='adm1'?'county':'ethnic';
      return method;
    });
    if(hasGreg(code)){
      const map=mapLink(atlas,'distribution');
      methods.push(branch(key+'-distribution',gregLabel,[],map));
    }
    return place(key,code==='156'?'中国':row.name,code==='156'?'#/regions':href,methods);
  }
  const regions=continents.map(name=>{
    const rows=world.countries.filter(r=>(r.regionName||'南极洲')===name);
    const code=rows[0].regionCode||'antarctica';
    return branch('continent-'+code,name,rows.map(country),rows[0].regionCode?'#/region/world-continent-'+code:'#/region/world-010');
  });
  const unassigned=local.filter(n=>n.href.startsWith('#/region/abroad/'));
  if(unassigned.length)regions.push(branch('cross-border','跨国历史地区',unassigned));
  const ethnic=(id,name,children=[])=>children.length?
    branch(id,name,children,'#/ethnic/'+id,'ethnic'):entry('#/ethnic/'+id,name,null,'ethnic');
  // Named branches in the local clothing and embroidery sources. Keep
  // the source as the destination when no separate branch article exists.
  const source=(key,name,id,children=[])=>branch(key,name,children,
    id.startsWith('#/')?id:'#/research/techniques/china/'+id,'ethnic');
  const miao=[
    source('miao-haipa','平塘海葩苗','#/asset/node-shell-band'),
    source('miao-huaxi','谋（花苗）','13987'),
    source('miao-xiangxi','湘西苗族','15045',[source('miao-hong','红苗','15045')]),
    source('miao-qing','箐苗','15050',[source('miao-nayong','纳雍箐苗','15050'),source('miao-suoga','梭戛箐苗','15046')]),
    source('miao-ganao','嘎闹','15054')
  ];
  function people(id,name){
    const children=ethnicBranches.filter(b=>b.parent===id).map(b=>people(b.id,b.name));
    // The Mosuo topic distinguishes Yunnan and Sichuan's Zuosuo.
    if(id==='ethnic-27')children.push(source('mosuo-yunnan','云南摩梭人','#/culture/mosuo'));
    if(id==='ethnic-02')children.push(source('mosuo-zuosuo','四川左所摩梭人','#/culture/mosuo'));
    if(id===liangshanId)children.push(...localBranches.map(b=>ethnic(b.id,b.name)));
    if(id==='ethnic-06')children.push(...miao);
    if(id==='ethnic-07')children.push(source('yi-sani','撒尼人','14189'));
    return ethnic(id,name,children);
  }
  const domestic=nodes.filter(n=>n.kind==='ethnic'&&/^#\/ethnic\/ethnic-\d{2}$/.test(n.href))
    .sort((a,b)=>a.href.localeCompare(b.href)).map(n=>people(n.href.split('/').pop(),n.label));
  const peoples=[branch('zhonghua','中华民族',domestic,'#/ethnic')];
  for(const row of worldPeoples)peoples.push(ethnic(row.id,row.name));
  const included=new Set(['摩梭人',...domestic.map(n=>n.label),...ethnicBranches.map(n=>n.name),...worldPeoples.map(n=>n.name)]);
  for(const n of nodes)if(n.kind==='ethnic'&&!included.has(n.label)){
    included.add(n.label);peoples.push(n);
  }
  return {regions,peoples};
}
