import test from 'node:test';
import assert from 'node:assert/strict';
import {sheetAlbums,little,traveler} from '../public/library/stickers/sheet-albums.js';
import {albumPlates,byId,pageHref,wearable,players,slot} from '../public/library/stickers/plates.js';
import {checkedPage,scene,photoScene,playPiece} from '../public/library/stickers/model.js';
import {albumCitation} from '../public/library/stickers/reader.js';
import {pieceNoteStrips} from '../public/library/stickers/caption.js';
import {portraitScene,coverCast} from '../public/library/stickers/portraits.js';
import {connectAlbum,bookLinks} from '../public/library/stickers/catalog.js';
import {paperSheets} from '../lib/paper-sheets.mjs';

const counts={mckim:[2,13,23],'many-lands':[2,13,91],'norske-bunader':[3,3,37],bunad:[2,2,16],popon:[1,1,6]};
const records=paperSheets();
test('独立纸偶图版按 IP 归档，原图、游戏、知识图谱互通，未增加推定书目',()=>{
  const graph=new Map([['#/research/books',{edges:[]}]]);
  for(const album of sheetAlbums){
    graph.set(album.collectionHref,{edges:[]});
    for(const p of albumPlates(album))graph.set('#/asset/'+p.sourceId,{edges:[]});
  }
  connectAlbum(graph);connectAlbum(graph);
  for(const album of sheetAlbums){
    const pages=albumPlates(album);
    assert.equal(pages.length,album.entries.length);
    assert.equal(coverCast(album.ipId,pages).length,counts[album.key][0]);
    assert.equal(pages.flatMap(players).length,counts[album.key][1]);
    assert.equal(graph.get(album.collectionHref).edges.length,pages.length);
    assert.ok(!graph.get('#/research/books').edges.some(e=>e.href===album.collectionHref));
    for(const p of pages){
      const r=records.find(r=>r.id===p.sourceId),url=pageHref(p);
      assert.equal(r.museumObject.paperIp,album.ipId);
      assert.equal(r.media[0].path,p.src);
      assert.equal(r.source.url,p.source);
      assert.ok(bookLinks(r.id).includes(url));
      assert.ok(albumCitation(album,p).includes(r.id));
      assert.deepEqual(graph.get('#/asset/'+r.id).edges.map(e=>e.href),[url]);
      assert.ok(graph.get(url).edges.some(e=>e.href==='#/asset/'+r.id));
    }
  }
  assert.equal(records.find(r=>r.title==='意大利的玛丽').museumObject.paperIp,undefined);
  for(const id of ['WW-PD-C2F18ABBDE18','WW-PD-81DF215A264A']){
    const r=records.find(r=>r.id===id);
    assert.equal(r.media.length,2);
    assert.ok(r.citations.some(c=>c.site==='Pinterest'));
  }
});

test('逐件试穿、存档与纸面注释均按所属图版定位',()=>{
  for(const album of sheetAlbums){
    const pages=albumPlates(album);
    assert.equal(pages.flatMap(p=>p.pieces.filter(wearable)).length,counts[album.key][2]);
    for(const page of pages){
      checkedPage(page,page);
      if(album===traveler)assert.ok(page.instructionNote);
      const within=([x,y,w,h])=>assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=page.width&&y+h<=page.height,page.id);
      for(const p of page.pieces){
        within(p.box);
        for(const strip of pieceNoteStrips(p))strip.boxes.forEach(within);
        if(p.kind==='person'){
          assert.ok(p.neck<p.legs);
          if(album===little&&!p.toy)assert.equal(p.caption,page.original);
          if(!p.toy)assert.ok(portraitScene(page,p).looks[p.id].outfit);
        }
        if(!wearable(p))continue;
        if(album===little&&['body','full'].includes(p.kind)){
          assert.equal(p.tabs.length,['lands-matsue','lands-keith'].includes(page.id)?4:2,p.name);
          for(const tab of p.tabs)for(let i=0;i<tab.length;i+=2){
            assert.ok(tab[i]>=0&&tab[i]<page.width&&tab[i+1]>=0&&tab[i+1]<page.height);
          }
        }
        const state=scene(page,{actor:p.owner});
        playPiece(page,state,p,undefined,p.owner);
        assert.equal(photoScene(page,state).looks[p.owner][slot(p)],p.id);
      }
    }
  }
  const japan=albumPlates(traveler).find(p=>p.id==='mckim-japan');
  assert.equal(pieceNoteStrips(byId(japan,'parasol')).length,2);
  assert.equal(pieceNoteStrips(byId(japan,'lantern')).length,1);
});
