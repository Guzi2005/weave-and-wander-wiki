import {isDoll} from './image-navigation.js';
import {validPicturePath} from './picture-storage.js';

export function canCutDoll(record){
  const object=record?.museumObject;
  return isDoll(record)&&object.dollKind!=='paper'&&object.type!=='换装纸偶'&&record.collection_id!=='paper-sheets';
}

// Anchor an edit to the original file. Reordering the gallery must not move a mask.
export function dollPictureKey(record,entry){
  const raw=entry?.rawPath||entry?.path;
  if(record?.collection_id==='neprajz-dolls'&&entry?.role==='source'&&/^\d+$/.test(entry.objectId)&&/^https:\/\/gyujtemeny\.neprajz\.hu\/multimedia\/\d\/multimedia-\d+\.large\.jpg$/.test(raw))
    return 'museum-photo:'+entry.objectId;
  if(!canCutDoll(record)||entry?.role!=='source'||!/^\/assets\/.+\.(?:webp|png|jpe?g)$/i.test(raw))return '';
  return 'doll-picture:'+record.id+':'+raw;
}
export {validPicturePath as validCutout};

export function applyDollPictures(records,rows,{incremental=false}={}){
  const edits=new Map(rows.filter(r=>r.id?.startsWith('doll-picture:')).map(r=>[r.id,r]));
  for(const record of records){
    if(!canCutDoll(record))continue;
    record.media=(record.media||[]).map(entry=>{
      const key=dollPictureKey(record,entry);
      if(!key||key.startsWith('museum-photo:'))return entry;
      const rawPath=entry.rawPath||entry.path,row=edits.get(key);
      if(incremental&&(!row||row.revision<=(entry.pictureRevision||0)))return entry;
      let path=rawPath;
      try{
        const [change]=JSON.parse(row?.changes||'[]');
        if(change?.[1]==='cover'&&validPicturePath(change[2]))path=change[2];
      }catch{/* Ignore malformed revisions and keep the source photograph. */}
      return {...entry,rawPath,path,pictureRevision:row?.revision||0};
    });
  }
}
