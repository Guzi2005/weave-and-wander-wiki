import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rename, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { buildServer } from '../server.mjs';
import { createStore } from '../lib/store.mjs';
import { createAdminPageStore, ADMIN_PAGE_FILE_LIMIT } from '../lib/admin-page-store.mjs';
import { PAGE_TYPES, PAGE_CATEGORIES, PAGE_STATUSES } from '../public/library/admin-page-fields.js';

const ROOT = '/api/admin/page-workspace';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const uploadBody = (bytes = PNG, name = '图片.png', mime = 'image/png') => ({ name, mime, base64: bytes.toString('base64') });
const users = {
  editor: { id: 'editor', role: 'admin', permissions: ['content'] },
  reader: { id: 'reader', role: 'reader', permissions: ['content'] },
  reviewer: { id: 'reviewer', role: 'admin', permissions: ['reviews'] },
  ungranted: { id: 'ungranted', role: 'admin', permissions: [] },
};

// Every writable/readable data source is created here; never use the real records or media.
async function fixture(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'wiki-private-pages-'));
  const accountDirectory = path.join(dir, 'private accounts');
  await mkdir(accountDirectory);
  const accountFile = path.join(accountDirectory, 'accounts.sqlite');
  const dataFile = path.join(dir, 'records.json');
  await writeFile(dataFile, JSON.stringify({ records: [{ id: 'PUBLIC-001', title: '公开条目', notes: '公开笔记', media: [], source: {} }], questions: [] }));
  const recordsStore = createStore({ dataFile, seedFile: path.join(dir, 'unused-seed.json') });
  let server, base;
  async function start() {
    recordsStore.load();
    server = buildServer(recordsStore, {
      accountFile, mediaDir: path.join(dir, 'media'),
      auth: { current: req => users[req.headers['x-fixture-user']] || null },
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  }
  const close = () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  t.after(async () => { if (server?.listening) await close(); await rm(dir, { recursive: true, force: true }); });
  await start();
  const request = (method, route = ROOT, body, actor = 'editor', headers = {}) => fetch(base + route, {
    method, headers: { 'Content-Type': 'application/json', 'x-fixture-user': actor, ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const json = async (method, body, expected = 200, route = ROOT) => {
    const response = await request(method, route, body);
    const result = await response.json();
    assert.equal(response.status, expected, JSON.stringify(result));
    return result;
  };
  return {
    dir, accountFile, accountDirectory, dataFile, recordsStore, request, json,
    privateFile: path.join(accountDirectory, 'admin-page-workspace.json'),
    get base() { return base; },
    reload: async () => { await close(); await start(); },
  };
}

async function upload(f, body = uploadBody()) {
  return (await f.json('POST', body, 201, ROOT + '/files')).file;
}

async function draft(f, fields = {}) {
  return (await f.json('POST', { title: '待收集资料', ...fields }, 201)).item;
}

const changes = (...items) => ({ items });

test('workspace and attachments share the existing admin/content gates and local-write guard', async t => {
  const f = await fixture(t);
  const file = await upload(f);
  for (const [actor, expected] of [['', 401], ['reader', 403], ['reviewer', 403], ['ungranted', 403]]) {
    for (const [method, route, body] of [
      ['GET', ROOT], ['POST', ROOT, { title: '不应保存' }],
      ['PATCH', ROOT, changes({ id: '#/asset/x', revision: 0, notes: '不应保存' })],
      ['POST', ROOT + '/files', uploadBody()], ['GET', file.url], ['HEAD', file.url],
    ]) {
      const response = await f.request(method, route, body, actor);
      await response.arrayBuffer();
      assert.equal(response.status, expected, `${actor || 'anonymous'} ${method} ${route}`);
    }
  }
  for (const [method, route, body] of [
    ['POST', ROOT, { title: '拒绝跨源' }], ['PATCH', ROOT, changes({ id: '#/asset/x', revision: 0 })],
    ['POST', ROOT + '/files', uploadBody()],
  ]) {
    const response = await f.request(method, route, body, 'editor', { Origin: 'https://attacker.invalid' });
    assert.equal(response.status, 403);
    await response.arrayBuffer();
  }
  const hostileHost = await new Promise((resolve, reject) => {
    const req = httpRequest(f.base + file.url, { headers: { Host: 'attacker.invalid', 'x-fixture-user': 'editor' } }, response => {
      response.resume(); response.on('end', () => resolve(response.statusCode));
    });
    req.on('error', reject); req.end();
  });
  assert.equal(hostileHost, 403);
  assert.deepEqual(await f.json('GET'), { items: [] });
});

test('create, field-merge PATCH, initial revision zero, and pending attachments survive reload', async t => {
  const f = await fixture(t);
  const file = await upload(f);
  const pending = await upload(f, uploadBody(Buffer.from('尚未提交表单的原文'), '待保存.txt', 'text/plain'));
  const first = await draft(f, {
    title: '  展览网站  ', type: '网站', category: '馆藏数据库', status: '待核实',
    tags: [' 丝绸 ', '馆藏', '丝绸'], sourceUrl: 'https://example.org/collection?q=1',
    excerpt: ' 原文逐字保留\n', notes: '独立整理笔记\n', uncertainties: '年代待查', attachments: [file],
    links: [{ target: '#/research/calendar/entries/new-year', label: '相关节日' }],
  });
  assert.match(first.id, /^draft:[a-f0-9-]{36}$/);
  assert.equal(first.revision, 1);
  assert.ok(Number.isFinite(Date.parse(first.updatedAt)));
  assert.equal(first.title, '展览网站');
  assert.deepEqual(first.tags, ['丝绸', '馆藏']);
  assert.equal(first.excerpt, ' 原文逐字保留\n');
  const second = await draft(f, { title: '另一条资料' });
  const { items: [patched] } = await f.json('PATCH', changes({ id: first.id, revision: 1, notes: '修改的独立笔记' }));
  assert.deepEqual({ ...patched, revision: 1, updatedAt: first.updatedAt, notes: first.notes }, first);
  assert.equal(patched.revision, 2);
  const existing = { id: '#/asset/PUBLIC-001', revision: 0, title: '公开条目的私有管理标题', type: '展品', category: '服装', links: [{ target: first.id, label: '来源' }] };
  const result = await f.json('PATCH', changes(existing));
  assert.equal(result.items.length, 1, 'PATCH only returns modified items');
  assert.equal(result.items[0].revision, 1);
  assert.equal(result.items[0].title, existing.title);
  assert.equal(result.items[0].type, '展品');
  const beforeReload = await f.json('GET');
  await f.reload();
  assert.deepEqual(await f.json('GET'), beforeReload);
  const saved = await f.json('PATCH', changes({ id: second.id, revision: 1, attachments: [{ id: pending.id }] }));
  assert.deepEqual(saved.items[0].attachments, [pending]);
  assert.equal(await (await f.request('GET', pending.url)).text(), '尚未提交表单的原文');
  assert.equal(f.recordsStore.get('PUBLIC-001').record.title, '公开条目');
  assert.ok((await readdir(f.accountDirectory)).includes('admin-page-workspace.json'));
  assert.equal((await readdir(f.dir)).includes('admin-page-workspace.json'), false);
});

test('batch conflicts and validation failures are atomic; concurrent same-revision writes conflict', async t => {
  const f = await fixture(t);
  const a = await draft(f), b = await draft(f, { title: '第二条' });
  const before = await f.json('GET');
  const disk = await readFile(f.privateFile, 'utf8');
  await f.json('PATCH', changes({ id: a.id, revision: 1, notes: '必须回滚' }, { id: b.id, revision: 0, notes: '冲突' }), 409);
  await f.json('PATCH', changes({ id: a.id, revision: 1, notes: '必须回滚' }, { id: b.id, revision: 1, type: '网站', category: '服装' }), 400);
  await f.json('PATCH', changes({ id: a.id, revision: 1 }, { id: a.id, revision: 1 }), 400);
  await f.json('PATCH', changes({ id: a.id, revision: 1, updatedAt: '伪造系统日期' }), 400);
  for (const revision of [undefined, null, -1, 1.1, '1', Number.MAX_SAFE_INTEGER]) {
    await f.json('PATCH', changes({ id: a.id, revision, notes: '无效修订号' }), 400);
  }
  await f.json('PATCH', { items: [] }, 400);
  await f.json('PATCH', changes(...Array.from({ length: 101 }, (_, n) => ({ id: '#/asset/' + n, revision: 0 }))), 400);
  assert.deepEqual(await f.json('GET'), before);
  assert.equal(await readFile(f.privateFile, 'utf8'), disk);
  const good = await f.json('PATCH', changes({ id: a.id, revision: 1, notes: 'A' }, { id: b.id, revision: 1, notes: 'B' }));
  assert.deepEqual(good.items.map(item => [item.id, item.revision]), [[a.id, 2], [b.id, 2]]);
  const race = await Promise.all(['先', '后'].map(notes => f.request('PATCH', ROOT, changes({ id: a.id, revision: 2, notes }))));
  assert.deepEqual(race.map(response => response.status).sort(), [200, 409]);
  await Promise.all(race.map(response => response.json()));
  await f.json('PATCH', changes({ id: '#/asset/unmanaged', revision: 1, title: '首次必须为零' }), 409);
  assert.equal((await f.json('GET')).items.find(item => item.id === a.id).revision, 3);
  assert.equal((await readdir(f.accountDirectory)).some(name => name.endsWith('.tmp')), false);
});

test('shared type/category/status choices, separated text limits, URL validation, and immutable properties', async t => {
  const f = await fixture(t);
  for (const type of PAGE_TYPES) {
    const item = await draft(f, { type, category: PAGE_CATEGORIES[type][0] });
    assert.equal(item.type, type);
    assert.equal(item.category, PAGE_CATEGORIES[type][0]);
  }
  for (const status of PAGE_STATUSES) assert.equal((await draft(f, { status })).status, status);
  const limitText = '文'.repeat(40000);
  const long = await draft(f, { title: '标'.repeat(120), excerpt: limitText, notes: limitText, uncertainties: limitText });
  assert.equal(long.excerpt.length, 40000);
  assert.equal(long.notes.length, 40000);
  assert.equal(long.uncertainties.length, 40000);
  assert.equal((await draft(f, { type: '', category: '' })).type, '');
  const invalid = [
    { title: '' }, { title: '  ' }, { title: 'x'.repeat(121) }, { title: 2 },
    { type: '任意类型' }, { type: null }, { type: '网站', category: '服装' }, { type: '', category: '其他' },
    { status: '' }, { status: '已发布' }, { tags: '丝绸' }, { tags: [null] }, { tags: [''] },
    { tags: Array(31).fill('重复') }, { tags: ['x'.repeat(41)] }, { excerpt: 'x'.repeat(40001) },
    { notes: 'x'.repeat(40001) }, { uncertainties: 'x'.repeat(40001) }, { excerpt: null },
    { sourceUrl: 'javascript:alert(1)' }, { sourceUrl: 'file:///etc/passwd' }, { sourceUrl: 'data:text/html,x' },
    { sourceUrl: '/relative' }, { sourceUrl: 'https://' }, { sourceUrl: 'https://exa\nmple.org' },
    { id: 'draft:' + randomUUID() }, { revision: 88 }, { updatedAt: '伪造日期' }, { unexpected: true },
  ];
  const before = await f.json('GET');
  for (const fields of invalid) await f.json('POST', { title: '无效记录', ...fields }, 400);
  await f.json('POST', {}, 400);
  await f.json('POST', null, 400);
  await f.json('PATCH', { items: null }, 400);
  assert.deepEqual(await f.json('GET'), before);
  const malformed = await fetch(f.base + ROOT, { method: 'POST', headers: { 'x-fixture-user': 'editor' }, body: '{broken' });
  assert.equal(malformed.status, 400);
  await malformed.json();
});

test('safe site IDs include topic/calendar/technique routes; invalid IDs and self/dangling links are rejected', async t => {
  const f = await fixture(t);
  const ids = [
    '#/asset/PUBLIC-001', '#/research/books/entries/book-1', '#/atlas/category/' + encodeURIComponent('服装'),
    '#/culture/mosuo', '#/region/world-156', '#/ethnic/ethnic-01', '#/topic/collections',
    '#/calendar/new-year', '#/technique/weaving', '#/research/calendar/entries/new-year',
    '#/research/techniques/element/001', '#/research/techniques/concept/weaving', '#/research',
  ];
  const result = await f.json('PATCH', changes(...ids.map(id => ({ id, revision: 0, title: '现有页面' }))));
  assert.deepEqual(result.items.map(item => item.id), ids);
  const invalidIds = ['', 'javascript:alert(1)', 'https://example.org', '#//example.org', '#/admin/access', '#/asset/..', '#/asset/%2e%2e', '#/asset/a?x=1', '#/asset/a#fragment', '#/asset/a/b/../x', '#/asset/a%2Fb', '#/asset/a%5Cb', '#/asset/%00', '#/asset/%252e%252e', '#/asset/%', 'draft:not-a-uuid', 'draft:' + randomUUID()];
  for (const id of invalidIds) await f.json('PATCH', changes({ id, revision: 0, title: '非法编号' }), 400);
  const a = await draft(f), b = await draft(f);
  for (const target of [...invalidIds, a.id]) {
    await f.json('PATCH', changes({ id: a.id, revision: 1, links: [{ target, label: '关系' }] }), 400);
  }
  await f.json('PATCH', changes({ id: '#/asset/PUBLIC-001', revision: 1, links: [{ target: '#/asset/%50UBLIC-001', label: '编码后的自己' }] }), 400);
  await f.json('PATCH', changes({ id: a.id, revision: 1, links: [{ target: b.id, label: 'x'.repeat(81) }] }), 400);
  await f.json('PATCH', changes({ id: a.id, revision: 1, links: [{ target: b.id, label: '有效', path: '../private' }] }), 400);
  const good = await f.json('PATCH', changes({ id: a.id, revision: 1, links: [{ target: b.id, label: '参考' }, { target: '#/topic/collections', label: '' }] }));
  assert.equal(good.items[0].links.length, 2);
});

test('private uploads accept supported signatures, safe disposition, and persisted metadata without a saved form', async t => {
  const f = await fixture(t);
  const formats = [
    [PNG, '展品 "图" (1).png', 'image/png'],
    [Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2Q==', 'base64'), '图片.jpeg', 'image/jpeg'],
    [Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64'), '图片.gif', 'image/gif'],
    [Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64'), '图片.webp', 'image/webp'],
    [Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n'), '展览目录.pdf', 'application/pdf'],
    [Buffer.from('\ufeff原文\n署名：作者\r\n'), '原文.txt', 'text/plain'],
  ];
  const files = [];
  for (const [bytes, name, mime] of formats) {
    const file = await upload(f, uploadBody(bytes, name, mime));
    assert.deepEqual(Object.keys(file).sort(), ['id', 'mime', 'name', 'size', 'url']);
    assert.equal(file.size, bytes.length);
    assert.equal(file.url, ROOT + '/files/' + file.id);
    assert.equal(JSON.stringify(file).includes(f.dir), false);
    files.push(file);
  }
  await f.reload();
  assert.deepEqual(await f.json('GET'), { items: [] }, 'uploads need not belong to a saved form');
  for (let index = 0; index < files.length; index++) {
    const response = await f.request('GET', files[index].url);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
    assert.ok(response.headers.get('content-type').startsWith(formats[index][2]));
    assert.match(response.headers.get('content-disposition'), formats[index][2].startsWith('image/') ? /^inline;/ : /^attachment;/);
    assert.match(response.headers.get('content-disposition'), /filename\*=UTF-8''/);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), formats[index][0]);
  }
  const header = await f.request('HEAD', files[0].url);
  assert.equal(header.status, 200);
  assert.equal(Number(header.headers.get('content-length')), PNG.length);
  assert.equal((await header.arrayBuffer()).byteLength, 0);
  const saved = await draft(f, { attachments: files.map(file => ({ id: file.id })) });
  assert.deepEqual(saved.attachments, files);
});

test('upload MIME/magic/base64/UTF-8/filename validation and exact 8 MiB limit', async t => {
  const f = await fixture(t);
  const invalid = [
    uploadBody(PNG, 'fake.jpg', 'image/jpeg'), uploadBody(PNG, 'fake.png', 'text/plain'),
    uploadBody(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'x.svg', 'image/svg+xml'),
    uploadBody(Buffer.from('<html>active</html>'), 'x.html', 'text/html'),
    uploadBody(Buffer.from('MZ\0executable'), 'x.exe', 'application/octet-stream'),
    uploadBody(Buffer.from('harmless'), 'x.exe', 'text/plain'),
    uploadBody(Buffer.from([0x89, 0x50, 0x4e, 0x47]), 'fake.png', 'image/png'),
    uploadBody(Buffer.from('GIF8invalidbinary'), 'fake.gif', 'image/gif'),
    uploadBody(Buffer.from('RIFFxxxxWEBPxxxxxxxx'), 'fake.webp', 'image/webp'),
    uploadBody(Buffer.from('%PDF-no valid header'), 'fake.pdf', 'application/pdf'),
    uploadBody(Buffer.from([0xc3, 0x28]), 'invalid.txt', 'text/plain'),
    uploadBody(Buffer.from('NUL\0'), 'binary.txt', 'text/plain'),
    uploadBody(Buffer.from('<p>renamed html</p>'), 'markup.txt', 'text/plain'),
    uploadBody(Buffer.from('<svg/>'), 'vector.txt', 'text/plain'),
    uploadBody(Buffer.from('#!/bin/sh\ncommand'), 'script.txt', 'text/plain'),
    uploadBody(PNG, '../private.png'), uploadBody(PNG, 'C:\\private.png'), uploadBody(PNG, 'name\r\ninject.png'),
    { ...uploadBody(), base64: 'Zh==' }, { ...uploadBody(), base64: ' Zg==' },
    { ...uploadBody(), base64: 'Zg' }, { ...uploadBody(), base64: '----' }, { ...uploadBody(), base64: 'Zg===' },
    { ...uploadBody(), base64: 'data:image/png;base64,' + PNG.toString('base64') },
    { ...uploadBody(), base64: '' }, { ...uploadBody(), path: '../outside' },
  ];
  for (const body of invalid) await f.json('POST', body, 400, ROOT + '/files');
  const limit = Buffer.alloc(ADMIN_PAGE_FILE_LIMIT, 97);
  const file = await upload(f, uploadBody(limit, 'limit.txt', 'text/plain'));
  assert.equal(file.size, ADMIN_PAGE_FILE_LIMIT);
  await f.json('POST', uploadBody(Buffer.alloc(ADMIN_PAGE_FILE_LIMIT + 1, 97), 'too-large.txt', 'text/plain'), 400, ROOT + '/files');
  await f.json('POST', uploadBody(Buffer.alloc(10 * 1024 * 1024, 97), 'body-too-large.txt', 'text/plain'), 400, ROOT + '/files');
  assert.equal((await readdir(path.join(f.accountDirectory, 'admin-page-files'))).length, 1);
});

test('only real indexed attachments are accepted; metadata and arbitrary download paths cannot be injected', async t => {
  const f = await fixture(t);
  const file = await upload(f);
  const cases = [
    [{ id: '../accounts.sqlite' }], [{ id: randomUUID() }], [file.id], [null],
    [{ ...file, url: '/media/public.png' }], [{ ...file, name: 'renamed.png' }],
    [{ ...file, mime: 'text/html' }], [{ ...file, size: 1 }], [{ ...file, path: '/etc/passwd' }], [file, file],
  ];
  for (const attachments of cases) await f.json('POST', { title: '注入测试', attachments }, 400);
  const missingFile = await upload(f);
  await rm(path.join(f.accountDirectory, 'admin-page-files', missingFile.id));
  await f.json('POST', { title: '文件已丢失', attachments: [missingFile] }, 400);
  for (const id of ['not-a-uuid', '%2e%2e%2faccounts.sqlite', '%2Fetc%2Fpasswd', file.id + '.png']) {
    const response = await f.request('GET', ROOT + '/files/' + id);
    assert.equal(response.status, 400);
    await response.json();
  }
  assert.equal((await f.request('GET', ROOT + '/files/' + randomUUID())).status, 404);
  const saved = await draft(f, { attachments: [file] });
  assert.deepEqual(saved.attachments, [file]);
  assert.equal((await f.request('DELETE', file.url)).status, 405);
  assert.equal((await f.request('DELETE')).status, 405);
  assert.equal((await f.request('GET', file.url)).status, 200);
});

test('bootstrap, record lists, exports and public static routes never contain private items or attachments', async t => {
  const f = await fixture(t);
  const originalRecords = await readFile(f.dataFile, 'utf8');
  const secret = 'PRIVATE-' + randomUUID();
  const file = await upload(f, uploadBody(Buffer.from(secret), secret + '.txt', 'text/plain'));
  const item = await draft(f, { title: secret, excerpt: secret, notes: secret, uncertainties: secret, attachments: [file] });
  await f.json('PATCH', changes({ id: '#/asset/PUBLIC-001', revision: 0, title: secret, notes: secret, attachments: [file] }));
  for (const route of ['/api/library/bootstrap', '/api/library/state', '/api/records', '/api/records/PUBLIC-001', '/api/research', '/api/export', '/api/game-export']) {
    const response = await f.request('GET', route, undefined, '');
    assert.equal(response.status, 200, route);
    const body = await response.text();
    for (const privateValue of [secret, item.id, file.id, file.url]) assert.equal(body.includes(privateValue), false, `${route} leaked ${privateValue}`);
  }
  for (const route of ['/admin-page-workspace.json', '/data/admin-page-workspace.json', '/admin-page-files/' + file.id, '/media/' + file.id + '.txt']) {
    const response = await f.request('GET', route, undefined, '');
    assert.equal(response.status, 404, route);
    assert.equal((await response.text()).includes(secret), false);
  }
  assert.equal(await readFile(f.dataFile, 'utf8'), originalRecords);
  for (const mediaDir of [f.accountDirectory, f.dir]) {
    assert.throws(() => buildServer(f.recordsStore, { accountFile: f.accountFile, mediaDir }), /私有工作区不能存放在公开资源目录/);
  }
});

test('failed atomic rename preserves memory, revisions and uploaded-file index', async t => {
  const f = await fixture(t);
  const workspace = createAdminPageStore(f.accountFile);
  const item = workspace.create({ title: '已持久化' });
  const file = workspace.upload(uploadBody());
  const saved = await readFile(f.privateFile, 'utf8');
  const backup = f.privateFile + '.backup';
  await rename(f.privateFile, backup);
  await mkdir(f.privateFile); // Force rename-to-file to fail, without touching permissions.
  assert.throws(() => workspace.patch(changes({ id: item.id, revision: 1, notes: '未持久化' })));
  assert.throws(() => workspace.create({ title: '未持久化的新条目' }));
  assert.throws(() => workspace.upload(uploadBody()));
  assert.deepEqual(workspace.list(), [item]);
  assert.deepEqual(await readdir(path.join(f.accountDirectory, 'admin-page-files')), [file.id]);
  assert.equal((await readdir(f.accountDirectory)).some(name => name.endsWith('.tmp')), false);
  await rm(f.privateFile, { recursive: true });
  await rename(backup, f.privateFile);
  assert.equal(await readFile(f.privateFile, 'utf8'), saved);
  assert.deepEqual(createAdminPageStore(f.accountFile).list(), [item]);
  assert.equal(workspace.patch(changes({ id: item.id, revision: 1, notes: '恢复后保存' }))[0].revision, 2);
});
