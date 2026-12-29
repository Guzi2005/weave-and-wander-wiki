import test from 'node:test';
import assert from 'node:assert/strict';
import {displayTitle,titleTags,compactTags} from '../public/library/title-tags.js';
import {imageLibrary,recordImages} from '../public/library/image-library.js';
import {bookmarkChains} from '../public/library/bookmark-tags.js';

test('明信片的分类和地域分别嵌套，火柴盒贴纸直属卡片',()=>{
  const html=set=>imageLibrary({},new URLSearchParams('topic=cards&set='+set)).html;
  const card=html('postcard-quimerch').match(/<dialog[\s\S]*?<\/dialog>/)[0];
  assert.equal(card.match(/data-title-path/g).length,2);
  assert.match(card,/>卡片<\/a><a [^>]*category=postcards">明信片<\/a>/);
  assert.match(card,/>法国<\/a><span [^>]*>布列塔尼<\/span>/);
  assert.doesNotMatch(card,/·/);
  const label=html('ussr-1965').match(/<header[\s\S]*?<\/header>/)[0];
  assert.match(label,/>卡片<\/a>/);
  assert.doesNotMatch(label,/卡牌|明信片/);
  const parent='#/assets?type=images&topic=cards';
  assert.deepEqual(bookmarkChains([parent,parent+'&category=playing',parent+'&category=postcards']),[]);
});

test('图版标题保留原始著录和检索用名，页面按已知层级显示',()=>{
  const record={id:'plate',category:'图像',collection_id:'local-gazetteer',title:'风俗习惯和语言文字 · 生活习俗 · 服饰',media:[{role:'source',path:'/test.jpg'}]};
  const [row]=recordImages([record]);
  assert.equal(row.title,record.title);
  assert.equal(row.leaf,'服饰');
  assert.deepEqual(row.titlePath,['风俗习惯和语言文字','生活习俗']);
  for(const title of ['多莉·丁格尔','春日纹样 · 梅','蓝缎帽 · Pottmüts'])assert.deepEqual(displayTitle(title),{title,path:[]});
});

test('嵌套书签保留站内链接，列表链接内不再嵌入链接',()=>{
  const path=[['A&B','#/test?a=1&b=2'],['<图版>','javascript:alert(1)']];
  assert.match(titleTags(path),/href="#\/test\?a=1&amp;b=2">A&amp;B/);
  assert.match(titleTags(path),/&lt;图版&gt;/);
  assert.doesNotMatch(titleTags(path),/javascript:/);
  assert.doesNotMatch(compactTags(path),/<a\b/);
});
