import {lhasaHatDefaults} from '../public/library/lhasa-hat.js';
import {writeFileSync} from 'node:fs';
import {beretGLB,beretDefaults,beretPalette,hatPresets,doctoratePreset} from '../public/library/beret-model.js';
writeFileSync(new URL('../public/assets/models/beret.glb',import.meta.url),Buffer.from(beretGLB(beretDefaults)));
writeFileSync(new URL('../public/assets/node-styles/beret.json',import.meta.url),JSON.stringify({schema:'ww-node-recipe-v1',id:'beret',label:'贝雷帽',model:'beret',source:'游戏贝雷帽轮廓适配',parameters:beretDefaults,palette:beretPalette,hatPresets},null,2)+'\n');

writeFileSync(new URL('../public/assets/models/doctorate.glb',import.meta.url),Buffer.from(beretGLB(doctoratePreset.parameters)));
writeFileSync(new URL('../public/assets/node-styles/doctorate.json',import.meta.url),JSON.stringify({schema:'ww-node-recipe-v1',id:'doctorate',label:'博士帽',model:'doctorate',parameters:doctoratePreset.parameters,palette:beretPalette},null,2)+'\n');

writeFileSync(new URL('../public/assets/models/lhasa-black-hat.glb',import.meta.url),Buffer.from(beretGLB(lhasaHatDefaults)));
writeFileSync(new URL('../public/assets/node-styles/lhasa-black-hat.json',import.meta.url),JSON.stringify({schema:'ww-node-recipe-v1',id:'lhasa-black-hat',label:'黑色宽檐帽',model:'lhasa-black-hat',source:'湖蓝衬衣 × 墨黑博拉 · 参考图 P2',parameters:lhasaHatDefaults},null,2)+'\n');
