// 管理员书目创建：四锚点封面落盘、书目著录写入与失败回滚。使用临时目录，不触碰真实数据。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from '../lib/store.mjs';
import { createBookEntry, BookEntryError } from '../lib/admin-book-entry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SEED_FILE = path.join(ROOT, 'seed', 'records.json');

import sharp from 'sharp';
const fakeWebp = await sharp({create:{width:20,height:30,channels:3,background:'#fff'}}).webp().toBuffer();

function setup() {
  const dir = mkdtempSync(path.join(tmpdir(), 'ww-book-entry-'));
  const publicDir = path.join(dir, 'public');
  const bibliographyPath = path.join(publicDir, 'library', 'research', 'book-bibliography.json');
  mkdirSync(path.dirname(bibliographyPath), { recursive: true });
  mkdirSync(path.join(publicDir, 'library', 'book-covers'), { recursive: true });
  mkdirSync(path.join(publicDir, 'assets'), { recursive: true });
  writeFileSync(bibliographyPath, JSON.stringify({ 'WW-BIB-EXIST': { coverNote: '已有条目' } }, null, 2));
  const store = createStore({ dataFile: path.join(dir, 'data', 'records.json'), seedFile: SEED_FILE });
  store.load();
  return { dir, publicDir, bibliographyPath, store, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function payload(overrides = {}) {
  return {
    bookTitles: { chinese: '台江苗族服饰文化研究', foreign: 'A Study on the Culture of Hmong Costume', subtitle: '基于纪录语言学的方法', language: 'zh' },
    contributors: [{ role: '著者', name: '陈国玲' }],
    edition: { publisher: '社会科学文献出版社', place: '北京', year: '2025', statement: '初版', isbn: ['978-7-5228-4671-2'], source: 'https://example.org/record' },
    pages: '309页', binding: '平装', language: '中文', series: '',
    ethnicities: ['ethnic-09'], culturalGroups: [],
    introduction: { text: '本书以贵州台江苗族服饰为研究对象。', source: '出版社官网', url: 'https://example.org/intro' },
    toc: [{ title: '导论', level: 1, page: '1' }],
    tocSource: '版权页',
    coverNote: '飞书附件原图 · 四锚点裁切',
    sourceUrl: 'https://example.org/record',
    cover: { name: 'book-taijiang-hmong.webp', anchors: [[151, 107], [939, 120], [883, 1368], [48, 1267]], original: fakeWebp.toString('base64'), cut: fakeWebp.toString('base64') },
    ...overrides,
  };
}

test('书目创建写入档案条目、书目著录与透明封面，并登记封面清单', async () => {
  const ctx = setup();
  try {
    const result = await createBookEntry({ publicDir: ctx.publicDir, bibliographyPath: ctx.bibliographyPath, input: payload(), store: ctx.store, actorId: null });
    assert.match(result.record.id, /^WW-[A-Z0-9]+(?:-[A-Z0-9]+)*$/);
    assert.equal(result.record.collection_id, 'costume_books');
    assert.equal(result.record.title, '台江苗族服饰文化研究');
    assert.deepEqual(result.record.ethnicities, ['ethnic-09']);
    assert.deepEqual(result.record.media, [{ path: '/assets/book-taijiang-hmong.webp', role: 'source', label: '封面', focus: { x: 50, y: 50 } }]);
    assert.match(result.record.notes, /出版社：社会科学文献出版社/);
    assert.match(result.record.notes, /ISBN：978-7-5228-4671-2/);

    assert.equal(result.bibliography.contributors[0].name, '陈国玲');
    assert.deepEqual(result.bibliography.editions[0].isbn, ['978-7-5228-4671-2']);
    assert.equal(result.bibliography.toc[0].page, '1');
    assert.deepEqual(result.cover.anchors, [[151, 107], [939, 120], [883, 1368], [48, 1267]]);

    assert.ok(existsSync(path.join(ctx.publicDir, 'assets', 'book-taijiang-hmong.webp')));
    assert.ok(existsSync(path.join(ctx.publicDir, 'library', 'book-covers', 'book-taijiang-hmong.webp')));
    assert.deepEqual(JSON.parse(readFileSync(path.join(ctx.publicDir, 'library', 'book-covers', 'manifest.json'), 'utf8')), ['book-taijiang-hmong.webp']);

    const saved = JSON.parse(readFileSync(ctx.bibliographyPath, 'utf8'));
    assert.ok(saved['WW-BIB-EXIST'], '既有著录不得丢失');
    assert.equal(saved[result.record.id].coverNote, '飞书附件原图 · 四锚点裁切');
  } finally {
    ctx.cleanup();
  }
});

test('自定义编号生效且重复编号在写盘前被拒绝', async () => {
  const ctx = setup();
  try {
    const first = await createBookEntry({ publicDir: ctx.publicDir, bibliographyPath: ctx.bibliographyPath, input: payload({ id: 'WW-BIB-TJMZ-2025' }), store: ctx.store, actorId: null });
    assert.equal(first.record.id, 'WW-BIB-TJMZ-2025');
    await assert.rejects(
      () => createBookEntry({ publicDir: ctx.publicDir, bibliographyPath: ctx.bibliographyPath, input: payload({ id: 'WW-BIB-TJMZ-2025', cover: undefined }), store: ctx.store, actorId: null }),
      error => error instanceof BookEntryError && error.status === 409,
    );
  } finally {
    ctx.cleanup();
  }
});

test('记录创建失败时回滚已落盘的封面与清单', async () => {
  const ctx = setup();
  try {
    await assert.rejects(
      () => createBookEntry({ publicDir: ctx.publicDir, bibliographyPath: ctx.bibliographyPath, input: payload({ id: 'bad-id' }), store: ctx.store, actorId: null }),
      error => error instanceof BookEntryError || error.name === 'ValidationError',
    );
    assert.equal(existsSync(path.join(ctx.publicDir, 'assets', 'book-taijiang-hmong.webp')), false);
    assert.equal(existsSync(path.join(ctx.publicDir, 'library', 'book-covers', 'book-taijiang-hmong.webp')), false);
    assert.deepEqual(JSON.parse(readFileSync(path.join(ctx.publicDir, 'library', 'book-covers', 'manifest.json'), 'utf8')), []);
  } finally {
    ctx.cleanup();
  }
});

test('封面文件名、锚点与图片字节均受校验', async () => {
  const ctx = setup();
  const base = { publicDir: ctx.publicDir, bibliographyPath: ctx.bibliographyPath, store: ctx.store, actorId: null };
  try {
    const cases = [
      [{ cover: { ...payload().cover, name: '../escape.webp' } }, /封面文件名/],
      [{ cover: { ...payload().cover, anchors: [[0, 0], [1, 1]] } }, /四个角点/],
      [{ cover: { ...payload().cover, cut: Buffer.from('not-a-webp').toString('base64') } }, /WebP/],
      [{ bookTitles: { chinese: '', foreign: '', subtitle: '', language: '' } }, /至少填写一项/],
      [{ ethnicities: ['苗族'] }, /民族\[0\] 编号无效/],
    ];
    for (const [overrides, pattern] of cases) {
      await assert.rejects(() => createBookEntry({ ...base, input: payload(overrides) }), error => error instanceof BookEntryError && pattern.test(error.message), pattern.source);
    }
  } finally {
    ctx.cleanup();
  }
});

test('不同书名仍能识别缩放、调亮和重新编码的封面，复核前不写盘',async t=>{
  const ctx=setup();
  t.after(ctx.cleanup);
  const path1=path.join(ROOT,'public/assets/zotero-hulsbumz.webp');
  const cover=async(name,photo)=>{
    const bytes=(await photo.webp({quality:70}).toBuffer()).toString('base64');
    return {name,cut:bytes,original:bytes};
  };
  const first=await createBookEntry({...ctx,input:{id:'WW-BIB-COVER-A',bookTitles:{chinese:'再见传统·叁'},
    cover:await cover('book-test-a.webp',sharp(path1))}});
  const input={bookTitles:{chinese:'另一种写法'},cover:await cover('book-test-b.webp',
    sharp(path1).resize(210).linear(1,15))};
  const count=ctx.store.count();
  await assert.rejects(createBookEntry({...ctx,input}),e=>e.status===409&&e.matches.some(hit=>
    hit.id===first.record.id&&hit.reasons.includes('封面高度相似')));
  assert.equal(ctx.store.count(),count);
  assert.equal(existsSync(path.join(ctx.publicDir,'assets',input.cover.name)),false);
  await createBookEntry({...ctx,input:{...input,reviewedBooks:[first.record.id]}});
  assert.equal(ctx.store.count(),count+1);
});

test('两个窗口同时录入同一书号，第二个窗口先复核，已核对的其他编号不能代替',async t=>{
  const ctx=setup();
  t.after(ctx.cleanup);
  const add=(id,isbn)=>createBookEntry({...ctx,input:{id,bookTitles:{chinese:id},edition:{isbn:[isbn]},reviewedBooks:['WW-BIB-OTHER']}});
  const [a,b]=await Promise.allSettled([add('WW-BIB-FIRST','7-108-01739-3'),add('WW-BIB-SECOND','9787108017390')]);
  assert.equal(a.status,'fulfilled');
  assert.equal(b.status,'rejected');
  assert.equal(b.reason.status,409);
  assert.deepEqual(b.reason.matches[0].reasons,['ISBN 相同']);
  assert.ok(!ctx.store.get('WW-BIB-SECOND'));
});
