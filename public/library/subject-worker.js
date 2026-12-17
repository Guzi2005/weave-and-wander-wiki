import * as ort from '../vendor/cutout-1/ort.wasm.min.mjs';

const root=new URL('../vendor/cutout-1/',import.meta.url).href;
ort.env.wasm.wasmPaths=root;
ort.env.wasm.numThreads=1;
let session;

self.onmessage=async({data})=>{
  try{
    session??=await ort.InferenceSession.create(root+'u2netp.bin',{executionProviders:['wasm']});
    const size=320*320, input=new Float32Array(size*3);
    const mean=[.485,.456,.406], std=[.229,.224,.225];
    for(let i=0;i<size;i++)for(let c=0;c<3;c++){
      input[c*size+i]=(data[4*i+c]/255-mean[c])/std[c];
    }
    const key=session.outputNames[0];
    const predict=async()=>{
      const outputs=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',input,[1,3,320,320])},[key]);
      return outputs[key].data;
    };
    // Combine both orientations so an asymmetric subject keeps its less salient side.
    const values=(await predict()).slice();
    for(let offset=0;offset<input.length;offset+=320)input.subarray(offset,offset+320).reverse();
    const reversed=await predict();
    for(let i=0;i<size;i++)values[i]=Math.max(values[i],reversed[i+319-2*(i%320)]);
    let min=1,max=0;
    for(const v of values){min=Math.min(min,v);max=Math.max(max,v);}
    if(!(max-min>.04))throw Error('未识别到明确主体，可改用取色抠图');
    const mask=Uint8ClampedArray.from(values,v=>255*Math.sqrt((v-min)/(max-min)));
    self.postMessage({mask},[mask.buffer]);
  }catch(e){
    console.error(e);
    self.postMessage({error:e.message.startsWith('未识别')?e.message:'模型加载或推理失败，请检查网络后重试'});
  }
};
