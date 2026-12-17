import test from 'node:test';
import assert from 'node:assert/strict';
import {bounds,layer,tonePixels} from '../public/library/image-layers.js';
import {refineAlpha,skyMask} from '../public/library/matte.js';

test('图层按裁切后的可见区域居中，调色不改变透明度',()=>{
  const l=layer({naturalWidth:800,naturalHeight:400},'图',{x:20,y:35,w:200,h:200});
  assert.deepEqual(bounds(l),{x:20,y:85,w:200,h:100});
  const p=new Uint8ClampedArray([100,100,100,128,12,14,16,0]);
  tonePixels(p,{brightness:20,warmth:20});
  assert.deepEqual([...p],[133,120,107,128,12,14,16,0]);
});

test('去天空保留屋脊下同色玻璃，并拒绝没有明显天际线的纯色图',()=>{
  const data=new Uint8ClampedArray(4*25);
  for(let i=0;i<25;i++)data.set(i>=10&&i<15?[65,47,43,255]:[132,178,223,255],i*4);
  const alpha=skyMask({width:5,height:5,data});
  assert.deepEqual([...alpha],[...Array(10).fill(0),...Array(15).fill(255)]);
  assert.equal(skyMask({width:5,height:2,data:data.slice(0,40)}),null);
});

test('引导滤波沿原图边缘收紧蒙版，分块交界连续且不恢复原本透明的像素',()=>{
  const w=16,h=263,p=new Uint8ClampedArray(w*h*4),m=p.slice();
  for(let i=0;i<w*h;i++){
    const x=i%w,v=x<8?240:30;
    p.set([v,v,v,x===15?0:255],4*i);
    m[i*4+3]=x<7?0:x===7?110:x===8?145:255;
  }
  refineAlpha(p,m,w,h,3);
  assert.ok(p[7*4+3]<30&&p[8*4+3]>225);
  assert.equal(p[15*4+3],0);
  for(let y=1;y<h;y++)assert.deepEqual(p.slice(y*w*4,(y+1)*w*4),p.slice(0,w*4));
});
