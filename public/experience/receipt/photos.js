// Keep image data out of the localStorage record that changes on each checkmark.
let connection;
function database(){
  if(!connection) connection=new Promise((resolve,reject)=>{
    const req=indexedDB.open('ww-memo-photos',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('photos');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  }).catch(error=>{connection=null;throw error;});
  return connection;
}
async function access(mode,action){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('photos',mode);
    const request=action(tx.objectStore('photos'));
    tx.oncomplete=()=>resolve(request?.result);
    tx.onabort=()=>reject(tx.error);
  });
}
export const getPhoto=id=>access('readonly',store=>store.get(id));
export const deletePhoto=id=>access('readwrite',store=>store.delete(id));
export async function storePhoto(data){
  const id=crypto.randomUUID();
  await access('readwrite',store=>store.add(data,id));
  return id;
}
export async function encodePhoto(file){
  if(!/^image\/(png|jpeg|gif|webp|avif)$/i.test(file.type)||file.size>20*1024*1024)
    throw Error('请选择 20 MB 以内的 JPG、PNG、WebP、GIF 或 AVIF 图片');
  const bitmap=await createImageBitmap(file);
  try{
    const canvas=document.createElement('canvas');
    const ratio=Math.min(1,1080/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*ratio));
    canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.84);
  }finally{bitmap.close();}
}

export async function exportBook(book){
  const images={};
  for(const id of new Set(book.notes.map(n=>n.photo).filter(Boolean))){
    const data=await getPhoto(id);
    if(!data) throw Error('部分图片丢失，请先替换或移除缺图');
    images[id]=data;
  }
  const raw=JSON.stringify({...book,images});
  if(new Blob([raw]).size>64*1024*1024) throw Error('含图备份超过 64 MB，请减少图片');
  return raw;
}

// Remap imported IDs so a backup cannot overwrite a local picture.
export async function restorePhotos(incoming,images,current){
  const ids=new Set(current.notes.map(n=>n.id));
  const photos=incoming.notes.filter(n=>n.photo&&!ids.has(n.id));
  const map=new Map();
  for(const {photo} of photos){
    const data=images?.[photo];
    if(typeof data!=='string'||data.length>4200000||!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(data))
      throw Error('备份中的配图无效');
    if(!map.has(photo)) map.set(photo,crypto.randomUUID());
  }
  if(map.size) await access('readwrite',store=>{
    for(const [old,id] of map) store.add(images[old],id);
  });
  for(const note of photos) note.photo=map.get(note.photo);
  return [...map.values()];
}
