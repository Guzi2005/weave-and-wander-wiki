import {europeEntries} from './fourdculture-europe.mjs';
import {lithuaniaEntries} from './fourdculture-lithuania.mjs';

const countries = {
  bulgaria:{name:'保加利亚', code:'100'},
  germany:{name:'德国', code:'276'},
  greece:{name:'希腊', code:'300'},
  lithuania:{name:'立陶宛', code:'440'},
  portugal:{name:'葡萄牙', code:'620'}
};
const entries = [...lithuaniaEntries, ...europeEntries];
const recordId = key => 'WW-4DC-' + key;

export function addFourDCultureRecords(db) {
  const existing = new Set(db.records.map(record => record.id));
  const related = new Map(entries.map(entry => [entry.key, new Set()]));
  for (const entry of entries) {
    for (const key of entry.related || []) {
      related.get(entry.key).add(key);
      related.get(key).add(entry.key);
    }
  }
  for (const entry of entries) {
    const id = recordId(entry.key);
    if (existing.has(id)) continue;
    const country = countries[entry.country];
    db.records.push({
      id, title:entry.title, category:entry.category, record_type:'object', status:'已整理',
      collection_id:'fourdculture', revision:1, place:country.name,
      observations:[entry.text], citations:entry.citations,
      related_ids:[...related.get(entry.key)].map(recordId),
      source:{
        site_id:'fourdculture', title:'4DCulture · '+country.name+'篇', country:country.name,
        section:entry.section, figure:entry.figure,
        regionHref:'#/region/world-'+country.code, regionLabel:country.name,
        url:'https://platform.4dculture.eu/portfolio-item/'+entry.country+'/'
      },
      media:(entry.images||[]).map(image=>({...image,role:'source'}))
    });
  }
}
