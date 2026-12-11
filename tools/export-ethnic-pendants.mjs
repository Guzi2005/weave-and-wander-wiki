import { mkdirSync, writeFileSync } from 'node:fs';
import {
  AIGALA_PRESETS,
  DEANG_YARN_PALETTE,
  defaultAigala,
  makeAigalaPreset,
} from '../public/experience/aigala/model.js';
import { exportAigalaGLB } from '../public/experience/aigala/mesh.js';

const outModels = new URL('../public/assets/models/', import.meta.url);
const outNodes = new URL('../public/assets/node-styles/', import.meta.url);

const defaultDesign = defaultAigala();
writeFileSync(new URL('deang_aigala.glb', outModels), Buffer.from(exportAigalaGLB(defaultDesign)));
writeFileSync(
  new URL('deang-aigala.json', outNodes),
  JSON.stringify({
    schema: 'ww-node-recipe-v1',
    id: 'deang-aigala',
    label: '德昂族爱情之眼（艾格拉）',
    model: 'deang_aigala',
    group: 'ethnic-pendants',
    parameters: defaultDesign,
    palette: DEANG_YARN_PALETTE,
    presets: AIGALA_PRESETS.map(({ id, name, subtitle }) => ({ id, name, subtitle, design: makeAigalaPreset(id) })),
  }, null, 2) + '\n',
);

const stageArgIdx = process.argv.indexOf('--stage-dir');
if (stageArgIdx !== -1 && process.argv[stageArgIdx + 1]) {
  const dir = process.argv[stageArgIdx + 1];
  mkdirSync(dir, { recursive: true });
  for (let i = 0; i < 3; i++) {
    const presetDesign = makeAigalaPreset(i);
    writeFileSync(`${dir}/preset_${i}.glb`, Buffer.from(exportAigalaGLB(presetDesign)));
  }
}

console.log('Exported deang_aigala.glb & deang-aigala.json');
