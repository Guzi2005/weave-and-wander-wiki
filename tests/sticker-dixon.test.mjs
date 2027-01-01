import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {dixon} from '../public/library/stickers/dixon-album.js';
import {byId,players,wearable,albumPlates,wearers,pageHref,editKey} from '../public/library/stickers/plates.js';
import {scene,playPiece,photoScene,checkedPage,currentPage} from '../public/library/stickers/model.js';
import {bookLinks,connectAlbum} from '../public/library/stickers/catalog.js';
import {pieceNoteStrips} from '../public/library/stickers/caption.js';
import {paperSheets} from '../lib/paper-sheets.mjs';
import {writePlate} from '../public/library/stickers/editor.js';

const [page]=albumPlates(dixon),url=pageHref(page);
test('第 900 号 · 双倍合版逐页对应高清扫描，书目与八张原页均能进入游戏',async()=>{
  const sources=paperSheets().filter(p=>p.source.record_id===dixon.bookId);
  assert.equal(sources.length,8);
  assert.equal(sources.flatMap(r=>r.media).length,12);
  assert.ok(bookLinks(dixon.bookId).includes(dixon.href));
  const graph=new Map([['#/research/books',{edges:[]}],...sources.map(r=>['#/asset/'+r.id,{edges:[]}])]);
  connectAlbum(graph);connectAlbum(graph);
  const atlas=sharp('public'+page.src);
  const meta=await atlas.metadata();
  assert.deepEqual([meta.width,meta.height],[page.width*2,page.height*2]);
  for(const s of dixon.sheets){
    const original=sources.find(r=>r.id===s.id).media[0];
    assert.equal(original.path,s.src);
    const {width,height}=s;
    assert.ok(original.width>=3138&&original.height>=1600);
    assert.equal(byId(page,s.piece).sheetId,s.id);
    const pixels=img=>img.resize(160,100,{fit:'fill',fastShrinkOnLoad:false}).removeAlpha().raw().toBuffer();
    const raw=await pixels(sharp('public'+s.src));
    const panel=await pixels(atlas.clone().extract({left:s.x*2,top:s.y*2,width:width*2,height:height*2}));
    assert.ok(raw.reduce((sum,x,i)=>sum+Math.abs(x-panel[i]),0)/raw.length<3,s.title);
    const href='#/asset/'+s.id;
    assert.deepEqual(graph.get(href).edges.map(e=>e.href),[url]);
    assert.ok(graph.get(url).edges.some(e=>e.href===href));
    assert.ok(bookLinks(s.id).includes(pageHref(page,byId(page,s.piece))));
    for(const piece of page.pieces.filter(p=>p.sheetId===s.id)){
      for(const [x,y,w,h] of [piece.box,piece.note,piece.instructionNote].filter(Boolean)){
        assert.ok(x>=s.x&&x+w<=s.x+width&&y>=s.y&&y+h<=s.y+height,piece.id);
      }
      for(const tab of piece.tabs)assert.ok(tab.every((v,i)=>i%2?v>=s.y&&v<s.y+height:v>=s.x&&v<s.x+width));
    }
  }
});
test('六位女孩共穿 29 套衣装、26 件独立头饰，保留条签、折耳、手改和五件道具',async()=>{
  assert.equal(players(page).length,6);
  assert.equal(new Set(page.pieces.map(p=>p.id)).size,66);
  const wear=page.pieces.filter(wearable);
  assert.equal(new Set(wear.map(p=>p.country)).size,16);
  assert.equal(wear.filter(p=>p.kind==='full').length,29);
  assert.equal(wear.filter(p=>p.kind==='head').length,26);
  assert.equal(page.pieces.flatMap(p=>p.tabs).length,212);
  assert.equal(page.pieces.filter(p=>p.kind==='prop').length,5);
  for(const p of wear){
    assert.ok(pieceNoteStrips(p).length);
    assert.equal(wearers(page,p).length,6);
    if(p.pair)assert.equal(byId(page,p.pair).caption,p.caption);
    for(const {id} of players(page)){
      const s=scene(page,{actor:id});
      playPiece(page,s,p);
      const look=photoScene(page,s).looks[id];
      if(p.kind==='head')assert.equal(look.hat,p.id);
      else{
        assert.equal(look.outfit,p.id);
        assert.equal(look.hat,p.pair);
        if(p.pair){
          playPiece(page,s,byId(page,p.pair));
          assert.equal(s.looks[id].hat,undefined);
          assert.equal(s.looks[id].outfit,p.id);
        }
      }
    }
  }
  const work=checkedPage(page,page);
  byId(work,'fr2').tabs.pop();
  await writePlate(async(url,{body})=>{
    const payload=JSON.parse(body);
    assert.equal(payload.id,editKey(page));
    const next=currentPage(page,[{...payload,revision:1,changes:JSON.stringify(payload.changes)}]);
    assert.deepEqual(next.pieces,work.pieces);
    return {revision:1};
  },work);
});
