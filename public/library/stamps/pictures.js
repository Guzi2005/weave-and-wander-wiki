import {stamps,clothing} from './catalog.js';

const originals=new Map(stamps.map(s=>[s.id,s.cover]));
export const pictureKey=s=>'stamp-picture:'+s.id;
export const originalPicture=s=>originals.get(s.id);
export const validPicture=path=>typeof path==='string'&&/^\/media\/[a-z0-9_-]+\.(webp|png|jpg|jpeg)$/i.test(path);

export function setPicture(stamp,path,revision){
  stamp.cover=validPicture(path)?path:originalPicture(stamp);
  stamp.pictureRevision=revision;
  for(const item of clothing)if(item.examples[0]===stamp)item.cover=stamp.cover;
}

export function applyStampPictures(rows){
  const edits=new Map(rows.filter(r=>r.id?.startsWith('stamp-picture:')).map(r=>[r.id,r]));
  for(const stamp of stamps){
    const row=edits.get(pictureKey(stamp));
    let path='';
    if(row)try{
      const [change]=JSON.parse(row.changes);
      if(change?.[1]==='cover')path=change[2];
    }catch{/* A damaged edit must not hide the catalogue image. */}
    setPicture(stamp,path,row?.revision||0);
  }
}
