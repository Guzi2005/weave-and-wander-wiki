import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyShape,catalogue} from '../public/experience/beads/library.js';
import {rocailleMesh,rocaillePresets} from '../public/experience/beads/rocailles.js';
import {parseBead} from '../public/experience/beads/recipe.js';
import {renderPixels} from '../public/experience/beads/render.js';
import {makeWeave,parseWeave} from '../public/experience/beads/weave-model.js';
import {beadAppearance} from '../public/experience/beads/weave-scene.js';
import {wearable} from '../public/experience/beads/weave-wear.js';
import {weaveSvg} from '../public/experience/beads/weave-art.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {paintBrowser} from '../public/library/paint-charts/browser.js';

test('米珠样珠保留原称和规格，单换珠型保留现有珠径和材质',()=>{
  const {presets,shapes}=catalogue();
  assert.deepEqual(presets.filter(p=>p.id.startsWith('preciosa-')).map(({name,bead})=>[name,parseBead(bead).size]),[
    ['Rocailles-RH 10/0',2.3],['Rocailles-SH 10/0',2.3],['Cut Rocailles-RH 8/0',2.9],
    ['Charlottes 13/0',1.7],['Cornelian 9/0',2.6]
  ]);
  const custom={shape:'round',color:'#11aa33',size:4,material:'stone'};
  for(const {bead} of rocaillePresets){
    const row=shapes.find(s=>s.shape===bead.shape);
    assert.deepEqual(applyShape(custom,row),{...custom,shape:bead.shape});
  }
});

test('米珠内外壁闭合，切面成平面，端视可穿线且方孔与圆孔可辨',()=>{
  for(const {bead} of rocaillePresets){
    for(const segments of [16,48]){
      const {vertices,faces}=rocailleMesh(bead.shape,segments);
      const edges=new Map();
      for(const face of faces)face.forEach((a,i)=>{
        const b=face[(i+1)%face.length],key=Math.min(a,b)+'-'+Math.max(a,b);
        edges.set(key,(edges.get(key)??0)+1);
      });
      assert.ok([...edges.values()].every(count=>count===2));
      assert.equal(vertices.length-edges.size+faces.length,0);
      const cuts=vertices.filter(([,y,z])=>Math.abs(Math.abs(-.6*y+.8*z)-.96*9)<1e-6);
      assert.equal(cuts.length>0,['charlotte','rocailleCut'].includes(bead.shape));
    }
    const pixels=renderPixels(bead,0,0,'studio',101,22,{yaw:Math.PI/2});
    const rgba=(x,y)=>pixels.slice((101*y+x)*4,(101*y+x+1)*4);
    assert.equal(rgba(50,50)[3],0);
    assert.equal(rgba(61,61)[3]===0,bead.shape==='rocailleSH');
    if(bead.shape==='cornelian'){
      assert.ok(rgba(69,50).every(v=>v>180));
      assert.ok(rgba(78,50)[0]>2*rgba(78,50)[1]);
    }
  }
});

test('珠织保存、预览、出图和试戴均使用选定的捷克米珠',()=>{
  for(const {bead} of rocaillePresets){
    const d=parseWeave({...makeWeave(0),form:bead.shape,size:bead.size});
    assert.equal(beadAppearance(d,d.palette[0]).shape,bead.shape);
    const svg=weaveSvg(d);
    assert.match(svg,/<svg/);
    assert.doesNotMatch(svg,/NaN|undefined/);
    const [mesh]=wearable(d).children;
    assert.equal(mesh.geometry.index.count,6*rocailleMesh(bead.shape,16).faces.length);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  }
});

test('PRECIOSA 站点关联色卡和样珠，色卡默认收起出处并省略统计',()=>{
  const site=withResearchPresets().find(s=>s.id==='preciosa-ornela');
  assert.equal(site.kind,'websites');
  assert.ok(site.sources.some(s=>s.url==='https://www.preciosa-ornela.com/rocailles'));
  const html=paintBrowser('rocailles-2');
  assert.ok(site.relatedLinks.some(l=>l.href==='#/assets?type=colors&paint=rocailles-2'));
  assert.match(html,/<details class="paint-sources">[\s\S]*?#\/research\/websites\/entries\/preciosa-ornela[\s\S]*?<\/details>/);
  assert.match(html,/href="#\/experience\/material-lab\?preset=preciosa-rocailleRH"/);
  assert.doesNotMatch(html,/(?:共|匹配)\s*\d+|\d+\s*张色卡/);
  assert.ok(!html.replace(/<details[\s\S]*?<\/details>/g,'').includes('href="https://'));
});
