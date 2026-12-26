import test from 'node:test';
import assert from 'node:assert/strict';
import {bookId,bookHref,contents,stickerBooks,rootHref} from '../public/library/stickers/books.js';
import {bookPlates,editKey,pageHref} from '../public/library/stickers/plates.js';
import {connectAlbum,editions,volumeContents,bookLinks} from '../public/library/stickers/catalog.js';
import {bookIndexEntry,bookIndexMatches} from '../public/library/book-index.js';
import {bookIdentity} from '../public/library/book-archive.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {existsSync} from 'node:fs';
import {mek,mekSite} from '../public/library/mek-berlin.js';
import {researchEntryHref} from '../public/library/research-routes.js';

test('Dover selections keep their own covers and ISBNs, the linked plates belong only to 1978',()=>{
  const db={records:[]};
  includePrintBook(db);includePrintBook(db);
  assert.equal(db.records.filter(row=>row.id===bookId).length,1);
  const catalog=stickerBooks.map(b=>bookIndexEntry(b));
  for(const [i,b] of stickerBooks.entries()){
    const isbn=bookIdentity(b.id).isbn;
    assert.ok(existsSync('public'+b.media[0].path));
    assert.equal(catalog[i].readable,false);
    assert.equal(catalog.filter(item=>bookIndexMatches(item,{isbn,subject:'人偶'})).length,1);
    assert.equal(!!volumeContents(b.id),b.id===bookId);
    assert.equal(bookLinks(b.id).includes(rootHref),i===0);
    assert.ok(bookLinks(b.id).includes(i===0?stickerBooks[1].id:bookHref));
  }
  assert.ok(bookIndexMatches(catalog[0],{isbn:'9780486237114',publisher:'Dover',decade:'1970',subject:'环球旅行'}));
  const admin={id:bookId,title:'管理员校订',revision:3};
  db.records=[admin];includePrintBook(db);
  assert.equal(db.records.find(row=>row.id===bookId),admin);
});

test('the contents follow the printed plates and page links retain their stable edit IDs',()=>{
  assert.deepEqual(contents.flatMap(p=>p.end?[p.number,p.end]:[p.number]),Array.from({length:16},(_,i)=>i+1));
  assert.deepEqual(bookPlates.map(p=>[p.number,p.id]),[[4,'japan'],[5,'china'],[6,'india'],[7,'egypt'],[8,'italy'],[9,'tyrol'],[10,'spain'],[11,'france'],[12,'holland'],[13,'scotland'],[14,'ireland'],[15,'christmas']]);
  const egypt=bookPlates.find(p=>p.id==='egypt');
  const row={id:'sticker-page:dolly-world-egypt',revision:2,changes:JSON.stringify([[0,'plate',JSON.stringify({...egypt,src:'/media/test.webp'})]])};
  assert.equal(row.id,editKey(egypt));
  assert.equal(editions([row]).find(p=>p.id==='egypt').revision,2);
  const html=volumeContents(bookId,[row]);
  assert.ok(html.includes('/media/test.webp'));
  assert.equal(html.match(/<figure>/g).length,12);
  assert.match(html,/15–16　圣诞篇/);
  assert.deepEqual(bookPlates.flatMap(p=>p.end?[p.number,p.end]:[p.number]),contents.slice(3).flatMap(p=>p.end?[p.number,p.end]:[p.number]));
  for(const [number,viewer] of [[9,20],[11,24],[12,25],[14,29],[15,32]]){
    assert.ok(bookPlates.find(p=>p.number===number).source.endsWith('#page='+viewer));
  }
  for(const p of bookPlates.filter(p=>['japan','spain','scotland'].includes(p.id)))assert.ok(html.includes(p.source));
  for(const p of bookPlates)assert.ok(html.includes('href="'+pageHref(p)+'"'));
  assert.ok(html.includes('data-ai-section="'+bookId+':contents"'));
});

test('the 1978 book sidebar uses the game screenshot and links back to the holding museum',()=>{
  const links=bookLinks(bookId);
  assert.match(links,/<template data-source-site>[^]*?sb-game-entry[^]*?dressing-room\.jpg[^]*?<\/template>/);
  assert.ok(links.includes(researchEntryHref(mek)));
  assert.ok(mek.relatedLinks.some(ref=>ref.href===bookHref));
  const href='#/research/item/'+mek.id;
  const graph=new Map([['#/research/books',{edges:[]}],[href,{href,edges:[]}]]);
  connectAlbum(graph);connectAlbum(graph);
  assert.deepEqual(graph.get(href).edges,[{href:bookHref,label:'馆藏图书'}]);
  assert.deepEqual(graph.get(bookHref).edges.filter(e=>e.href===href),[{href,label:'馆藏机构'}]);
  assert.ok(mek.relatedResources.includes(mekSite.id));
  assert.ok(mekSite.relatedResources.includes(mek.id));
  for(const path of [mek.logo,mek.cover,'/library/stickers/dressing-room.jpg'])assert.ok(existsSync('public'+path));
});

test('connecting the album twice preserves the book, its cover and other graph edges',()=>{
  const shelf='#/research/books';
  const graph=new Map([[shelf,{edges:[{href:bookHref}]}],[bookHref,{cover:'front.jpg',edges:[{href:shelf},{href:'#/existing'}]}]]);
  connectAlbum(graph);connectAlbum(graph);
  assert.equal(graph.get(bookHref).cover,'front.jpg');
  assert.deepEqual(graph.get(bookHref).edges.map(e=>e.href),[shelf,'#/existing',rootHref]);
  assert.deepEqual(graph.get(rootHref).edges.map(e=>e.href),[bookHref,...bookPlates.map(p=>pageHref(p))]);
  assert.deepEqual(graph.get(shelf).edges.map(e=>e.href),[bookHref]);
});
