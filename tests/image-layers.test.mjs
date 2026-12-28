import test from 'node:test';
import assert from 'node:assert/strict';
import {bounds,layer,tonePixels,correctLayers} from '../public/library/image-layers.js';
import {refineAlpha,skyMask,shiftEdge} from '../public/library/matte.js';
import {projection,projectPixels} from '../public/library/photo-correction.js';

test('主体阈值、羽化和边缘方向可独立调整，透明像素不被填回',()=>{
  const guide=new Uint8ClampedArray(5*5*4);
  guide[12*4+3]=255;
  shiftEdge(guide,5,5,1);
  assert.equal(guide.filter(v=>v).length,9);
  shiftEdge(guide,5,5,-1);
  assert.equal(guide.filter(v=>v).length,1);
  assert.equal(guide[12*4+3],255);
  function alpha(subject){
    const data=new Uint8ClampedArray([50,60,70,255,50,60,70,0]);
    refineAlpha(data,new Uint8ClampedArray(8).fill(150),2,1,1,subject);
    assert.equal(data[7],0);
    return data[3];
  }
  assert.ok(alpha({threshold:20})>alpha({threshold:80}));
  assert.ok(alpha({feather:100})<alpha({feather:0}));
  assert.equal(alpha(),alpha({threshold:50,feather:57,edge:0}));
});

test('旋转按像素中心换轴，倾斜后的透明边不混入隐藏颜色',()=>{
  const source={width:3,height:2,data:Uint8ClampedArray.from([1,2,3,4,5,6].flatMap(v=>[v,0,0,255]))};
  const rotate=projection(3,2,{turn:90}),out=new Uint8ClampedArray(24);
  assert.deepEqual([rotate.outW,rotate.outH],[2,3]);
  projectPixels(source,out,rotate);
  assert.deepEqual([...out.filter((_,i)=>i%4===0)],[4,1,5,2,6,3]);
  source.data.set([0,255,0,0]);
  const g=projection(3,2,{angle:23,horizontal:25,vertical:-15});
  const tilted=new Uint8ClampedArray(g.outW*g.outH*4);
  projectPixels(source,tilted,g);
  assert.ok(tilted.some((v,i)=>i%4===3&&v>0&&v<255));
  assert.ok(tilted.every((v,i)=>i%4!==1||v===0));
});

test('矫正保留图层、颜色、可见性和旧裁剪区域，导出与预览各自按限额计算',()=>{
  const frame={x:10,y:20,w:2000,h:1200};
  const l=layer({naturalWidth:2400,naturalHeight:1800},'a',frame);
  const state={frame,layers:[l,{...l,visible:false,opacity:42,tone:{contrast:30}}],index:1};
  const result=correctLayers(state,{turn:-90});
  assert.deepEqual(result.frame,{x:0,y:0,w:1200,h:2000});
  assert.equal(state.frame.x,10);
  assert.equal(result.layers.length,2);
  assert.equal(result.layers[1].visible,false);
  assert.equal(result.layers[1].opacity,42);
  assert.deepEqual(result.layers[1].tone,{contrast:30});
  assert.equal(projection(2000,1200,{turn:-90},1280).outH,1280);
  const large=projection(6000,5000,{horizontal:55,vertical:55});
  assert.ok(large.outW*large.outH<=32000000);
});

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
