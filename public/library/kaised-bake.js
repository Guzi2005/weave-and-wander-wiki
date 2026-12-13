// KAI2 stores shared particles, before the collar and seam normals are evaluated.
export function readKaisedBake(buffer,count){
  const header=new DataView(buffer);
  const frames=header.getUint32(8,true),stride=count*3;
  if(header.getUint32(0)!==0x4b414932||header.getUint32(4,true)!==count||
     frames!==16||buffer.byteLength!==12+2*stride*frames)throw Error('短衫缓存不匹配');
  const samples=new Int16Array(buffer,12),out=new Float32Array(stride);
  return degrees=>{
    const frame=Math.min(58,Math.max(0,degrees))*15/58;
    const lo=Math.floor(frame),t=frame-lo,a=lo*stride,b=Math.ceil(frame)*stride;
    for(let i=0;i<stride;i++){
      out[i]=(samples[a+i]*(1-t)+samples[b+i]*t)/20000+(i%3===1?1.5:0);
    }
    return out;
  };
}
