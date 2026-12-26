import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makePreset,parseStrand,minimumLength,startingView,strandLayout,exportStrandSvg} from '../public/experience/beads/model.js';
import {knotParts} from '../public/experience/beads/shibazi.js';
import {wornStrand} from '../public/library/workshop-look.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';
import {shibaziEditor} from '../public/library/shibazi-page.js';
import {icon} from '../public/experience/app-icons.js';
import {normalizePreferences} from '../cloud/accounts.mjs';

const read=path=>readFileSync(new URL('../public/'+path,import.meta.url));
const node=JSON.parse(read('assets/node-styles/manifest.json')).entries.find(n=>n.id==='shibazi');
for(const [id,label,inward] of [['shibazi-daci','大慈寺',true],['shibazi-jiming','鸡鸣寺',false]]){
  test(label+'十八籽 · 环珠、佛头、双尾和图纸',()=>{
    const design=parseStrand(makePreset(id));
    assert.equal(design.beads.filter(b=>!b.knot).length,18);
    const i=design.beads.findIndex(b=>b.knot),head=design.beads[i];
    assert.equal(head.inscription,label);
    assert.equal(head.knot.inward,inward);
    assert.equal(design.length,minimumLength(design.beads));
    const p=strandLayout(design,startingView(design)).positions[i];
    assert.ok(Math.abs(p.x)<.001);
    assert.equal(p.y>0,inward);
    const parts=knotParts(head);
    assert.equal(parts.filter(p=>p.from).length,2);
    assert.equal(parts.filter(p=>p.bead?.size===head.knot.diameter).length,2);
    const svg=exportStrandSvg(design);
    assert.match(svg,/data-knot/);
    assert.doesNotMatch(svg,/NaN|Infinity/);
    head.knot.length=18;
    head.knot.spread=45;
    head.knot.diameter=5;
    design.beads.reverse();
    assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(design))),design);
    assert.notDeepEqual(makePreset(id).beads[i].knot,head.knot);
    head.knot.spread=NaN;
    assert.throws(()=>parseStrand(design));
  });
  test(label+'十八籽 · 中国、右腕与模型导出',()=>{
    assert.equal(node.group,'ethnic-accessories');
    const style=node.culturalStyles.find(p=>p.id===id);
    assert.equal(style.regionHref,'#/region/world-156');
    assert.ok(read(style.image.slice(1)).length>10000);
    assert.ok(shibaziEditor.page(new URLSearchParams({preset:id})).includes('experience/beads?preset='+id));
    const [, , raw]=normalizePreferences({wardrobe:{bracelet:id}}, {}, {role:'user'});
    assert.equal(JSON.parse(raw).bracelet,id);
    const strand=makePreset(id);
    for(const sticker of [true,false]){
      const worn=wornStrand(strand,false,null,false,undefined,{sticker,physical:sticker});
      assert.equal(worn.getObjectByName('ShibaziKnot').children.length,13);
      worn.updateMatrixWorld(true);
      worn.traverse(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite)));
      if(sticker)assert.equal(Buffer.from(wearableGLB(worn,id)).subarray(0,4).toString(),'glTF');
    }
  });
}
test('珠串编辑器全部沿用黄底图标，西良卡单独保留',()=>{
  for(const path of ['beads','beads?preset=shibazi-daci','beads?preset=ainu-bracelet'])assert.match(icon(path),/folk-strand.webp/);
  assert.match(icon('beads?preset=sylianka'),/folk-sylianka-girl.webp/);
  for(const path of ['beads/icon.webp','icons/studio-beads.webp'])assert.deepEqual(read('experience/'+path),read('experience/icons/folk-strand.webp'));
});

test('掌心小人右腕切换两款十八籽再摘除，无残留双尾',async t=>{
  const {GLTFLoader}=await import('../public/vendor/three/addons/loaders/GLTFLoader.js');
  const {createProfileModelRig}=await import('../public/library/profile-wardrobe.js');
  const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(read('experience/profile-granddaughter.glb')).buffer,'');
  const rig=createProfileModelRig(scene);
  t.after(()=>rig.dispose());
  for(const bracelet of ['shibazi-daci','shibazi-jiming','none']){
    rig.apply({bracelet});
    rig.tickIdle(.02,true,.15);
    const wrist=scene.getObjectByName('HandR');
    assert.equal(wrist.getObjectsByProperty('name','ShibaziKnot').length,bracelet==='none'?0:1);
    assert.equal(scene.getObjectByName('HandL').getObjectByName('ShibaziKnot'),undefined);
  }
});
