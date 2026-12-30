import {countryReference,namesForEntry} from './fourdculture-source.mjs';
import {europeEntries} from './fourdculture-europe.mjs';
import {lithuaniaEntries} from './fourdculture-lithuania.mjs';
import {lithuaniaFootwearExample,previousFootwearCaptions,previousFootwearTitles} from './lithuania-footwear-example.mjs';

const countries = {
  bulgaria:{name:'保加利亚', code:'100'},
  germany:{name:'德国', code:'276'},
  greece:{name:'希腊', code:'300'},
  lithuania:{name:'立陶宛', code:'440'},
  portugal:{name:'葡萄牙', code:'620'}
};
const entries = [...lithuaniaEntries, ...europeEntries];
const recordId = key => key.startsWith('WW-') ? key : 'WW-4DC-' + key;
const entryByKey = new Map(entries.map(entry => [entry.key,entry]));

function geography(entry) {
  const geographicCountry = entry.countryMap === null ? null :
    entry.countryMap === '807' ? {name:'北马其顿',code:'807'} : countries[entry.country];
  const places = (entry.regions || []).map(key => ({label:entryByKey.get(key).title,href:'#/asset/'+recordId(key)}));
  const source = {};
  if(entry.key==='LT-FIG-15')Object.assign(source,{
    institution_id:'birzai-sela',website_id:'fourdculture',accession:'BKM GEK 4217',
    coordinates:{lat:56.205033,lng:24.753207,label:'比尔扎伊城堡（收藏机构）'}
  });
  if (geographicCountry) {
    source.regionHref = '#/region/world-'+geographicCountry.code;
    source.regionLabel = geographicCountry.name;
  }
  if (places.length || !geographicCountry) source.places = places;
  return {source, place:places.map(place=>place.label).join('、') || geographicCountry?.name || ''};
}

export function addFourDCultureRecords(db) {
  const existing = new Map(db.records.map(record => [record.id,record]));
  const related = new Map(entries.map(entry => [entry.key, new Set()]));
  related.set(lithuaniaFootwearExample.id,new Set());
  for (const entry of entries) {
    for (const key of [...(entry.related||[]), ...(entry.illustrations||[])]) {
      related.get(entry.key).add(key);
      related.get(key).add(entry.key);
    }
  }
  for (const entry of entries) {
    const id = recordId(entry.key);
    const previous=existing.get(id);
    const reference=countryReference(entry);
    const names=entry.names?.map(name=>({...name})) ?? namesForEntry(entry.key);
    const country=countries[entry.country];
    const location=geography(entry);
    const relationships=[...related.get(entry.key)].map(recordId);
    const illustrationIds=entry.illustrations?.map(recordId)||[];
    const directory={};
    if(entry.category==='地区'){
      if(entry.parentRegion)directory.region_parent_id=recordId(entry.parentRegion);
      directory.local_entry_ids=[...related.get(entry.key)].filter(key=>entryByKey.get(key)?.category!=='地区').map(recordId);
    }
    if(previous){
      // Older local copies may contain editorial additions. Backfill provenance only for our own source.
      if(previous.source?.site_id==='fourdculture' && previous.source.url===reference.url){
        const previousTitles=entry.previousTitles ?? (entry.previousTitle?[entry.previousTitle]:[]);
        if(previousTitles.includes(previous.title))previous.title=entry.title;
        const previousTexts=entry.previousTexts ?? (entry.previousText?[entry.previousText]:[]);
        if(previousTexts.length && previous.observations){
          previous.observations=previous.observations.map(text=>previousTexts.includes(text)?entry.text:text);
        }
        if(directory.region_parent_id)previous.region_parent_id??=directory.region_parent_id;
        if(directory.local_entry_ids){
          const ids=previous.local_entry_ids??=[];
          for(const id of directory.local_entry_ids)if(!ids.includes(id))ids.push(id);
        }
        previous.names??=names;
        const links=previous.related_ids??=[];
        for(const target of relationships)if(!links.includes(target))links.push(target);
        if(illustrationIds.length){
          const pictures=previous.illustration_ids??=[];
          for(const target of illustrationIds)if(!pictures.includes(target))pictures.push(target);
        }
        if(previous.place===country.name)previous.place=location.place;
        const src=previous.source;
        if(entry.key==='LT-FIG-15')for(const [k,v] of Object.entries(location.source))src[k]??=v;
        if(src.regionHref==='#/region/world-'+country.code && !location.source.regionHref){
          delete src.regionHref;
          if(src.regionLabel===country.name)delete src.regionLabel;
        }else if(src.regionHref==='#/region/world-'+country.code && src.regionLabel===country.name){
          src.regionHref=location.source.regionHref;
          src.regionLabel=location.source.regionLabel;
        }
        for(const [field,value] of Object.entries(location.source))src[field]??=value;
        if(previous.source.title?.startsWith('4DCulture · '))previous.source.title=reference.title;
        const firstImage=entry.images?.[0];
        const oldPassage=entry.previousMedia?.[firstImage?.originalUrl]?.passage;
        if(oldPassage && previous.source.passage===oldPassage)previous.source.passage=reference.passage;
        for(const [field,value] of Object.entries(reference))previous.source[field]??=value;
        for(const media of previous.media||[]){
          const original=entry.images?.find(image=>image.originalUrl===media.originalUrl);
          const old=entry.previousMedia?.[media.originalUrl];
          if(old && original){
            for(const field of ['label','title','passage']){
              if(old[field] && media[field]===old[field])media[field]=original[field];
            }
          }
          if(original?.passage)media.passage??=original.passage;
          if(original?.title===entry.title && previousTitles.includes(media.title))media.title=original.title;
          if(original?.title)media.title??=original.title;
          if(original && previousTexts.includes(media.label))media.label=original.label;
        }
        for(const citation of entry.citations||[]){
          const rows=previous.citations??=[];
          const match=citation.url ? rows.find(row=>(row.url||row.source)===citation.url) :
            rows.find(row=>row.title===citation.title && row.author===citation.author);
          if(match){for(const [field,value] of Object.entries(citation))match[field]??=value;}
          else rows.push({...citation});
        }
      }
      continue;
    }
    db.records.push({
      id, title:entry.title, names, ...directory, category:entry.category, record_type:'object', status:'已整理',
      collection_id:'fourdculture', revision:1, place:location.place,
      observations:[entry.text], citations:entry.citations?.map(citation=>({...citation})),
      related_ids:relationships,
      ...(illustrationIds.length?{illustration_ids:illustrationIds}:{}),
      source:{
        ...reference, site_id:'fourdculture', country:country.name, ...location.source
      },
      media:(entry.images||[]).map(image=>({...image,role:'source'}))
    });
  }
  const example=existing.get(lithuaniaFootwearExample.id) || structuredClone(lithuaniaFootwearExample);
  if(!existing.has(example.id))db.records.push(example);
  if(example.source?.url===lithuaniaFootwearExample.source.url){
    if(previousFootwearTitles.includes(example.title))example.title=lithuaniaFootwearExample.title;
    const original=lithuaniaFootwearExample.media[0];
    for(const file of example.media||[]){
      if(file.originalUrl!==original.originalUrl)continue;
      if(previousFootwearTitles.includes(file.title))file.title=original.title;
      if(previousFootwearCaptions.includes(file.label))file.label=original.label;
    }
    const links=example.related_ids??=[];
    for(const key of related.get(example.id))if(!links.includes(recordId(key)))links.push(recordId(key));
  }
}
