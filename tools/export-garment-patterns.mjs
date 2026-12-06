import { writeFileSync } from 'node:fs';
import {
  garmentPatternGLB,
  qipaoDefaults,
  aoqunDefaults,
} from '../public/library/garment-patterns-model.js';

const outModels = new URL('../public/assets/models/', import.meta.url);
const outNodes = new URL('../public/assets/node-styles/', import.meta.url);

writeFileSync(new URL('qipao.glb', outModels), Buffer.from(garmentPatternGLB('qipao', qipaoDefaults)));
writeFileSync(new URL('qipao.json', outNodes), JSON.stringify({
  schema: 'ww-node-recipe-v1',
  id: 'qipao',
  group: 'garment-patterns',
  label: '旗袍',
  model: 'qipao',
  image: '/assets/node-styles/qipao.webp',
  parameters: qipaoDefaults,
}, null, 2) + '\n');

writeFileSync(new URL('aoqun.glb', outModels), Buffer.from(garmentPatternGLB('aoqun', aoqunDefaults)));
writeFileSync(new URL('aoqun.json', outNodes), JSON.stringify({
  schema: 'ww-node-recipe-v1',
  id: 'aoqun',
  group: 'garment-patterns',
  label: '民国袄裙',
  model: 'aoqun',
  image: '/assets/node-styles/aoqun.webp',
  parameters: aoqunDefaults,
}, null, 2) + '\n');

console.log('Exported qipao & aoqun GLB + JSON');
