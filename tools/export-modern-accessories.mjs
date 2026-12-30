import {buildCloche} from '../public/library/cloche-model.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';
import {eyewear,defaultsFor} from '../public/library/eyewear.js';
import { writeFileSync } from 'node:fs';
import {
  modernAccessoryGLB,
  modernAccessoryPalette,
  staffBadgeDefaults,
  armbandDefaults, frameColors, lensColors,
} from '../public/library/modern-accessories-model.js';

const outModels = new URL('../public/assets/models/', import.meta.url);
const outNodes = new URL('../public/assets/node-styles/', import.meta.url);

const cloche=buildCloche(),parameters=cloche.userData.parameters;
writeFileSync(new URL('cloche.glb',outModels),Buffer.from(wearableGLB(cloche,'cloche',parameters)));
writeFileSync(new URL('cloche.json',outNodes),JSON.stringify({
  schema:'ww-node-recipe-v1',id:'cloche',label:'钟形帽',model:'cloche',parameters
},null,2)+'\n');

writeFileSync(new URL('staff_badge.glb', outModels), Buffer.from(modernAccessoryGLB('staff-badge', staffBadgeDefaults)));
writeFileSync(
  new URL('staff-badge.json', outNodes),
  JSON.stringify({
    schema: 'ww-node-recipe-v1',
    id: 'staff-badge',
    label: '工牌',
    model: 'staff_badge',
    group: 'modern-accessories',
    parameters: staffBadgeDefaults,
    palette: modernAccessoryPalette,
  }, null, 2) + '\n'
);

writeFileSync(new URL('armband.glb', outModels), Buffer.from(modernAccessoryGLB('armband', armbandDefaults)));
writeFileSync(
  new URL('armband.json', outNodes),
  JSON.stringify({
    schema: 'ww-node-recipe-v1',
    id: 'armband',
    label: '袖章',
    model: 'armband',
    group: 'modern-accessories',
    parameters: armbandDefaults,
    palette: modernAccessoryPalette,
  }, null, 2) + '\n'
);
for(const {id,label,shape,record} of eyewear){
  const parameters=defaultsFor(shape);
  writeFileSync(new URL(id+'.glb',outModels), Buffer.from(modernAccessoryGLB('glasses',parameters)));
  const recipe={schema:'ww-node-recipe-v1',id,label,model:id,group:'eyewear',record_id:record,parameters,palette:{frameColors,lensColors}};
  writeFileSync(new URL(id+'.json',outNodes),JSON.stringify(recipe,null,2)+'\n');
}
console.log('Exported staff badge, armband and',eyewear.length,'eyewear styles');
