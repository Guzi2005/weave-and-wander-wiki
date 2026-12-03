import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CAN_DIAMETER_M,palmPose,selectPalm,smoothPose} from '../public/experience/palm/tracking.js';
import {recoverHighlights} from '../public/experience/palm/exposure.js';
import {createAnchorFilter,heartAnchor,shoulderAnchor} from '../public/experience/palm/anchors.js';
import {createSupportSelector,fitShoulderSurface} from '../public/experience/palm/shoulder-contact.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} ≠ ${b}`);

// Rotate an open palm around the camera x axis and project at 1800 px/m.
function poseAt(angle,side=1,mirror=false) {
  const world=Array.from({length:21},()=>({x:0,y:0,z:0}));
  for (const [i,x,y] of [[5,.035,-.075],[9,.012,-.08],[13,-.012,-.076],[17,-.034,-.064]]) {
    world[i]={x:side*x,y:y*Math.cos(angle),z:-y*Math.sin(angle)};
  }
  const uv=world.map(({x,y})=>({x:.58+x*1800/640,y:.7+y*1800/480}));
  return palmPose(uv,world,{categoryName:side===1?'Right':'Left',score:.92},640,480,300,600,mirror);
}

test('can diameter follows metric scale at arbitrary camera angles including edge-on, for both hands',()=>{
  for (const side of [1,-1]) {
    for (const angle of [0,.5,Math.PI/2,-.6,Math.PI,Math.PI+.5]) {
      const p=poseAt(angle,side);
      close(p.diameter,CAN_DIAMETER_M*1800*1.25);
      close(p.normal.x,0);
      assert.ok(p.normal.y>=Math.cos(Math.PI/6)-1e-8);
      close(Math.hypot(...Object.values(p.normal)),1);
      const mirrored=poseAt(angle,side,true);
      close(mirrored.x,300-p.x);
      close(mirrored.y,p.y);
      close(mirrored.diameter,p.diameter);
    }
    close(poseAt(.5,side).normal.z,poseAt(Math.PI+.5,side).normal.z);
  }
});

test('selfie view reflects the lateral component of the support normal',()=>{
  const world=Array.from({length:21},()=>({x:0,y:0,z:0}));
  for (const [i,x] of [[5,.03],[9,.01],[13,-.01],[17,-.03]]) world[i]={x,y:-.08,z:x+.04};
  const uv=world.map(p=>({x:.5+p.x*3,y:.7+p.y*3}));
  const args=[uv,world,{categoryName:'Right',score:.99},640,480,640,480];
  const a=palmPose(...args,false), b=palmPose(...args,true);
  assert.ok(Math.abs(a.normal.x)>.2);
  close(a.normal.x,-b.normal.x);
  close(a.normal.z,b.normal.z);
});

test('holds the active hand and smooths the normal when handedness flickers',()=>{
  const a=poseAt(.01), b=poseAt(.8), other={...b,hand:'Left',diameter:b.diameter*2};
  assert.equal(selectPalm([other,b],a),b);
  assert.equal(selectPalm([other,b],null),other);
  assert.ok(smoothPose(a,other,40).diameter<other.diameter);
  assert.equal(smoothPose(a,null,50),null);
  const mixed=smoothPose(a,b,40);
  assert.ok(mixed.normal.z>a.normal.z && mixed.normal.z<b.normal.z);
  close(Math.hypot(...Object.values(mixed.normal)),1);
});

test('anchor filter bridges brief losses, rejects a one-frame jump and releases an absent target',()=>{
  const filter=createAnchorFilter(), p=poseAt(.5);
  assert.equal(filter(p,0),null);
  assert.equal(filter(p,90),p);
  assert.equal(filter(null,400),p);
  assert.equal(filter({...p,x:p.x+500},450),p);
  assert.ok(filter({...p,hand:'Left'},500));
  const shoulder={...p,kind:'shoulder',x:p.x+300};
  assert.equal(filter(shoulder,550).kind,'palm');
  assert.equal(filter(shoulder,1120).kind,'shoulder');
  assert.equal(filter(null,1900),null);
});

test('heart anchor sits above the gesture and an ordinary open palm stays a palm',()=>{
  const world=Array.from({length:21},()=>({x:0,y:-.065,z:0}));
  Object.assign(world[0],{y:0});Object.assign(world[5],{x:.032});Object.assign(world[17],{x:-.032});
  world[8]={x:.017,y:-.102,z:0};world[4]={x:.006,y:-.098,z:.006};
  const screen=world.map(p=>({x:300+p.x*900,y:200+p.y*900}));
  const hand={world,screen,palm:{kind:'palm',diameter:60}};
  assert.ok(heartAnchor([hand]).y<screen[8].y);
  for (const tip of [12,16,20]) world[tip].y=-.14;
  assert.equal(heartAnchor([hand]),null);
  const other={...hand,screen:screen.map(p=>({x:600-p.x,y:p.y}))};
  for(const [idx,x,y] of [[0,210,240],[5,240,140],[6,260,115],[8,298,135],[4,298,193]]) {
    screen[idx]={x,y};other.screen[idx]={x:600-x,y};
  }
  const pair=heartAnchor([hand,other]);
  assert.equal(pair.hand,'pair');close(pair.x,300);assert.ok(pair.y<115);
  const rotate=h=>({...h,screen:h.screen.map(({x,y})=>({x:450-y,y:x-150}))});
  const sideways=heartAnchor([rotate(other),rotate(hand)],pair);
  assert.equal(sideways.hand,'pair');close(sideways.heading,Math.PI/2);
  const tilted={...other,world:other.world.map((p,i)=>({...p,z:p.z+(i===0?.035:0)}))};
  const turn=heartAnchor([tilted,hand],pair);
  assert.ok(turn.heading>.15 && turn.heading<.25);
  close(heartAnchor([hand,tilted],turn).heading,turn.heading);
  const reflected=h=>({...h,screen:h.screen.map(p=>({...p,x:600-p.x}))});
  const mirrored=heartAnchor([reflected(hand),reflected(other)],null,true);
  close(heartAnchor([reflected(hand),reflected(tilted)],mirrored,true).heading,-turn.heading);
});

test('single hearts turn from their acquired orientation through roll, depth and mirroring',()=>{
  function hand(roll,yaw,mirror,offset=300) {
    const points=Array.from({length:21},()=>[0,-.065]);
    points[0]=[0,0];points[5]=[.032,-.065];points[17]=[-.032,-.065];
    points[8]=[.005,-.102];points[4]=[-.005,-.098];
    const world=points.map(([x,y])=>{
      const lateral=x*Math.cos(yaw);
      return {x:lateral*Math.cos(roll)-y*Math.sin(roll),y:lateral*Math.sin(roll)+y*Math.cos(roll),z:-x*Math.sin(yaw)};
    });
    return {world,screen:world.map(p=>({x:offset+(mirror?-1:1)*p.x*900,y:200+p.y*900})),
      palm:{kind:'palm',diameter:60,hand:'Right'}};
  }
  for (const mirror of [false,true]) {
    const sign=mirror?-1:1;
    const start=heartAnchor([hand(2.9,0,mirror)],null,mirror);
    close(start.heading,0);
    const rolled=heartAnchor([hand(3.4,0,mirror)],start,mirror);
    close(rolled.heading,sign*.5);
    const turned=heartAnchor([hand(3.4,.48,mirror)],rolled,mirror);
    close(turned.heading-rolled.heading,-sign*.48);
    close(heartAnchor([hand(3.4,.48,mirror,360)],turned,mirror).heading,turned.heading);
    assert.deepEqual(turned.normal,{x:0,y:1,z:0});
  }
});

test('shoulder placement preserves the selected visible side and follows mirror and crop',()=>{
  const points=[];points[11]={x:.3,y:.55,visibility:.99};points[12]={x:.7,y:.58,visibility:.99};
  const args=[points,null,640,480,640,480];
  const prev={kind:'shoulder',hand:'Right'};
  const p=shoulderAnchor(...args,false,prev), mirror=shoulderAnchor(...args,true,prev);
  assert.equal(p.hand,'Right');close(p.x+mirror.x,640);assert.ok(p.y<.58*480);
  points[12].visibility=.15;
  assert.equal(shoulderAnchor(...args,false,prev).hand,'Left');
});

test('exposure recovery expands residual detail within a washed-out highlight',()=>{
  const w=120,h=80, pixels=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=(y*w+x)*4, v=x%4<2?226:249;
    pixels.set([v,v,v,255],i);
  }
  const clipped=recoverHighlights(pixels,w,h);
  close(clipped,.5);
  assert.ok(pixels[8]-pixels[0]>55);
  assert.equal(pixels[3],255);
});

test('a banked and turning torso changes the sitting angle and reflects across the selfie view',()=>{
  const points=[],world=[];
  points[11]={x:.74,y:.46};points[12]={x:.29,y:.57};
  points[23]={x:.69,y:.9};points[24]={x:.31,y:.92};
  world[11]={x:.17,y:-.22,z:.10};world[12]={x:-.16,y:-.16,z:-.07};
  world[23]={x:.14,y:.26,z:.12};world[24]={x:-.14,y:.25,z:.08};
  const get=mirror=>shoulderAnchor(points,world,800,600,800,600,mirror,{kind:'shoulder',hand:'Left'});
  const pose=get(false),mirror=get(true);
  assert.ok(Math.abs(pose.bearing)>.4 && pose.normal.x<-.1 && pose.normal.z>.1);
  close(pose.heading,-mirror.heading);close(pose.normal.x,-mirror.normal.x);close(pose.normal.z,mirror.normal.z);
  assert.ok(pose.normal.y>=Math.cos(Math.PI/6));
  world[11].z=world[12].z;
  assert.ok(Math.abs(get(false).heading-pose.heading)>.4);
  const a={...pose,heading:Math.PI-.04}, b={...pose,heading:-Math.PI+.04};
  assert.ok(Math.abs(smoothPose(a,b,50).heading-Math.PI)<.05);
});

test('a moving palm advances between detections and a confirmed seat change moves continuously',()=>{
  const filter=createAnchorFilter(),p={...poseAt(.4),diameter:80,x:100};
  filter(p,0);filter(p,70);
  for (let step=1;step<=6;step++) filter({...p,x:100+16*step},70+step*32);
  const frame=filter.sample(262), halfway=filter.sample(278), held=filter(null,400);
  assert.ok(196-frame.x<20 && halfway.x>frame.x && held.x-halfway.x<32);
  const seat={...p,kind:'shoulder',x:400,y:100};
  filter(seat,420);filter(seat,540);filter(null,600);filter(seat,660);
  const prior=filter.sample(810), start=filter(seat,810);
  assert.equal(start.kind,'shoulder');close(start.x,prior.x);close(start.y,prior.y);
  const prepare=filter.sample(875);
  close(prepare.x,start.x);close(prepare.lift,0);assert.ok(prepare.crouch>.95);
  const halfwayThere=filter.sample(1110);
  assert.ok(halfwayThere.x>start.x && halfwayThere.x<seat.x);
  assert.ok(halfwayThere.lift>seat.diameter*.6);
  close(filter.support(1110).x,seat.x);
  const landing=filter.sample(1325);
  close(landing.x,seat.x);close(landing.lift,0);close(landing.seat,1);
  assert.ok(landing.crouch>0);
  assert.equal(filter.sample(1480).lift,undefined);
  assert.equal(filter.sample(1600),null);
});

test('a hand waving at the seated shoulder never interrupts a shrug, and deliberate holds can take over',()=>{
  const choose=createSupportSelector(),d=36;
  const shoulder={kind:'shoulder',hand:'Right',x:180,y:160,diameter:d};
  const palm={kind:'palm',hand:'Left',diameter:d};
  for(let t=0;t<=2300;t+=50){
    const active={...shoulder,y:160-18*Math.sin(t/230)};
    const hand={...palm,x:active.x+d*Math.sin(t/150),y:active.y-d};
    assert.equal(choose(hand,active,shoulder,false,t),active);
  }
  const open={...palm,x:300,y:290};
  for(let t=2350;t<2650;t+=50) assert.equal(choose(open,shoulder,shoulder,false,t),shoulder);
  assert.equal(choose(open,shoulder,shoulder,false,2700),open);
  assert.equal(choose(open,shoulder,shoulder,true,2750),shoulder);
  const heart={...palm,kind:'heart',x:190,y:158};
  for(let t=2800;t<3190;t+=50) assert.equal(choose(heart,shoulder,shoulder,true,t),shoulder);
  assert.equal(choose(heart,shoulder,shoulder,true,3200),heart);
});

test('the seat follows the local shoulder silhouette through crop, mirror and a raised shoulder',()=>{
  const w=200,h=120,data=new Float32Array(w*h);
  const mask={width:w,height:h,getAsFloat32Array:()=>data};
  const active={kind:'shoulder',hand:'Left',x:65,y:56,diameter:18,normal:{x:0,y:1,z:0}};
  const fit=(p,mirror,previous,hand)=>fitShoulderSurface(p,mask,200,120,160,120,mirror,previous,hand);
  const fill=edge=>{for(let y=0;y<h;y++) for(let x=0;x<w;x++) data[y*w+x]=Number(y>=(x<100?edge:80));};
  fill(48);
  const a=fit(active,false),b=fit({...active,x:95},true);
  assert.ok(Math.abs(a.y-48)<1);close(a.y,b.y);
  fill(33);
  const raised=fit({...active,y:41},false,a);
  close(a.y-raised.y,15);
  fill(23);
  const blocked=fit({...active,y:41},false,raised,{x:65,y:41,diameter:20});
  close(blocked.y,raised.y);
});

test('raising a shoulder through a profile turn keeps the seat on the same side and the bank continuous',()=>{
  const points=[],world=[];
  let previous={kind:'shoulder',hand:'Left'};
  for(let deg=55;deg<=125;deg+=2){
    const t=deg*Math.PI/180,lift=(deg-55)*.00085;
    for(const [i,side] of [[11,1],[12,-1],[23,1],[24,-1]]){
      const shoulder=i<20;
      world[i]={x:side*.18*Math.cos(t),y:shoulder?(side>0?-lift:0):.45,z:side*.18*Math.sin(t)};
      points[i]={x:.50+world[i].x,y:.38+world[i].y,visibility:.98};
    }
    const next=shoulderAnchor(points,world,800,800,800,800,false,previous);
    assert.equal(next.hand,'Left');
    if(previous.normal){
      assert.ok(Math.abs(next.heading-previous.heading)<.05);
      assert.ok(Math.abs(next.normal.x-previous.normal.x)<.03);
      assert.ok(next.y<previous.y);
    }
    previous=next;
  }
});
