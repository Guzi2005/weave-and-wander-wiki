// Orbit and stills share the same camera, depth, material and light passes.
// Only the latest pending view is retained. A slow frame cannot rewind a turn.
export function orbitPreview(signal,paint,fallback){
  const pool=[];
  let queued,serial=0,shown=0,unit=.92;
  function cancel(){queued=null;shown=++serial;}
  function dispose(){
    cancel();
    for(const slot of pool)slot.worker.terminate();
    pool.length=0;
  }
  function addWorker(){
    const worker=new Worker(new URL('./scene-worker.js',import.meta.url),{type:'module'});
    const slot={worker,busy:false};
    pool.push(slot);
    worker.onerror=()=>{dispose();fallback();};
    worker.onmessage=({data})=>{
      slot.busy=false;
      if(data.id>shown){
        shown=data.id;paint(data);
        const target=pool.length>1?44:30;
        const gain=Math.max(.87,Math.min(1.05,Math.sqrt(target/Math.max(1,data.elapsed))));
        unit=Math.min(1.28,Math.max(.64,unit*gain));
      }
      send();
    };
  }
  try{addWorker();}catch{return null;}
  signal.addEventListener('abort',dispose,{once:true});
  function send(){
    if(!queued)return;
    const slot=pool.find(s=>!s.busy);
    if(!slot)return;
    const src=queued;queued=null;slot.busy=true;
    // Align equal-pitch layers on the same subpixel grid. The depth pass
    // can now shade repeated beads once without snapping their centres.
    let scale=Math.min(1,unit/src.unit,Math.sqrt(440000/(src.width*src.height)));
    const gap=Math.abs(src.layers[1]?.dy-src.layers[0].dy)*src.unit;
    if(gap*scale>=12)scale=Math.floor(gap*scale)/gap;
    const width=Math.max(1,Math.round(src.width*scale)),height=Math.max(1,Math.round(src.height*scale));
    // Strand recipes are immutable across camera moves. Keep their geometry
    // and contact-height caches alive in the worker for the whole gesture.
    const layers=src.layers.map(({strand,...pose},i)=>slot.strands?.[i]===strand?pose:{...pose,strand});
    slot.strands=src.layers.map(layer=>layer.strand);
    const frame={...src,layers,width,height,preview:true,unit:src.unit*scale,cx:src.cx*scale,cy:src.cy*scale};
    slot.worker.postMessage({frame,id:++serial});
  }
  return {request(frame){
    if(!pool.length)return false;
    if(frame.layers.length>1&&pool.length===1&&navigator.hardwareConcurrency>=6){
      try{addWorker();}catch{/* A single worker remains usable. */}
    }
    queued=frame;send();return true;
  },cancel};
}
