import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {buildRelations} from '../public/library/relations.js';

const catalog = JSON.parse(readFileSync(new URL('../public/library/ich/catalog.json', import.meta.url), 'utf8'));
const href = (kind, id) => '#/research/techniques/' + kind + '/' + id;

test('每个非遗词条的轮播相册、展示图和缩略图集都可独立读取', () => {
  const media=new URL('../public/assets/ich-photos/',import.meta.url);
  for(const {id} of catalog.entries){
    const gallery=JSON.parse(readFileSync(new URL('galleries/'+id+'.json',media),'utf8'));
    assert.ok(gallery.photos.length>0,id);
    assert.equal(gallery.rows,Math.ceil(gallery.photos.length/gallery.columns));
    assert.ok(existsSync(new URL('galleries/'+gallery.sheet,media)),gallery.sheet);
    for(const photo of gallery.photos){
      assert.match(photo.id,/^\d+$/);
      assert.ok(existsSync(new URL('images/'+photo.id+'.webp',media)),photo.id);
    }
  }
});

test('非遗项目保留双语正文和来源，每个关联实体均可从关系图往返', () => {
  const graph = buildRelations({data:{records:[]}}, [], undefined, [], catalog);
  const ids = new Set();
  assert.ok(catalog.entries.length > 0);
  for (const entry of catalog.entries) {
    assert.ok(!ids.has(entry.id), entry.id);
    ids.add(entry.id);
    assert.match(entry.id, /^\d{5}$/);
    assert.ok(entry.url.endsWith('-' + entry.id), entry.url);
    assert.match(entry.titleZh, /\p{Script=Han}/u);
    assert.match(entry.summaryZh, /\p{Script=Han}/u);
    assert.match(entry.summary, /[a-z]/i);
    assert.ok(entry.decisions.length, entry.id);
    assert.ok(entry.countryIds.length, entry.id);
    assert.ok(entry.conceptIds.includes('vocabulary_ich_21'), entry.id);
    const project = graph.get(href('element', entry.id));
    for (const [kind, keys] of [['country', entry.countryIds], ['concept', entry.conceptIds]]) {
      for (const key of keys) {
        const target = href(kind, key);
        assert.ok(project.edges.some(edge => edge.href === target), target);
        assert.ok(graph.get(target).edges.some(edge => edge.href === project.href), project.href);
      }
    }
  }
});
