import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPageCatalog, mergePageRows, filterPageRows, pageEdges, PAGE_CATEGORIES, PAGE_TYPES, PAGE_STATUSES, TAG_COLORS, tagColor} from '../public/library/admin-page-model.js';

const bootstrap = {
  data: {records: [
    {id: 'WW-TEST-1', title: '测试服饰', record_type: 'ensemble', category: '服装', source: {url: 'https://example.org/source'}, media: [{path: '/assets/test.jpg'}]},
    {id: 'WW-TEST-2', title: '测试部件', record_type: 'component', category: '饰品', parent_id: 'WW-TEST-1', source: {}, media: []},
  ], assets: {'WW-TEST-2': {cover: '/assets/component-cover.png'}}},
  state: {records: {}, topics: [], trees: []},
};

function catalog() {
  return buildPageCatalog(bootstrap, [{id: 'test-exhibition', kind: 'exhibitions', title: '测试展览', url: 'https://example.org/exhibition', ensembleIds: ['WW-TEST-1']}]);
}

test('管理目录使用公开页真实关系与规范入口，分类不混用服饰类型', () => {
  const rows = catalog();
  const exhibition = rows.find(row => row.title === '测试展览');
  assert.equal(exhibition.id, '#/research/exhibitions/entries/test-exhibition');
  assert.equal(exhibition.href, exhibition.id);
  assert.equal(exhibition.type, '展览');
  assert.equal(exhibition.excerpt, '');
  assert.ok(exhibition.links.some(link => link.target === '#/asset/WW-TEST-1'));
  const garment = rows.find(row => row.id === '#/asset/WW-TEST-1');
  assert.equal(garment.cover, '/assets/test.jpg');
  assert.equal(garment.category, '服装');
  assert.equal(garment.status, '已录入');
  assert.equal(rows.find(row => row.id === '#/asset/WW-TEST-2').cover, '/assets/component-cover.png');
  assert.ok(rows.some(row => row.type === '技艺'));
  for (const row of rows) {
    assert.ok(PAGE_TYPES.includes(row.type));
    assert.ok(!row.category || PAGE_CATEGORIES[row.type].includes(row.category));
    assert.ok(PAGE_STATUSES.includes(row.status));
  }
});

test('工作区覆盖不重命名公开页，来源与研究笔记分离，草稿图片来自私有附件', () => {
  const rows = mergePageRows(catalog(), [
    {id: '#/asset/WW-TEST-1', title: '过期的管理名称', type: '网站', tags: ['刺绣'], status: '待核实', revision: 2, excerpt: '来源原文', notes: '人工判断'},
    {id: 'draft:example', title: '新线索', type: '技艺', tags: ['刺绣'], status: '可录入', attachments: [{id: 'file-a', name: '图.jpg', mime: 'image/jpeg', url: '/api/admin/page-workspace/files/file-a'}]},
  ]);
  const page = rows.find(row => row.id === '#/asset/WW-TEST-1');
  assert.equal(page.title, '测试服饰');
  assert.equal(page.type, '展品');
  assert.equal(page.revision, 2);
  assert.equal(page.excerpt, '来源原文');
  assert.equal(page.notes, '人工判断');
  assert.ok(page.catalogLinks.length);
  const draft = rows.find(row => row.id === 'draft:example');
  assert.equal(draft.published, false);
  assert.equal(draft.href, '');
  assert.equal(draft.cover, '/api/admin/page-workspace/files/file-a');
  assert.equal(filterPageRows(rows, {scope: 'draft', tag: '刺绣', status: '可录入', query: '新 技艺'}).length, 1);
  assert.equal(filterPageRows(rows, {scope: 'published', type: '展品', query: '人工判断'})[0].id, page.id);
  assert.equal(filterPageRows(rows, {query: '不可能存在的检索词'}).length, 0);
});

test('图谱只展示实际关联，不因相同标签虚构关系或生成悬空节点', () => {
  const rows = [
    {id: 'a', tags: ['相同'], links: [{target: 'b', label: '来源'}, {target: 'missing', label: '缺失'}]},
    {id: 'b', tags: ['相同'], links: [{target: 'a', label: '被引用'}]},
    {id: 'c', tags: ['相同'], links: [{target: 'c', label: '自身'}]},
  ];
  assert.deepEqual(pageEdges(rows), [{from: 'a', to: 'b', label: '来源'}]);
  assert.equal(pageEdges(rows.slice(1)).length, 0);
});

test('胶囊颜色在视图与刷新之间保持稳定', () => {
  for (const label of ['刺绣', '馆藏', '网页', '多语种 / multilingual']) {
    assert.equal(tagColor(label), tagColor(label));
    assert.ok(TAG_COLORS.includes(tagColor(label)));
  }
});

test('正式站管理目录读取站内更新的机构资料和隶属关系',()=>{
  const id='lnm-textile-workshop';
  const rows=buildPageCatalog(bootstrap,[{id,kind:'institutions',title:'复原工作坊修订稿',summary:'更新后的简介',institutionType:'复原工作室',parentInstitutionId:'national-museum-of-lithuania'}]);
  const matches=rows.filter(row=>row.href.endsWith('/'+id));
  assert.equal(matches.length,1);
  assert.equal(matches[0].title,'复原工作坊修订稿');
  assert.equal(matches[0].excerpt,'更新后的简介');
  assert.equal(matches[0].category,'复原工作室');
  assert.ok(matches[0].links.some(ref=>ref.target.endsWith('/national-museum-of-lithuania')));
});
