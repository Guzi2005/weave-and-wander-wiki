import test from 'node:test';
import assert from 'node:assert/strict';
import {layerGeometry,pickLayer,cornerFactor,scaledLayer,framedView} from '../public/library/institution-stage.js';

const image={ratio:1,box:[0,0,1,1]};
const identity=[0,0,100];

test('按实际叠放顺序点选，透明像素与轮廓外的区域露出下层',()=>{
  const mark=layerGeometry([0,0,100,100],{...image,opaque:x=>x<.5},null,identity);
  const facade=layerGeometry([0,0,100,100],image,[[0,0],[100,0],[100,100],[0,50]],identity);
  const geometry=[mark,facade];
  assert.equal(pickLayer({front:true},geometry,[20,25]),0);
  assert.equal(pickLayer({front:false},geometry,[20,25]),1);
  assert.equal(pickLayer({front:true},geometry,[75,25]),1);
  assert.equal(pickLayer({front:false},geometry,[20,98]),0);
  assert.equal(pickLayer({front:true},geometry,[101,22]),-1);
});

test('平移缩放后扣除原图留白和透明边，保留独立的标志文字间隙',()=>{
  const mark=layerGeometry([20,50,200,200],{ratio:2,box:[.1,0,.9,1],opaque:()=>false},null,[5,15,200]);
  assert.deepEqual(mark.full,[25,165,425,365]);
  assert.deepEqual(mark.box,[65,165,385,365]);
  const facade=layerGeometry([0,400,300,300],image,null,identity);
  for(const [p,i] of [[[100,30],-1],[[60,200],-1],[[110,230],0],[[100,580],1]]){
    assert.equal(pickLayer({front:false},[mark,facade],p),i);
  }
  assert.equal(framedView([mark,facade]),framedView([facade,mark]));
});

test('对角等比缩放保持锚点，鼠标和双指缩放使用相同的范围',()=>{
  const anchor=[40,60],origin=[5,10],before=[10,20,100];
  const factor=cornerFactor([60,90],[70,105],anchor);
  assert.equal(factor,1.5);
  const after=scaledLayer(before,origin,factor,anchor);
  assert.deepEqual(after,[-2.5,5,150]);
  assert.deepEqual(scaledLayer(after,origin,1/factor,anchor),before);
  assert.equal(scaledLayer(before,origin,-1,anchor)[2],10);
  assert.equal(scaledLayer(before,origin,20,anchor)[2],400);
});
