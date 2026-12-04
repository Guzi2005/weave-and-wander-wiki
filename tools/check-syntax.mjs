import {readdirSync, statSync} from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const roots = ['server.mjs', 'build-public.mjs', 'build-cover-catalog.mjs', 'build-uv-atlas.mjs', 'import-ukrainian-research.mjs', 'lib', 'cloud', 'public', 'tools', 'tests'];
const excludedSegments = new Set(['vendor', 'papercut', 'palettemaker', 'irisloom', 'fixtures', 'node_modules']);

const files = [];
function walk(target) {
  const full = path.join(root, target);
  let info;
  try { info = statSync(full); } catch { return; }
  if (info.isFile()) {
    if (/\.(?:m?js)$/.test(target)) files.push(target);
    return;
  }
  for (const name of readdirSync(full)) {
    if (excludedSegments.has(name) || name.endsWith('.bundle.js')) continue;
    walk(path.join(target, name));
  }
}

for (const entry of roots) walk(entry);
files.sort();

let failed = 0;
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, file)], {encoding: 'utf8'});
  if (result.status !== 0) {
    failed++;
    process.stderr.write(`Syntax check failed: ${file}\n${result.stderr || result.stdout}\n`);
  }
}

if (failed) {
  console.error(`Syntax check failed for ${failed} / ${files.length} files.`);
  process.exit(1);
}
console.log(`Syntax check passed: ${files.length} JS/MJS files.`);
