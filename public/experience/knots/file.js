import {fibers,styles} from './cord.js';
import {parseBead} from '../beads/recipe.js';
import {fringe,ornaments,moduleFor,project} from './assembly.js';
import {catalog,recipe} from './routes.js';

export function readKnot(text,nested=false){
  const file=JSON.parse(text);
  if(file.schema!=='ww-knot-1'||!catalog.some(k=>k.id===file.recipe?.id))throw Error('结式版本不支持');
  const input=file.recipe,s=recipe(input.id);
  const check=ok=>{if(!ok)throw Error('绳路数据无效');};
  const type=catalog.find(k=>k.id===s.id).type;
  for(const [key,min,max] of [
    ['w',type==='grid'?2:1,type==='grid'?10:['square','snake'].includes(type)?8:4],
    ['h',type==='grid'?2:1,type==='grid'?10:4],['count',1,5],['diameter',3,type==='pan'?8:12],['ear',16,40],['tension',0,100]
  ]){
    const n=input[key];
    check(Number.isFinite(n)&&n>=min&&n<=max&&(key==='diameter'||Number.isInteger(n)));
    s[key]=n;
  }
  check(Array.isArray(input.colors)&&input.colors.length===3&&input.colors.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)));
  s.colors=input.colors;
  for(const [key,choices] of [['material',fibers],['style',styles]]){
    if(input[key]===undefined)continue;
    check(typeof input[key]==='string'&&Object.hasOwn(choices,input[key]));
    s[key]=input[key];
  }
  for(const [key,v] of Object.entries(input.flip)){
    check(/^\d+$/.test(key)&&typeof v==='boolean');s.flip[key]=v;
  }
  for(const [key,v] of Object.entries(input.tiles)){
    check(/^\d,\d$/.test(key)&&[0,1,2].includes(v));s.tiles[key]=v;
  }
  if(input.paths){
    let total=0,length=0;
    check(Array.isArray(input.paths));
    s.paths=input.paths.map(({points,closed,radius})=>{
      check(Array.isArray(points)&&points.length>=2&&(total+=points.length)<=512);
      let span=0;
      points.forEach((p,i)=>{
        check(Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<5000));
        if(i)span+=Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]);
      });
      check(span>0&&(length+=span)<=18000);
      return {points,closed:!!closed,radius:radius===14?14:undefined};
    });
  }
  for(const k of ['stiffness','friction','density','relief','lustre'])if(input[k]!=null){
    check(Number.isInteger(input[k])&&input[k]>=0&&input[k]<=100);
    s[k]=input[k];
  }
  if(input.graph){
    const {nodes,edges}=input.graph;
    check(!nested&&Array.isArray(nodes)&&nodes.length>0&&nodes.length<=16&&Array.isArray(edges));
    const ports=new Set();
    s.graph={nodes:nodes.map((node,i)=>{
      check(node.kind==='knot'||Object.hasOwn(ornaments,node.kind));
      const state=node.kind==='knot'?readKnot(JSON.stringify({schema:file.schema,recipe:node.state}),true):null;
      const m=moduleFor(node.kind,state);
      for(const key of ['x','y','angle','size']){
        check(Number.isFinite(node[key])&&Math.abs(node[key])<=10000);m[key]=node[key];
      }
      check(m.size>=40&&m.size<=200&&/^#[0-9a-f]{6}$/i.test(node.color));
      m.color=node.color;
      if(node.hanger!==undefined){check(m.kind==='knot'&&node.hanger===true);m.hanger=true;}
      if(node.bead){check(m.kind==='bead');m.bead=parseBead(node.bead);}
      if(node.fringe){
        check(m.kind==='tassel');
        for(const [key,[,lo,hi]] of Object.entries(fringe)){
          const v=node.fringe[key];check(Number.isInteger(v)&&v>=lo&&v<=hi);m.fringe[key]=v;
        }
      }
      project(m).ports.forEach(p=>ports.add(i+':'+p.key));
      return m;
    }),edges:edges.map(e=>{
      check(Array.isArray(e)&&e.length===2&&e.every(p=>ports.delete(p)));return e;
    })};
  }
  return s;
}
