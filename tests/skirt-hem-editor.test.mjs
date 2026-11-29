import test from 'node:test';
import assert from 'node:assert/strict';
import {hemAxes} from '../public/experience/skirt-hem-editor.js';
import {defaultSkirt,surfacePoint} from '../public/experience/skirt-model.js';

test('下摆控件按三维裙面使用的方向、半轴比和裙摆围绘制',()=>{
  const design=defaultSkirt(),hem=design.hem;
  for(const [hemRatio,hemAngle] of [[.35,0],[.65,75],[1,180]]){
    const ellipse={...design,hemRatio,hemAngle,hemShape:'ellipse'};
    const {major,minor,angle}=hemAxes(ellipse);
    assert.ok(Math.abs(minor/major-hemRatio)<1e-10);
    assert.ok(Math.abs(Math.PI*(3*(major+minor)-Math.sqrt((3*major+minor)*(major+3*minor)))-hem)<1e-9);
    const theta=angle*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);
    const radius=hem/(2*Math.PI);
    for(const u of [.12,.38,.67]){
      const [x,,z]=surfacePoint({...design,hemShape:'circle'},design.layers.length-1,u,1);
      const [actualX,,actualZ]=surfacePoint(ellipse,design.layers.length-1,u,1);
      const along=(x*c+z*s)*major/radius,across=(-x*s+z*c)*minor/radius;
      assert.ok(Math.abs(actualX-(along*c-across*s))<1e-10);
      assert.ok(Math.abs(actualZ-(along*s+across*c))<1e-10);
    }
  }
  assert.deepEqual(hemAxes({hem}),{major:hem*1.035/(2*Math.PI),minor:hem*.97/(2*Math.PI),angle:0});
});
