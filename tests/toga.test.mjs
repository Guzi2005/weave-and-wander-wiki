import {patternMesh,unit} from '../public/library/toga-pattern.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildToga,togaDefaults,togaPattern,togaRecipe,togaGLB,togaDrawing,normalizeToga,togaSpecs} from '../public/library/toga-model.js';
import {createAssetPreview} from '../public/library/asset-preview.js';
import fixture from './fixtures/library-data.mjs';
import {researchPapers} from '../public/library/research-papers.js';
import {PROFILE_NODE_CATALOG} from '../public/library/profile-wardrobe-nodes.js';
import {wearPlan} from '../public/library/wear-order.js';

test('图 5 控制列、体型定位与细分后的单片三角网格',()=>{
  for(const input of [{},{length:480,hip:70,lambda:11,folds:9},{length:660,hip:38,lambda:3,folds:3}]){
    const p=togaPattern(input),{points,faces,triples,grips}=patternMesh(p);
    assert.equal(triples.length,5);
    assert.equal((p.length-p.C).toFixed(5),((1.867-.127)/unit).toFixed(5));
    assert.deepEqual(grips.map(id=>points[id]),[p.returnAt,p.Ph,p.Ps].map(x=>[x,0]));
    for(const [j,col] of triples[3].entries()){
      assert.equal(col.length,2*p.folds+1);
      assert.ok(col.every(id=>points[id][0]===p.C+(j-1)*p.lambda));
    }
    const edges=new Map();
    for(let i=0;i<faces.length;i+=3){
      const [a,b,c]=faces.slice(i,i+3).map(id=>points[id]);
      assert.ok((b[0]-a[0])*(c[1]-a[1])>(b[1]-a[1])*(c[0]-a[0]));
      for(let j=0;j<3;j++){
        const x=faces[i+j],y=faces[i+(j+1)%3],k=Math.min(x,y)*points.length+Math.max(x,y);
        edges.set(k,(edges.get(k)||0)+1);
      }
    }
    assert.equal(points.length-edges.size+faces.length/3,1);
    assert.ok([...edges.values()].every(n=>n===1||n===2));
  }
});

test('托加回披后以展开裁片校验三角边的拉伸分布',()=>{
  const {points,faces}=patternMesh(togaPattern());
  const x=mesh(buildToga()).attributes.position.array;
  const ratios=faces.map((a,i)=>{
    const b=faces[i%3===2?i-2:i+1];
    const cut=unit*Math.hypot(points[a][0]-points[b][0],points[a][1]-points[b][1]);
    return Math.hypot(x[3*a]-x[3*b],x[3*a+1]-x[3*b+1],x[3*a+2]-x[3*b+2])/cut;
  }).sort((a,b)=>a-b);
  assert.ok(ratios[Math.floor(.95*ratios.length)]<1.1);
  assert.ok(ratios[Math.floor(.99*ratios.length)]<1.3);
});

const mesh=group=>group.getObjectByName('Toga').geometry;
const json=name=>JSON.parse(readFileSync(new URL('../public/assets/node-styles/'+name+'.json',import.meta.url),'utf8'));

test('托加沿半椭圆直边依次收褶、绕背、回披，参数限制保持挂点顺序',()=>{
  for(const limit of [2,3]){
    const p=togaPattern(Object.fromEntries(togaSpecs.map(row=>[row[0],row[limit]])));
    assert.ok(0<p.returnAt && p.returnAt<p.Ph && p.Ph<p.Ps && p.Ps<p.C && p.C<p.length);
    const flat=mesh(buildToga(p,0)),wrapped=mesh(buildToga(p));
    assert.deepEqual(flat.index.array,wrapped.index.array);
    assert.deepEqual(flat.attributes.uv.array,wrapped.attributes.uv.array);
    assert.ok(wrapped.attributes.position.array.every(Number.isFinite));
    const {uv,position}=flat.attributes;
    for(let i=0;i<uv.count;i++){
      assert.ok((2*uv.getX(i)-1)**2+(1-uv.getY(i))**2<=1.000001);
      assert.equal(position.getZ(i),position.getZ(0));
    }
  }
  assert.equal(normalizeToga({color:'<script>'}).color,togaDefaults.color);
  assert.match(togaDrawing({length:555}),/width="555cm"/);
});

test('托加披挂移动挂点，转身时下摆有惯性且左肩不漂移，静止后休眠',()=>{
  const p=togaPattern(),start=mesh(buildToga(p,2)).attributes.position.array;
  const group=buildToga(p,3,start),{position,uv}=mesh(group).attributes;
  const x=position.array,advance=group.userData.advance;
  assert.deepEqual(x,start);
  for(let i=0;i<105;i++)advance(1/60,0,0);
  assert.ok(x.every(Number.isFinite));
  assert.notDeepEqual(x,start);
  assert.equal(advance(1/60,0,0),false);
  const before=x.slice();
  const pin=Array.from({length:uv.count},(_,i)=>i).find(i=>uv.getY(i)===1&&Math.abs(uv.getX(i)-p.C/p.length)<1e-6);
  assert.ok(Number.isInteger(pin));
  assert.equal(advance(1/60,0,.17),true);
  assert.deepEqual(x.slice(pin*3,pin*3+3),before.slice(pin*3,pin*3+3));
  assert.ok(x.some((v,i)=>Math.abs(v-before[i])>.001));
});

test('托加节点和论文双向关联，整套试穿占一个槽位',()=>{
  const entry=json('manifest').entries.find(row=>row.id==='toga');
  assert.equal(entry.group,'garment-patterns');
  assert.deepEqual(json('toga'),togaRecipe());
  const preview=createAssetPreview({...fixture,nodes:[entry],records:[...fixture.records,...researchPapers]});
  const page=preview.render('asset:node-toga');
  assert.match(page,/data-ai-section="node-toga:notes"/);
  assert.match(page,/参考论文/);
  assert.match(page,/class="ap-paper-sheet"/);
  assert.match(page,/paper-toga-2019.webp/);
  assert.match(page,/href="#\/asset\/WW-BIB-TOGA-2019"/);
  assert.match(preview.render('asset:'+entry.record_id),/href="#\/asset\/node-toga"/);
  assert.ok(PROFILE_NODE_CATALOG.some(row=>row.id==='toga'&&row.tab==='ensemble'));
  assert.deepEqual(wearPlan({top:'toga',bottom:'toga'}).order,['top','shoes']);
});

test('托加 GLB 仅含带色彩的独立裁片',()=>{
  const b=Buffer.from(togaGLB({trim:7}));
  assert.equal(b.toString('ascii',0,4),'glTF');
  const glb=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
  assert.equal(glb.meshes.length,1);
  assert.ok('COLOR_0' in glb.meshes[0].primitives[0].attributes);
  assert.ok(!JSON.stringify(glb).includes('TogaTunic'));
});

test('肩部位置与脚底取自当前模特，模型旋转不改变材料挂点',async()=>{
  const {fitToga}=await import('../public/library/toga-fit.js');
  const {Group,Bone,Mesh,BoxGeometry}=await import('../public/vendor/three/build/three.module.js');
  const m=new Group();
  for(const [name,x] of [['ShoulderGirdleL',-.18],['ShoulderGirdleR',.18]]){
    const bone=new Bone();bone.name=name;bone.position.set(x,1.8,0);m.add(bone);
  }
  const shoe=new Mesh(new BoxGeometry(.2,.1,.3));shoe.name='FlatSole';shoe.position.y=.08;m.add(shoe);
  m.rotation.y=.78;m.position.z=3;
  const fit=fitToga(m),p=togaPattern({},fit);
  assert.ok(Math.abs(fit.sole-.03)<1e-6);
  assert.ok(Math.abs(p.shoulder-40)<1e-6);
  const idx=patternMesh(p).triples[3][1][0];
  const pos=mesh(buildToga({},3,null,fit)).attributes.position;
  assert.ok(Math.abs(pos.getX(idx)-.18)<1e-6);
  assert.ok(Math.abs(pos.getY(idx)-fit.left[1])<.03);
  assert.ok(p.returnAt<p.Ph);
});
