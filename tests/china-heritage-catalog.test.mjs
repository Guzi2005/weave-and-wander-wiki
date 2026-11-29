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
