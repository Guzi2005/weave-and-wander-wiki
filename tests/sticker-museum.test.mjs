import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {addDollRecords} from '../lib/mek-dolls.mjs';
import data from './fixtures/library-data.mjs';
import {createAssetPreview} from '../public/library/asset-preview.js';
import {imageLibrary} from '../public/library/image-library.js';
import {paperDollsHref} from '../public/library/image-navigation.js';
import {buildRelations} from '../public/library/relations.js';
import {berlin,dressCover,dressHref} from '../public/library/stickers/berlin.js';
import {albumKey,albumPage,albums,stickerBooks} from '../public/library/stickers/books.js';
import {albumPlates,byId,fitting,movable,pageHref,players,wearable} from '../public/library/stickers/plates.js';
import {albumCitation} from '../public/library/stickers/reader.js';
import {connectAlbum} from '../public/library/stickers/catalog.js';
import {checkedPage,photoScene,playPiece,scene,surprise} from '../public/library/stickers/model.js';
import {sets} from '../public/library/stickers/backdrops.js';

const db={records:[...stickerBooks]};
addDollRecords(db);
const pages=albumPlates(berlin);

test('柏林四套沿用原馆藏图片和入藏编号，不借用多佛选本或页码',async()=>{
  assert.deepEqual(pages.map(p=>p.title),['Inge Maria','Elfchen','Hans-Lutz','Hildegard']);
  assert.equal(new Set(albums.map(albumKey)).size,albums.length);
  for(const page of pages){
    const record=db.records.find(r=>r.id===page.recordId);
    assert.equal(page.title,record.title.replace(/\.$/,''));
    assert.equal(page.src,record.media[0].path);
    assert.equal(page.date,record.date_text);
    assert.equal(albumPage(berlin,page),record.museumObject.accession);
    const citation=albumCitation({...berlin},page);
    assert.ok(citation.includes(page.accession));
    assert.doesNotMatch(citation,/undefined|Dover|Pictorial Review|图版|<a /);
    const {width,height}=await sharp('public'+page.src).metadata();
    assert.deepEqual([page.width,page.height],[width,height]);
    assert.ok(sets.some(s=>s.id===page.background));
  }
});

test('四个衣橱的 18 件衣帽和 12 件道具可独立穿脱、撤回并复读照片',()=>{
  assert.deepEqual(pages.map(p=>p.pieces.filter(wearable).length),[4,5,4,5]);
  assert.deepEqual(pages.map(p=>p.pieces.filter(movable).length),[1,0,0,11]);
  for(const base of pages){
    const page=checkedPage(base,JSON.parse(JSON.stringify(base)));
    const [actor]=players(page);
    assert.equal(actor.id,page.id);
    assert.equal(new Set(page.pieces.map(p=>p.id)).size,page.pieces.length);
    for(const p of page.pieces){
      const s=scene(page,{looks:{[actor.id]:{}}});
      if(wearable(p))assert.ok(fitting(p,actor.id));
      if(movable(p))assert.equal(p.kind,'prop');
      if(p.kind==='person')continue;
      playPiece(page,s,p);
      if(p.kind==='head'){
        assert.ok(p.front);
        s.looks[actor.id].hatAngle=-26;
      }
      assert.deepEqual(photoScene(page,s),s,p.id);
      playPiece(page,s,p);
      assert.deepEqual(s.looks[actor.id],{});
      assert.equal(s.props.length,0);
    }
    assert.ok(surprise(page,scene(page),()=>0));
  }
  const elf=pages[1],s=scene(elf);
  assert.equal(s.looks.elfchen.hat,'bow');
  playPiece(elf,s,byId(elf,'bow'));
  assert.equal(photoScene(elf,s).looks.elfchen.hat,undefined);
});

test('按 IP 直达衣橱，名字指向原图，侧栏和图谱往返同一件馆藏',async()=>{
  const preview=createAssetPreview({...data,records:db.records});
  const graph=buildRelations({data:structuredClone(db)});
  connectAlbum(graph);connectAlbum(graph);
  for(const row of berlin.entries){
    const url=dressHref(row),asset='#/asset/'+row.recordId;
    const page=pages.find(p=>p.id===row.plate);
    assert.equal(pageHref(page),url);
    const params=new URLSearchParams(paperDollsHref.split('?')[1]+'&ip='+row.plate);
    const html=imageLibrary(db,params,[]).html;
    const members=['elfchen','hans-lutz'].includes(row.plate)?['elfchen','hans-lutz']:[row.plate];
    assert.deepEqual([...html.matchAll(/data-dress="([^"]+)"/g)].map(m=>m[1]),members);
    for(const href of [url,asset])assert.ok(html.includes('href="'+href+'"'));
    const card=preview.render('asset:'+row.recordId);
    assert.ok(card.includes(dressCover(row))&&card.includes(url));
    assert.ok((await sharp('public'+dressCover(row)).metadata()).width>=900);
    for(const [from,to] of [[url,asset],[asset,url],[url,pageHref(page,byId(page,page.id))]]){
      assert.equal(graph.get(from).edges.filter(e=>e.href===to).length,1);
    }
  }
});
