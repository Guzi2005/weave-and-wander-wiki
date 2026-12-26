import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {collectReferenced,mirrorFilter} from '../lib/versioned-mirror.mjs';
import {inkMask,outline} from '../public/library/stickers/cutout.js';
import {plates,people,byId,fitting,slot} from '../public/library/stickers/plates.js';
import {surprise,scene,applyPiece,checkedPage} from '../public/library/stickers/model.js';
import {gameMarkup} from '../public/library/stickers/game.js';

function swatch(){
  const width=160,height=128,n=width*height;
  const data=new Uint8ClampedArray(n*4),guide=new Uint8Array(n),core=guide.slice(),blocked=guide.slice();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=x+width*y,shade=255-Math.floor(.23*x+.07*y);
    data.set([shade,shade-4,shade-18,255],i*4);
    if(x>=23&&x<=113&&y>=20&&y<=107)guide[i]=1;
    // White paper clothing bounded by a broken blue line.
    if(x>=29&&x<=109&&y>=27&&y<=100&&(x===29||x===109||y===100||y===27&&x!==71))
      data.set([97,146,165,255],i*4);
    // Printed caption and a black tab, outside the wearable body.
    if(x>=122&&x<128&&y>11&&y<75||x>=110&&x<118&&y>57&&y<68)
      data.set([36,37,40,255],i*4);
    if(x>=110&&x<118&&y>54&&y<72)blocked[i]=1;
  }
  return [{data,width,height},guide,core,blocked];
}

test('paper gradients, isolated caption, white clothing, broken seam and marked fold',()=>{
  const args=swatch(),mask=inkMask(...args,{threshold:35,gap:1});
  const at=(x,y)=>mask[y*160+x];
  assert.equal(at(63,62),1);
  assert.equal(at(71,27),1);
  assert.equal(at(111,58),0);
  assert.equal(at(125,59),0);
  assert.equal(at(154,108),0);
  assert.equal(at(12,91),0);
  const path=outline(mask,160,112,93);
  assert.match(path,/^M[\d ]+Z$/);
  const pairs=Array.from(path.matchAll(/(\d+) (\d+)/g));
  const x=pairs.map(p=>+p[1]),y=pairs.map(p=>+p[2]);
  assert.deepEqual([Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)],[141,120,222,194]);
});
test('blank input reports a failed trace instead of producing an empty mask',()=>{
  const args=swatch();args[0].data.fill(255);
  assert.throws(()=>inkMask(...args),/完整贴片/);
  assert.throws(()=>outline(new Uint8Array(20*20),20,0,0),/未闭合/);
});
test('all reviewed sets have detailed contours, anchored slots and explicit windows',()=>{
  for(const page of plates){
    assert.equal(checkedPage(page,page).pieces.length,page.pieces.length);
    for(const item of page.pieces){
      assert.ok(item.path.length>190,item.name);
      assert.equal(item.path.match(/M/g).length,1,item.name);
    }
  }
  assert.equal(byId(plates[0],'veil').holes.length,2);
  assert.equal(byId(plates[2],'sari').holes.length,1);
});
test('random changes always select a different permitted outfit and preserve the scene',()=>{
  for(const page of plates)for(const actor of people(page)){
    const s=scene(page,{actor:actor.id});
    const prop=page.pieces.find(p=>p.kind==='prop');
    if(prop)applyPiece(page,s,prop);
    const clothes=page.pieces.filter(p=>fitting(p,actor.id));
    const props=structuredClone(s.props);
    for(let i=0;i<7;i++){
      const prev=structuredClone(s.looks[actor.id]);
      const next=surprise(page,s,()=>i/7);
      if(!clothes.length||clothes.length===1&&i>0){
        assert.equal(next,undefined);
        assert.deepEqual(s.looks[actor.id],clothes.length?{[slot(clothes[0])]:clothes[0].id}:{});
        assert.deepEqual(s.props,props);
        continue;
      }
      assert.equal(next.owner,actor.id);
      assert.notDeepEqual(s.looks[actor.id],prev);
      assert.deepEqual(s,scene(page,s));
      assert.deepEqual(s.props,props);
    }
  }
});
test('visitor game has a dressing room and a shutter, without editing controls',()=>{
  const html=gameMarkup(plates[0],(k,label)=>label);
  assert.match(html,/衣橱/);assert.match(html,/拍照/);
  // Egypt is plate 7, between India (6) and Italy (8) in the Dover volume.
  assert.match(html,/前往意大利篇/);assert.match(html,/前往印度篇/);
  assert.doesNotMatch(html,/整理台|input|折耳动画/);
});
test('人物、衣橱、道具和布景是同级标签，人物不再常驻衣橱',()=>{
  const html=gameMarkup(plates[0],(key,label)=>'<button data-cmd="'+key+'">'+label+'</button>');
  const tabs=html.match(/class="sb-tabs"[^>]*>(.*?)<\/div>/)[1];
  assert.deepEqual([...tabs.matchAll(/data-cmd="(\w+)">([^<]+)/g)].map(m=>m.slice(1)),[
    ['people','人物'],['clothes','衣橱'],['props','道具'],['scenes','布景']
  ]);
  for(const btn of ['people','clothes','props','scenes','mix','undo','clear','expand','save']){
    assert.equal(html.split('data-cmd="'+btn+'"').length,2,btn);
  }
  assert.doesNotMatch(html,/class="sb-people"/);
  assert.match(html,/class="sb-leaf"[\s\S]*class="sb-rack"/);
  assert.match(html,/class="sb-board"[^>]*><\/canvas><\/div>/);
});

test('the versioned public library includes the complete dressing room stylesheet',async()=>{
  const keep=mirrorFilter(await collectReferenced('public/library'));
  assert.ok(keep('stickers/reader.css'));
  const css=await readFile('public/library/stickers/reader.css','utf8');
  assert.match(css,/\.sb-game\s*\{[^}]*display:grid/);
  for(const [,file] of css.matchAll(/@import\s+(?:url\()?["']\.\/([^"']+)/g)){
    assert.ok(keep('stickers/'+file),file);
  }
});
