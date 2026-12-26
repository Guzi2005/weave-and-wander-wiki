// Rebuild after a boundary import. Keep vertex matching off the UI thread.
import fs from 'node:fs';
import {atlasPaths} from '../public/library/atlas-paths.js';
import {adminCountries} from '../public/library/adm1.js';
import {atlasInks} from '../public/library/atlas-colors.js';

const root=new URL('../public/library/',import.meta.url);
const read=file=>JSON.parse(fs.readFileSync(new URL(file,root)));
const assigned={};
// Mint, lemon, lilac, coral, leaf, apricot. Preserve the reference province families.
const anchors={
  'world-643':0,'world-124':0,'world-840':2,'world-304':2,'world-156':3,
  'world-076':1,'world-356':1,'world-496':1,'world-036':3,'world-398':4,
  '110000':3,'120000':2,'130000':0,'140000':1,'150000':2,
  '210000':3,'220000':1,'230000':5,'310000':2,'320000':3,'330000':5,
  '340000':1,'350000':0,'360000':2,'370000':4,'410000':5,'420000':3,
  '430000':1,'440000':5,'450000':4,'460000':3,'500000':2,'510000':0,
  '520000':5,'530000':3,'540000':1,'610000':4,'620000':3,'630000':4,
  '640000':0,'650000':5,'710000':3
};
const colors=Object.values(atlasInks).map((_,i)=>i);
const paired=[4,5,0,5,0,3];
let edges=0,conflicts=0;
function assign(areas,precision){
  const vertices=new Map();
  for(const area of areas){
    area.neighbors=new Set();
    for(const [x,y] of area.points){
      const key=Math.round(x*precision)*1e7+Math.round(y*precision);
      const prior=vertices.get(key);
      if(!prior)vertices.set(key,area);
      else if(prior!==area){
        area.neighbors.add(prior);
        prior.neighbors.add(area);
      }
    }
  }
  const counts=colors.map(()=>0);
  const todo=new Set(areas);
  const adjacent=a=>new Set([...a.neighbors].map(n=>n.color).filter(c=>c!=null));
  while(todo.size){
    // Resolve constrained regions first, then balance the remaining inks.
    let next,best=-1;
    for(const a of todo){
      const score=Object.hasOwn(anchors,a.id)?10000:100*adjacent(a).size+a.neighbors.size;
      if(score>best){best=score;next=a;}
    }
    const used=adjacent(next);
    const cost=i=>counts[i]+(used.has(i)?1000:0)+(used.has(paired[i])?2:0);
    const color=anchors[next.id]??colors.slice().sort((a,b)=>cost(a)-cost(b))[0];
    next.color=color;
    assigned[next.id]=color+colors.length*counts[color]++;
    todo.delete(next);
    for(const n of next.neighbors)if(n.color!=null){
      edges++;
      if(n.color===color)conflicts++;
    }
  }
}
function geo(file){
  const rows=read(file+'.geo.json').features.filter(f=>f.properties.name);
  assign(rows.map(({properties:p,geometry:g})=>({
    id:String(p.adcode||p.id),points:g.coordinates.flat(g.type==='Polygon'?1:2)
  })),1000);
}
const points=d=>Array.from(d.matchAll(/([-\d.]+),([-\d.]+)/g),m=>[+m[1],+m[2]]);
global.fetch=async url=>({ok:true,json:()=>JSON.parse(fs.readFileSync(new URL(url.pathname.split('/library/').pop(),root)))});
const world=await atlasPaths();
assign(world.countries.map(row=>({id:'world-'+row.m49Code,points:points(row.d)})),1000);
for(const {key} of Object.values(adminCountries))geo(key);
for(const key of ['china','poland-ethnography','belarus-ethnography','russia-ethnography','latvia-lands',
  'sichuan/510000','guizhou/520000','guizhou/522700','sichuan/511100','sichuan/513400'])geo(key);
for(const file of fs.readdirSync(new URL('china-divisions/',root)).sort()){
  if(file.endsWith('.geo.json'))geo('china-divisions/'+file.split('.')[0]);
}
const japan=fs.readFileSync(new URL('japan-boundaries.svg',root),'utf8');
assign(Array.from(japan.matchAll(/id="jp-(\d{2})" d="([^"]+)"/g),m=>({
  id:'world-392-'+m[1],points:points(m[2])
})),10);
console.log({regions:Object.keys(assigned).length,edges,conflicts});
fs.writeFileSync(new URL('atlas-color-index.json',root),JSON.stringify(assigned)+'\n');
