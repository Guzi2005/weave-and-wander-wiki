import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createAdminPageStore} from '../lib/admin-page-store.mjs';
import {collectionDate, parseCollectionCsv, collectionEntries, createPageIntake, readFeishuTable} from '../lib/page-intake.mjs';
import {buildServer} from '../server.mjs';
import {createStore} from '../lib/store.mjs';

async function fixture(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'ww-intake-test-'));
  t.after(() => rm(dir, {recursive: true, force: true}));
  return {dir, workspace: createAdminPageStore(path.join(dir, 'accounts.sqlite'))};
}
const row = (id, date, title = id) => ({记录ID: id, 标题: title, 采集日期: date, 网址: 'https://example.org/' + id, 类型: '网站', 原文摘录: '原始记载。'});
const env = {WIKI_AI_URL: 'https://model.example/chat/completions', WIKI_AI_MODEL: 'fixture'};
function model(_url, init) {
  const {messages} = JSON.parse(init.body);
  if (Array.isArray(messages[1].content)) return Promise.resolve(Response.json({choices: [{message: {content: JSON.stringify({text: '图中标注为棉。', uncertainties: '需对照图片'})}}]}));
  const {sources} = JSON.parse(messages[1].content);
  return Promise.resolve(Response.json({choices: [{message: {content: JSON.stringify({facts: sources.map((text, source) => ({target: 0, source, text: '根据资料整理的事实。', quote: text.slice(0, 100)}))})}}]}));
}

test('CSV 保留引号与多行原文，采集日期支持同日与合法日期并拒绝缺列', () => {
  const csv = '\ufeff记录ID,标题,采集日期,原文摘录\r\na,展览,2026/12/5,"第一行\n第二行，""原文"""\r\nb,技艺,2026-12-05,第二条\r\n';
  const {entries} = collectionEntries(parseCollectionCsv(csv));
  assert.equal(entries[0].excerpt, '第一行\n第二行，"原文"');
  assert.equal(entries[0].collectedAt, entries[1].collectedAt);
  assert.equal(collectionDate(Date.parse('2026-12-04T16:00:00Z')), '2026-12-05');
  for (const invalid of ['2026-02-30', '', 'not a date']) assert.throws(() => collectionDate(invalid));
  assert.throws(() => parseCollectionCsv('标题,网址\n测试,https://example.org'), /采集日期/);
  assert.throws(() => parseCollectionCsv('标题,采集日期\n"未结束,2026-12-05'), /引号/);
  assert.equal(collectionEntries([row('a', '2026-12-04'), row('b', '2026-12-05')], '2026-12-05').skipped, 1);
});

test('分类接受“类型 · 分类”写法并拒绝与类型不符的前缀', () => {
  const typed = {...row('a', '2026-12-05'), 类型: '展品', 分类: '展品 · 纹样'};
  assert.equal(collectionEntries([typed]).entries[0].category, '纹样');
  assert.equal(collectionEntries([{...typed, 分类: '纹样'}]).entries[0].category, '纹样');
  assert.throws(() => collectionEntries([{...typed, 分类: '网站 · 图像资源'}]), /不匹配/);
  assert.throws(() => collectionEntries([{...typed, 分类: '展品 · 馆藏数据库'}]), /类型或分类/);
});

test('增量导入不遗漏同日新行、重复导入幂等、采集更新不覆盖人工修改', async t => {
  const {workspace} = await fixture(t);
  const first = collectionEntries([row('a', '2026-12-05')]).entries;
  assert.equal(workspace.importEntries(first, '表A').created, 1);
  const both = collectionEntries([row('a', '2026-12-05'), row('b', '2026-12-05')]).entries;
  assert.deepEqual(workspace.importEntries(both, '表A'), {created: 1, updated: 0, unchanged: 1, conflicts: []});
  const item = workspace.list()[0];
  workspace.patch({items: [{id: item.id, revision: item.revision, notes: '人工补充，不得覆盖'}]});
  const updated = collectionEntries([{...row('a', '2026-12-05'), 调研笔记: '表中修改', 原文摘录: '新原文'}]).entries;
  assert.equal(workspace.importEntries(updated, '表A').conflicts[0].field, 'notes');
  assert.equal(workspace.list()[0].notes, '人工补充，不得覆盖');
  assert.equal(workspace.list()[0].excerpt, '新原文');
  assert.equal(workspace.list()[0].ai.state, 'pending');
  assert.throws(() => workspace.importEntries([...first, ...first], '表B'), /重复/);
  assert.equal(workspace.list().length, 2);
});

test('队列按采集日期执行，网页与图片转写分存、失败重试且不重复已完成项', async t => {
  const {workspace} = await fixture(t);
  workspace.importEntries(collectionEntries([row('late', '2026-12-05'), row('early', '2026-12-04')]).entries, '表');
  const early = workspace.list().find(item => item.title === 'early');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const file = workspace.upload({name: 'source.png', mime: 'image/png', base64: png.toString('base64')});
  workspace.patch({items: [{id: early.id, revision: early.revision, attachments: [file]}]});
  const order = []; let failLate = true;
  const intake = createPageIntake(workspace, {env, fetchModel: model, readPage: async url => {
    order.push(url.split('/').pop());
    if (url.endsWith('late') && failLate) throw new Error('抓取失败');
    return '网页记载为织物。';
  }});
  intake.start({readImages: true}); await intake.wait();
  assert.deepEqual(order, ['early', 'late']);
  const done = workspace.list().find(item => item.id === early.id);
  assert.equal(done.ai.state, 'needs_review');
  assert.equal(done.excerpt, '原始记载。');
  assert.equal(done.notes, '');
  assert.ok(done.ai.evidence.some(source => source.kind === 'ocr' && source.warning.includes('未经人工核对')));
  assert.equal(intake.status().failed, 1);
  intake.start(); await intake.wait(); assert.equal(order.length, 2);
  failLate = false; intake.start({retryFailures: true}); await intake.wait();
  assert.deepEqual(order, ['early', 'late', 'late']);
  assert.ok(workspace.list().every(item => item.ai.state === 'needs_review'));
  const current = workspace.list()[0];
  workspace.patch({items: [{id: current.id, revision: current.revision, excerpt: '更新后的原始资料'}]});
  assert.equal(workspace.list()[0].ai.state, 'pending');
});

test('处理期间编辑来源会丢弃过时结果并重新排队，不覆盖人工输入', async t => {
  const {workspace} = await fixture(t);
  const item = workspace.create({title: '并发样本', collectedAt: '2026-12-05', excerpt: '原始资料'});
  let release;
  const intake = createPageIntake(workspace, {env, fetchModel: async (...args) => { await new Promise(resolve => { release = resolve; }); return model(...args); }});
  intake.start();
  const running = workspace.list()[0];
  workspace.patch({items: [{id: item.id, revision: running.revision, excerpt: '人工更新'}]});
  release(); await intake.wait();
  assert.equal(workspace.list()[0].excerpt, '人工更新');
  assert.equal(workspace.list()[0].ai.state, 'pending');
  assert.match(workspace.list()[0].ai.error, /修改/);
});

test('飞书只走固定开放接口，跟随分页且不把令牌暴露给前端', async () => {
  const calls = [];
  const options = {env: {WIKI_FEISHU_APP_ID: 'test', WIKI_FEISHU_APP_SECRET: 'fixture-secret'}, fetchFeishu: async (url, init) => {
    calls.push({url, init});
    if (url.includes('/auth/')) return Response.json({code: 0, tenant_access_token: 'fixture-token'});
    const second = url.includes('page_token=next');
    return Response.json({code: 0, data: {items: [{record_id: second ? 'rec2' : 'rec1', fields: row(second ? '2' : '1', 1796400000000)}], has_more: !second, page_token: 'next'}});
  }};
  const result = await readFeishuTable('https://example.feishu.cn/base/bascnFixture?table=tblFixture', options);
  assert.equal(result.rows.length, 2);
  assert.ok(calls.every(call => call.url.startsWith('https://open.feishu.cn/open-apis/')));
  assert.equal(JSON.stringify(result).includes('fixture-token'), false);
  assert.equal(calls[1].init.headers.Authorization, 'Bearer fixture-token');
  await assert.rejects(readFeishuTable('http://127.0.0.1/base/x?table=tbl1', options), /飞书/);
});

test('导入和任务接口遵守 content 权限，未配置模型不发出来源请求', async t => {
  const {dir} = await fixture(t);
  const dataFile = path.join(dir, 'records.json');
  await writeFile(dataFile, '{"records":[],"questions":[]}');
  const store = createStore({dataFile, seedFile: dataFile}); store.load();
  let user = {role: 'reader'};
  const server = buildServer(store, {accountFile: path.join(dir, 'accounts.sqlite'), mediaDir: path.join(dir, 'media'), auth: {current: () => user}, aiOptions: {env: {}}});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port + '/api/admin/page-workspace';
  const post = (endpoint, body) => fetch(base + endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  const csv = '标题,采集日期,原文摘录\n演示,2026-12-05,原始记载';
  for (const endpoint of ['/import', '/sync', '/process', '/stop']) assert.equal((await post(endpoint, {csv})).status, 403);
  user = {role: 'admin', permissions: ['content']};
  assert.equal((await post('/import', {csv})).status, 200);
  const failed = await post('/process', {}); assert.equal(failed.status, 400); assert.match((await failed.json()).error, /配置/);
  assert.equal((await (await fetch(base + '/intake')).json()).configured, false);
});
