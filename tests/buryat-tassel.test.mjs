import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {buildTasselHat} from '../public/library/buryat-tassel-model.js';

function point(position,index){
  return new T.Vector3().fromBufferAttribute(position,index);
}

test('红缨角帽的帽耳护颈低于前额，密度和尺寸参数改变实际网格',()=>{
  const hat=buildTasselHat({density:.5});
  const larger=buildTasselHat({height:1.25,width:1.15,density:1.5});
  const edge=hat.getObjectByName('BuryatEarAndNapeFur').geometry.attributes.position;
  assert.ok(edge.getY(0)>edge.getY(40)&&edge.getY(0)>edge.getY(80));
  assert.ok(larger.getObjectByName('BuryatFinial').position.y>hat.getObjectByName('BuryatFinial').position.y);
  const silkCount=model=>model.getObjectByName('BuryatRedSilk').geometry.attributes.position.count;
  assert.equal(silkCount(larger),3*silkCount(hat));
  for(const model of [hat,larger])model.traverse(node=>{
    if(!node.isMesh)return;
    assert.ok(node.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(node.geometry.attributes.normal.array.every(Number.isFinite));
  });
});

test('红缨随真实头骨转动滞后，急停时回摆并落回帽面，暂停与复位稳定',()=>{
  const head=new T.Group();
  const hat=buildTasselHat({density:.35});
  head.add(hat);
  const advance=hat.userData.advance;
  const pos=hat.getObjectByName('BuryatRedSilk').geometry.attributes.position;
  const anchor=point(pos,0),initial=point(pos,65);
  for(let i=0;i<75;i++)advance(1/60,0,0);
  const resting=point(pos,65);
  for(let i=1;i<=12;i++){
    head.rotation.y=i*.1;
    advance(1/60,head.rotation.y,.1);
  }
  const lag=point(pos,65);
  assert.ok(lag.x<resting.x-.1);
  assert.ok(point(pos,0).distanceTo(anchor)<1e-6);
  assert.equal(advance(1/60,1.2,0,{paused:true}),false);
  assert.deepEqual(point(pos,65),lag);
  let overshoot=false,ticks=0;
  while(ticks<300&&advance(1/60,1.2,0)){
    const tip=point(pos,65);
    const t=(.872-tip.y)/.387;
    assert.ok(Math.hypot(tip.x,tip.z/1.075)>=.324*t-.004);
    overshoot ||= tip.x>resting.x+.005;
    ticks++;
  }
  assert.ok(overshoot&&ticks<300);
  assert.ok(point(pos,65).distanceTo(resting)<.004);
  advance(1/60,0,0,{reset:true});
  assert.ok(point(pos,65).distanceTo(initial)<1e-6);
});

test('红缨角帽的侧母线从毛边上方直达帽尖',()=>{
  const p=buildTasselHat().getObjectByName('BuryatCrown').geometry.attributes.position;
  for(const column of [0,20,40,80]){
    const a=point(p,38*160+column),b=point(p,64*160+column);
    assert.ok(a.lerp(b,.5).distanceTo(point(p,51*160+column))<1e-6);
  }
});

test('白色卷毛款没有固定绳环和顶珠，两种帽款均可放下护耳并加长红缨',()=>{
  for(const style of ['dark','white']){
    const hat=buildTasselHat({style});
    const long=buildTasselHat({style,flaps:'down',cordLength:2.4});
    assert.ok(!hat.getObjectByName('BuryatEarFlap1'));
    for(const side of [-1,1]){
      const p=long.getObjectByName('BuryatEarFlap'+side).geometry.attributes.position;
      assert.ok(p.array.every(Number.isFinite));
      const chin=p.count-49;
      assert.ok(Math.abs(p.getX(chin))<1e-5 && Math.abs(p.getY(chin))<.012);
      assert.ok(p.getZ(chin)>.1);
      const lining=long.getObjectByName('BuryatFurLining'+side).geometry.attributes.position;
      assert.ok(Math.abs(lining.getX(49*25))<Math.abs(p.getX(49*25)));
    }
    assert.ok(!long.getObjectByName('BuryatEarAndNapeFur'));
    const reveal=long.getObjectByName('BuryatFurFacing').geometry.attributes.position;
    assert.ok(Array.from({length:reveal.count},(_,i)=>reveal.getZ(i)).every(z=>z>.075));
    if(style==='white'){
      assert.ok(long.getObjectByName('BuryatFleece'));
      assert.ok(!long.getObjectByName('BuryatSilkLoop'));
      assert.ok(long.getObjectByName('BuryatCrown').geometry.attributes.color.array.every(x=>x===1));
      assert.ok(!long.getObjectByName('BuryatFinial'));
    }
    const low=group=>new T.Box3().setFromObject(group.getObjectByName('BuryatRedSilk')).min.y;
    assert.ok(low(long)<low(hat)-.14);
    long.userData.advance(1/60,.4,.4);
    assert.ok(long.getObjectByName('BuryatRedSilk').geometry.attributes.position.array.every(Number.isFinite));
  }
});

test('短帽胎、最大围度与缨长下，急转和反向时丝线表面与相邻截面中点都在帽外',()=>{
  for(const style of ['white','dark'])for(const flaps of ['up','down'])for(const earCut of ['arc','lobe']){
    const hat=buildTasselHat({style,flaps,earCut,earDepth:1.4,height:.85,width:1.12,brim:1.3,furTurn:2,cordLength:2.4,density:.35});
    const pos=hat.getObjectByName('BuryatRedSilk').geometry.attributes.position;
    const peak=hat.getObjectByName('BuryatTasselBinding').position.y+(style==='white'?0:.002);
    const taper=y=>T.MathUtils.clamp((peak-y)/(peak-.485),0,1);
    const shift=y=>style==='white'?-.116*(1-taper(y)):0;
    const bin=(x,y,z)=>Math.floor((peak-y)*200)*720+(Math.floor(720*(.5+Math.atan2(x,z)/(Math.PI*2)))%720);
    // Independently sample the actual geometry rather than the solver's collision map.
    const outer=new Float32Array(210*720);
    for(const mesh of hat.children){
      if(!/Fur|Fleece|BrimCord|EarFlap/.test(mesh.name))continue;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const y=p.getY(i),x=p.getX(i),z=(p.getZ(i)-shift(y))/1.075,index=bin(x,y,z);
        outer[index]=Math.max(outer[index],Math.sqrt(x*x+z*z));
      }
    }
    let gap=Infinity;
    for(let frame=0;frame<66;frame++){
      hat.userData.advance(1/45,Math.min(frame,13)*.18-Math.max(0,Math.min(14,frame-21))*.17);
      if(frame%5)continue;
      for(let i=0;i<pos.count;i++){
        const prev=i%140<5?i:i-5;
        for(const k of [.5,1]){
          const y=T.MathUtils.lerp(pos.getY(prev),pos.getY(i),k);
          const x=T.MathUtils.lerp(pos.getX(prev),pos.getX(i),k);
          const z=(T.MathUtils.lerp(pos.getZ(prev),pos.getZ(i),k)-shift(y))/1.075;
          const surface=Math.max(.324*1.12*taper(y),outer[bin(x,y,z)]||0);
          gap=Math.min(gap,Math.sqrt(x*x+z*z)-surface);
        }
      }
    }
    assert.ok(gap>0,style+' '+flaps+' '+earCut+' clearance '+gap);
  }
});

test('放下护耳后翻出距离同步改变脸缘与下摆，外层布面保持原位',()=>{
  for(const style of ['white','dark']){
    let cloth,face,hem;
    for(const furTurn of [0,1,2]){
      const hat=buildTasselHat({style,flaps:'down',furTurn});
      const panel=hat.getObjectByName('BuryatEarFlap1').geometry.attributes.position.array;
      if(cloth)assert.deepEqual(panel,cloth);
      cloth=panel;
      const extent=name=>new T.Box3().setFromObject(hat.getObjectByName(name));
      const edge=extent('BuryatFurFacing'),lower=extent('BuryatLowerFur');
      if(face){
        assert.ok(edge.max.x>face.max.x&&edge.min.y<face.min.y);
        assert.ok(lower.min.y<hem.min.y&&lower.min.z<hem.min.z);
      }
      face=edge;hem=lower;
      hat.traverse(mesh=>{mesh.geometry?.dispose();mesh.material?.dispose()});
    }
  }
});

test('耳罩裁形在耳后下探，两侧随前后位置和垂深改变，保留原来的连弧式',()=>{
  for(const flaps of ['up','down']){
    function edge(earCut,earOffset=0,earDepth=1){
      const group=buildTasselHat({style:'white',flaps,earCut,earOffset,earDepth});
      const up=flaps==='up';
      const attr=name=>group.getObjectByName(name).geometry.attributes.position;
      const p=attr(up?'BuryatEarAndNapeFur':'BuryatEarFlap1');
      const row=Array.from({length:up?81:49},(_,i)=>point(p,i+(up?0:p.count-49)));
      if(!up){
        const other=attr('BuryatEarFlap-1');
        row.forEach((pt,i)=>assert.ok(pt.clone().setX(-pt.x).distanceTo(point(other,other.count-49+i))<1e-6));
      }
      group.traverse(mesh=>{mesh.geometry?.dispose();mesh.material?.dispose()});
      return row;
    }
    const arc=edge('arc'),shaped=edge('lobe');
    const low=row=>row.filter(pt=>pt.z<.1).reduce((a,b)=>a.y<b.y?a:b);
    assert.ok(low(shaped).y<low(arc).y-.034);
    assert.ok(low(shaped).y<shaped.at(-1).y-.045);
    assert.ok(low(edge('lobe',-18)).z>low(edge('lobe',18)).z+.10);
    assert.ok(low(edge('lobe',0,.5)).y>low(edge('lobe',0,1.4)).y+.04);
  }
});
