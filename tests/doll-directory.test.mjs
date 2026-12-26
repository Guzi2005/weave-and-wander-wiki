import test from 'node:test';
import assert from 'node:assert/strict';
import {imageLibrary} from '../public/library/image-library.js';
import {imageLibraryHref,stampsHref,dollsHref} from '../public/library/image-navigation.js';
import {dollGroups,dollHref} from '../public/library/doll-directory.js';
import {stickerBooks} from '../public/library/stickers/books.js';
import {bookPlates,byId,people,slot} from '../public/library/stickers/plates.js';
import {portraitScene} from '../public/library/stickers/portraits.js';
import {includeTextileBooks} from '../public/library/textile-books.js';

const db={records:[...stickerBooks]};
includeTextileBooks(db);
const books=db.records.map(record=>({record,id:record.id,title:record.title,cover:record.media[0].path}));
const render=href=>imageLibrary(db,new URLSearchParams(href.split('?')[1]),books).html;

test('影像、邮票、人偶共用栏目导航，各自只选中一个栏目',()=>{
  const tabs=[imageLibraryHref,stampsHref,dollsHref];
  for(const href of tabs){
    const nav=render(href).match(/<nav class="image-tabs".*?<\/nav>/s)[0];
    for(const item of tabs)assert.ok(nav.includes('href="'+item+'"'));
    assert.equal(nav.match(/aria-current/g).length,1);
    assert.ok(nav.includes('href="'+href+'" aria-current="page"'));
  }
});

test('同角色跨册聚合，馆藏单件仅出现在总目录，IP 参数只选已知分组',()=>{
  const index=render(dollsHref);
  assert.equal(index.match(/search.smb.museum\/object\/obj-/g).length,6);
  assert.equal(render(dollsHref+'&ip=%3Cscript%3E'),index);
  for(const group of dollGroups){
    const html=render(dollHref(group));
    assert.ok(index.includes(dollHref(group)));
    assert.equal(html.includes('data-doll-album'),group.id==='dolly');
    assert.doesNotMatch(html,/search.smb.museum/);
    for(const id of dollGroups.flatMap(row=>row.books)){
      assert.ok(index.includes('#/asset/'+id));
      assert.equal(html.includes('#/asset/'+id),group.books.includes(id));
    }
  }
});

test('每个图版的多莉和旅伴都只展示本人的衣装，不混用同名部件',()=>{
  assert.equal(bookPlates.length,7);
  assert.equal(bookPlates.flatMap(people).length,13);
  for(const page of bookPlates){
    for(const doll of people(page)){
      const state=portraitScene(page,doll),look=state.looks[doll.id];
      assert.equal(state.actor,doll.id);
      assert.ok(look.outfit,page.title+doll.name);
      for(const [key,id] of Object.entries(look)){
        const part=byId(page,id);
        assert.equal(part.owner,doll.id);
        assert.equal(slot(part),key);
      }
      if(page.id==='scotland'&&doll.id==='dolly')assert.deepEqual(look,{
        outfit:'costume',hat:'bonnet',rightShoe:'right-shoe',leftShoe:'left-shoe'
      });
    }
  }
});
