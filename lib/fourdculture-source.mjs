export const sourceAccessDate='2026-12-04';

// The articles link to these records in the project's WordPress REST API
// (/wp-json/wp/v2/portfolio/64, 63, 62, 50 and 51 respectively).
// Their shared 2019 creation date predates the project; cite the page revision.
const revised={bulgaria:'2023-12-12',germany:'2023-05-23',greece:'2023-05-23',lithuania:'2023-12-14',portugal:'2023-05-23'};

const namesByKey={
  'LT-AUKSTAITIJA':[['lt','Aukštaitija']],
  'LT-ZEMAITIJA':[['lt','Žemaitija'],['en','Samogitia']],
  'LT-SUVALKIJA':[['lt','Suvalkija'],['lt','Sūduva']],
  'LT-DZUKIJA':[['lt','Dzūkija'],['lt','Dainava']],
  'LT-MINOR':[['lt','Mažoji Lietuva'],['en','Lithuania Minor']],
  'LT-DROBULE':[['lt','drobulė']],
  'LT-TRINYCIAI':[['lt','trinyčiai']],
  'LT-SERMEGA':[['lt','sermėga']],
  'LT-KALPOKAS':[['lt','kalpokas']],
  'LT-ANTKAKTIS':[['lt','antkaktis']],
  'LT-WIMPLE':[['lt','palmetis']],
  'LT-VYZOS':[['lt','vyžos'],['en','bast shoes']],
  'LT-NAGINES':[['lt','naginės']],
  'LT-MEDPADZIAI':[['lt','medpadžiai']],
  'LT-TROUSERS':[['en-GB','trousers'],['en-US','pants']],
  'LT-FIG-10':[['lt','trinyčiai']], 'LT-FIG-11':[['lt','sermėga']],
  'LT-FIG-18':[['lt','naginės']],
  'BG-BELI-MEL':[['bg-Latn','Beli Mel']], 'BG-ZLATOGRAD':[['bg-Latn','Zlatograd']],
  'BG-SUKMAN':[['bg-Latn','sukman']], 'BG-SAYA':[['bg-Latn','saya']],
  'BG-BELODRESHNA':[['bg-Latn','Belodreshna']], 'BG-CHERNODRESHNA':[['bg-Latn','Chernodreshna']],
  'BG-PAFTI':[['bg-Latn','pafti']], 'BG-TRONSKA':[['bg-Latn','Tronska'],['bg-Latn','Elhovska']],
  'BG-YAMBOL':[['bg-Latn','Yambol']],
  'DE-LUSATIA':[['en','Lusatia']], 'DE-LEDERHOSEN':[['de','Lederhosen']],
  'GR-FUSTANELA':[['el-Latn','Fustanela']], 'GR-VRAKA':[['el-Latn','Vraka']],
  'GR-SIGOUNI':[['el-Latn','Sigouni']], 'GR-KAVADI':[['el-Latn','Kavadi']],
  'GR-AMALIA':[['en','Amalia costume']],
  'PT-ABELHEIRA':[['pt','Lavradeiras da Abelheira']],
  'PT-MINHO':[['pt','Alto Minho'],['pt','Viana do Castelo']],
  'PT-MIRANDA':[['pt','Miranda do Douro']], 'PT-VIANA':[['pt','Viana do Castelo']]
};

export const namesForEntry=key=>(namesByKey[key]||[]).map(([lang,text])=>({lang,text}));

// These three descriptions share one chapter. Link to the specific description in each case.
const footwearPassages={
  'LT-VYZOS':'The bast shoes vyžos',
  'LT-NAGINES':'Leather shoes called naginės',
  'LT-MEDPADZIAI':'The shoes with wooden soles and leather top called medpadžiai'
};

export function countryReference(entry) {
  const section=entry.section;
  const pageTitle=entry.country[0].toUpperCase()+entry.country.slice(1);
  return {
    author:'4DCulture', title:pageTitle, site:'4DCulture Platform', language:'en',
    accessed:sourceAccessDate, modified:revised[entry.country], url:'https://platform.4dculture.eu/portfolio-item/'+entry.country+'/',
    section, figure:entry.figure,
    passage:entry.passage || entry.images?.[0]?.passage || footwearPassages[entry.key] ||
      (section==='General Info' && entry.country==='lithuania' ? 'There are five ethnographic regions in Lithuania' : section)
  };
}
