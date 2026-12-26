import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {LIBRARY_TAGS} from '../public/library/tag-vocabulary.js';
import {seedUploadTrees,mergeUploadTrees,expandSelection} from '../public/library/contribution-trees.js';
import {bookmarkChains} from '../public/library/bookmark-tags.js';
import {bookKeywords} from '../public/library/book-subjects.js';

const site=fileURLToPath(new URL('../public/',import.meta.url));
const read=path=>readFileSync(join(site,path),'utf8');

test('全站浏览器滑杆共用细线和方游标，独立编辑器也加载参数轴',()=>{
  const file='library/node-range.css';
  const css=read(file);
  for(const name of ['webkit-slider-thumb','moz-range-thumb']){
    const rule=css.split('::-'+name+' {')[1]?.split('}')[0];
    assert.match(rule,/width:\s*6px/);
    assert.match(rule,/height:\s*14px/);
    assert.match(rule,/border-radius:\s*1px/);
  }
  assert.match(css,/input\[type="range"\]:focus-visible/);
  for(const entry of readdirSync(site,{recursive:true,withFileTypes:true})){
    if(!entry.isFile()||!entry.name.endsWith('.css'))continue;
    const path=join(entry.parentPath,entry.name);
    if(path===join(site,file))continue;
    assert.ok(!/::-(?:webkit-slider-(?:thumb|runnable-track)|moz-range-(?:thumb|track))/.test(readFileSync(path,'utf8')),path);
  }
  for(const page of ['styles.css','library/atlas-palette.css','experience/plaid/index.html',
    'experience/papercut/index.html','experience/beads/try-on/index.html','experience/irisloom/studio/index.html']){
    assert.match(read(page),/node-range\.css/,page);
  }
});

test('色彩包含民族色，旧标签树、书签嵌套及检索方向一致',()=>{
  const parent='book-subject-color',child='book-subject-ethnic-color';
  const book={id:'WW-BIB-TEST',tagIds:[child]},general={id:'WW-BIB-OTHER',tagIds:[parent]};
  const seeds=seedUploadTrees(LIBRARY_TAGS,{records:[general,book]});
  const previous=seeds.filter(n=>n.id!==parent).map(n=>n.id===child?{...n,parentId:'tree-book-subject'}:n);
  for(const nodes of [seeds,mergeUploadTrees(seeds,previous)]){
    assert.ok(expandSelection(nodes,[child]).includes(parent));
    assert.ok(!expandSelection(nodes,[parent]).includes(child));
    assert.deepEqual(nodes.find(n=>n.id===parent).recordIds,[general.id,book.id]);
    assert.deepEqual(nodes.find(n=>n.id===child).recordIds,[book.id]);
    assert.deepEqual(bookmarkChains(['tag:'+child,'tag:'+parent],nodes),[[1,0]]);
  }
  assert.equal(previous.find(n=>n.id===child).parentId,'tree-book-subject');
  assert.deepEqual(bookKeywords(book),['色彩','民族色']);
  assert.deepEqual(bookKeywords({...book,_tagIds:[parent,child]}),['色彩','民族色']);
  assert.deepEqual(bookKeywords(general),['色彩']);
});
