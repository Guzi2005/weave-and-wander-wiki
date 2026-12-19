import fs from 'node:fs';
import {aduOptions,buildAduHat} from '../public/library/adu-hat.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';

const id='yi-adu-hat',model='yi_adu_hat',label='圆盘八方帽',parameters=aduOptions();
const dir='public/assets/node-styles/';
const write=(file,data)=>fs.writeFileSync(dir+file,JSON.stringify(data,null,2)+'\n');
const raw=fs.readFileSync(dir+'manifest.json','utf8');
const manifest=JSON.parse(raw);
Object.assign(manifest.entries.find(e=>e.id===id),{label,parameters,
  aliases:['阿都女郎帽','竹架圆顶大盘帽','竹架圆盘帽','圆盘帽'],
  record_id:'WW-ADU-001',reference_ids:['WW-ADU-002','WW-ADU-003','WW-ADU-004','WW-ADU-005','WW-BIB-LSYZFS-2008','WW-REF-LS-FUSHI']});
const entry=manifest.entries.find(e=>e.id===id);
const at=raw.indexOf('"id": "yi-adu-hat"');
if(at<0)throw Error('找不到圆盘八方帽');
const start=raw.lastIndexOf('{',at),end=raw.indexOf('\n    }',at)+6;
fs.writeFileSync(dir+'manifest.json',raw.slice(0,start)+JSON.stringify(entry,null,2).replaceAll('\n','\n    ')+raw.slice(end));
write(id+'.json',{schema:'ww-node-recipe-v1',id,label,model,generator:'public/library/adu-hat.js:buildAduHat',parameters});
fs.writeFileSync('public/assets/models/'+model+'.glb',Buffer.from(wearableGLB(buildAduHat(parameters),id,parameters)));
