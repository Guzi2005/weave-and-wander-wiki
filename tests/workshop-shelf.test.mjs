import test from 'node:test';
import assert from 'node:assert/strict';
import { createShelf, SHELF_KEY, SHELF_LIMIT } from '../public/experience/shelf-store.js';

function memoryStorage(initial = {}, { failRead = false, failWrite = false } = {}) {
  const values = new Map(Object.entries(initial).map(([key, value]) => [key, String(value)]));
  let writes = 0;
  return {
    getItem(key) {
      if (failRead) throw new Error('storage blocked');
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      if (failWrite) throw new Error('storage blocked');
      writes += 1;
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
    get writes() {
      return writes;
    },
    raw(key = SHELF_KEY) {
      return values.has(key) ? values.get(key) : null;
    },
  };
}

function storedEntries(storage) {
  return JSON.parse(storage.getItem(SHELF_KEY) ?? '[]');
}

test('备份恢复会合并作品，任一条目无效时不会部分写入', () => {
  const storage = memoryStorage(), shelf = createShelf(storage);
  const kept = shelf.put({id:'kept', kind:'palette', name:'保留', payload:{colors:['#111111']}});
  const before = storage.raw(), writes = storage.writes;
  assert.throws(() => shelf.restore([
    {id:'new', kind:'drawing', name:'新稿', payload:{}},
    {id:'invalid', kind:'drawing', name:'', payload:{}}
  ]));
  assert.equal(storage.raw(), before);
  assert.equal(storage.writes, writes);
  shelf.restore([{id:'new', kind:'drawing', name:'新稿', payload:{}}]);
  assert.deepEqual(shelf.list().map(row=>row.id), ['kept','new']);
  assert.deepEqual(shelf.list()[0], kept);
  shelf.restore([{id:'new', kind:'drawing', name:'更新', payload:{revision:2}}]);
  assert.equal(shelf.list().length, 2);
  assert.equal(shelf.list()[1].name, '更新');
});

test('常量与空缓存：使用固定键和 4 MiB 上限', () => {
  assert.equal(SHELF_KEY, 'ww.workshop.shelf.v1');
  assert.equal(SHELF_LIMIT, 4 * 1024 * 1024);

  const storage = memoryStorage();
  const shelf = createShelf(storage);
  assert.deepEqual(shelf.list(), []);
  assert.deepEqual(shelf.usage(), { bytes: 0, limit: SHELF_LIMIT, count: 0 });
});

test('保存后重新加载：保留作品元数据与 payload', () => {
  const storage = memoryStorage();
  const shelf = createShelf(storage);
  const payload = {
    background: '#f4efe6',
    stripes: [{ color: '#a33b2c', width: 3 }, { color: '#203a43', width: 1 }],
    note: null,
  };

  const saved = shelf.put({ id: 'palette-dusk', kind: 'palette', name: '暮色条纹', payload });
  assert.equal(saved.id, 'palette-dusk');
  assert.equal(saved.kind, 'palette');
  assert.equal(saved.name, '暮色条纹');
  assert.deepEqual(saved.payload, payload);
  assert.equal(saved.createdAt, saved.updatedAt);
  assert.ok(Number.isFinite(Date.parse(saved.createdAt)));

  payload.stripes.push({ color: '#ffffff', width: 1 });
  assert.equal(saved.payload.stripes.length, 2, '保存时应复制调用方传入的 payload');

  const reloaded = createShelf(storage);
  assert.deepEqual(reloaded.list(), [saved]);
  assert.equal(reloaded.usage().count, 1);
  assert.equal(
    reloaded.usage().bytes,
    new TextEncoder().encode(storage.getItem(SHELF_KEY)).byteLength,
  );
  assert.deepEqual(storedEntries(storage), [saved]);
});

test('更新作品：稳定 id、保留 createdAt、刷新 updatedAt 且不新增条目', () => {
  const storage = memoryStorage();
  const shelf = createShelf(storage);
  const first = shelf.put({
    kind: 'drawing',
    name: '初稿',
    payload: { strokes: [{ points: [[0, 0], [10, 10]], color: '#111111' }] },
  });

  const updated = shelf.put({
    id: first.id,
    kind: 'palette',
    name: '定稿配色',
    payload: { colors: ['#a33b2c', '#f4efe6'] },
  });

  assert.equal(updated.id, first.id);
  assert.equal(updated.createdAt, first.createdAt);
  assert.ok(Date.parse(updated.updatedAt) > Date.parse(first.updatedAt));
  assert.equal(updated.kind, 'palette');
  assert.equal(updated.name, '定稿配色');
  assert.equal(shelf.list().length, 1);
  assert.deepEqual(createShelf(storage).list(), [updated]);
});

test('删除作品：返回删除状态，移除后可从新实例读取到空列表', () => {
  const storage = memoryStorage();
  const shelf = createShelf(storage);
  const palette = shelf.put({ kind: 'palette', name: '配色', payload: { colors: [] } });
  const drawing = shelf.put({ kind: 'drawing', name: '图样', payload: { strokes: [] } });

  assert.equal(shelf.remove(palette.id), true);
  assert.deepEqual(shelf.list().map((entry) => entry.id), [drawing.id]);
  assert.equal(shelf.remove(palette.id), false);
  assert.equal(createShelf(storage).list().length, 1);

  assert.equal(shelf.remove(drawing.id), true);
  assert.deepEqual(createShelf(storage).list(), []);
  assert.equal(shelf.usage().count, 0);
});

test('容量上限：超出 4 MiB 时原子拒绝，保留原有数据且不写入', () => {
  const storage = memoryStorage();
  const shelf = createShelf(storage);
  const existing = shelf.put({ kind: 'palette', name: '保留品', payload: { colors: ['#000000'] } });
  const before = storage.raw();
  const writesBefore = storage.writes;

  assert.throws(
    () => shelf.put({ kind: 'drawing', name: '超大图样', payload: { strokes: 'x'.repeat(SHELF_LIMIT) } }),
    /4 MiB|容量上限/,
  );

  assert.equal(storage.raw(), before, '超限拒绝不得改写 localStorage');
  assert.equal(storage.writes, writesBefore, '超限拒绝不得调用 setItem');
  assert.deepEqual(shelf.list(), [existing]);
  assert.equal(shelf.usage().count, 1);
});

test('条目上限：第 41 件新增作品被拒绝，已有作品仍可更新', () => {
  const storage = memoryStorage();
  const shelf = createShelf(storage);
  for (let index = 0; index < 40; index += 1) {
    shelf.put({ kind: 'palette', name: `配色 ${index}`, payload: { index } });
  }
  assert.equal(shelf.list().length, 40);
  const before = storage.raw();

  assert.throws(
    () => shelf.put({ kind: 'drawing', name: '第 41 件', payload: {} }),
    /40 件上限/,
  );
  assert.equal(storage.raw(), before);
  assert.equal(shelf.list().length, 40);

  const target = shelf.list()[0];
  const updated = shelf.put({
    id: target.id,
    kind: 'drawing',
    name: '更新已有作品',
    payload: { updated: true },
  });
  assert.equal(updated.id, target.id);
  assert.equal(updated.createdAt, target.createdAt);
  assert.equal(shelf.list().length, 40);
});

test('存储不可用：创建与读写操作抛出可读中文错误', () => {
  assert.throws(() => createShelf(null), /本地存储不可用/);

  const blocked = memoryStorage({}, { failRead: true, failWrite: true });
  const shelf = createShelf(blocked);
  assert.throws(() => shelf.list(), /本地存储不可用/);
  assert.throws(() => shelf.usage(), /本地存储不可用/);
  assert.throws(() => shelf.put({ kind: 'palette', name: '配色', payload: {} }), /本地存储不可用/);
  assert.throws(() => shelf.remove('missing'), /本地存储不可用/);

  const readOnly = memoryStorage({}, { failWrite: true });
  const writableRead = createShelf(readOnly);
  assert.throws(() => writableRead.put({ kind: 'drawing', name: '图样', payload: {} }), /本地存储不可用/);
  assert.equal(readOnly.raw(), null, '写入失败不得留下半成品');
});

test('损坏 JSON 与非法缓存结构：抛出中文错误且不覆盖数据', () => {
  for (const raw of ['{broken', '{}', 'null', JSON.stringify([{ id: 'only-id' }])]) {
    const storage = memoryStorage({ [SHELF_KEY]: raw });
    const shelf = createShelf(storage);
    assert.throws(() => shelf.list(), /缓存数据损坏/);
    assert.throws(() => shelf.usage(), /缓存数据损坏/);
    assert.throws(() => shelf.put({ kind: 'palette', name: '配色', payload: {} }), /缓存数据损坏/);
    assert.equal(storage.raw(), raw, '损坏数据不得被静默覆盖');
  }
});

test('字段校验：kind、name、payload 与 id 均按要求拒绝非法输入', () => {
  const storage = memoryStorage();
  const shelf = createShelf(storage);

  assert.throws(() => shelf.put({ kind: 'model', name: '错误类型', payload: {} }), /palette 或 drawing/);
  assert.throws(() => shelf.put({ kind: 'palette', name: 'x'.repeat(101), payload: {} }), /100/);
  assert.throws(() => shelf.put({ kind: 'palette', name: '   ', payload: {} }), /不能为空/);
  assert.throws(() => shelf.put({ kind: 'palette', name: 42, payload: {} }), /名称必须是文本/);
  assert.throws(() => shelf.put({ kind: 'palette', name: '正常', payload: undefined }), /JSON/);

  const cyclic = {};
  cyclic.self = cyclic;
  assert.throws(() => shelf.put({ kind: 'palette', name: '循环', payload: cyclic }), /JSON/);
  assert.throws(() => shelf.put({ kind: 'palette', name: '函数', payload: { callback() {} } }), /JSON/);

  assert.equal(shelf.list().length, 0, '所有非法写入都不得落盘');
  assert.equal(storage.raw(), null);

  const exactName = '纹'.repeat(100);
  const saved = shelf.put({ kind: 'palette', name: exactName, payload: { ok: true } });
  assert.equal(saved.name, exactName);
  const custom = shelf.put({ id: 'custom-01', kind: 'drawing', name: '自定义 ID', payload: { strokes: [] } });
  assert.equal(custom.id, 'custom-01');
});
