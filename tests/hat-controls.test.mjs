import test from 'node:test';
import assert from 'node:assert/strict';
import {normaliseHatNumber,sideStops} from '../public/library/hat-controls.js';

test('precise hat values respect model bounds and parameter increments',()=>{
 assert.equal(normaliseHatNumber('radius','0.313'),.314);
 assert.equal(normaliseHatNumber('radius',99),.38);
 assert.equal(normaliseHatNumber('radius',-1),.24);
 assert.equal(normaliseHatNumber('strandCount',24.6),25);
 assert.equal(normaliseHatNumber('strandRadius','.0025'),.0025);
 for(const value of ['',NaN,Infinity,'abc'])assert.equal(normaliseHatNumber('radius',value),null);
});
test('corner stops exclude meaningless one-sided and two-sided caps',()=>{
 assert.deepEqual(sideStops,[0,3,4,5,6,7,8]);
 for(const value of sideStops)assert.equal(normaliseHatNumber('sides',value),value);
 assert.equal(normaliseHatNumber('sides',1),0);
 assert.equal(normaliseHatNumber('sides',2),3);
});
