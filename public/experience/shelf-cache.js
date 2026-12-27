// Private previews stay on this device. The digest includes the design, not its name.
const hot=new Map();
let opening;
function database(){
  return opening??=new Promise((resolve,reject)=>{
    const req=indexedDB.open('ww-shelf-previews',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('images');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=req.onblocked=()=>reject(req.error);
  });
}
function remember(key,image){
  if(hot.size>=80)hot.delete(hot.keys().next().value);
  hot.set(key,image);
}
export async function cachedPreview(row){
  try{
    const bytes=new TextEncoder().encode(JSON.stringify([row.kind,row.payload]));
    const key='2-'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('.');
    if(hot.has(key))return {key,image:hot.get(key)};
    const db=await database();
    const image=await new Promise(resolve=>{
      const req=db.transaction('images').objectStore('images').get(key);
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>resolve(null);
    });
    if(image)remember(key,image);
    return {key,image};
  }catch{return {}}
}
export async function storePreview(key,image){
  if(!key||!image)return;
  if(!image.startsWith('data:image/png')||image.length>900000){
    try{
      const img=new Image();img.src=image;await img.decode();
      const canvas=document.createElement('canvas');
      const scale=Math.min(1,640/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      image=canvas.toDataURL('image/webp',.94);
    }catch{return}
  }
  if(image.length>900000)return;
  remember(key,image);
  try{
    const db=await database();
    const store=db.transaction('images','readwrite').objectStore('images');
    store.put(image,key);
    const count=store.count();
    count.onsuccess=()=>{
      if(count.result<=180)return;
      const cursor=store.openKeyCursor();
      let left=30;
      cursor.onsuccess=()=>{
        const c=cursor.result;
        if(c&&left-->0){if(c.key!==key)store.delete(c.key);c.continue()}
      };
    };
  }catch{/* Quotas and private browsing must not prevent drawing. */}
}
