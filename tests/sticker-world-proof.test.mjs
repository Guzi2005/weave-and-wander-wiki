import test from 'node:test';
import assert from 'node:assert/strict';
import {bookPlates,byId,editKey,wearers,wearable,wearAs} from '../public/library/stickers/plates.js';
import {tourOutlines as old} from '../public/library/stickers/tour-outlines.js';
import {currentPage} from '../public/library/stickers/model.js';
import {brim} from '../public/library/stickers/paint.js';

const base=bookPlates.find(p=>p.id==='tyrol');
const edited=change=>{
  const page=structuredClone(base),part=byId(page,'bonnet');
  page.fitVersion=1;
  part.path=old.tyrol_bonnet;
  change(part,page);
  const changes=JSON.stringify([[0,'plate',JSON.stringify(page)]]);
  const saved=currentPage(base,[{id:editKey(base),revision:7,changes}]);
  return {part,actual:byId(saved,'bonnet')};
};

test('an exact prior cut can be upgraded without moving either wearer',()=>{
  const {actual,part}=edited(p=>{
    p.caption='复核图注';p.fit[0]+=11;p.angle=-13;
    p.fits.hans.fit[1]-=9;p.fits.hans.angle=17;
  });
  assert.notEqual(actual.path,part.path);
  assert.equal(actual.path,byId(base,'bonnet').path);
  assert.equal(brim(actual),brim(byId(base,'bonnet')));
  for(const k of ['caption','box','fit','angle','fits'])assert.deepEqual(actual[k],part[k]);
});
test('a single brush edit, crop, hole, fold, split or new scan locks the prior cut',()=>{
  for(const change of [
    p=>p.path='M815 600L971 623L946 720Z',p=>p.box[0]++,
    p=>p.holes.push('M885 614L905 675L928 638Z'),
    p=>p.tabs.push([860,565,880,548,858,521,835,543]),
    p=>p.brim='M817 530L970 674L1101 540Z',p=>p.brim=null,
    (p,b)=>b.src='/media/replacement.webp'
  ]){
    const {actual,part}=edited(change);
    for(const k of ['path','box','holes','tabs','brim'])assert.deepEqual(actual[k],part[k]);
    if(part.brim!==undefined)assert.equal(brim(actual),part.brim);
    else assert.notEqual(brim(actual),brim(byId(base,'bonnet')));
  }
});
test('a saved reviewed cut is stable on reload',()=>{
  const {actual}=edited(p=>p.path=byId(base,'bonnet').path);
  assert.equal(brim(actual),brim(byId(base,'bonnet')));
  assert.equal(actual.path,byId(base,'bonnet').path);
});
test('each world wardrobe fit keeps a registered offset and a single closed silhouette',()=>{
  for(const page of bookPlates)for(const piece of page.pieces){
    assert.match(piece.path,/^M[0-9 QLC,.-]+Z$/);
    if(!wearable(piece))continue;
    for(const actor of wearers(page,piece)){
      const item=wearAs(piece,actor.id);
      assert.ok(item.fit.slice(0,2).every(Number.isFinite));
      if(item.front)assert.equal(brim(item),brim(piece));
    }
  }
});
