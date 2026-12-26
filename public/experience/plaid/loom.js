// One bit per shaft or treadle. A pick may engage several treadles together.
export function validateDraft(d){
  const integer=(n,max,min=0)=>Number.isInteger(n)&&n>=min&&n<=max;
  const list=(a,max)=>Array.isArray(a)&&integer(a.length,384,1)&&a.every(n=>integer(n,max));
  if(!d||!integer(d.shafts,16,1)||!list(d.threading,d.shafts-1)||!list(d.tieup,2**d.shafts-1)||
    d.tieup.length>16||!list(d.treadling,2**d.tieup.length-1)||!['cm','in'].includes(d.unit)||
    ![d.ends,d.picks].every(n=>Number.isFinite(n)&&n>=1&&n<=600))throw Error('上机参数超出范围');
  return {shafts:d.shafts,threading:[...d.threading],tieup:[...d.tieup],treadling:[...d.treadling],ends:d.ends,picks:d.picks,unit:d.unit};
}
export function lifted(d,pick){
  const pedals=d.treadling[pick%d.treadling.length];
  return d.tieup.reduce((mask,lift,i)=>pedals&(1<<i)?mask|lift:mask,0);
}
export function draftFace(d){
  const masks=d.treadling.map((_,i)=>lifted(d,i));
  return (x,y)=>!!(masks[y%masks.length]&(1<<d.threading[x%d.threading.length]));
}
// Recompile an edited interlacement to straight threading with direct lifts.
// Identical columns share a shaft, so a long repeat can still fit a small loom.
export function toggleCrossing(d,x,y){
  const face=draftFace(d),columns=[];
  const threading=d.threading.map((_,i)=>{
    const column=d.treadling.map((_,j)=>Number(face(i,j)!==(i===x&&j===y))).join('');
    if(!columns.includes(column))columns.push(column);
    return columns.indexOf(column);
  });
  if(columns.length>16)throw Error('该修改需要超过 16 片综，请在穿综图中调整');
  const tieup=columns.map((_,i)=>1<<i);
  const treadling=d.treadling.map((_,j)=>columns.reduce((m,c,i)=>m|(+c[j]<<i),0));
  return {...d,threading,tieup,treadling,shafts:columns.length};
}
export function floatLengths(d){
  const face=draftFace(d),w=d.threading.length,h=d.treadling.length;
  function longest(n,m,at){
    let max=0;
    for(let i=0;i<n;i++){
      let run=0;
      for(let j=0;j<2*m;j++){
        run=at(i,j%m)?run+1:0;
        if(run>=m)return Infinity;
        max=Math.max(max,run);
      }
    }
    return max;
  }
  return {warp:longest(w,h,face),weft:longest(h,w,(y,x)=>!face(x,y))};
}
