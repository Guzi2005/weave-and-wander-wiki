import {lithuaniaProfiles} from './lithuania-profiles.js';
import {geography} from './geography.js';

// LIMIS uses genitive place names. Display nominatives, retaining the raw
// string on the record. GeoNames LT (2026-12-29) settlement centres are
// matched by municipality. They do not locate individual workshops.
const districts={
  anyksciai:['UT','阿尼克什奇艾区'],birstonas:['KU','Birštonas 市镇'],
  kaisiadorys:['KU','Kaišiadorys 区'],kaunas:['KU','Kaunas 区'],varena:['AL','Varėna 区'],kazlu:['MR','Kazlų Rūda 市镇'],
  trakai:['VL','Trakai 区'],sakiai:['MR','Šakiai 区'],prienai:['KU','Prienai 区'],
  silute:['KL','Šilutė 区'],kretinga:['KL','Kretinga 区']
};
const origins={
  7217:['anyksciai','Mitošiūnai 村',11312061,55.6867,24.77738,'2026-09-05'],
  'lnm-1826':['birstonas','Vanagai 村',11307001,54.49768,23.98626,'2026-08-27'],
  631:['kaisiadorys'],
  rumsiskes:['kaisiadorys','Rumšiškės 镇',595110,54.86688,24.21927,'2026-10-18'],
  1395:['kaunas','Garliava',599504,54.82139,23.87130,'2021-11-18'],
  1506:['varena','Barčiai 村',600653,54.18802,24.66909,'2021-04-26'],
  1062:['varena','Lynežeris 村',597332,54.06237,24.56883,'2026-09-05'],
  1247:['kazlu','Kazlai I 村',11305276,54.75301,23.44919,'2026-09-05'],
  // The modern municipality differs from the Trakai attribution in LIMIS.
  1138:['trakai','Stančikai 村'],
  // Multiple settlements in Šakiai district share this name.
  1246:['sakiai','Šilgaliai 村'],
  1045:['prienai','Medžionys 村',597118,54.65771,24.34554,'2026-09-05'],
  1245:['kazlu','Čečetai 村',11305070,54.74988,23.56196,'2026-09-05'],
  1392:[null,'Dzūkija（存疑）'],
  6893:[null,'Lazdijai',597596,54.23326,23.51466,'2026-10-17'],
  1065:['trakai','Tiltai 村',593905,54.41145,24.81229,'2026-08-26'],
  6083:['silute','Vabalai 村',593567,55.40787,21.30962,'2026-08-26'],
  910:['kretinga','Pesčiai 村',595834,56.05587,21.53588,'2026-09-05']
};

const nodes=new Map(),byRecord=new Map();
for(const [key,[district,locality,geoId,lat,lng,updated]] of Object.entries(origins)){
  // Dzūkija is ethnographic, not an administrative parent of Lazdijai.
  const [county,municipality]=districts[district]||[key==='6893'?'AL':null];
  const area=county?'WW-LT-COUNTY-'+county:'WW-4DC-LT-DZUKIJA';
  const region=geography(area);
  const tagIds=['world-440'];
  function add(id,label,href){
    if(!nodes.has(id))nodes.set(id,{id,label,href,parentId:tagIds.at(-1),dimension:'region',recordIds:[]});
    tagIds.push(id);
  }
  if(county){
    add('lt-county-'+county.toLowerCase(),region.county.name,region.href);
    if(municipality)add('lt-municipality-'+district,municipality);
    if(locality)add(geoId?'lt-geonames-'+geoId:'lt-lem-'+key,locality);
  }
  const ids=key==='lnm-1826'?['WW-LIMIS-LNM-EMD-1826-2']:key==='rumsiskes'?['WW-LIMIS-LEM-PAD-1079-1','WW-LIMIS-LEM-PAD-1079-2']:['WW-LIMIS-LEM-AD-'+key];
  for(const id of ids)byRecord.set(id,{area,layer:county?'county':'ethnic',tagIds,
    place:[municipality|| (key==='6893'?'Dzūkija':''),locality].filter(Boolean).join(' '),
    href:region.href,county:region.county?.name,
    point:geoId?{lat,lng,updated,href:'https://www.geonames.org/'+geoId+'/'}:null});
}
// A town and a village are documented separately. Neither point is a street address.
const panevezys=geography('WW-LT-COUNTY-PN');
byRecord.set('WW-LIMIS-LEM-B-2164',{
  area:'WW-LT-COUNTY-PN',layer:'county',county:panevezys.county.name,href:panevezys.href,
  tagIds:['world-440','lt-county-pn'],place:'潘涅维日',locations:[
    {role:'制作与购入',place:'潘涅维日',lat:55.73186,lng:24.35983,geoId:596128},
    {role:'使用地',place:'斯科迪尼艾村',lat:55.82194,lng:25.07082,geoId:11299025}
  ]
});
const suvalkija='WW-4DC-LT-SUVALKIJA',href=geography(suvalkija).href;
nodes.set('lt-suvalkija',{id:'lt-suvalkija',label:'苏瓦尔基亚',aliases:['Suvalkija','Sūduva'],
  href,parentId:'world-440',dimension:'region',recordIds:[]});
for(const part of [1,2,3,4])byRecord.set('WW-LIMIS-LEM-AD-7241-'+part,{area:suvalkija,layer:'ethnic',tagIds:['world-440','lt-suvalkija'],
  place:'苏瓦尔基亚',href,point:null,role:'产地'});
const dressAreas=new Map();
for(const [code,{name,native}] of Object.entries(lithuaniaProfiles)){
  const area='WW-4DC-LT-'+code,id='lt-'+code.toLowerCase(),href=geography(area).href;
  if(!nodes.has(id))nodes.set(id,{id,label:name,aliases:[native],href,parentId:'world-440',dimension:'region',recordIds:[]});
  dressAreas.set(code,{area,layer:'ethnic',tagIds:['world-440',id],place:name,href,point:null});
}
for(const key of [631,7217]){
  const entry=byRecord.get('WW-LIMIS-LEM-AD-'+key);
  entry.ethnic=dressAreas.get('AUKSTAITIJA');
  entry.tagIds.push('lt-aukstaitija');
}
byRecord.get('WW-LIMIS-LNM-EMD-1826-2').role='创作地';
// Separate the recorded roles. Coordinates mark settlements, never a maker's house.
for(const [key,code,ethnic,...points] of [
  ...[937,933].map(id=>['LEM-AD-'+id,'AL','DZUKIJA',['创作与制作地','Jakėnai（Varėna 区）']]),
  ['LEM-AD-938','AL','DZUKIJA',['创作与制作地','Lynežeris',597332,54.06237,24.56883]],
  ['LEM-AD-4768','UT',null,['制作地','Buivydai',11296618,55.46396,25.32376]],
  ['LEM-AD-356','VL','DZUKIJA',['制作地','Dieveniškės',599868,54.19317,25.62641],['创作地','Kmelninkai',11295350,54.27514,25.59995]],
  ['LNDM-LA-3079','PN',null,['创作地','Daržai',600058,55.95526,24.67207]],
  ['LNDM-LA-2325','PN',null,['创作地','Skverbai',594481,55.78247,24.79021],['发现地','Puponys',595530,55.80503,24.94002]],
  ['LNDM-LA-1748','MR',null,['创作地（旧乡）','Griškabūdis',599140,54.84978,23.16967],['购藏地','Katiliai',598338,54.87998,23.1505]],
  ['LEM-AD-2688','AL','DZUKIJA',['制作与使用地','Veršiai',593274,54.08019,23.90966]],
  ['LEM-AD-1398','PN','AUKSTAITIJA',['制作地','Vabalninkas',593561,55.98151,24.74828]],
  ['LEM-AD-1232','MR',null,['裁缝来自','Lankeliškiai',597673,54.56585,22.97408],['穿用者居住地','Vaičlaukis',593548,54.60997,22.98594]],
  ['LEM-AD-2137','KL','ZEMAITIJA',['制作地','Laukžemė',597616,56.071,21.2],['创作地','Kalpokai',598516,55.24431,22.22271,'TA']]
]){
  const area='WW-LT-COUNTY-'+code,region=geography(area),id='WW-LIMIS-'+key;
  const locations=points.map(([role,place,geoId,lat,lng,county=code])=>({role,place,geoId,lat,lng,county}));
  const tagIds=new Set(['world-440']);
  for(const p of locations){
    const parentId='lt-county-'+p.county.toLowerCase(),node=geography('WW-LT-COUNTY-'+p.county);
    if(!nodes.has(parentId))nodes.set(parentId,{id:parentId,label:node.county.name,href:node.href,parentId:'world-440',dimension:'region',recordIds:[]});
    const tag=p.geoId?'lt-geonames-'+p.geoId:'lt-place-'+code+'-'+p.place.split('（')[0].toLowerCase();
    if(!nodes.has(tag))nodes.set(tag,{id:tag,label:p.place,parentId,dimension:'region',recordIds:[]});
    tagIds.add(parentId).add(tag);
  }
  if(ethnic)tagIds.add('lt-'+ethnic.toLowerCase());
  byRecord.set(id,{area,layer:'county',county:region.county.name,href:region.href,ethnic:dressAreas.get(ethnic),
    locations,tagIds:[...tagIds],role:locations[0].role,place:locations[0].place});
}
export const lemPlaceTags=[...nodes.values()];
export const lemOrigin=recordId=>byRecord.get(recordId)??(recordId?.startsWith('WW-LTD-')?dressAreas.get(recordId.split('-')[2]):undefined);
