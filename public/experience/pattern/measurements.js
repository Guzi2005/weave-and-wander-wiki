// Relative weights keep the repeat frame fixed as individual rows and columns change.
function edges(base,weights,spacing,bounds){
  if(!Object.keys(weights).length&&!spacing)return base;
  const out=[0];
  for(let i=0;i<base.length-1;i++){
    const kind=i>=bounds[1]&&i<bounds[2]?'large':'small';
    const pitch=(spacing?.[kind]??100)/100;
    out.push(out[i]+(base[i+1]-base[i])*(weights[i]??100)*pitch);
  }
  return out.map(n=>n/out.at(-1)*base.at(-1));
}
// Plate 16 has seven wide columns and nine tall rows. Keep the asymmetric margins.
export const cuts=[[0,7,14,22],[0,7,16,23]];
export function regionAt(x,y){
  const wide=x>=cuts[0][1]&&x<cuts[0][2],tall=y>=cuts[1][1]&&y<cuts[1][2];
  return wide&&tall?'center':wide||tall?'edges':'corners';
}
export const transposed=(x,y)=>regionAt(x,y)==='edges'&&(x<7||x>=14);
export function opening(box,a){
  const size=box[a+2]-box[a];
  return [size*100,size===1?50:box[a]/(1-size)*100];
}
export function setOpening(box,a,size,position){
  const [old,offset]=opening(box,a),span=(size??old)/100;
  const start=Math.max(0,Math.min(1-span,(position??offset)/100*(1-span)));
  box[a]=start;
  box[a+2]=Math.min(1,start+span);
}
export function measuredGrid(base,{columns,rows,holes,regions,spacing}){
  const boxes=base.boxes.map((box,i)=>{
    if(!box||!regions)return box;
    const x=i%22,y=Math.floor(i/22),params=regions[regionAt(x,y)];
    if(!params)return box;
    const out=box.slice();
    for(const a of [0,1]){
      const u=transposed(x,y)?1-a:a;
      const size=params[u?'height':'width'],position=params[u?'top':'left'];
      if(size!=null||position!=null)setOpening(out,a,size,position);
    }
    return out;
  });
  // Individual corrections stay pinned until explicitly reset.
  for(const [i,box] of Object.entries(holes))boxes[i]=box;
  return {...base,columnEdges:edges(base.columnEdges,columns,spacing,cuts[0]),rowEdges:edges(base.rowEdges,rows,spacing,cuts[1]),boxes};
}
export function readMeasurements(base,input){
  const result={columns:{},rows:{},holes:{}};
  const invalid=()=>{throw Error('纹样分区、行列或孔眼参数无效')};
  if(!base?.boxes||!input)invalid();
  for(const key of Object.keys(result)){
    const values=input[key];
    if(!values||typeof values!=='object'||Array.isArray(values))invalid();
    for(const [i,v] of Object.entries(values)){
      if(!/^(0|[1-9]\d*)$/.test(i))invalid();
      if(key==='holes'){
        if(!base.boxes[i]||!Array.isArray(v)||v.length!==4||
          !Array.from(v).every(n=>Number.isFinite(n)&&n>=0&&n<=1)||v[0]>=v[2]||v[1]>=v[3])invalid();
        result.holes[i]=[...v];
      }else{
        const axis=key==='columns'?base.columnEdges:base.rowEdges;
        if(+i>=axis.length-1||!Number.isFinite(v)||v<25||v>300)invalid();
        if(v!==100)result[key][i]=v;
      }
    }
  }
  if(input.regions!==undefined){
    if(!input.regions||typeof input.regions!=='object'||Array.isArray(input.regions))invalid();
    for(const [key,params] of Object.entries(input.regions)){
      if(!['corners','edges','center'].includes(key)||!params||typeof params!=='object'||Array.isArray(params))invalid();
      for(const [field,n] of Object.entries(params)){
        if(!['width','height','left','top'].includes(field)||!Number.isFinite(n)||
          n<(['width','height'].includes(field)?5:0)||n>100)invalid();
        ((result.regions??={})[key]??={})[field]=n;
      }
    }
  }
  if(input.spacing!==undefined){
    if(!input.spacing||typeof input.spacing!=='object'||Array.isArray(input.spacing))invalid();
    for(const [key,n] of Object.entries(input.spacing)){
      if(!['small','large'].includes(key)||!Number.isFinite(n)||n<25||n>300)invalid();
      if(n!==100)(result.spacing??={})[key]=n;
    }
  }
  return result;
}
