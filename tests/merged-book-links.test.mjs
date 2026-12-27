import assert from 'node:assert/strict';
import test from 'node:test';
import {canonicalBookId, canonicalBookRoute} from '../public/library/book-identifiers.js';
import {normalizeImportedBookIds} from '../lib/book-identifiers.mjs';
import {applyBookCovers,coverKey} from '../public/library/book-cover-edits.js';
import {bookMetadata} from '../public/library/book-metadata.js';
import {bookIndexEntry,bookIndexMatches} from '../public/library/book-index.js';
import {codeIndex} from '../public/library/archive-identity.js';
import {archiveRoute} from '../public/library/authority.js';
import bibliography from '../public/library/research/book-bibliography.json' with {type:'json'};

const groups = [
  {
    canonical: 'WW-BIB-YNSSMZFS-YNB',
    ids: [
      'WW-BIB-YNSSMZFS-2002',
      'WW-BIB-ZOT-J2LMV3PT',
      'WW-BIB-ISBN13-9787805868455',
      'WW-BIB-YNSSMZFS-ISBN13-9787805868455',
    ],
  },
  {
    canonical: 'WW-BIB-GZMZFQTJ',
    ids: [
      'WW-BIB-GZMZFQTJ-2002',
      'WW-BIB-ZOT-Z7V2JX3A',
      'WW-BIB-ISBN13-9787221059741',
      'WW-BIB-GZMZFQTJ-ISBN13-9787221059741',
    ],
  },
];

test('合并书目将两组旧编号、Zotero 引用和 ISBN13 引用映射到规范编号', () => {
  for (const {canonical, ids} of groups) {
    for (const id of ids) {
      assert.equal(canonicalBookId(id), canonical, id);
      const suffix = '?page=7&view=images';
      assert.equal(canonicalBookRoute(`#/asset/${id}${suffix}`), `#/asset/${canonical}${suffix}`, id);
      assert.equal(canonicalBookRoute(`/api/records/${id}`), `/api/records/${canonical}`, id);
    }
  }
});

test('合并书目不替换相似前缀与图片名', () => {
  const similar = 'WW-BIB-GZMZFQTJ-2002-EXTRA';
  const media = '/media/WW-BIB-GZMZFQTJ-2002.webp';
  assert.equal(canonicalBookId(similar), similar);
  assert.equal(canonicalBookRoute(`#/asset/${similar}`), `#/asset/${similar}`);
  assert.equal(canonicalBookRoute(media), media);
});

test('同版只列一次，原始著录、关联和扫描件保留，两份封面分别读取修订',()=>{
  for(const {canonical:id,ids:[copy,,oldNumber,oldCode]} of groups){
    const books=[
      {id,title:'原书名（附注）',revision:2,media:[{path:'/assets/a.webp'}]},
      {id:copy,title:'原书名',revision:1,media:[{path:'/assets/b.webp'}],ethnicities:['ethnic-06']}
    ];
    const db={records:[...structuredClone(books),{id:'WW-TEST',source:{record_id:copy}}],
      library:{records:{[id]:{tagIds:['book-format-illustrated']},[copy]:{tagIds:['ethnic-06']}}},
      questions:[{record_id:copy}],links:['#/asset/'+copy+'?page=9']};
    normalizeImportedBookIds(db);
    const snapshot=structuredClone(db);
    normalizeImportedBookIds(db);
    assert.deepEqual(db,snapshot);
    assert.deepEqual(db.bookMergeHistory[0].records,books);
    assert.deepEqual(db.records.map(r=>r.id),[id,'WW-TEST']);
    assert.equal(db.records[1].source.record_id,id);
    assert.equal(db.questions[0].record_id,id);
    assert.equal(db.links[0],'#/asset/'+id+'?page=9');
    assert.deepEqual(Object.keys(db.library.records),[id]);
    assert.deepEqual(db.library.records[id].tagIds,['book-format-illustrated','ethnic-06']);
    const book=db.records[0],entry=bibliography[id];
    assert.deepEqual(book.media.map(m=>m.path),['/assets/a.webp','/assets/b.webp']);
    assert.equal(book.media[1].coverId,copy);
    assert.equal(bibliography[copy],undefined);
    assert.equal(entry.editions.length,1);
    assert.ok(entry.toc.length&&entry.contentsImages.length&&entry.imprints.length);
    assert.ok(entry.catalogLinks.every(([,url])=>url.startsWith('https://')));
    const index=bookIndexEntry(book);
    for(const isbn of entry.editions[0].isbn)assert.ok(bookIndexMatches(index,{isbn}));
    const items=codeIndex([{code:id,href:'#/asset/'+id,search:''}]);
    for(const alias of [oldCode,oldNumber,copy])assert.equal(archiveRoute('#/id/'+alias,items),'#/asset/'+id);
    const edits=[id,copy].map((key,i)=>({id:coverKey(key),revision:i+1,changes:JSON.stringify([[0,'cover',
      JSON.stringify({original:'/media/source-'+i+'.webp',path:'/media/cut-'+i+'.webp'})]])}));
    const before=structuredClone(edits);
    applyBookCovers(db.records,edits);
    applyBookCovers(db.records,edits);
    assert.deepEqual(edits,before);
    assert.deepEqual(book.media.map(m=>m.path),['/media/cut-0.webp','/media/cut-1.webp']);
    assert.deepEqual(book.media.map(m=>m.rawPath),['/assets/a.webp','/assets/b.webp']);
    assert.deepEqual(book.media.map(m=>m.original),['/media/source-0.webp','/media/source-1.webp']);
    const fields=Object.fromEntries(bookMetadata(book,entry).main);
    if(id.endsWith('YNB')){
      assert.deepEqual(fields.主编,['李昆声','周文林']);
      assert.equal(fields.著者,undefined);
      assert.equal(fields.出版日期,'2002-02');
      assert.equal(fields.页数,'152');
    }else{
      assert.deepEqual(fields.著者,['戴文年','杨民生','冒国安']);
      assert.deepEqual(fields.摄影,['曾宪阳']);
      assert.equal(fields.出版日期,'2002-12');
      assert.equal(fields.页数,'209');
    }
  }
});
