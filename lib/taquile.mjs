import records from '../public/library/research/taquile-records.json' with {type:'json'};
export function addTaquileRecords(db){const ids=new Set(db.records.map(r=>r.id));for(const record of records){if(!ids.has(record.id)){db.records.push(structuredClone(record));ids.add(record.id);}}}
