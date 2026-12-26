import {freshUnit} from './unit.js';
import {plate16} from '../ribbon/measured.js';
import {cellBounds} from '../ribbon/weave.js';
import {measuredGrid,cuts} from './measurements.js';
import {regularTracks} from './lattice.js';

export const steps=['方格','矩形','九宫','变格','校正'];
export const stepNotes=[
  '22 × 22 方格，红底与米色交替。',
  '22 列 × 23 行，画幅调到 345 × 380。',
  '列分成 7、7、8 格，行分成 7、9、7 格。',
  '窄格、宽格、特宽格按 1 ∶ 2 ∶ 3 排列，孔眼留出边距。',
  '按图版实测格线和 253 个孔眼校正。'
];
const sum=a=>a.reduce((s,v)=>s+v,0);
function boundaries(weights,stops){
  return stops.map(i=>sum(weights.slice(0,i))/sum(weights));
}
export function plateUnit(step=5,legacy,gap=0){
  const u={...freshUnit(),plateStep:step,nx:22,ny:22,w:345,h:345,colors:[...plate16.palette,'#111111']};
  if(step===1)return u;
  u.h=380;u.ny=23;
  if(step===2)return u;
  const t=u.tracks=regularTracks(u.nx,u.ny);
  [t.cx,t.cy]=cuts.map(a=>a.slice(1,3));
  const rhythm=[t.x,t.y].map((a,k)=>a.map((_,i)=>{
    if(i<cuts[k][1]||i>=cuts[k][2])return 1;
    return (k?[10,12]:[9,11]).includes(i)?3:2;
  }));
  u.x=boundaries(rhythm[0],t.cx);u.y=boundaries(rhythm[1],t.cy);
  if(step===3)return u;
  [t.x,t.y]=rhythm;
  for(let j=0;j<u.ny;j++)for(let i=j%2;i<u.nx;i+=2){
    const x=.1/t.x[i],y=.1/t.y[j];
    t.boxes[j*u.nx+i]=[x,y,1-x,1-y];
  }
  if(step===4)return u;
  const source=legacy?measuredGrid(plate16,legacy):plate16;
  const sizes=axis=>axis.slice(1).map((v,i)=>v-axis[i]);
  t.x=sizes(source.columnEdges);t.y=sizes(source.rowEdges);
  u.x=boundaries(t.x,t.cx);u.y=boundaries(t.y,t.cy);
  const layout={...source,gap};
  t.boxes=t.boxes.map((box,i)=>box?cellBounds(layout,i):null);
  return u;
}

// Catalogue line endpoints in the original local coordinate system.
export const lineTemplates={
  bys_tree_01:[105,[[0,-2,0,103],[-67,-67,34,33],[67,-67,-34,33],[-34,-99,67,1],[34,-99,-67,1]],10],
  bys_field_12:[160,Array.from({length:5},(_,i)=>[-154+62*i,33,-92+62*i,-33]),12]
};
export function lineUnit(key){
  const [radius,segments,pen]=lineTemplates[key],k=324/radius;
  const u={...freshUnit(),w:720,h:720,reference:key,grid:false,colors:['#ffffff','#111111','#111111']};
  u.marks=segments.map(points=>({type:'line',points:points.map(v=>360+k*v),size:k*pen,bend:0,color:'#111111',group:0}));
  return u;
}
export function templateUnit(key){
  if(key==='by1953-16')return plateUnit();
  if(Object.hasOwn(lineTemplates,key))return lineUnit(key);
}
