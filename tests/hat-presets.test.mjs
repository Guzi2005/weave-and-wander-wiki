import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildBeret,hatPresets,doctoratePreset,beretGLB} from '../public/library/beret-model.js';
import {createHatTasselPhysics} from '../public/library/hat-tassel-physics.js';

test('soft hat presets and the separate doctorate remain exportable',()=>{
 for(const [key,{parameters}] of Object.entries({...hatPresets,doctorate:doctoratePreset})){
  const model=buildBeret(parameters);
  assert.equal(Boolean(model.getObjectByName('Mortarboard')),key==='doctorate');
  assert.ok(model.getObjectByName('BeretOpening'));
  model.traverse(part=>{if(part.geometry)assert.ok([...part.geometry.attributes.position.array].every(Number.isFinite));});
  const bytes=Buffer.from(beretGLB(parameters));assert.equal(bytes.readUInt32LE(8),bytes.length);
 }
});

test('real hat colliders let tassels settle and respond to rotation without penetration',()=>{
 for(const preset of Object.values({...hatPresets,doctorate:doctoratePreset})){
  const root=buildBeret({...preset.parameters,decoration:'tassel',cordLength:.9});
  const config=root.userData.tasselConfig;let points;
  const physics=createHatTasselPhysics(root,{...config,onUpdate:value=>{points=value;}});
  for(let i=0;i<240;i++)physics.update(1/60);
  assert.ok(points.at(-1).y<points[0].y-.15,preset.label+' hangs below its attachment');
  const before=points.at(-1).clone();root.rotation.y+=.8;physics.update(1/60);
  assert.ok(before.distanceTo(points.at(-1))>.01,preset.label+' responds to turning');
  for(let i=0;i<60;i++)physics.update(1/60);
  for(const point of points.slice(config.pinnedCount)){
   assert.ok(point.toArray().every(Number.isFinite));assert.ok(point.length()<3);
   assert.ok(point.distanceTo(config.collision(point,config.radius))<1e-5,preset.label+' stays outside the hat');
  }
  physics.dispose();
 }
});

test('doctorate is a separate node and all beret presets have soft crowns',()=>{
 assert.ok(!Object.values(hatPresets).some(p=>p.parameters.shape==='mortarboard'));
 assert.equal(doctoratePreset.parameters.shape,'mortarboard');
});
test('secured cord follows yaw while the free tassel settles below its moving attachment',()=>{
 const root=buildBeret(doctoratePreset.parameters),config=root.userData.tasselConfig;
 let points;
 const physics=createHatTasselPhysics(root,{...config,onUpdate:value=>{points=value;}});
 for(let i=0;i<120;i++){root.rotation.y+=.015;physics.update(1/60);}
 for(let i=0;i<config.pinnedCount;i++)assert.ok(points[i].distanceTo(config.points[i])<1e-8);
 for(let i=0;i<240;i++)physics.update(1/60);
 const anchor=points[config.pinnedCount-1],tip=points.at(-1);
 assert.ok(tip.y<anchor.y-.15);
 assert.ok(Math.hypot(tip.x-anchor.x,tip.z-anchor.z)<.12);
 physics.dispose();
});
