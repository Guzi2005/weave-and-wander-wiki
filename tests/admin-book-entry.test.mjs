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

// 仅校验 RIFF/WEBP 魔数的最小占位图，裁切本身由浏览器 canvas 完成。
const fakeWebp = Buffer.concat([
  Buffer.from('RIFF', 'ascii'), Buffer.from([0x1a, 0, 0, 0]), Buffer.from('WEBP', 'ascii'), Buffer.from('VP8 ', 'ascii'), Buffer.alloc(16),
]);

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
