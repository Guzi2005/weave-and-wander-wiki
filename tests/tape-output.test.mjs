import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preset,item} from '../public/experience/tape/model.js';
import {unit} from '../public/experience/tape/art.js';
import {bitmapSize,cuts,pathFor,core,maxPull,radiusAt} from '../public/experience/tape/roll-model.js';
import {withDensity} from '../public/experience/tape/output.js';

test('卷面与自由端沿带长累积 UV，绕卷半径随展开递减',()=>{
  assert.ok(radiusAt(0)>radiusAt(maxPull)&&radiusAt(maxPull)>core);
  for(const length of [0,.05,15,60,147.5,maxPull]){
    const {join,path}=pathFor(length,60);
    assert.equal(path[0].u,0);
    assert.ok(Math.abs(path[join].u-length/60)<1e-10);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      assert.ok(Math.abs((b.u-a.u)*60-Math.hypot(b.x-a.x,b.z-a.z))<1e-8);
      assert.ok(Math.abs(Math.hypot(a.nx,a.nz)-1)<1e-8);
    }
  }
});
test('输出毫米长度、循环起点与不足一段的裁切，拒绝超大图',()=>{
  const d=preset(),{w,h,period}=bitmapSize(d,147.5,16);
  assert.deepEqual([w,h,period],[2360,240,960]);
  assert.deepEqual(cuts(w,period),[[0,960],[960,960],[1920,960]]);
  assert.deepEqual(cuts(161,480),[[0,480]]);
  assert.deepEqual(cuts(610,201.6),[[0,202],[202,201],[403,202],[605,201]]);
  assert.throws(()=>bitmapSize(d,0,16));assert.throws(()=>bitmapSize(d,2000,16));
});
test('印色、烫金、烫银、镭射分离，同一单元使用相同变换与可见性',()=>{
  const d=preset(2),l=d.layers[0],m=item('spool',4,7,12,30);
  l.items.push(m,item('dot',45,7,8));l.finish='laser';m.finish='silver';
  m.parts=[{finish:'gold',color:'#bedace'}];
  const draw=pass=>unit(d,{},null,'w',pass);
  const channels=draw('channels'),ink=draw('ink');
  for(const channel of ['#ff0000','#00ff00','#0000ff'])assert.ok(channels.includes(channel));
  assert.ok(ink.includes('#bedace')&&!channels.includes('#bedace'));
  assert.deepEqual(ink.match(/transform="[^"]*"/g),channels.match(/transform="[^"]*"/g));
  assert.ok(draw('black').includes('#000000'));
  l.visible=false;assert.equal(draw('channels'),draw('black'));
});
test('平面 PNG 标记真实像素密度，替换旧值而不改动图像数据',async()=>{
  const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
  const first=await withDensity(new Blob([bytes]),8);
  const png=Buffer.from(await (await withDensity(first,16)).arrayBuffer());
  assert.equal(png.length,bytes.length+21);assert.equal(png.toString('ascii',37,41),'pHYs');
  assert.equal(png.readUInt32BE(41),16000);assert.equal(png.readUInt32BE(45),16000);
  assert.equal(png[49],1);assert.deepEqual(png.subarray(54),bytes.subarray(33));
});
