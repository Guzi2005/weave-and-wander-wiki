// Published English names, not automatic transliterations or object descriptions.
// Keep evidence next to each group. Same-spelling names require no switch.
const groups=[
  ['uk','https://museum.mincult.gov.ua/en/collections/sylyanka-137538',{'Силянка':'Sylianka'}],
  ['uk','https://museum.mincult.gov.ua/en/collections/gerdan',{'Ґердан':'Gerdan'}],
  ['uk','https://museum.mincult.gov.ua/en/museums/muzey-mystetstv-prykarpattya',{
    'Музей мистецтв Прикарпаття':'Museum Arts Prykarpattia',
    'Реєстр Музейного фонду України':'Museum Fund of Ukraine',
    'Музейний реєстр України':'Museum Fund of Ukraine'
  }],
  ['ru','https://www.metmuseum.org/art/collection/search/156461',{'Кокошник':'Kokoshnik'}],
  ['el','https://www.greeknewsagenda.gr/kouroutaki/',{Fustanela:'Fustanella'}],
  ['el','https://econtent.ekt.gr/en/about',{'Εθνικό Κέντρο Τεκμηρίωσης και Ηλεκτρονικού Περιεχομένου':'National Documentation Centre'}],
  ['lt','https://lithuania.travel/en/where-to-visit/regions/',{
    'Žemaitija':'Samogitia','Mažoji Lietuva':'Lithuania Minor','Suvalkija':'Sudovia','Lietuva':'Lithuania'
  }],
  ['lt','https://osp.stat.gov.lt/en/intrastatas',{
    'Alytaus apskritis':'Alytus County','Kauno apskritis':'Kaunas County',
    'Klaipėdos apskritis':'Klaipėda County','Marijampolės apskritis':'Marijampolė County',
    'Panevėžio apskritis':'Panevėžys County','Šiaulių apskritis':'Šiauliai County',
    'Tauragės apskritis':'Tauragė County','Telšių apskritis':'Telšiai County',
    'Utenos apskritis':'Utena County','Vilniaus apskritis':'Vilnius County'
  }],
  ['lt','https://lnm.lt/en/about-the-museum/',{'Lietuvos nacionalinis muziejus':'National Museum of Lithuania'}],
  ['lt','https://www.ekgt.lt/about-the-council/',{'Etninės kultūros globos taryba':'Council for the Safeguarding of Ethnic Culture'}],
  ['lt','https://www.etno.lt/media/discover-advent-traditions-in-vilnius/',{'Vilniaus etninės kultūros centras':'Vilnius Ethnic Culture Centre'}],
  ['lt','https://en.ktu.edu/',{'Kauno technologijos universitetas':'Kaunas University of Technology'}],
  ['pl','https://en.ptl.info.pl/about-pes/history',{'Polskie Towarzystwo Ludoznawcze':'Polish Ethnological Society'}],
  ['pl','https://uwr.edu.pl/en/',{'Uniwersytet Wrocławski':'University of Wrocław'}],
  ['de','https://ethz.ch/en.html',{'Eidgenössische Technische Hochschule Zürich':'ETH Zurich'}],
  ['de','https://www.germany.travel/en/cities-culture/munich.html',{'München':'Munich'}],
  ['de','https://www.germany.travel/en/inspiring-germany/thuringia.html',{'Thüringen':'Thuringia'}],
  ['de','https://bavaria.travel/stories/neuburg-on-the-danube-city-tour/',{Oberpfalz:'Upper Palatinate',Schwaben:'Swabia'}],
  ['pt','https://www.visitportugal.com/sites/default/files/Acores-EN.pdf',{'Açores':'Azores'}],
  ['ja','https://www.bunka.go.jp/english/',{'文化庁':'Agency for Cultural Affairs'}],
  ['et','https://rahvaroivad.ee/en/about-us',{'MTÜ Rahvarõivas':'NGO Estonian National Costume'}]
];

export const glosses=new Map(groups.flatMap(([lang,source,terms])=>
  Object.entries(terms).map(([name,english])=>[name,{lang,english,source}])));

// Longest first: Mažoji Lietuva is not two independent name fields.
const pattern=new RegExp('(?<![\\p{Script=Latin}\\p{Script=Cyrillic}\\p{Script=Greek}\\p{M}\\d_])(?:'+[...glosses.keys()]
  .sort((a,b)=>b.length-a.length).join('|')+')(?![\\p{Script=Latin}\\p{Script=Cyrillic}\\p{Script=Greek}\\p{M}\\d_])','gu');

export function* glossMatches(text,lang){
  for(const match of text.matchAll(pattern)){
    const name=match[0],entry=glosses.get(name);
    if(lang&&lang.split('-')[0]!==entry.lang)continue;
    yield {name,index:match.index,...entry};
  }
}
