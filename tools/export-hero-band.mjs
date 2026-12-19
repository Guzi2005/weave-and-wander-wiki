import fs from 'node:fs';
import {heroOptions,buildHeroBand} from '../public/library/hero-band.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';

const id='yi-hero-band',model='yi_hero_band',label='英雄带',parameters=heroOptions();
const dir='public/assets/node-styles/';
const raw=fs.readFileSync(dir+'manifest.json','utf8');
const manifest=JSON.parse(raw);
const entry={id,label,model,parameters,image:'/assets/node-styles/'+id+'.webp',recipe:'/assets/node-styles/'+id+'.json',
  group:'ethnic-accessories',aliases:['佩带','图塔'],record_id:'WW-HERO-003',reference_ids:['WW-HERO-001','WW-HERO-002','WW-BIB-LSYZFS-2008']};
const index=manifest.entries.findIndex(e=>e.id===id);
const end=raw.lastIndexOf('\n  ],');
const start=index<0?end:raw.lastIndexOf('\n    {',raw.indexOf('"id": "'+id+'"'));
const stop=index<0?end:raw.indexOf('\n    }',start)+6;
if(start<0||stop<start)throw Error('节点清单格式已变');
const updated=raw.slice(0,start)+(index<0?',':'')+'\n    '+JSON.stringify(entry,null,2).replaceAll('\n','\n    ')+raw.slice(stop);
JSON.parse(updated);
const write=(file,data)=>fs.writeFileSync(dir+file,JSON.stringify(data,null,2)+'\n');
fs.writeFileSync(dir+'manifest.json',updated);
write(id+'.json',{schema:'ww-node-recipe-v1',id,label,model,generator:'public/library/hero-band.js:buildHeroBand',parameters});
fs.writeFileSync('public/assets/models/'+model+'.glb',Buffer.from(wearableGLB(buildHeroBand(parameters),id,parameters)));
