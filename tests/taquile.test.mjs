import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {addTaquileRecords} from '../lib/taquile.mjs';
import {taquilePalette} from '../public/library/paint-charts/taquile.js';
import {digitalCards,digitalPage} from '../public/library/paint-charts/digital.js';
test('Taquile approved batch, source locations, rights and aliases',()=>{
 const db={records:[]};addTaquileRecords(db);addTaquileRecords(db);
 assert.equal(db.records.length,67);
 const by=new Map(db.records.map(r=>[r.id,r]));
 const count=c=>db.records.filter(r=>r.collection_id===c).length;
 assert.equal(count('bibliography'),2);assert.equal(count('taquile-garment-types'),10);assert.equal(count('taquile-catalog-2014'),39);
 assert.equal(count('taquile-monthly-motifs'),12);assert.equal(count('taquile-social-context'),2);
 assert.equal(count('taquile-image-palette'),1);assert.equal(count('taquile-thesis-belt'),1);
 for(const r of db.records){assert.match(r.title,/[\u4e00-\u9fff]/);assert.ok(r.names.length);assert.ok(r.names.every(n=>n.lang&&n.text));if(r.collection_id==='bibliography'){
   assert.equal(r.media.length,1);
   assert.equal(r.coverSource,r.source.url+'#page=1');
   assert.ok(readFileSync('public'+r.media[0].path).length);
 }else assert.deepEqual(r.media,[]);if(r.source.record_id)assert.ok(by.has(r.source.record_id));for(const id of r.related_ids||[])assert.ok(by.has(id));}
 assert.equal(by.get('WW-BIB-TAQUILE-2014').bookTitles.language,'es');
 assert.equal(by.get('WW-TAQUILE-O46').source.pdfPage,45);
 assert.match(by.get('WW-TAQUILE-O46').observations.join(' '),/收藏归属/);
 assert.match(by.get('WW-TAQUILE-O39A').source.figure,/右/);
 assert.match(by.get('WW-TAQUILE-O39B').source.figure,/左/);
 for(const r of db.records.filter(r=>r.collection_id==='taquile-monthly-motifs')){assert.equal(r.parent_id,'WW-TAQUILE-THESIS-BELT');assert.equal(r.record_type,'component');assert.equal(r.source.record_id,'WW-BIB-TAQUILE-2020');assert.match(r.observations.join(' '),/不能推广/);}
 assert.equal(by.get('WW-TAQUILE-O35').source.record_id,'WW-BIB-TAQUILE-2014');
 assert.equal(by.get('WW-TAQUILE-THESIS-BELT').source.record_id,'WW-BIB-TAQUILE-2020');
 const prev=by.get('WW-TAQUILE-O28');prev.title='用户修改';addTaquileRecords(db);assert.equal(prev.title,'用户修改');
});
test('Taquile palette uses deliberately selected image patches, not frequency clusters',()=>{
 const db={records:[]};addTaquileRecords(db);const r=db.records.find(r=>r.id==='WW-TAQUILE-P01');
 const colors=taquilePalette.colors;assert.equal(colors.length,6);
 assert.deepEqual(colors.map(c=>c.hex),['#4F293C','#D0D0D5','#3F6261','#901346','#237BA1','#132233']);
 for(const c of colors){assert.ok(c.patch.width%2);assert.ok(c.patch.height%2);assert.ok(r.observations.some(x=>x.includes(c.hex)));assert.ok(!('pixelShare' in c));}
 const css=readFileSync(new URL('../public/library/ich/thesaurus.css',import.meta.url),'utf8').toUpperCase(); for(const c of colors){assert.ok(css.includes('[DATA-SWATCH="'+c.code+'"]{--TERM-COLOR:'+c.hex));}
 const card=digitalCards.find(c=>c.id===taquilePalette.id);assert.ok(card);assert.match(digitalPage(card,[]),/非染料/);
});
