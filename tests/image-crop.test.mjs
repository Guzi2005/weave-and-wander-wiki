import test from 'node:test';
import assert from 'node:assert/strict';
import {cropBox,cropField,cropSettings,dragBox,hitBox,reuseCrop,sameBox} from '../public/library/image-crop.js';
import {wheelGroup,wheelStep} from '../public/library/image-precision.js';
import {correctLayers} from '../public/library/image-layers.js';

const frame={x:12,y:20,w:600,h:800};
const box={x:112,y:220,w:400,h:400,radius:24};

test('裁剪八个手柄固定对侧，触及边界或越过对侧时不翻转',()=>{
  for(const part of ['n','s','w','e','nw','ne','sw','se']){
    const b=dragBox(frame,box,part,-12,20);
    assert.equal(b.x,part.includes('w')?100:112);
    assert.equal(b.x+b.w,part.includes('e')?500:512);
    assert.equal(b.y,part.includes('n')?240:220);
    assert.equal(b.y+b.h,part.includes('s')?640:620);
    assert.equal(b.radius,24);
  }
  assert.deepEqual(dragBox(frame,box,'se',-999,-999),{x:112,y:220,w:1,h:1,radius:0});
  assert.deepEqual(dragBox(frame,box,'nw',-999,-999),{x:12,y:20,w:500,h:600,radius:24});
  assert.deepEqual(dragBox(frame,box,'move',999,-999),{...box,x:212,y:20});
  assert.ok(sameBox(frame,cropBox(frame,frame)));
});

test('拖框、移动与边角命中区分开，像素编辑不把对侧推到画布外',()=>{
  assert.equal(hitBox(box,110,221,5,5),'nw');
  assert.equal(hitBox(box,512,320,5,5),'e');
  assert.equal(hitBox(box,320,350,5,5),'move');
  assert.equal(hitBox(box,30,120,5,5),'draw');
  assert.equal(cropField(frame,box,'w',900).w,500);
  assert.equal(cropField(frame,box,'h',900).h,600);
  assert.deepEqual(cropField(frame,box,'x',599),{...box,x:611,w:1,radius:0});
  assert.equal(cropField(frame,box,'y',3).y,23);
  assert.equal(cropField(frame,box,'radius',1000).radius,200);
  assert.equal(cropField(frame,box,'radius',-5).radius,0);
  assert.equal(cropField(frame,box,'w',NaN),box);
});

test('套用上次按比例换算位置和尺寸，保留像素圆角并拒绝无效记录',()=>{
  const saved=cropSettings(frame,box);
  assert.deepEqual(reuseCrop(frame,saved),box);
  assert.deepEqual(reuseCrop({x:0,y:0,w:300,h:400},saved),{x:50,y:100,w:200,h:200,radius:24});
  assert.deepEqual(reuseCrop({x:0,y:0,w:6,h:8},saved),{x:1,y:2,w:4,h:4,radius:2});
  for(const invalid of [null,{},false,{...saved,h:-1},{...saved,w:900},{...saved,x:'10'},{...saved,radius:400}]){
    assert.equal(reuseCrop(frame,invalid),null);
  }
  const next=correctLayers({frame:box,cropBase:frame,lastCrop:saved,layers:[]},{turn:90});
  assert.equal(next.cropBase,undefined);
  assert.equal(next.lastCrop,saved);
  assert.deepEqual(next.frame,{x:0,y:0,w:400,h:400});
});

test('同一控件连续滚动共用一次撤销，滚轮不截获页面缩放组合键',()=>{
  const group=wheelGroup(),a=group('se',50);
  assert.equal(group('se',190),a);
  assert.notEqual(group('se',520),a);
  assert.notEqual(group('se',580),group('sw',590));
  assert.equal(wheelStep({deltaY:-100}),1);
  assert.equal(wheelStep({deltaY:100,shiftKey:true}),-10);
  assert.equal(wheelStep({deltaY:100,ctrlKey:true}),0);
  assert.equal(wheelStep({deltaY:0}),0);
});
