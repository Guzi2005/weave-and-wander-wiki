import test from 'node:test';
import assert from 'node:assert/strict';
import {detectCover,snapCorner} from '../public/library/cover-detect.js';
import {projection} from '../public/library/book-cover-transform.js';

function scene(width,height,pixel){
  const data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const color=pixel(x,y);
    data.set(Array.isArray(color)?color:[color,color,color,255],(y*width+x)*4);
  }
  return {width,height,data};
}

test('斜拍书封沿外边裁切，避开矩形插画和投影',()=>{
  const result=detectCover(scene(400,500,(x,y)=>{
    if(x>90&&x<310&&y>125&&y<360)return 255;
    if(x>=60-y*.08&&x<340+y*.08&&y>=30&&y<460)return 65;
    if(x>=70-y*.08&&x<350+y*.08&&y>=40&&y<470)return 165;
    return 201+(x*7+y*9)%9;
  }));
  assert.ok(result.safe);
  assert.ok(result.choices.length<=4);
  result.choices.forEach(q=>projection(q));
  const expected=[[58,30],[342,30],[377,460],[23,460]];
  result.choices[0].forEach(([x,y],i)=>assert.ok(Math.hypot(x-expected[i][0],y-expected[i][1])<3));
});
test('透明底横开本保持原来的比例和角序',()=>{
  const r=detectCover(scene(320,200,(x,y)=>[20,25,28,x>=20&&x<300&&y>=15&&y<185?255:0]));
  assert.ok(r.safe);
  assert.deepEqual(r.choices[0].map(p=>p.map(Math.round)),[[20,15],[300,15],[300,185],[20,185]]);
});
test('空白、单边和装饰线框不触发自动裁切',()=>{
  for(const pixel of [()=>232,x=>x<45?20:220,(x,y)=>{
    const inset=Math.min(x,y,319-x,399-y);
    return inset>=34&&inset<=36?16:220;
  }])assert.equal(detectCover(scene(320,400,pixel)).safe,false);
});
test('吸附按相应角点就近选择，不能改动候选方案',()=>{
  const choices=[[[21,17]],[[23,18]]];
  const p=snapCorner([23,17],0,choices,4);
  assert.deepEqual(p,[23,18]);
  p[0]=40;
  assert.equal(choices[1][0][0],23);
  assert.deepEqual(snapCorner([0,0],0,choices,4),[0,0]);
});
