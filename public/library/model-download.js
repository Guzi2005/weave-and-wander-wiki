// Read the model concurrently with the lazy viewer. Check the GLB header and
// declared size before parsing, including when a proxy returns HTML with 200.
export async function downloadModel(url,signal,progress,stallMs=25000){
  for(let attempt=0;attempt<2;attempt++){
    const request=new AbortController();
    const abort=()=>request.abort();
    if(signal.aborted)throw signal.reason;
    signal.addEventListener('abort',abort,{once:true});
    let timer;
    const arm=()=>{clearTimeout(timer);timer=setTimeout(abort,stallMs);};
    try{
      arm();
      progress(attempt?'下载中断，正在重试…':'正在下载三维模型…');
      const response=await fetch(url,{signal:request.signal,cache:attempt?'reload':'default'});
      if(!response.ok)throw Error('HTTP '+response.status);
      const reader=response.body.getReader();
      const total=Number(response.headers.get('Content-Length'));
      let size=0,previous=-1,block;
      // Keep one allocation for ordinary uncompressed GLBs on mobile.
      let buffer=total>0&&total<67108864&&!response.headers.get('Content-Encoding')?new Uint8Array(total):null;
      const parts=[];
      while(!(block=await reader.read()).done){
        arm();
        if(buffer&&size+block.value.byteLength>buffer.length){parts.push(buffer.subarray(0,size));buffer=null;}
        if(buffer)buffer.set(block.value,size);
        else parts.push(block.value);
        size+=block.value.byteLength;
        const mark=total?Math.min(99,Math.floor(100*size/total)):Math.floor(size/104858);
        if(mark!==previous)progress('正在下载模型 '+(total?mark+'%':(mark/10).toFixed(1)+' MB'));
        previous=mark;
      }
      if(buffer&&size!==buffer.length)throw Error('GLB incomplete');
      const bytes=buffer||new Uint8Array(size);
      let offset=0;
      for(const part of parts){bytes.set(part,offset);offset+=part.length;}
      const header=new DataView(bytes.buffer);
      if(size<20||header.getUint32(0,true)!==0x46546c67||header.getUint32(8,true)!==size)throw Error('GLB incomplete');
      progress('正在解析模型和材质…');
      return bytes.buffer;
    }catch(error){
      abort();
      if(signal.aborted||attempt)throw error;
    }finally{
      clearTimeout(timer);
      signal.removeEventListener('abort',abort);
    }
  }
}

// These exports use the same coordinates and material definitions as
// the combined SAM asset. Recover from proxies rejecting the large response.
export async function downloadPreview(url,signal,progress){
  try{return await downloadModel(url,signal,progress);}
  catch(error){
    if(signal.aborted||!url.pathname.endsWith('/sam_eo_23_set.glb'))throw error;
    const parts=[];
    const pieces=['skirt','apron','vest','belt','necklace','shirt'];
    for(const piece of pieces){
      const path=new URL(url);
      path.pathname=path.pathname.replace('_set.glb','_'+piece+'.glb');
      parts.push(await downloadModel(path,signal,s=>progress('分件恢复 '+(parts.length+1)+'/'+pieces.length+'　'+s)));
    }
    return parts;
  }
}
