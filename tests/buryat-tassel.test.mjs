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
      assert.ok(side*p.getX(chin)>.075 && Math.abs(p.getY(chin))<.012);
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

test('白毛冬帽的顶面前高后低，束缨贴住截面外缘，翻起时长缨收入毛里',()=>{
  for(const earCut of ['arc','lobe']){
    const hat=buildTasselHat({style:'white',earCut});
    const p=hat.getObjectByName('BuryatRedSilk').geometry.attributes.position;
    const fur=hat.getObjectByName('BuryatEarAndNapeFur').geometry.attributes.position;
    const crown=hat.getObjectByName('BuryatCrown').geometry.attributes.position;
    const top=point(crown,64*160+40),lid=hat.getObjectByName('BuryatTasselBinding');
    assert.ok(top.x>.05&&top.z<-.13);
    assert.ok(Math.abs(top.y-lid.position.y)<1e-6);
    assert.ok(lid.geometry.parameters.height<.01);
    const slope=Math.tan(18*Math.PI/180);
    for(let i=64*160;i<crown.count;i++){
      assert.ok(Math.abs(crown.getY(i)-top.y-slope*(crown.getZ(i)-top.z))<1e-6);
    }
    const stride=18*5;
    for(let i=0;i<p.count;i+=stride){
      const root=point(p,i);
      assert.ok(Math.abs(root.y-top.y-slope*(root.z-top.z))<.006);
      const h=(root.y-.485)/(top.y-.485);
      assert.ok(Math.abs(Math.hypot(root.x,(root.z+.155*h)/1.075)-.324*(1-.83*h))<.016);
    }
    let tucked=0;
    for(let i=stride-5;i<p.count;i+=stride){
      const end=point(p,i),a=Math.atan2(end.x,end.z/1.075),col=(160+Math.round(160*a/(2*Math.PI)))%160;
      const min=fur.getY(col),max=fur.getY(16*160+col);
      if(end.y>min&&end.y<max&&Math.hypot(end.x,end.z/1.075)<.345)tucked++;
      assert.ok(end.y>min);
    }
    assert.ok(tucked>.9*p.count/stride);
  }
});

test('护耳沿途可反向，帽胎和红缨保持同一网格，到位后仅保留当前裁片',()=>{
  for(const style of ['white','dark']){
    const hat=buildTasselHat({style,earCut:'lobe',density:.35});
    const get=name=>hat.getObjectByName('Buryat'+name);
    const crown=get('Crown'),silk=get('RedSilk');
    const {advance,setFlaps}=hat.userData;
    const roll=get('EarAndNapeFur').geometry.attributes.position;
    const start=point(roll,40);
    setFlaps('down');
    assert.ok(point(roll,40).distanceTo(start)<1e-6);
    const left=get('EarFlap-1').geometry.attributes.position;
    const right=get('EarFlap1').geometry.attributes.position;
    const chin=right.count-49;
    const y=right.getY(chin);
    for(let i=0;i<6;i++)assert.ok(advance(.065,0));
    const mid=point(right,chin);
    assert.ok(mid.y<y&&mid.y>.01&&mid.x>.05&&left.getX(chin)<-.05);
    assert.ok(point(roll,40).distanceTo(start)>.01);
    setFlaps('up');
    assert.deepEqual(point(right,chin),mid);
    advance(.05,0);
    assert.ok(right.getY(chin)>mid.y);
    setFlaps('down');
    for(let i=0;i<12;i++)advance(.05,0);
    assert.equal(get('EarAndNapeFur'),undefined);
    assert.ok(right.getY(chin)<.01&&right.getX(chin)>.075);
    assert.equal(get('Crown'),crown);
    assert.equal(get('RedSilk'),silk);
    setFlaps('up',{immediate:true});
    assert.equal(get('EarFlap1'),undefined);
    assert.deepEqual(point(get('EarAndNapeFur').geometry.attributes.position,40),start);
    assert.equal(hat.children.filter(m=>m.name==='BuryatFleece').length,Number(style==='white'));
  }
});

test('极限尺寸下急转、反向，缨线与截面中点贴帽，夹层内不穿毛里，放下后避开外布和下摆',()=>{
  for(const style of ['white','dark'])for(const flaps of ['up','down'])for(const earCut of ['arc','lobe']){
    const hat=buildTasselHat({style,flaps,earCut,earDepth:1.4,height:.85,width:1.12,brim:1.3,furTurn:2,cordLength:2.4,density:.35});
    const pos=hat.getObjectByName('BuryatRedSilk').geometry.attributes.position;
    const peak=hat.getObjectByName('BuryatTasselBinding').position.y+(style==='white'?0:.002);
    const rise=y=>(y>.553?y-.485:Math.max(0,y-.417)**2/.272)/(peak-.485);
    const shift=y=>style==='white'?-.155*rise(y):0;
    const radius=y=>.324*1.12*(1-(style==='white'?.83:1)*rise(y));
    const bin=(x,y,z)=>(50+Math.floor(y*200))*720+(Math.floor(720*(.5+Math.atan2(x,z)/(Math.PI*2)))%720);
    // Independently sample the actual geometry rather than the solver's collision map.
    const outer=new Float32Array(240*720),inside=new Float32Array(240*720).fill(1);
    for(const mesh of hat.children){
      if(!/Fur|Fleece|BrimCord|EarFlap/.test(mesh.name))continue;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const y=p.getY(i),x=p.getX(i),z=(p.getZ(i)-shift(y))/1.075,index=bin(x,y,z);
        const r=Math.sqrt(x*x+z*z);
        if(flaps==='up'||(y>=.475&&!/EarFlap|FurLining/.test(mesh.name))){
          inside[index]=Math.min(inside[index],r);
        }else outer[index]=Math.max(outer[index],r);
      }
    }
    let gap=Infinity,lift=0,earLift=0,earSamples=0;
    for(let frame=0;frame<66;frame++){
      hat.userData.advance(1/45,Math.min(frame,13)*.18-Math.max(0,Math.min(14,frame-21))*.17);
      if(frame%5)continue;
      for(let i=0;i<pos.count;i++){
        const prev=i%140<5?i:i-5;
        for(const k of [.5,1]){
          const y=T.MathUtils.lerp(pos.getY(prev),pos.getY(i),k);
          const x=T.MathUtils.lerp(pos.getX(prev),pos.getX(i),k);
          const z=(T.MathUtils.lerp(pos.getZ(prev),pos.getZ(i),k)-shift(y))/1.075;
          const index=bin(x,y,z),r=Math.sqrt(x*x+z*z);
          gap=Math.min(gap,r-(outer[index]??0),(inside[index]??1)-r);
          if(y>.225&&y<.46&&outer[index]>0){
            earLift=Math.max(earLift,r-outer[index]);
            earSamples++;
          }
          if(y>=.477||flaps==='up'){
            gap=Math.min(gap,r-radius(y));
            lift=Math.max(lift,r-radius(y));
          }
        }
      }
    }
    if(flaps==='down'){
      assert.ok(earSamples>100);
      assert.ok(earLift<.012,style+' '+earCut+' ear lift '+earLift);
    }
    assert.ok(lift<.016,style+' '+flaps+' '+earCut+' lift '+lift);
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

test('冬帽顶宽和截面坡度分别控制锥体，佩戴角度不改变局部斜切平面',()=>{
  for(const [topSlope,topWidth] of [[8,.7],[18,1],[32,1.5]]){
    const hat=buildTasselHat({style:'white',topSlope,topWidth,wearPitch:-9,wearYaw:12});
    const crown=hat.getObjectByName('BuryatCrown').geometry.attributes.position;
    const top=i=>point(crown,64*160+i);
    assert.ok(top(0).y>top(80).y);
    assert.ok(Math.abs(top(40).x-.324*.17*topWidth)<1e-6);
    const m=Math.tan(topSlope*Math.PI/180);
    const b=top(40).y-m*top(40).z;
    for(let i=0;i<160;i++)assert.ok(Math.abs(top(i).y-m*top(i).z-b)<1e-6);
    const yarn=hat.getObjectByName('BuryatRedSilk').geometry.attributes.position;
    for(let i=0;i<yarn.count;i+=90)assert.ok(Math.abs(yarn.getY(i)-m*yarn.getZ(i)-b)<.006);
    assert.ok(hat.getObjectByName('BuryatTasselBinding').geometry.attributes.normal.array.every(Number.isFinite));
  }
});

function centre(mesh,section){
  const pos=mesh.geometry.attributes.position;
  return point(pos,section*8).lerp(point(pos,section*8+4),.5);
}

test('两片护耳在颏下留空，左右系绳随各自端点移动，结留在下巴下面',()=>{
  for(const style of ['white','dark']){
    const h=buildTasselHat({style,earCut:'lobe',furTurn:2,brim:1.3});
    const get=name=>h.getObjectByName('Buryat'+name);
    const {setFlaps,advance,applyHatFit,setSilk}=h.userData;
    assert.ok(!get('ChinTie1').visible);
    setFlaps('down');
    const ear=get('EarFlap1'),silk=get('RedSilk');
    let seen=0;
    for(let step=0;step<14;step++){
      if(step===6){
        setSilk({cordLength:2,density:.55});
        assert.equal(get('EarFlap1'),ear);
        assert.notEqual(get('RedSilk'),silk);
      }
      advance(.06,0);
      for(const side of [-1,1]){
        const cord=get('ChinTie'+side);
        if(!cord.visible)continue;
        seen++;
        const g=get('EarFlap'+side).geometry;
        assert.ok(centre(cord,0).distanceTo(point(g.attributes.position,g.userData.eyelet))<1e-6);
      }
    }
    assert.ok(seen>12);
    for(const mesh of h.children){
      if(!/Fleece|Fur|EarFlap/.test(mesh.name))continue;
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        if(p.getY(i)<.073&&p.getZ(i)>.075)assert.ok(Math.abs(p.getX(i))>.02,mesh.name);
      }
    }
    for(const side of [-1,1]){
      const cord=get('ChinTie'+side);
      const knot=h.localToWorld(centre(cord,32));
      assert.ok(Math.abs(knot.x)<.04&&knot.y<0&&knot.z>.14);
      assert.ok(centre(cord,64).y<knot.y-.04);
      const eye=h.localToWorld(centre(cord,0));
      assert.ok(side*eye.x>.075);
      const original=ear.geometry.attributes.position.array.slice();
      applyHatFit({wearPitch:12,wearRoll:-12,wearYaw:30});
      assert.ok(h.localToWorld(centre(cord,0)).distanceTo(eye)<1e-6);
      assert.ok(h.localToWorld(centre(cord,32)).distanceTo(knot)<1e-6);
      applyHatFit({});
      assert.deepEqual(ear.geometry.attributes.position.array,original);
    }
    setFlaps('up',{immediate:true});
    assert.ok(!get('ChinTie1').visible&&!get('ChinTie-1').visible);
  }
});
test('绳长只改变结外的自由段',()=>{
  const cord=tieLength=>buildTasselHat({tieLength,flaps:'down'}).getObjectByName('BuryatChinTie1');
  const short=cord(.6),long=cord(1.6);
  assert.deepEqual(centre(short,32),centre(long,32));
  assert.ok(centre(short,64).y-centre(long,64).y>.07);
});
