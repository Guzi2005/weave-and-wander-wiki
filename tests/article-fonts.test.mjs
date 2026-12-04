import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {withResearchPresets} from '../public/library/research-presets.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const libraryDir = path.join(root, 'public', 'library');

test('词条排印引用的区域字体表与 WOFF2 分片全部存在且有效', async () => {
  const readingCss = await readFile(path.join(libraryDir, 'article-reading.css'), 'utf8');
  const imports = [...readingCss.matchAll(/@import\s+url\(["']([^"']+)["']\)/g)].map(m => m[1]);
  assert.ok(imports.includes('./article-fonts/regional/faces.css'));

  for (const rel of imports) {
    const cssPath = path.resolve(libraryDir, rel);
    const css = await readFile(cssPath, 'utf8');
    const urls = [...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(m => m[1]);
    assert.ok(urls.length > 0, `${rel} 应包含字体分片`);
    for (const fontRel of urls) {
      const fontPath = path.resolve(path.dirname(cssPath), fontRel);
      const header = (await readFile(fontPath)).subarray(0, 4).toString('ascii');
      assert.equal(header, 'wOF2', `${fontRel} 应为有效的 WOFF2 文件`);
    }
  }

  const regionalCss = await readFile(path.join(libraryDir, 'article-fonts', 'regional', 'faces.css'), 'utf8');
  assert.match(regionalCss, /font-family:"Wiki Mincho JP"/);
  assert.match(regionalCss, /font-family:"Wiki Ming TC"/);
  assert.match(readingCss, /h1:not\(\.research-poster-heading\)/);
  assert.match(readingCss, /\.research-museum-hero\.is-compact h1/);

  const blackSilk = withResearchPresets([]).find(entry => entry.id === 'black-silk');
  assert.equal(blackSilk?.titleLang, 'ja');
});
