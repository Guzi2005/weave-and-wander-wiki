import {writeFile} from 'node:fs/promises';
import {umbrellaGLB} from '../public/library/umbrella-export.js';
import {umbrellaDefaults} from '../public/library/umbrella-model.js';
await writeFile(new URL('../public/assets/models/yi-yellow-umbrella.glb',import.meta.url),new Uint8Array(umbrellaGLB()));
await writeFile(new URL('../public/assets/node-styles/yi-yellow-umbrella.json',import.meta.url),JSON.stringify({schema:'ww-node-recipe-v1',id:'yi-yellow-umbrella',label:'彝族黄伞',model:'yi-yellow-umbrella',parameters:{...umbrellaDefaults,opening:1},animation:{clip:'Umbrella_Open_Close',closed_seconds:[0,4],open_seconds:2}},null,2)+'\n');
console.log('Exported parameterised umbrella with open/close animation.');
