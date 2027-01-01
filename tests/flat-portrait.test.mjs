import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createForm} from '../public/experience/flat-cut/mannequin.js';
import {lookFor,styles} from '../public/experience/flat-cut/portrait.js';
import {adultShirt,readGraph,fitGraph,bounds} from '../public/experience/flat-cut/graph.js';
import {assemble,tessellate} from '../public/experience/flat-cut/assembly.js';
import {wardrobe} from '../public/library/wear-closet.js';
import {addWear,wearPlan} from '../public/library/wear-order.js';
import {wardrobeBraid} from '../public/library/profile-wardrobe-nodes.js';

const bytes=readFileSync(new URL('../public/experience/flat-cut/forms.bin',import.meta.url)).buffer;
test('共用衣橱的发型均有缩略图、模型与单一槽位',()=>{
  const hair=wardrobe.filter(([,slot])=>slot==='braidStyle');
  assert.ok(hair.length>=20);
  const state={};
  for(const [,slot,id,,image] of hair){
    assert.ok(readFileSync(new URL('../public'+image,import.meta.url)).length);
    if(id!=='default')assert.ok(wardrobeBraid(id)?.parameters,id);
    addWear(state,slot,id);
    assert.equal(state.braidStyle,id);
    assert.equal(wearPlan(state).order.filter(x=>x===slot).length,id==='default'?0:1);
  }
});

test('共用衣橱的盘辫与帽子互让，垂辫仍可戴帽',()=>{
  const s={};
  addWear(s,'hat','beret');
  addWear(s,'braidStyle','double-yak');
  assert.deepEqual(wearPlan(s).hidden,['hat']);
  addWear(s,'hat','fez');
  assert.deepEqual(wearPlan(s).hidden,['braidStyle']);
  addWear(s,'braidStyle','single-classic');
  assert.equal(wearPlan(s).hidden,undefined);
});

test('更换肤色、虹膜、发型和白模时保留人台与骨架',()=>{
  for(const kind of ['female','male','child']){
    const model=createForm(bytes,kind),form=model.userData.form,body=model.getObjectByName('DressForm');
    const rest=body.geometry.attributes.position.array.slice(),joints=body.skeleton.bones.slice();
    const look={...lookFor(kind),skin:'#ad7468',iris:'#355f72'};
    for(const hair of Object.keys(styles)){
      form.appearance({...look,hair});
      assert.equal(!!model.getObjectByName('HairStrands'),hair!=='bare');
      assert.equal(model.getObjectByName('Iris').material.color.getHexString(),'355f72');
      assert.ok(model.getObjectByName('Lashes').geometry.attributes.position.array.every(Number.isFinite));
    }
    form.appearance({...look,mode:'white'});
    assert.equal(model.getObjectByName('EyeDetail').visible,false);
    assert.equal(body.material.vertexColors,false);
    assert.deepEqual(body.geometry.attributes.position.array,rest);
    assert.deepEqual(body.skeleton.bones,joints);
  }
});

test('成人母版放码后不改纸样，急转时保留直开衩和连续的腰侧',()=>{
  const master=adultShirt(),copy=structuredClone(master);
  assert.deepEqual(readGraph(master),master);
  assert.equal(master.form,'female');
  for(const kind of ['female','male','child','doll']){
    const pattern=fitGraph(master,kind);
    const piece=pattern.pieces.find(p=>p.name==='左袖');
    assert.equal(bounds(piece.points).w,piece.points[2][0]-piece.points[0][0]);
    assert.deepEqual(pattern.seams,master.seams);
    if(kind==='doll')continue;
    const model=createForm(bytes,kind);
    model.userData.form.pose([0,0]);
    const cloth=assemble(pattern,model);
    const fronts=pattern.pieces.flatMap((p,i)=>{
      if(!p.name.endsWith('前片'))return [];
      const {edges}=tessellate(p.points,9),pos=cloth.children[i].geometry.attributes.position;
      return [{slit:edges.at(-1),side:edges[4],pos}];
    });
    const [l,r]=fronts;
    for(const turn of [.16,-.16,0]){
      for(let j=0;j<20;j++){
        cloth.userData.advance(1/60,turn);
        const gaps=l.slit.map((id,i)=>Math.abs(l.pos.getX(id)-r.pos.getX(r.slit[i])));
        assert.ok(Math.max(...gaps)<.012,kind+' 开衩 '+Math.max(...gaps));
        for(const {side,pos} of fronts){
          for(let k=1;k<side.length;k++){
            assert.ok(pos.getY(side[k])<pos.getY(side[k-1]),kind+' 侧缝翻折');
          }
        }
      }
    }
    assert.deepEqual(master,copy);
  }
});

test('MakeHuman 头部附件按人台分别装配，切换不改原始顶点和量体',()=>{
  const path=new URL('../public/experience/flat-cut/portrait/',import.meta.url);
  const assets=Uint8Array.from(readFileSync(new URL('heads.bin',path))).buffer;
  const table=JSON.parse(new TextDecoder().decode(new Uint8Array(assets,2,new DataView(assets).getUint16(0,true))));
  for(const name of [...Object.keys(table).filter(n=>n!=='uv'),'female','male','iris']){
    assert.equal(readFileSync(new URL(name+'.webp',path)).toString('ascii',8,12),'WEBP');
  }
  const signatures=new Set();
  for(const kind of ['female','male','child']){
    const model=createForm(bytes,kind,assets),form=model.userData.form;
    const body=model.getObjectByName('DressForm');
    const rest=body.geometry.attributes.position.array.slice();
    const knit=model.getObjectByName('FittingKnit');
    assert.equal(knit.skeleton,body.skeleton);
    assert.notEqual(knit.material,body.material);
    assert.equal(body.material.vertexColors,true);
    assert.equal(body.geometry.hasAttribute('exposureMask'),false);
    assert.equal(body.geometry.attributes.faceUV.count,rest.length/3);
    assert.ok(body.geometry.attributes.faceUV.getZ(6844)>.99);
    assert.deepEqual(form.dims,createForm(bytes,kind).userData.form.dims);
    for(const hair of ['shoulder','tail','crop','crew','bob']){
      form.appearance({...lookFor(kind),hair});
      const mesh=model.getObjectByName(hair==='shoulder'?'ShoulderHair':'HairStrands');
      assert.equal(mesh.parent.name,'Head');
      const strands=mesh.getObjectByName('FineHair');
      assert.ok(strands.visible);
      assert.ok(strands.geometry.attributes.radius.count>1000);
      for(const a of Object.values(strands.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
      for(const name of ['Iris','Brows','Lashes',mesh.name]){
        const {geometry:g}=model.getObjectByName(name);
        assert.equal(g.attributes.uv.count,g.attributes.position.count);
        assert.ok(g.attributes.position.array.every(Number.isFinite));
        assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
      }
      if(hair==='shoulder'){
        mesh.geometry.computeBoundingBox();
        const box=mesh.geometry.boundingBox;
        signatures.add(box.max.x-box.min.x);
        assert.ok(Math.abs(mesh.localToWorld(box.min.clone()).y-form.shoulderY)<.065);
      }
      form.appearance({...lookFor(kind),mode:'white',hair});
      assert.equal(mesh.material.userData.monochrome.value,1);
      assert.equal(strands.visible,false);
      assert.equal(model.getObjectByName('EyeDetail').visible,false);
    }
    form.appearance({...lookFor(kind),hair:'shoulder',skin:'#754227'});
    assert.ok(body.material.vertexColors);
    assert.ok(model.getObjectByName('FineHair').visible);
    const color=body.geometry.attributes.color;
    const target=body.material.color.clone().set('#754227');
    for(let i=0;i<color.count;i++){
      assert.ok(Math.abs(color.getX(i)-target.r)<1e-6&&Math.abs(color.getY(i)-target.g)<1e-6&&Math.abs(color.getZ(i)-target.b)<1e-6);
    }
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
    body.material.onBeforeCompile(shader);
    assert.doesNotMatch(shader.fragmentShader,/exposureMask|vExposureMask|0\.753/);
    assert.match(shader.fragmentShader,/vFaceUV/);
    assert.deepEqual(rest,body.geometry.attributes.position.array);
    form.appearance.dispose();
  }
  assert.equal(signatures.size,3);
});
