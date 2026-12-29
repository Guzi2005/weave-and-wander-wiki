import {parishHref} from './estonian-locality.js';
import {regions} from './estonian-regions.js';

// Place names printed on the cards. Historic and cross-border regions have no modern country parent.
export const cardPlaces=[];
function place(id,label,parentId,alias,href){
  cardPlaces.push({id,label,parentId,aliases:alias?[alias]:[],dimension:'region',recordIds:[],href});
  return id;
}
place('gb-eng','英格兰','world-826','England','#/region/world-826/adm1/gb-eng');
place('gb-wls','威尔士','world-826','Wales','#/region/world-826/adm1/gb-wls');
place('world-392-47','冲绳','world-392','Okinawa','#/region/world-392-47');
place('cs-historic','捷克斯洛伐克','area-150','Czechoslovakia');
place('cn-bj','北京','world-156','Beijing','#/region/110000');
for(const [state,zh,en,city,name] of [
  ['ia','艾奥瓦州','Iowa','Tama','塔马'],['nm','新墨西哥州','New Mexico','San Felipe Pueblo','圣费利佩普韦布洛'],
  ['nd','北达科他州','North Dakota','Bismarck','俾斯麦'],['oh','俄亥俄州','Ohio','Cincinnati','辛辛那提'],
  ['ca','加利福尼亚州','California','Highland','海兰']
]){
  const parent=place('us-'+state,zh,'world-840',en);
  place('us-'+state+'-local',name,parent,city);
}
place('city-lv-riga','里加','world-428','Riga');
place('city-lt-vilnius','维尔纽斯','world-440','Vilnius');
place('pf-tahiti','塔希提岛','world-258','Tahiti');
place('ru-far-east','远东','world-643','Russian Far East');
place('city-ru-vladivostok','符拉迪沃斯托克','ru-far-east','Владивосток');
place('ru-buryatia','布里亚特','world-643','Buryatia');
place('ru-kuban','库班','world-643','Kuban');
place('lapland','拉普兰','area-150','Lapland');
place('tyrol','蒂罗尔','area-150','Tyrol');
place('assyria','亚述','area-145','Assyria');
place('persia','波斯','area-145','Persia');

// Map tags use current provinces. The eight place names themselves come from the cards.
for(const [code,name,alias] of [
  ['ze','泽兰省','Zeeland'],['nh','北荷兰省','Noord-Holland'],['zh','南荷兰省','Zuid-Holland'],
  ['ut','乌得勒支省','Utrecht'],['ov','上艾瑟尔省','Overijssel'],['fl','弗莱福兰省','Flevoland']
])place('nl-'+code,name,'world-528',alias);
export const dutchCostumes=[
  ['ze','阿克塞尔','Axel'],['nh','马肯','Marken'],['zh','斯海弗宁恩','Scheveningen'],
  ['ut','斯帕肯堡','Spakenburg'],['ov','斯塔普霍斯特','Staphorst'],['fl','于尔克','Urk'],
  ['nh','福伦丹','Volendam'],['ze','瓦尔赫伦','Walcheren']
].map(([code,name,alias])=>{
  const province='nl-'+code;
  const id=place('nl-'+alias.toLowerCase(),name,province,alias);
  return {group:name+'　'+alias,depicted:['world-528',province,id]};
});

export const austrianPlaces=[
  ['布尔根兰州','Burgenland','Mörbisch|Oberwarth|Burg Forchtenstein|Mörbisch'],
  ['克恩顿州','Kärnten','Gailtal|Lesachtal|Gailtal|Heiligenblut'],
  ['下奥地利州','Niederösterreich','Stift Melk|Wachau|Weißenkirchen|Wachau'],
  ['上奥地利州','Oberösterreich','Hallstatt|Leonding|Innviertel|Ebensee'],
  ['萨尔茨堡州','Salzburg','Pongau|Pongau|Dorfgastein|Hohensalzburg'],
  ['施蒂利亚州','Steiermark','Graz, Schloßberg|Ennstal|Leoben|Tragöß'],
  ['蒂罗尔州','Tirol','Zillertal|Alpach|Hippach|Leiblfing bei Telfs'],
  ['福拉尔贝格州','Vorarlberg','Bregenzerwald|Rankweil|Bregenzerwald|Lech am Arlberg'],
  ['维也纳','Wien','Biedermeierzeit|Biedermeierzeit|Biedermeierzeit|Blick auf Stephansdom']
].map(([name,alias,local],i)=>{
  const id='at-'+(i+1);
  place(id,name,'world-040',alias,'#/region/world-040/adm1/'+id);
  const names=local.split('|');
  return names.map(label=>{
    const tags=['world-040',id];
    // Vienna labels give a period or a view of a building, not a costume district.
    if(i!==8){
      const key=id+'-local-'+(names.indexOf(label)+1);
      if(!cardPlaces.some(n=>n.id===key))place(key,label,id);
      tags.push(key);
    }
    return {label,tags,group:name+'　'+alias};
  });
});
export const estonianPlaces=['Harju-Jaani','Jõhvi','Jüri','Kadrina','Mihkli','Mustjala','Jämaja','Muhu','Pärnu-Jaagupi','Läänemaa','Pühalepa','爱沙尼亚南部','Setu'];
// Keep the printed locality IDs stable. Läänemaa and Setu do not identify a parish.
const districts=new Map();
for(const [slug,title,entries] of regions){
  const id=slug==='louna-eesti'?'ee-costume-11':'ee-dress-'+slug;
  const [zh,et]=title.split(' · ');
  place(id,zh+'服饰区','world-233',et,'#/atlas?country=estonia&layer=dress&region='+slug+'&focus=1');
  districts.set(slug,id);
  for(const [key] of entries)districts.set(key,id);
}
export const estonianCardPaths=estonianPlaces.map((name,i)=>{
  const key=['harju-jaani','johvi','juri','kadrina','mihkli','mustjala','jamaja','muhu','parnu-jaagupi','laane-eesti','puhalepa','louna-eesti','setomaa'][i];
  const parent=districts.get(key);
  const path=['world-233',parent];
  if(key==='louna-eesti')return path;
  const href=key==='setomaa'?'https://rahvaroivad.ee/regioonid/louna-eesti/setomaa':
    key==='laane-eesti'?cardPlaces.find(p=>p.id===parent).href:parishHref(key);
  return [...path,place('ee-costume-'+i,key==='setomaa'?'Setu（Setomaa）':name,parent,key==='setomaa'?'Seto':null,href)];
});
