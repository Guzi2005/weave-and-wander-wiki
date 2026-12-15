import test from 'node:test';
import assert from 'node:assert/strict';
import {ethnicOptions,ethnicResearchHTML} from '../public/library/ethnic-research.js';
import {bookSubjects} from '../public/library/book-subjects.js';
import {researchFields} from '../lib/research-fields.mjs';

test('民族页反查图书标签，重复标注只显示一张书影并采用编辑后的封面',()=>{
  const book={id:'WW-BIB-A',title:'图谱',_tagIds:['ethnic-06'],tagIds:['ethnic-06'],_previewCover:'/edited.webp'};
  assert.equal(bookSubjects(book)[0].name,'苗族');
  const html=ethnicResearchHTML('ethnic-06',{records:[book,{...book,ethnicities:['ethnic-06']}]},[]);
  assert.equal(html.match(/href="#\/asset\/WW-BIB-A"/g).length,1);
  assert.match(html,/<h2>相关图书<\/h2>.*<img src="\/edited.webp".*《图谱》/);
  assert.equal(ethnicResearchHTML('ethnic-25',{records:[book]},[]),'');
});

test('展览的民族选项可通过站内保存校验，仅在关联的民族正文展示海报',()=>{
  const [ref]=ethnicOptions({ethnicities:[{id:'ethnic-25',name:'水族'}]})[0];
  const exhibit={...researchFields({kind:'exhibitions',title:'水族服饰展',nodeRefs:[ref]},[]),id:'show',cover:'/poster.webp'};
  const html=ethnicResearchHTML('ethnic-25',{records:[]},[exhibit]);
  assert.match(html,/<h2>相关展览<\/h2>.*href="#\/research\/exhibitions\/entries\/show".*<img src="\/poster.webp"/);
  assert.equal(ethnicResearchHTML('ethnic-06',{records:[]},[exhibit]),'');
  assert.equal(ethnicResearchHTML('ethnic-25',{records:[]},[{...exhibit,nodeRefs:['#/atlas/region/520000']}]),'');
});

test('支系书目与已有卡片去重，图版不因书目支系重复铺满词条',()=>{
  const source={branchHref:'#/ethnic/ethnic-07-liangshan'};
  const data={records:[{id:'WW-BIB-L',title:'图谱',source},{id:'plate',title:'图版',source}]};
  assert.equal(ethnicResearchHTML('ethnic-07-liangshan',data,[],new Set(['#/asset/WW-BIB-L'])),'');
});

test('蒙古族与布里亚特蒙古族共用套装对照和部件，支系不继承无关书目',()=>{
  const data={
    records:[{id:'photo',collection_id:'buryat',title:'穿着',media:[{path:'/ref/04.webp'}]},
      {id:'WW-BIB-X',title:'通论',ethnicities:['ethnic-02']}],
    nodes:['buryat-tassel','chaobu','yuden'].map(id=>({id,record_id:'photo',label:id,image:'/'+id+'.webp'}))
  };
  for(const id of ['ethnic-02','ethnic-buryat']){
    const html=ethnicResearchHTML(id,data,[]);
    assert.equal(html.match(/<h2>套装与节点样式<\/h2>/g)?.length,1);
    assert.match(html,/class="ap-model-hero has-ref-photo"/);
    assert.match(html,/src="\/ref\/04.webp"/);
    for(const part of ['chaobu?look=buryat','chaobu','yuden','double-front','buryat-tassel']){
      assert.equal(html.split('href="#/asset/node-'+part+'"').length,2);
    }
    assert.equal(html.includes('通论'),id==='ethnic-02');
  }
  assert.ok(!ethnicResearchHTML('ethnic-07',data,[]).includes('ethnic-outfit'));
});
