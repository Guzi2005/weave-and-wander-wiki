import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {paperSheets} from '../lib/paper-sheets.mjs';
import {folios} from '../public/library/stickers/folio-albums.js';
import {albumPlates,byId,pageHref,players,wearable,slot} from '../public/library/stickers/plates.js';
import {albumCitation} from '../public/library/stickers/reader.js';
import {bookLinks,connectAlbum} from '../public/library/stickers/catalog.js';
import {checkedPage,scene,playPiece,photoScene} from '../public/library/stickers/model.js';
import {pieceNoteStrips} from '../public/library/stickers/caption.js';

const pages=folios.flatMap(albumPlates);
test('合版逐张对应原件，所有来源与游戏双向互通',async()=>{
  const records=paperSheets(),graph=new Map([['#/research/books',{edges:[]}]]);
  for(const album of folios)graph.set(album.collectionHref,{edges:[]});
  for(const p of pages)for(const s of p.sources)graph.set('#/asset/'+s.id,{edges:[]});
  connectAlbum(graph);connectAlbum(graph);
  assert.equal(pages.length,6);
  for(const album of folios)for(const p of albumPlates(album)){
    const scan=sharp('public'+p.src);
    const meta=await scan.metadata();
    const hd={marit:[1154,1600],'kise-fan':[1598,2131],'kise-flowers':[1604,2073]};
    assert.deepEqual([meta.width,meta.height],hd[p.id]||[p.width,p.height]);
    let left=0;
    for(const s of p.sources){
      const record=records.find(r=>r.id===s.id);
      assert.equal(record.source.url,s.url);
      assert.equal(record.museumObject.paperIp,album.ipId);
      const {width,height,path}=record.media[0];
      assert.equal(s.src,path);
      const raw=img=>img.removeAlpha().raw().toBuffer();
      assert.ok((await raw(scan.clone().extract({left,top:0,width,height}))).equals(await raw(sharp('public'+path))));
      left+=width;
      const href='#/asset/'+s.id;
      assert.ok(bookLinks(s.id).includes(pageHref(p)));
      assert.ok(albumCitation(album,p).includes(href));
      assert.deepEqual(graph.get(href).edges.map(e=>e.href),[pageHref(p)]);
      assert.ok(graph.get(pageHref(p)).edges.some(e=>e.href===href));
    }
    assert.equal(left,meta.width);
  }
});

test('六套纸偶逐件穿脱、存照、校验原刊字条及折耳',()=>{
  assert.deepEqual(pages.map(p=>p.pieces.length),[9,5,8,7,13,16]);
  assert.deepEqual(pages.map(p=>players(p).length),[1,1,1,1,3,4]);
  for(const base of pages){
    const p=checkedPage(base,JSON.parse(JSON.stringify(base)));
    for(const part of p.pieces){
      const inside=([x,y,w,h])=>x>=0&&y>=0&&x+w<=p.width&&y+h<=p.height;
      assert.ok([part.box,...pieceNoteStrips(part).flatMap(s=>s.boxes)].every(inside),part.id);
      for(const tab of part.tabs)assert.ok(tab.every((v,i)=>v>=0&&v<=(i%2?p.height:p.width)));
      if(part.kind==='prop'){
        const s=scene(p);
        playPiece(p,s,part);
        assert.equal(photoScene(p,s).props[0].id,part.id);
        continue;
      }
      if(!wearable(part))continue;
      const s=scene(p);
      playPiece(p,s,part);
      const saved=photoScene(p,s);
      assert.equal(saved.looks[s.actor][slot(part)],part.id);
      playPiece(p,saved,part);
      assert.equal(saved.looks[s.actor][slot(part)],undefined);
    }
  }
});

test('法国上衣与跨页红裙保留独立剪贴说明，切换整身装清除上衣，挪威外套独立叠穿',()=>{
  const [p,,marit]=pages,s=scene(p);
  for(const id of ['red','france'])assert.equal(pieceNoteStrips(byId(p,id)).length,2);
  playPiece(p,s,byId(p,'france'));
  assert.deepEqual(s.looks.usa,{outfit:'red',outer:'france'});
  playPiece(p,s,byId(p,'france'));
  assert.deepEqual(s.looks.usa,{});
  playPiece(p,s,byId(p,'red'));
  assert.deepEqual(s.looks.usa,{outfit:'red',outer:'france',hat:'bonnet'});
  playPiece(p,s,byId(p,'china'));
  assert.deepEqual(s.looks.usa,{outfit:'china'});
  const m=scene(marit);
  for(const id of ['amli','jacket','veil'])playPiece(marit,m,byId(marit,id));
  assert.deepEqual(photoScene(marit,m).looks.marit,{outfit:'amli',outer:'jacket',hat:'veil'});
});
