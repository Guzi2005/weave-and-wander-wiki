import { writeFileSync } from 'node:fs';
import {
  modernAccessoryGLB,
  modernAccessoryPalette,
  staffBadgeDefaults,
  armbandDefaults, glassesDefaults, frameColors, lensColors,
} from '../public/library/modern-accessories-model.js';

const outModels = new URL('../public/assets/models/', import.meta.url);
const outNodes = new URL('../public/assets/node-styles/', import.meta.url);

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
writeFileSync(new URL('glasses.glb', outModels), Buffer.from(modernAccessoryGLB('glasses', glassesDefaults)));
writeFileSync(
  new URL('glasses.json', outNodes),
  JSON.stringify({
    schema: 'ww-node-recipe-v1',
    id: 'glasses',
    label: '眼镜',
    model: 'glasses',
    group: 'modern-accessories',
    parameters: glassesDefaults,
    palette: { frameColors, lensColors },
  }, null, 2) + '\n'
);
console.log('Exported staff_badge, glasses & armband GLB + JSON');
