import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProfileNodeAccessories} from '../public/library/profile-wardrobe-nodes.js';
import {waistTieGeometry} from '../public/library/tied-strip.js';
import {Group,Vector3} from '../public/vendor/three/build/three.module.js';
import {buildYuden} from '../public/library/yuden-model.js';
import {buildTasselHat} from '../public/library/buryat-tassel-model.js';
import {contact} from '../public/library/knot-contact.js';
import {ornaments} from '../public/library/knot-patterns.js';
import {buildOrnament,knotPaths,ornamentPendant} from '../public/library/knot-model.js';

test('35 procedural ornaments have matching covers, recipes and constant radius',()=>{
  const entries=JSON.parse(readFileSync('public/assets/node-styles/manifest.json')).entries.filter(e=>e.group==='knots');
  assert.equal(entries.length,35);
  assert.equal(new Set(ornaments.map(o=>o.id)).size,35);
  for(const motif of ornaments){
    const row=entries.find(e=>e.id==='knot-'+motif.id);
    assert.equal(row.record_id,undefined);
    assert.equal(row.parameters.diameter,.072);
    assert.equal(readFileSync('public'+row.image).toString('ascii',8,12),'WEBP');
    assert.deepEqual(JSON.parse(readFileSync('public'+row.recipe)).motif,motif);
    const model=buildOrnament(row.parameters);
    for(const mesh of model.children){
      const pos=mesh.geometry.attributes.position;
      const point=i=>new Vector3().fromBufferAttribute(pos,i);
      for(let i=0;i<pos.count;i+=11){
        assert.ok(Math.abs(point(i).distanceTo(point(i+5))-row.parameters.diameter)<1e-5,motif.id);
      }
      assert.ok(point(0).distanceTo(point(pos.count-11))<1e-6);
    }
  }
  const {rig,root}=ornamentPendant(ornaments[0],{knotColor:'#fed012'});
  assert.ok(rig.sites.length>0);
  assert.equal(root.children[0].children[0].material.color.getHex(),0xfed012);
});
test('integer Conway closures preserve crossings, sign and component parity',()=>{
  for(let n=1;n<=9;n++){
    const {paths,crossings}=knotPaths({conway:n});
    assert.equal(crossings,n);
    assert.equal(paths.length,n%2?1:2);
    const reverse=knotPaths({conway:-n});
    paths[0].forEach((p,i)=>assert.ok(Math.abs(p.z+reverse.paths[0][i].z)<1e-6));
  }
  assert.throws(()=>knotPaths({conway:'3.1'}));
});
test('closed bows keep the two cords separated at sampled crossings',()=>{
  for(const [model,name,sides,d] of [[buildYuden(),'YudenTie',6,.01],[buildTasselHat({style:'white',flaps:'down',earCut:'lobe'}),'BuryatChinTie',8,.0085]]){
    const paths=[];
    model.traverse(m=>{
      if(!m.name.startsWith(name)||!m.isMesh)return;
      const pos=m.geometry.attributes.position,points=[];
      for(let i=0;i<pos.count;i+=sides)points.push(new Vector3().fromBufferAttribute(pos,i).lerp(new Vector3().fromBufferAttribute(pos,i+sides/2),.5));
      paths.push(points);
    });
    assert.equal(paths.length,2);
    // A single cord can also pass through itself where it doubles back.
    for(const path of paths)for(let i=1;i<path.length;i++)for(let j=i+3;j<path.length;j++){
      assert.ok(contact(path[i-1],path[i],path[j-1],path[j])>=d*.99,name+' self contact '+i+' / '+j);
    }
    const [a,b]=paths;
    let gap=Infinity;
    for(let i=1;i<a.length;i++)for(let j=1;j<b.length;j++)gap=Math.min(gap,contact(a[i-1],a[i],b[j-1],b[j]));
    assert.ok(gap>=d*.99&&gap<d*1.1,name+' gap '+gap/d);
  }
});

test('wardrobe mounts, moves and replaces the hanging knot',()=>{
  const model=new Group();
  const accessories=createProfileNodeAccessories(model,{hostBones:new Map(),wardrobeGroup:model});
  for(const pendant of ['knot-10sep03a','knot-3sep03g','none']){
    accessories.update({pendant});
    accessories.tick(.01,0,true);
    assert.equal(!!model.getObjectByName('DecorativeKnot'),pendant!=='none');
  }
  accessories.dispose();
});
test('ribbon turns have finite vertices for narrow and wide belts',()=>{
  for(const style of ['bow','knot'])for(const width of [.025,.13]){
    const g=waistTieGeometry(style,'mosuo',{width});
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    assert.ok(g.attributes.normal.array.every(Number.isFinite));
  }
});
test('cord diameter defaults to 7.2 mm and supports 2.4–12 mm including old saved values',()=>{
  assert.equal(knotPaths().diameter,.072);
  for(const [input,expected] of [[.01,.024],[.049,.049],[.075,.075],[.12,.12],[.15,.12]]){
    assert.equal(knotPaths({diameter:input}).diameter,expected);
  }
  const dense=buildOrnament({pattern:'3sep03c',diameter:.12});
  for(const m of dense.children){
    assert.equal(m.geometry.parameters.radius,.06);
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
  }
});