import test from 'node:test';
import assert from 'node:assert/strict';
import {estonianOutfit} from '../public/library/estonian-model.js';
import {fitKirivoo} from '../public/library/kirivoo-fit.js';

for(const bottom of ['estonian','kiutkuub'])test(bottom+' 腰带随裙头、穿搭次序与显隐独立变化',()=>{
  const model=estonianOutfit({bottom,estonianBelt:'kirivoo'});
  const wrap=model.getObjectByName('KirivooWrap'),skirt=model.children.find(x=>x.userData.wearSlot==='bottom');
  const parts={bottom:skirt,estonianBelt:wrap};
  assert.equal(wrap.parent,model);
  assert.equal(wrap.children.length,2);
  const fit=order=>{
    fitKirivoo(model,parts,order);
    return wrap.children.map(m=>{m.geometry.computeBoundingBox();return m.geometry.boundingBox.clone()});
  };
  const outside=['top','bottom','estonianBelt'];
  const initial=fit(outside);
  skirt.scale.x=1.15;skirt.position.y=-.12;
  const wider=fit(outside);
  assert.ok(wider.every((box,i)=>box.max.x>initial[i].max.x+.02&&Math.abs(box.min.y-initial[i].min.y+.12)<1e-5));
  assert.deepEqual(fit(outside),wider);
  assert.ok(fit(['top','estonianBelt','bottom'])[0].max.y<wider[0].max.y);
  skirt.visible=false;
  assert.ok(fit(['top','estonianBelt'])[0].max.x<initial[0].max.x);
  wrap.visible=false;
  let count=0;
  model.traverseVisible(m=>{if(['EstonianBelt','BeltTurn'].includes(m.name))count++});
  assert.equal(count,0);
});
