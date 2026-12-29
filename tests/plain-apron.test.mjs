import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {plainApron,apronSettings} from '../public/library/plain-apron.js';
import {normalizePreferences} from '../cloud/accounts.mjs';
import {separateAprons,wearPlan,parseWear} from '../public/library/wear-order.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';

test('围裙按裙面定位，腰口固定，转身带动下摆，面料改变响应',()=>{
  const skirt=new T.Mesh(new T.PlaneGeometry(1,1.5,1,1));
  skirt.position.set(0,1,.32);
  const results=[];
  for(const apronFabric of ['cotton','silk','linen']){
    const m=plainApron({apronFabric});
    m.userData.support([skirt]);
    const a=m.children[0].geometry.attributes.position;
    const pin=a.getX(0),hem=a.getX(a.count-1);
    for(let i=0;i<10;i++)m.userData.advance(1/60,.04);
    assert.equal(a.getX(0),pin);
    assert.notEqual(a.getX(a.count-1),hem);
    for(let j=0;j<a.count;j++)assert.ok(a.getZ(j)>.32);
    results.push(a.getX(a.count-1));
    assert.ok(wearableGLB(m,'plain-apron',{}).byteLength>1024);
  }
  assert.equal(new Set(results).size,3);
});
test('围裙层次可往返保存，参数限制在面板范围内',()=>{
  const plan=wearPlan({bottom:'ukrainian',plainApron:'plain-apron'});
  assert.ok(plan.order.indexOf('plainApron')>plan.order.indexOf('bottom'));
  assert.deepEqual(parseWear(JSON.stringify(plan)),plan);
  assert.equal(apronSettings({apronWidth:10}).apronWidth,1.45);
});

test('plain and Simuna apron settings survive a shared wardrobe round trip independently',()=>{
  const old={plainApron:'plain-apron',apronColor:'#612236',apronWidth:1.37,apronLength:.51,apronFabric:'silk'};
  const plain=separateAprons(old);
  assert.deepEqual(plain,{plainApron:'plain-apron',plainColor:'#612236',plainWidth:1.37,plainLength:.51,apronFabric:'silk'});
  const both={...plain,simunaApron:'on',apronLength:1.1,apronWidth:.72,apronColor:'#548cb8'};
  const saved=normalizePreferences({wardrobe:both})[2];
  assert.deepEqual(separateAprons(JSON.parse(saved)),both);
  assert.equal(separateAprons({...old,simunaApron:'on'}).apronWidth,1.37);
});
