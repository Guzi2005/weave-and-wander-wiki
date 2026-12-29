export const validPicturePath=path=>typeof path==='string'&&/^\/media\/[a-z0-9_-]+\.(?:webp|png)$/i.test(path);

export async function write(url,method,body){
  const response=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'无法保存图片，请重试');
  return data;
}
export async function upload(file){
  if(!['image/png','image/webp'].includes(file.type)||file.size>8388608)throw Error('需要 8 MB 以内的 PNG 或 WebP 图片');
  const data_base64=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  });
  const {path}=await write('/api/media','POST',{mime:file.type,data_base64});
  if(!validPicturePath(path))throw Error('返回的图片地址无效');
  return path;
}
