import {patternCode} from './pattern-code.js';
import counties from './lt-register.json' with {type:'json'};

// The source ID stays immutable for annotations, saved edits and image associations.
// Only the country part is UN M49. The remaining namespace belongs to this Wiki.
const byId=new Map(),byPath=new Map();
const labels={ethno:'民族志区域',adm1:'一级行政区',place:'地方与聚落',historical:'历史文化地区',area:'地理区域'};
function register(id,country,kind,slug,extra={}){
  const parent=country?'world-'+country:'abroad';
  const href='#/region/'+parent+'/'+kind+'/'+slug.toLowerCase();
  const code='WW-GEO-'+(country||'X')+'-'+kind.toUpperCase()+'-'+slug.toUpperCase();
  if(byId.has(id)||byPath.has(href))throw Error('重复地域标识 '+id);
  byId.set(id,{href,code,parent,kind,label:labels[kind],...extra});
  byPath.set(href,id);
}
function group(country,source,kind,slugs){
  for(const slug of slugs.split(' '))register('WW-4DC-'+source+'-'+slug,country,kind,slug);
}
group('440','LT','ethno','AUKSTAITIJA ZEMAITIJA SUVALKIJA DZUKIJA MINOR');
for(const county of counties)register(county.id,'440','adm1',String(county.registerCode),{label:'行政县',county});
group('100','BG','ethno','PIRIN SHOPSKA');
// 4DCulture uses Yambol as a geographical reference. Its description
// of Tronska dress crosses several provinces in the Thracian area.
register('WW-4DC-BG-YAMBOL','100','area','YAMBOL',{
  mapReference:{country:'bulgaria',id:'BG-28',label:'扬博尔州',native:'Ямбол'}
});
group('100','BG','area','STARA-ZAGORA DUPNITSA');
group('100','BG','place','CHIPROVTSI ZLATOGRAD-TOWN ZORNITSA INZOVO BOTEVGRAD KRUSHEVO KAMENETS MALOMIR MELNITSA');
group('807','BG','place','GALICHNIK');
group('276','DE','historical','LUSATIA SWABIA');
group('276','DE','area','MOENCHGUT UPPER-PALATINATE');
group('276','DE','adm1','THURINGIA');
group('276','DE','place','BREMEN MUNICH HOFLOESSNITZ BAUTZEN');
group('300','GR','area','SPETSES EPIRUS KALYMNOS');
group('300','GR','place','MEGARA');
group(null,'GR','historical','PONTOS');
group('620','PT','area','MINHO DOURO AZORES MADEIRA');
group('620','PT','historical','TRAS-OS-MONTES DOURO-LITORAL BEIRA-ALTA BEIRA-BAIXA BEIRA-LITORAL ALENTEJO');
group('620','PT','place','MIRANDA-DO-DOURO NAZARE');

export const geography=id=>byId.get(id);
export const geographicId=path=>byPath.get(path);
export const recordHref=id=>geography(id)?.href||'#/asset/'+encodeURIComponent(id);
export const archiveCode=(id,category)=>geography(id)?.code||patternCode(id,category);
