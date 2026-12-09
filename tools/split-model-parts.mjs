// 从套装/部件 GLB 无损拆分独立子部件并压缩未引用 bufferView（幂等运行）：node tools/split-model-parts.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const modelsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/assets/models');

function parseGLB(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.toString('ascii', 0, 4) !== 'glTF') throw new Error(`无效 GLB: ${filePath}`);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binHeader = 20 + jsonLen;
  const binLen = binHeader + 8 <= buf.length ? buf.readUInt32LE(binHeader) : 0;
  const bin = binLen > 0 ? buf.subarray(binHeader + 8, binHeader + 8 + binLen) : Buffer.alloc(0);
  return { json, bin };
}

function writeGLB(filePath, json, bin) {
  const jsonStr = JSON.stringify(json);
  const jsonBuf = Buffer.from(jsonStr, 'utf8');
  const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
  const paddedJson = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  const binPad = (4 - (bin.length % 4)) % 4;
  const paddedBin = Buffer.concat([bin, Buffer.alloc(binPad, 0x00)]);
  const totalLen = 12 + 8 + paddedJson.length + 8 + paddedBin.length;
  const out = Buffer.alloc(totalLen);
  out.write('glTF', 0, 'ascii');
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(totalLen, 8);
  out.writeUInt32LE(paddedJson.length, 12);
  out.writeUInt32LE(0x4E4F534A, 16);
  paddedJson.copy(out, 20);
  const binOff = 20 + paddedJson.length;
  out.writeUInt32LE(paddedBin.length, binOff);
  out.writeUInt32LE(0x004E4942, binOff + 4);
  paddedBin.copy(out, binOff + 8);
  fs.writeFileSync(filePath, out);
}

function extractSubModel(srcPath, destPath, keepMeshSet) {
  const { json: src, bin: srcBin } = parseGLB(srcPath);
  const doc = structuredClone(src);

  let foundCount = 0;
  for (const node of doc.nodes || []) {
    if (node.mesh !== undefined) {
      if (keepMeshSet.has(node.name)) foundCount++;
      else delete node.mesh;
    }
  }
  if (!foundCount) throw new Error(`${srcPath} 未找到目标网格：${[...keepMeshSet].join(', ')}`);

  const remap = () => {
    const map = new Map();
    return {
      map,
      add(oldIdx) {
        if (oldIdx === undefined || oldIdx === null) return undefined;
        if (!map.has(oldIdx)) map.set(oldIdx, map.size);
        return map.get(oldIdx);
      },
      ordered(list = []) {
        return [...map.keys()].map(idx => list[idx]);
      },
    };
  };

  const meshMap = remap();
  const matMap = remap();
  const texMap = remap();
  const imgMap = remap();
  const sampMap = remap();
  const accMap = remap();
  const bvMap = remap();

  const collectTextures = obj => {
    if (!obj || typeof obj !== 'object') return;
    if (typeof obj.index === 'number' && (obj.texCoord !== undefined || Object.keys(obj).length <= 3)) {
      const oldTexIdx = obj.index;
      if (src.textures?.[oldTexIdx]) {
        obj.index = texMap.add(oldTexIdx);
        return;
      }
    }
    for (const val of Object.values(obj)) {
      if (Array.isArray(val)) val.forEach(collectTextures);
      else if (val && typeof val === 'object') collectTextures(val);
    }
  };

  for (const node of doc.nodes || []) {
    if (node.mesh !== undefined) node.mesh = meshMap.add(node.mesh);
  }
  const keptMeshes = meshMap.ordered(doc.meshes).map(m => structuredClone(m));
  for (const m of keptMeshes) {
    for (const prim of m.primitives || []) {
      for (const k of Object.keys(prim.attributes || {})) prim.attributes[k] = accMap.add(prim.attributes[k]);
      if (prim.indices !== undefined) prim.indices = accMap.add(prim.indices);
      for (const tgt of prim.targets || []) {
        for (const k of Object.keys(tgt)) tgt[k] = accMap.add(tgt[k]);
      }
      if (prim.material !== undefined) prim.material = matMap.add(prim.material);
    }
  }
  const keptMats = matMap.ordered(doc.materials).map(mat => {
    const c = structuredClone(mat);
    collectTextures(c);
    return c;
  });
  const keptTex = texMap.ordered(doc.textures).map(t => {
    const c = structuredClone(t);
    if (c.source !== undefined) c.source = imgMap.add(c.source);
    if (c.sampler !== undefined) c.sampler = sampMap.add(c.sampler);
    return c;
  });
  const keptImgs = imgMap.ordered(doc.images).map(img => {
    const c = structuredClone(img);
    if (c.bufferView !== undefined) c.bufferView = bvMap.add(c.bufferView);
    return c;
  });
  const keptSamps = sampMap.ordered(doc.samplers);

  for (const skin of doc.skins || []) {
    if (skin.inverseBindMatrices !== undefined) skin.inverseBindMatrices = accMap.add(skin.inverseBindMatrices);
  }
  for (const anim of doc.animations || []) {
    for (const s of anim.samplers || []) {
      if (s.input !== undefined) s.input = accMap.add(s.input);
      if (s.output !== undefined) s.output = accMap.add(s.output);
    }
  }

  const keptAcc = accMap.ordered(doc.accessors).map(acc => {
    const c = structuredClone(acc);
    if (c.bufferView !== undefined) c.bufferView = bvMap.add(c.bufferView);
    return c;
  });

  const chunks = [];
  let cursor = 0;
  const keptBvs = bvMap.ordered(doc.bufferViews).map(bv => {
    const c = structuredClone(bv);
    const oldStart = c.byteOffset || 0;
    const len = c.byteLength;
    const pad = (4 - (cursor % 4)) % 4;
    if (pad) chunks.push(Buffer.alloc(pad));
    cursor += pad;
    c.buffer = 0;
    c.byteOffset = cursor;
    chunks.push(srcBin.subarray(oldStart, oldStart + len));
    cursor += len;
    return c;
  });

  const newBin = Buffer.concat(chunks);
  doc.meshes = keptMeshes;
  if (keptMats.length) doc.materials = keptMats; else delete doc.materials;
  if (keptTex.length) doc.textures = keptTex; else delete doc.textures;
  if (keptImgs.length) doc.images = keptImgs; else delete doc.images;
  if (keptSamps.length) doc.samplers = keptSamps; else delete doc.samplers;
  doc.accessors = keptAcc;
  doc.bufferViews = keptBvs;
  doc.buffers = [{ byteLength: newBin.length }];

  writeGLB(destPath, doc, newBin);
  return { meshes: keptMeshes.length, bytes: fs.statSync(destPath).size };
}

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
