import test from 'node:test';
import assert from 'node:assert/strict';
import {Triangle,Vector3} from '../public/vendor/three/build/three.module.js';
import {umbrellaFrame,umbrellaGeometry,umbrellaDefaults,normaliseUmbrella} from '../public/library/umbrella-model.js';

test('umbrella parameter limits keep linkage solvable and cloth outside the shaft',()=>{
 for(const input of [{},{length:1.4,height:1.7,ribs:16,ribRadius:.012,strutRadius:.008,shaftRadius:.026,joint:.55,strutRatio:.57},{length:.75,angle:82,scallop:.5,channel:.06},{angle:65,curve:.16,ribs:8}]){
  for(let step=0;step<=20;step++){
   const f=umbrellaFrame(input,step/20);
   assert.ok(Number.isFinite(f.runnerY)&&f.runnerY>0);
   assert.ok(2*f.runnerRadius*Math.sin(Math.PI/f.p.ribs)>2*f.p.strutRadius);
   assert.ok(Math.abs(Math.hypot(f.joint.x-f.runnerRadius,f.joint.y-f.runnerY)-f.rodLength)<1e-10);
   for(let i=0;i<=24;i++)for(let j=0;j<=16;j++){
    const point=f.cloth(i/24,j/16,0);
    assert.ok(Math.hypot(point.x,point.z)>f.p.shaftRadius+.01);
   }
  }
 }
});

test('cloth clears ribs and stretchers throughout opening, including thick and deeply scalloped variants',()=>{
 const nearest=new Vector3();
 for(const input of [{},{ribs:16,ribRadius:.012,strutRadius:.008,channel:.06,scallop:.5},{length:.75,curve:.16,angle:65}])for(const opening of [0,.25,.5,.75,1]){
  const f=umbrellaFrame(input,opening),triangles=[];
  for(let r=0;r<24;r++)for(let c=0;c<16;c++){
   const a=f.cloth(r/24,c/16,0),b=f.cloth((r+1)/24,c/16,0),d=f.cloth(r/24,(c+1)/16,0),e=f.cloth((r+1)/24,(c+1)/16,0);
   triangles.push(new Triangle(a,b,d),new Triangle(d,b,e));
  }
  const start=new Vector3(f.runnerRadius,f.runnerY,0);
  for(let i=0;i<=24;i++){
   for(const [point,radius,name] of [[f.rib(i/24,0),f.p.ribRadius,'rib'],[start.clone().lerp(f.joint,i/24),f.p.strutRadius,'stretcher']]){
    let distance=Infinity;
    for(const triangle of triangles)distance=Math.min(distance,point.distanceTo(triangle.closestPointToPoint(point,nearest)));
    assert.ok(distance>radius,`${name} clearance ${distance} <= ${radius}, opening ${opening}, ${JSON.stringify(input)}`);
   }
  }
 }
});

test('parameters change actual geometry; invalid recipe values are bounded',()=>{
 const baseline=umbrellaGeometry();
 assert.notEqual(umbrellaGeometry({ribs:16}).positions.length,baseline.positions.length);
 assert.notDeepEqual(umbrellaGeometry({length:1.3}).positions,baseline.positions);
 assert.equal(normaliseUmbrella({length:Infinity}).length,umbrellaDefaults.length);
 assert.equal(normaliseUmbrella({ribs:999}).ribs,16);
 assert.equal(normaliseUmbrella({shaftRadius:-1}).shaftRadius,.012);
});
