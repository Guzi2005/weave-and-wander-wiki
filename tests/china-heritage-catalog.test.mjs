import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectionFor,introduction} from '../tools/import-china-ich.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../public/library/'+name,import.meta.url),'utf8'));
const catalog=read('ich/china-catalog.json');
const provinces=new Set(read('research/provinces.json').map(p=>p.id));

test('Chinese heritage import preserves official subproject IDs and distinct declaring areas',()=>{
  assert.equal(catalog.selection.scanned,3610);
  assert.equal(catalog.selection.selected,catalog.entries.length);
  assert.ok(catalog.entries.length>200);
  assert.equal(new Set(catalog.entries.map(e=>e.id)).size,catalog.entries.length);
  for(const row of catalog.entries){
    assert.equal(row.url,'https://www.ihchina.cn/project_details/'+row.id+'.html');
    assert.match(row.id,/^\d+$/);
    assert.ok(row.title&&row.projectCode&&row.category&&row.selectionReason);
    assert.ok(row.provinceIds.every(id=>provinces.has(id)));
    assert.ok(!/[<>]/.test(row.title+row.area+row.protectionUnit));
    assert.ok(row.introduction.length>0);
    assert.ok(row.introduction.every(text=>!/<[^>]*>|&lt;|申报地区或单位[：:]/.test(text)));
  }
  const dress=catalog.entries.find(e=>e.id==='14710');
  assert.match(dress.title,/龙凤旗袍/);
  assert.ok(dress.provinceIds.includes('310000'));
  const li=catalog.entries.filter(e=>e.title==='黎族传统纺染织绣技艺');
  assert.ok(new Set(li.map(e=>e.area)).size>1);
  assert.ok(new Set(li.map(e=>e.projectCode)).size<li.length);
});

test('official introduction is decoded into text paragraphs without metadata or executable HTML',()=>{
  assert.deepEqual(introduction('申报地区或单位：上海市 &lt;br /&gt;\n　　第一段。&lt;br /&gt;第二段。<script>alert(1)</script>'),['第一段。','第二段。']);
});
test('selection rejects clothing-like words in unrelated stories, architecture, lanterns and paper',()=>{
  for(const row of [
    {title:'牛郎织女传说',type:'民间文学'},
    {title:'灯彩（乐清首饰龙）',type:'传统美术'},
    {title:'哈萨克族毡房营造技艺',type:'传统技艺'},
    {title:'永春纸织画',type:'传统美术'},
    {title:'书画毡制作技艺（定兴书画毡制作技艺）',type:'传统技艺'}
  ])assert.equal(selectionFor(row),null,row.title);
  assert.ok(selectionFor({title:'黎族传统纺染织绣技艺',type:'传统技艺'}));
  assert.ok(selectionFor({title:'惠安女服饰',type:'民俗'}));
});

test('国家级非遗按子项标引，重建标签一致，避免同号介绍与自治地名串联',async()=>{
  const {tagChinaCatalog}=await import('../tools/china-ich-tags.mjs');
  const rebuilt=structuredClone(catalog);
  delete rebuilt.tagNames;
  for(const row of rebuilt.entries){
    delete row.ethnicIds;
    delete row.regionIds;
    delete row.ethnicSource;
  }
  assert.deepEqual(tagChinaCatalog(rebuilt),catalog);
  const byId=id=>catalog.entries.find(r=>r.id===String(id));
  assert.deepEqual(byId(14497).ethnicIds,['ethnic-13']);
  assert.deepEqual(byId(14498).ethnicIds,['ethnic-09']);
  assert.deepEqual(byId(13994).ethnicIds,[]);
  assert.deepEqual(byId(13983).ethnicIds,[]);
  assert.deepEqual(byId(14199).provinceIds,['650000']);
  assert.deepEqual(byId(14478).regionIds,['330000','330200','330281']);
  assert.equal(catalog.tagNames['330281'],'余姚市');
  assert.deepEqual(byId(13992).regionIds,['520000','522700','522732']);
  assert.deepEqual(byId(13992).ethnicIds,['ethnic-25']);
  assert.deepEqual(byId(14303).ethnicIds,[]);
  assert.deepEqual(byId(14305).ethnicIds,['ethnic-14']);
  assert.deepEqual(byId(14177).ethnicIds,['ethnic-01','ethnic-04']);
  assert.ok(byId(23545).ethnicIds.includes('ethnic-07-liangshan'));
});
test('国家级非遗的民族和地域标签均有名称及双向图谱关联',async()=>{
  const {buildRelations}=await import('../public/library/relations.js');
  const graph=buildRelations({data:{records:[]}},[],undefined,[],undefined,catalog);
  assert.ok(graph.get('#/culture/gejia').edges.some(e=>e.href==='#/research/techniques/china/14303'));
  for(const row of catalog.entries){
    assert.ok(row.regionIds.length);
    const href='#/research/techniques/china/'+row.id;
    for(const id of [...row.regionIds,...row.ethnicIds]){
      const target=(id.startsWith('ethnic-')?'#/ethnic/':'#/region/')+id;
      assert.ok(catalog.tagNames[id]);
      assert.ok(graph.get(href).edges.some(e=>e.href===target),href+target);
      assert.ok(graph.get(target).edges.some(e=>e.href===href),target+href);
    }
  }
});
