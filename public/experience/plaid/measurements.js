// Relative weights keep the repeat frame fixed as individual rows and columns change.
function edges(base,weights){
  if(!Object.keys(weights).length)return base;
  const out=[0];
  for(let i=0;i<base.length-1;i++)out.push(out[i]+(base[i+1]-base[i])*(weights[i]??100));
  return out.map(n=>n/out.at(-1)*base.at(-1));
}
export function measuredGrid(base,{columns,rows,holes}){
  const boxes=base.boxes.slice();
  for(const [i,box] of Object.entries(holes))boxes[i]=box;
  return {...base,columnEdges:edges(base.columnEdges,columns),rowEdges:edges(base.rowEdges,rows),boxes};
}
export function readMeasurements(base,input){
  const result={columns:{},rows:{},holes:{}};
  const invalid=()=>{throw Error('格纹行列或孔眼参数无效')};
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
  return result;
}
