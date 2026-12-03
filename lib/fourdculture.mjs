import {countryReference,namesForEntry} from './fourdculture-source.mjs';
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
  const existing = new Map(db.records.map(record => [record.id,record]));
  const related = new Map(entries.map(entry => [entry.key, new Set()]));
  for (const entry of entries) {
    for (const key of entry.related || []) {
      related.get(entry.key).add(key);
      related.get(key).add(entry.key);
    }
  }
  for (const entry of entries) {
    const id = recordId(entry.key);
    const previous=existing.get(id);
    const reference=countryReference(entry);
    const names=namesForEntry(entry.key);
    if(previous){
      // Older local copies may contain editorial additions. Backfill provenance only for our own source.
      if(previous.source?.site_id==='fourdculture' && previous.source.url===reference.url){
        if(entry.previousTitle && previous.title===entry.previousTitle)previous.title=entry.title;
        if(entry.previousText && previous.observations?.includes(entry.previousText)){
          previous.observations=previous.observations.map(text=>text===entry.previousText?entry.text:text);
        }
        previous.names??=names;
        if(previous.source.title?.startsWith('4DCulture · '))previous.source.title=reference.title;
        for(const [field,value] of Object.entries(reference))previous.source[field]??=value;
        for(const media of previous.media||[]){
          const original=entry.images?.find(image=>image.originalUrl===media.originalUrl);
          if(original?.passage)media.passage??=original.passage;
          if(original?.title)media.title??=original.title;
          if(original && entry.previousText && media.label===entry.previousText)media.label=original.label;
        }
        for(const citation of entry.citations||[]){
          const rows=previous.citations??=[];
          const match=rows.find(row=>(row.url||row.source)===citation.url);
          if(match){for(const [field,value] of Object.entries(citation))match[field]??=value;}
          else rows.push({...citation});
        }
      }
      continue;
    }
    const country = countries[entry.country];
    db.records.push({
      id, title:entry.title, names, category:entry.category, record_type:'object', status:'已整理',
      collection_id:'fourdculture', revision:1, place:country.name,
      observations:[entry.text], citations:entry.citations,
      related_ids:[...related.get(entry.key)].map(recordId),
      source:{
        ...reference, site_id:'fourdculture', country:country.name,
        regionHref:'#/region/world-'+country.code, regionLabel:country.name
      },
      media:(entry.images||[]).map(image=>({...image,role:'source'}))
    });
  }
}
