import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildBraidAssembly} from '../public/library/braid-assembly.js';
import {createBraidMotion} from '../public/library/braid-motion.js';
import {braidFamilies,bunAccessory} from '../public/library/braid-catalog.js';

function setup(style='single',extra={}){
  const preset=(style==='bun'?bunAccessory:braidFamilies([]).find(f=>f.style===style)).variants[0];
  const parameters={...preset.parameters,...extra};
  const geometry=buildBraidAssembly(parameters);
  return {geometry,motion:createBraidMotion(geometry,parameters),rest:geometry.attributes.position.array.slice()};
}
function deviation(geometry,rest){
  return geometry.attributes.position.array.reduce((max,x,i)=>Math.max(max,Math.abs(x-rest[i])),0);
}

test('下垂发辫因旋转产生滞后，发根与贴头顶点固定，停止后收敛',()=>{
  for(const style of ['single','double','scalp','array']){
    const {geometry,motion,rest}=setup(style);
    for(let i=0;i<30;i++)motion.advance(1/60,.035);
    assert.ok(deviation(geometry,rest)>.003,style);
    for(const range of geometry.userData.hairMotionRanges){
      for(let i=range.start;i<range.start+range.count;i++){
        if(rest[i*3+1]<range.root[1]-.015)continue;
        assert.deepEqual(Array.from(geometry.attributes.position.array.slice(i*3,i*3+3)),Array.from(rest.slice(i*3,i*3+3)));
      }
    }
    for(let i=0;i<600;i++)motion.advance(1/60,0);
    assert.equal(deviation(geometry,rest),0,style);
    geometry.dispose();
  }
});

test('马尾可甩动，暂停冻结，复位恢复，长时间间隔不积累爆炸',()=>{
  const {geometry,motion,rest}=setup('single',{weave_mode:'ponytail'});
  for(let i=0;i<20;i++)motion.advance(1/60,.06);
  assert.ok(deviation(geometry,rest)>.005);
  const paused=geometry.attributes.position.array.slice();
  motion.advance(1/60,.1,{paused:true});
  assert.deepEqual(geometry.attributes.position.array,paused);
  motion.advance(1/60,0,{reset:true});
  assert.equal(deviation(geometry,rest),0);
  for(let i=0;i<120;i++)motion.advance(1/60,i%2?.5:-.5);
  assert.ok(geometry.attributes.position.array.every(Number.isFinite));
  assert.ok(deviation(geometry,rest)<1.2);
  motion.advance(2,0);
  assert.equal(deviation(geometry,rest),0);
  geometry.dispose();
});

test('不同帧率下发辫旋转响应接近，盘髻保持固定',()=>{
  const run=fps=>{
    const {geometry,motion,rest}=setup();
    for(let i=0;i<fps;i++)motion.advance(1/fps,2/fps);
    const value=deviation(geometry,rest);
    geometry.dispose();return value;
  };
  assert.ok(Math.abs(run(30)-run(120))<.02);
  const {geometry,motion,rest}=setup('bun');
  motion.advance(1/60,.3);
  assert.equal(deviation(geometry,rest),0);
  geometry.dispose();
});

test('柔度、阻尼与辫尾滞后分别改变同一条马尾的回摆轨迹',()=>{
  const run=values=>{
    const {geometry,motion,rest}=setup('single',{weave_mode:'ponytail'});
    motion.configure({flexibility:50,damping:50,lag:50,...values});
    const trace=[];
    for(let frame=0;frame<48;frame++){
      motion.advance(1/60,frame<14?.045:0);
      if(frame%6===0)trace.push(deviation(geometry,rest));
    }
    geometry.dispose();
    return trace;
  };
  for(const key of ['flexibility','damping','lag']){
    const low=run({[key]:0}),high=run({[key]:100});
    assert.ok(high.some((value,i)=>Math.abs(value-low[i])>.005),key);
  }
});

test('双辫长飘带各自运动，转身与回摆期间保持设定弧长',()=>{
  const {geometry,motion,rest}=setup('double',{tie_style:'streamers',tie_length:2.6});
  const strips=geometry.userData.ribbonMotion;
  assert.equal(strips.length,4);
  for(let i=0;i<25;i++)motion.advance(1/60,.055);
  const coords=geometry.attributes.position;
  for(const {start,sides,centers} of strips){
    const rows=centers.map((_,i)=>{
      const average=[0,0,0];
      for(let j=0;j<sides;j++)for(let k=0;k<3;k++)average[k]+=coords.array[(start+i*sides+j)*3+k]/sides;
      return average;
    });
    let length=0;
    for(let i=1;i<rows.length;i++)length+=Math.hypot(...rows[i].map((v,k)=>v-rows[i-1][k]));
    assert.ok(Math.abs(length-2.6)<.001);
    const end=rows.length-1;
    assert.ok(Math.hypot(...rows[end].map((v,k)=>v-rows[0][k]-centers[end][k]+centers[0][k]))>.01);
  }
  motion.reset();
  assert.deepEqual(coords.array,rest);
  geometry.dispose();
});

test('短辫与长辫按下垂弧长分段，粗辫、细辫和马尾起转时均逆转向滞后',()=>{
  for(const extra of [{'辫半宽 / m':.14},{'辫半宽 / m':.025},{weave_mode:'ponytail'}]){
    const short=setup('single',{...extra,length:.24});
    const {motion,geometry,rest}=setup('single',{...extra,length:1.5});
    const range=geometry.userData.hairMotionRanges[0];
    assert.ok(range.pivots.length>short.geometry.userData.hairMotionRanges[0].pivots.length);
    const lengths=range.pivots.slice(1).map((p,i)=>Math.hypot(...p.map((v,k)=>v-range.pivots[i][k])));
    assert.ok(Math.min(...lengths)>.85*Math.max(...lengths));
    for(let i=0;i<4;i++)motion.advance(1/60,.03);
    const pos=geometry.attributes.position.array;
    const tip=range.pivots.at(-1);
    let tangential=0;
    for(let i=range.start;i<range.start+range.count;i++){
      const n=i*3;
      if(rest[n+1]>tip[1]+.08)continue;
      tangential+=(pos[n]-rest[n])*tip[2]-(pos[n+2]-rest[n+2])*tip[0];
    }
    assert.ok(tangential<0,'带尖应落后于模特转向');
    for(let i=0;i<20;i++)motion.advance(1/60,-.03);
    for(let i=0;i<600;i++)motion.advance(1/60,0);
    assert.equal(deviation(geometry,rest),0);
    short.geometry.dispose();geometry.dispose();
  }
});

test('环头冠辫按每条飘带的独立弧长和颜色生成物理链',()=>{
  const ends=[{length:.2,color:'#ff0000'},{length:.7,color:'#00ff00'},{length:1.6,color:'#0000ff'}];
  const {geometry,motion}=setup('wreath',{tie_style:'streamers',tie_streamers:ends});
  const strips=geometry.userData.ribbonMotion;
  assert.equal(strips.length,ends.length);
  for(const [i,{centers,start}] of strips.entries()){
    const arc=centers.slice(1).reduce((sum,p,j)=>sum+Math.hypot(...p.map((n,k)=>n-centers[j][k])),0);
    assert.ok(Math.abs(arc-ends[i].length)<1e-6);
    const rgb=geometry.attributes.color.array.slice(start*3,start*3+3);
    assert.ok(rgb[i]>.5);
    assert.equal(rgb[(i+1)%3],0);
  }
  assert.ok(motion.advance(1/60,.04));
  geometry.dispose();
});
