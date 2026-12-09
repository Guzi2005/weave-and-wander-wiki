import {readdir, readFile, stat} from 'node:fs/promises';
import path from 'node:path';

// 版本化模块镜像（dist-public/library-<version>/）默认只收 JS 与轻量元数据，
// 字体、封面、GeoJSON 等大文件在 /library/ 下保持单份。
// 但镜像里的模块用相对路径（含 import.meta.url）引用这些文件时，浏览器会按模块自身
// 地址解析到镜像内，镜像缺文件就整条动态导入链失败。所以被相对引用的文件必须一并进镜像。
const SKIP_DIRS = new Set(['article-fonts', 'book-covers', 'icons', 'object-masks']);
const SKIP_FILES = new Set(['black-silk-catalog.json', 'black-silk-plates.json', 'patterns.json', 'world-m49.json']);
const SKIP_EXT = /\.(?:woff2|webp|png|jpe?g|gif|svg|css|geo\.json|topo\.json)$/i;

const normalize = rel => rel.split(/[\\/]/).filter(Boolean).join('/');

export function isMirrored(rel) {
  if (!rel) return true;
  const parts = normalize(rel).split('/');
  if (SKIP_DIRS.has(parts[0]) || parts.includes('book-scans')) return false;
  const base = parts[parts.length - 1];
  if (SKIP_FILES.has(base) || base === 'book-ocr.json') return false;
  return !SKIP_EXT.test(base);
}

const SPEC_RE = /(?:^|[\s;{}(])(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|import\s*['"]([^'"]+)['"]/g;
const MODULE_URL_RE = /new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url\s*\)/g;

export function moduleSpecifiers(source) {
  const specs = new Set();
  for (const match of source.matchAll(SPEC_RE)) specs.add(match[1] || match[2] || match[3]);
  for (const match of source.matchAll(MODULE_URL_RE)) specs.add(match[1]);
  return [...specs].filter(Boolean);
}

async function exists(target) {
  return stat(target).then(() => true, () => false);
}

async function jsFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await jsFiles(full));
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

/** 模块用相对路径引用的、位于 dir 内的文件（规范化后的相对路径）。 */
export async function collectReferenced(dir) {
  const referenced = new Set();
  for (const file of await jsFiles(dir)) {
    const source = await readFile(file, 'utf8');
    for (const spec of moduleSpecifiers(source)) {
      const bare = spec.split('?')[0];
      if (!bare.startsWith('.')) continue;
      const target = path.resolve(path.dirname(file), bare);
      const rel = normalize(path.relative(dir, target));
      if (!rel || rel.startsWith('..')) continue;
      if (await exists(target)) referenced.add(rel);
    }
  }
  return referenced;
}

/** 镜像复制过滤器：默认规则，加上被相对引用的文件及其父目录。 */
export function mirrorFilter(referenced) {
  const ancestors = new Set();
  for (const rel of referenced) {
    const parts = rel.split('/');
    for (let i = 1; i < parts.length; i++) ancestors.add(parts.slice(0, i).join('/'));
  }
  return rel => {
    const key = normalize(rel);
    if (!key || referenced.has(key) || ancestors.has(key)) return true;
    return isMirrored(rel);
  };
}

/** 校验一组模块的相对引用与 /library/ 绝对引用都能在 root 内解析到文件。 */
export async function findBrokenRefs(dir, {root = dir, label = dir} = {}) {
  const problems = [];
  for (const file of await jsFiles(dir)) {
    const source = await readFile(file, 'utf8');
    for (const spec of moduleSpecifiers(source)) {
      const bare = spec.split('?')[0];
      const shown = path.relative(root, file) + ' -> ' + spec;
      if (bare.startsWith('/')) {
        if (bare.startsWith('/library/') && !await exists(path.join(root, bare.slice(1)))) problems.push(shown + '（绝对路径指向不存在的文件）');
        continue;
      }
      if (!bare.startsWith('.')) continue;
      const target = path.resolve(path.dirname(file), bare);
      if (target !== root && !target.startsWith(root + path.sep)) problems.push(shown + '（解析到站点根目录之外）');
      else if (!await exists(target)) problems.push(shown + '（文件不存在）');
    }
  }
  return problems.map(problem => `${label}: ${problem}`);
}
