import {writeFileSync,readFileSync} from 'node:fs';
import {buildFurHat} from '../public/library/fur-hat-model.js';
import {furDefaults} from '../public/library/fur-hat-settings.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';

const path='public/assets/node-styles/manifest.json';
const entry=JSON.parse(readFileSync(path)).entries.find(r=>r.id==='fur-hat');
if(JSON.stringify(entry.parameters)!==JSON.stringify(furDefaults))throw Error('请同步毛皮帽节点参数');
const bytes=wearableGLB(buildFurHat(),entry.id,furDefaults);
writeFileSync('public/assets/models/fur_hat_nicolae.glb',Buffer.from(bytes));
