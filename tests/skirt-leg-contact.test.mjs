import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {legRadius} from '../public/experience/skirt-leg-contact.js';

test('standing legs and shoes fit inside the worn skirt contact surface',()=>{
  const folder=new URL('../public/experience/papercut/pleated-avatar/',import.meta.url);
  const manifest=JSON.parse(readFileSync(new URL('manifest.json',folder)));
  const frame=readFileSync(new URL('frames.bin',folder));
  const offset=manifest.actions.stand.frames[0].offset;
  for(const part of manifest.parts.filter(p=>/^(leg|shoe)[LR]$/.test(p.semantic))){
    for(let i=part.vertexOffset;i<part.vertexOffset+part.vertexCount;i++){
      const k=4*(offset+3*i);
      const x=frame.readFloatLE(k),y=frame.readFloatLE(k+4),z=frame.readFloatLE(k+8);
      assert.ok(legRadius(Math.atan2(x,z),y)>=Math.hypot(x,z),part.name);
    }
  }
  assert.equal(legRadius(0,1.31),0);
});
