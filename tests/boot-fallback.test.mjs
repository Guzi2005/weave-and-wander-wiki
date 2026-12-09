// 启动层兜底：主样式表或应用脚本整体加载失败时，页面仍要给出可读的失败提示与刷新入口。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildServer } from '../server.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const index = read('public/index.html');
const bootCss = read('public/library/boot.css');
const bootJs = read('public/library/boot.js');
const errorHtml = read('public/library/error.html');

test('启动层样式先于主样式表加载，且不参与打包', () => {
  const bootAt = index.indexOf('href="/library/boot.css"');
  const mainAt = index.indexOf('href="/styles.css"');
  assert.ok(bootAt > 0, 'index.html 引用 boot.css');
  assert.ok(bootAt < mainAt, 'boot.css 必须排在 styles.css 之前');
  const bundler = read('lib/bundle-public.mjs');
  assert.match(bundler, /isBootLink/, '打包时排除 boot.css');
});

test('启动层自带失败卡片与刷新入口，不依赖主样式表', () => {
  assert.match(index, /id="boot-layer"/);
  assert.match(index, /id="boot-refresh"/);
  assert.match(index, /class="boot-fallback"/);
  assert.match(index, /<script src="\/library\/boot\.js"><\/script>/);
  assert.doesNotMatch(index, /page-loading\.js/, '旧加载层脚本已移除');
  assert.doesNotMatch(index, /\sstyle\s*=/, 'index.html 不含内联 style 属性（CSP）');
  // 样式必须自给自足：不引用主样式表的变量。
  assert.match(bootCss, /--boot-paper:/);
  assert.doesNotMatch(bootCss, /var\(--(paper|ink|indigo|sage|serif|sans)\)/);
});

test('启动层脚本在样式缺失、脚本缺失、脚本抛错时都给出失败提示', () => {
  assert.match(bootJs, /toErrorPage\('启动样式没有加载完成'\)/);
  assert.match(bootJs, /页面样式没有加载完成/);
  assert.match(bootJs, /应用脚本没有加载完成/);
  assert.match(bootJs, /应用脚本启动出错/);
  assert.match(bootJs, /location\.reload\(\)/);
  assert.match(bootJs, /addEventListener\('load', checkStyles\)/);
});

test('自包含错误页只依赖一个可降级的外链脚本', () => {
  assert.match(errorHtml, /<style>/, '样式内联，主样式表缺失时仍可读');
  assert.match(errorHtml, /id="err-reload"/);
  const external = [...errorHtml.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(external, ['/library/error-page.js']);
  assert.doesNotMatch(errorHtml, /\sstyle\s*=/);
});

test('自包含错误页的 CSP 放行内联样式，其余页面不放行', async () => {
  const server = buildServer({});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const errorPage = await fetch(base + '/library/error.html');
    assert.equal(errorPage.status, 200);
    assert.match(errorPage.headers.get('content-security-policy'), /style-src 'self' 'unsafe-inline'/);
    const home = await fetch(base + '/');
    assert.doesNotMatch(home.headers.get('content-security-policy'), /unsafe-inline/);
    const boot = await fetch(base + '/library/boot.css');
    assert.equal(boot.status, 200);
    assert.equal(boot.headers.get('content-type'), 'text/css; charset=utf-8');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
