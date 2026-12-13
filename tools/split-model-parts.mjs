// 从套装/部件 GLB 无损拆分独立子部件并压缩未引用 bufferView（幂等运行）：node tools/split-model-parts.mjs
import {parseGLB, extractSubModel} from './glb-parts.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const modelsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/assets/models');

const ukrShoes = extractSubModel(
  path.join(modelsDir, 'ukrainian_ensemble.glb'),
  path.join(modelsDir, 'ukrainian_shoes_001.glb'),
  new Set(['WhiteSockInstep', 'InstepStrap', 'FlatSole', 'ShoeUpper', 'WhiteSockInstep2', 'InstepStrap2', 'FlatSole2', 'ShoeUpper2']),
);

const mosuoTopPath = path.join(modelsDir, 'mosuo_top_001.glb');
const mosuoTopDoc = parseGLB(mosuoTopPath).json;
const hasSashInTop = (mosuoTopDoc.nodes || []).some(n => n.name === 'MosuoBroadWaistSash' && n.mesh !== undefined);
const sashSourcePath = hasSashInTop ? mosuoTopPath : path.join(modelsDir, 'mosuo_ensemble.glb');

const mosuoSash = extractSubModel(
  sashSourcePath,
  path.join(modelsDir, 'mosuo_sash_001.glb'),
  new Set(['MosuoBroadWaistSash', 'MosuoSashWovenLine0', 'MosuoSashWovenLine1', 'MosuoSashWovenLine6', 'MosuoSashWovenLine7']),
);

const mosuoBlouse = extractSubModel(
  mosuoTopPath,
  mosuoTopPath,
  new Set(['MosuoBlouse', 'MosuoCuff-1', 'MosuoCuffIvory-1', 'MosuoCuff1', 'MosuoCuffIvory1', 'MosuoStandingCollar', 'MosuoCollarIvoryEdge2', 'MosuoOverlappingLapelIvory', 'MosuoOverlappingLapelRed', 'MosuoCollarReturn']),
);

console.log({ ukrShoes, mosuoSash, mosuoBlouse });
