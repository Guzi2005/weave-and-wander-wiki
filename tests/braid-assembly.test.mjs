import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateBraidPipeline,buildBraidAssembly} from '../public/library/braid-assembly.js';
import {braidFamilies,bunAccessory,frontTwinBraid} from '../public/library/braid-catalog.js';
import {braidPage} from '../public/library/braid-preview.js';
import {braidPortraitFrame} from '../public/library/braid-renderer.js';

const recipe={
  guide_curve:[[0,0,0],[0,-.5,.1],[0,-1,.15]],length:1,
  weave_mode:'classic',strand_count:3,taper:.4,twist_pitch:.22,puffiness:.2,feed_mask:0
};

test('发辫编辑器区分模特与辫型，露出当前预设和每个可切换款名',()=>{
  for(const family of braidFamilies([])){
    const preset=family.variants.at(-1);
    if(!preset)continue;
    const page=braidPage(family.variants,preset.id);
    assert.match(page,/data-braid-mode="braid" aria-pressed="true"/);
    assert.match(page,/data-braid-mode="avatar" aria-pressed="false"/);
    assert.ok(page.includes(`<h1 data-current-braid>${preset.label}</h1>`));
    for(const variant of family.variants)assert.ok(page.includes(`<span>${variant.label}</span>`));
    for(const [,id] of page.matchAll(/aria-controls="(braid-section-[^"]+)"/g)){
      assert.ok(page.includes(`id="${id}"`));
    }
  }
});

test('单、双麻花切换垂向保留发根，视角随辫尾切换，预设含朝布双辫',()=>{
  for(const family of braidFamilies([]).filter(f=>['single','double'].includes(f.style))){
    const preset=family.variants.find(v=>v.id===(family.style==='double'?'double-front':'single-back'));
    if(family.style==='double')assert.deepEqual(preset.parameters,frontTwinBraid);
    const markup=braidPage(family.variants,preset.id);
    for(const label of ['身前','身后','垂辫弯曲度','疏密渐变'])assert.ok(markup.includes(label));
    const [front,back]=['front','back'].map(drape=>{
      const p={...preset.parameters,drape};
      const mesh=buildBraidAssembly(p);
      const ranges=mesh.userData.hairMotionRanges;
      assert.equal(ranges.length,family.style==='double'?2:1);
      const direction=drape==='front'?1:-1;
      assert.ok(Math.cos(braidPortraitFrame(p).yaw*Math.PI/180)*direction>0);
      for(const {pivots} of ranges)assert.ok(direction*pivots.at(-1)[2]>.15);
      assert.ok(mesh.attributes.position.array.every(Number.isFinite));
      mesh.dispose();
      return ranges.map(r=>r.root);
    });
    assert.deepEqual(front,back);
  }
});

test('双辫离中线距离、自然垂弯与渐变节距分别作用于导引线和编织轨迹',()=>{
  function paths(changes){
    const p={...frontTwinBraid,tie_style:'off',fall_wave:0,...changes};
    return generateBraidPipeline(p);
  }
  const narrow=paths({fall_spread:.12}),wide=paths({fall_spread:.31});
  const spread=p=>Math.abs(p.end_transforms[0].elements[12]-p.end_transforms[1].elements[12]);
  assert.ok(spread(wide)-spread(narrow)>.30);
  const points=paths({}).strand_splines[0].spline.points;
  for(const setting of [{fall_wave:1},{pitch_bias:-.5}]){
    const changed=paths(setting).strand_splines[0].spline.points;
    assert.deepEqual(points[0],changed[0]);
    assert.ok(points.some((point,i)=>point.distanceTo(changed[i])>.012));
  }
});

test('盘髻沿后脑收拢，增加盘圈不会把辫尾向后拉成长柱',()=>{
  const presets=bunAccessory.variants;
  for(const preset of presets){
    for(const loops of [1,2,3]){
      const parameters={...preset.parameters,'圈数':loops};
      const mesh=buildBraidAssembly(parameters);
      mesh.computeBoundingBox();
      assert.ok(mesh.boundingBox.min.z>-.57&&mesh.boundingBox.min.z<-.39&&mesh.boundingBox.max.z<-.18,`${preset.id} ${loops}圈的侧面突出过长`);
      assert.ok(mesh.boundingBox.max.y<.65,'盘髻应沿头顶曲面收拢');
      const positions=mesh.getAttribute('position');
      assert.ok(positions.array.every(Number.isFinite));
      mesh.dispose();
      const result=generateBraidPipeline(parameters);
      const tail=result.end_transforms[0].elements;
      assert.ok(tail[14]>-.50&&tail[14]<-.38,'末圈应收在髻心');
      assert.ok(tail.every(Number.isFinite));
      const placed=buildBraidAssembly({...parameters,attachment_azimuth:135,attachment_elevation:50});
      assert.ok(placed.getAttribute('position').array.every(Number.isFinite));
      placed.dispose();
    }
  }
});
test('编法约束、丝带槽和末端坐标可由同一导引线生成',()=>{
  for(const [weave_mode,requested,count] of [['classic',3,3],['reverse',3,3],['twist',5,2],['fishtail',5,6]]){
    const result=generateBraidPipeline({...recipe,weave_mode,strand_count:requested,ribbon_slot:1,ribbon_tail:.12});
    assert.equal(result.strand_splines.length,count);
    assert.equal(result.strand_splines.filter(s=>s.isRibbon).length,1);
    assert.equal(result.end_transforms.length,1);
    assert.ok(result.end_transforms[0].elements.every(Number.isFinite));
    for(const strand of result.strand_splines){
      const end=strand.spline.getPoint(1);
      assert.ok(Math.abs(end.x-strand.end_transform.elements[12])<1e-6);
      assert.ok(Math.abs(end.y-strand.end_transform.elements[13])<1e-6);
      assert.ok(Math.abs(end.z-strand.end_transform.elements[14])<1e-6);
    }
  }
});
test('细辫阵列的辫数独立于编织股数，末端扎拢缩小间距',()=>{
  function spread(bundle_tie){
    const g=buildBraidAssembly({style:'array',braid_count:12,strand_count:3,length:.95,bundle_tie});
    const ends=g.userData.endTransforms;
    assert.equal(ends.length,12);
    const xs=ends.map(m=>m.elements[12]);
    g.dispose();
    return Math.max(...xs)-Math.min(...xs);
  }
  assert.ok(spread(.8)<spread(0));
});

test('单、双马尾各有独立的无交织发束，发根按头皮坐标镜像定位',()=>{
  for(const [style,count] of [['single',1],['double',2]]){
    const tail=(azimuth,elevation)=>generateBraidPipeline({
      style,weave_mode:'ponytail',strand_count:6,length:.8,
      attachment_azimuth:azimuth,attachment_elevation:elevation
    });
    const low=tail(48,12),high=tail(48,56);
    assert.equal(low.strand_splines.length,count);
    assert.equal(low.end_transforms.length,count);
    const roots=low.strand_splines.map(strand=>strand.spline.getPoint(0));
    assert.ok(high.strand_splines[0].spline.getPoint(0).y>roots[0].y+.05);
    if(count===2){
      assert.ok(roots[0].x*roots[1].x<0);
      assert.ok(Math.abs(roots[0].x+roots[1].x)<1e-5);
    }
  }
});

test('发绳沿辫长移动，三种结饰均生成有限且独立的几何',()=>{
  for(const mode of ['classic','ponytail']){
    const params={...recipe,weave_mode:mode};
    const bare=buildBraidAssembly({...params,tie_style:'off'});
    const start=bare.getAttribute('position').count;
    bare.dispose();
    for(const style of ['plain','bow','streamers']){
      const top=[];
      for(const position of [.1,.9]){
        const mesh=buildBraidAssembly({...params,tie_style:style,tie_position:position});
        const vertices=mesh.getAttribute('position');
        assert.ok(vertices.count>start);
        assert.ok(vertices.array.every(Number.isFinite));
        top.push(vertices.getY(start));
        mesh.dispose();
      }
      assert.ok(top[0]-top[1]>.5);
    }
  }
});

test('负收细值扩大编辫和马尾的末端截面，保留发根尺寸',()=>{
  for(const weave_mode of ['classic','ponytail']){
    const radii=taper=>{
      let samples;
      const mesh=buildBraidAssembly({...recipe,weave_mode,taper},null,{onStrand:strand=>{samples=strand.samples;}});
      mesh.dispose();
      return samples.map(s=>s.radiusX);
    };
    const neutral=radii(0),half=radii(-.5),wide=radii(-1);
    assert.equal(wide[0],neutral[0]);
    assert.ok(neutral.at(-1)<half.at(-1)&&half.at(-1)<wide.at(-1));
    assert.ok(wide.at(-1)>wide[Math.floor(wide.length/2)]);
  }
});

test('整圈发绳包住绳宽内的粗毛线和发股，绳下散开保留上段编法',()=>{
  const base={...recipe,guide_curve:[[0,0,0],[0,-1,0]],length:1,tie_style:'plain',tie_width:.058,tie_position:.58,
    strand_materials:[{material:'yarn',thickness:2},{material:'ribbon'},{material:'hair'}]};
  for(const tie_loose of [false,true]){
    const mesh=buildBraidAssembly({...base,tie_loose}),positions=mesh.attributes.position;
    const start=positions.count-49*8,mid=positions.getY(start);
    let checked=0;
    for(let i=0;i<start;i++){
      if(Math.abs(positions.getY(i)-mid)>.029)continue;
      checked++;
      let sign=0;
      for(let j=0;j<48;j++){
        const a=start+j*8,b=a+8;
        const cross=(positions.getX(b)-positions.getX(a))*(positions.getZ(i)-positions.getZ(a))
          -(positions.getZ(b)-positions.getZ(a))*(positions.getX(i)-positions.getX(a));
        if(Math.abs(cross)<1e-9)continue;
        if(sign)assert.equal(Math.sign(cross),sign);
        sign=Math.sign(cross);
      }
    }
    assert.ok(checked>8);
    mesh.dispose();
  }
  const paths=loose=>generateBraidPipeline({...base,tie_loose:loose}).strand_splines;
  const braided=paths(false),loose=paths(true);
  assert.deepEqual(braided[0].spline.points[2],loose[0].spline.points[2]);
  assert.ok(braided.some((s,i)=>s.spline.points.at(-1).distanceTo(loose[i].spline.points.at(-1))>.02));
});
