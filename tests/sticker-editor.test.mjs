import test from 'node:test';
import assert from 'node:assert/strict';
import {plates,byId,people,wearable} from '../public/library/stickers/plates.js';
import {layout,checkedPage} from '../public/library/stickers/model.js';
import {moveFit,recut,noteBox,reassign,history} from '../public/library/stickers/editor-model.js';
import {editorHTML} from '../public/library/stickers/editor-ui.js';

test('a proof drag uses the fixed frame and does not accumulate movement between events',()=>{
  for(const page of plates)for(const p of page.pieces.filter(wearable)){
    const frame=layout(page,p.owner),piece=structuredClone(p);
    moveFit(piece,frame,p.fit,47,-13);
    moveFit(piece,frame,p.fit,-8*frame.scale,12*frame.scale);
    assert.deepEqual(piece.fit,[p.fit[0]-8,p.fit[1]+12,1,1]);
    moveFit(piece,frame,p.fit,0,0);
    assert.deepEqual(piece,p);
  }
});

test('recutting and changing the owner keep the printed ink anchored to the neckline',()=>{
  for(const base of plates){
    const page=structuredClone(base);
    for(const piece of page.pieces.filter(wearable)){
      const initial=piece.fit.slice(),origin=piece.box.slice(),owner=piece.owner;
      for(const actor of people(page))reassign(page,piece,actor.id);
      reassign(page,piece,owner);
      assert.deepEqual(piece.fit,initial);
      recut(piece,'M50 30 250 28 245 380 47 390Z');
      assert.deepEqual(piece.box,[47,28,203,362]);
      for(const i of [0,1])assert.equal(piece.fit[i]-piece.box[i],initial[i]-origin[i]);
      assert.throws(()=>recut(piece,'M0 0 1 0 3 0Z'),/轮廓/);
      assert.throws(()=>reassign(page,piece,null),/纸偶/);
    }
    assert.doesNotThrow(()=>checkedPage(base,page));
  }
});

test('caption drag works in both directions, clamps translation and pins the opposite corner',()=>{
  const page={width:150,height:120},box=[20,10,80,50];
  assert.deepEqual(noteBox(page,null,'new',[100,60],[20,10]),box);
  assert.deepEqual(noteBox(page,box,0,[22,11],[30,40]),[30,40,70,20]);
  assert.deepEqual(noteBox(page,box,1,[99,9],[70,30]),[20,30,50,30]);
  assert.deepEqual(noteBox(page,box,'move',[25,20],[140,0]),[70,0,80,50]);
});

test('the edit history coalesces nudges, preserves scans, and invalidates redo after a new stroke',()=>{
  const historyStack=history(),scan={};
  historyStack.record({x:0,scan},'hat');
  historyStack.record({x:1,scan},'hat');
  historyStack.record({x:2,scan});
  assert.equal(historyStack.undo({x:3}).scan,scan);
  assert.equal(historyStack.undo({x:2}).x,0);
  assert.equal(historyStack.canUndo,false);
  assert.equal(historyStack.redo({x:0}).x,2);
  historyStack.record({x:2});
  assert.equal(historyStack.canRedo,false);
});

test('the editor has one command per action and no placement sliders',()=>{
  const html=editorHTML();
  const ids=[...html.matchAll(/data-do="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const action of ['undo','redo','home','ink','pan','locate','remove-note','reset'])assert.ok(ids.includes(action));
  assert.doesNotMatch(html,/data-control="fit/);
});
