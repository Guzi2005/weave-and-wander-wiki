import {bandId,bandSource,bandFacts,bandTagIds} from '../public/library/shell-forehead-catalog.js';
const title = '北昆士兰贝片额带';

export const australianMuseumObjects = [{
  id: bandId,
  tagIds:bandTagIds,
  title,
  names: [
    { lang: 'en', text: 'Shell forehead band from northern Queensland' },
    { lang: 'gvn', text: 'jil-nga' },
  ],
  category: '图像',
  record_type: 'object',
  collection_id: 'australian-museum',
  status: '已整理',
  revision: 1,
  culture: { text: '古古亚兰吉（Gugu-Yalanji）' },
  date_text: '1905 年采集',
  place:bandFacts.collectionLocality,
  museumObject:bandFacts,
  observations:[bandFacts.description,bandFacts.wear,bandFacts.credit],
  source: {
    author: 'Australian Museum',
    title: 'Shell forehead band from northern Queensland',
    language: 'en',
    site: 'The Australian Museum',
    url: bandSource,
    accessed: '2026-12-30',
    modified: '2023-06-13',
    site_id: 'australian-museum',
    website_id: 'australian-museum-site',
    regionHref: '#/region/world-036',
    places: [
      {href:'#/region/world-036',label:'澳大利亚'},
      {href:'#/region/world-036/adm1/au-qld',label:'昆士兰州'}
    ],
    regionLabel: '澳大利亚',
    country: '澳大利亚',
    coordinates: { lat: -15.4758, lng: 145.2471, label: '库克敦（采集地约在附近）' },
    license: 'Image: unknown © Australian Museum',
  },
  citations: [{
    author: 'Australian Museum',
    title: 'Shell forehead band from northern Queensland',
    language: 'en',
    url: bandSource,
    accessed: '2026-12-30',
    modified: '2023-06-13',
    passage: '正文第 1–2 段、图注及第 4–6 段，器物尺寸、制作、佩戴、流通和采集记录',
  }],
  media: [{
    role: 'source',
    title,
    label: title,
    path: '/assets/research/australian-museum/shell-forehead-band.jpg',
    originalUrl: 'https://media.australian.museum/media/dd/images/Shell_forehead_band.width-1600.a6f831b.jpg',
    width: 900,
    height: 663,
  }],
}];

export function addAustralianMuseumRecords(db) {
  const ids = new Set(db.records.map(record => record.id));
  for (const record of australianMuseumObjects) {
    if (!ids.has(record.id)) db.records.push(structuredClone(record));
  }
}
