import test from 'node:test';
import assert from 'node:assert/strict';
import {MATERIALS,parseBead} from '../public/experience/beads/recipe.js';
import {renderPixels} from '../public/experience/beads/render.js';
import {materialStyles,applyMaterialStyle} from '../public/experience/beads/material-styles.js';
import {materialRack,materialFields} from '../public/experience/beads/material-panel.js';
import {makeNode} from '../public/experience/beads/graph.js';

const amberNames=['金珀','血珀','蜜蜡','金绞蜜','花珀','白蜜'];
const freeze=value=>{
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    Object.freeze(value);
    for(const child of Object.values(value))freeze(child);
  }
  return value;
};

test('所有材质均提供多个独立且可解析的配方',()=>{
  assert.deepEqual(Object.keys(materialStyles).sort(),Object.keys(MATERIALS).sort());
  for(const material of Object.keys(MATERIALS)){
    const styles=materialStyles[material];
    assert.ok(Array.isArray(styles)&&styles.length>=2,material);
    const ids=new Set();
    for(const style of styles){
      assert.equal(typeof style.id,'string');
      assert.ok(style.id.trim());
      assert.equal(typeof style.name,'string');
      assert.ok(style.name.trim());
      assert.equal(ids.has(style.id),false,style.id);
      ids.add(style.id);
      const parsed=parseBead(JSON.parse(JSON.stringify(style.bead)));
      assert.equal(parsed.material,material);
    }
  }
});

test('琥珀样珠渲染图像彼此不同',()=>{
  const amber=materialStyles.amber;
  const byName=new Map(amber.map(style=>[style.name,style]));
  for(const name of amberNames)assert.ok(byName.has(name),name);
  const base=parseBead({shape:'round',material:'amber',color:'#c47a28',size:10});
  const images=amberNames.map(name=>Buffer.from(
    renderPixels(applyMaterialStyle(base,byName.get(name)),.5,.32,'studio',92,28)
  ));
  for(let i=0;i<images.length;i++)for(let j=i+1;j<images.length;j++){
    assert.ok(!images[i].equals(images[j]),`${amberNames[i]}与${amberNames[j]}渲染应不同`);
  }
});

test('金珀中部透出底色，保留橙红色，蜜蜡仍以散射为主',()=>{
  const centre=id=>{
    const {bead}=materialStyles.amber.find(style=>style.id===id);
    const pixels=renderPixels(bead,.5,.32,'studio',92,28);
    const start=(46*92+46)*4;
    return pixels.slice(start,start+4);
  };
  const [r,g,b,alpha]=centre('amber-gold');
  assert.ok(r>g*1.5&&g>b*2&&g>60);
  assert.ok(alpha>90&&alpha<195);
  assert.ok(centre('amber-wax')[3]>230);
});

test('琥珀样式换到自定义米珠保留珠形参数并清除旧工艺',()=>{
  const style=materialStyles.amber.find(item=>item.name==='金珀');
  assert.ok(style,'缺少金珀配方');
  const input={
    shape:'rocailleSH',material:'glass',color:'#33847c',size:2.3,angle:35,
    form:{id:'custom-rocaille',length:1.18,depth:.74,taper:.16,relief:.35,fullness:.68,pattern:.91},
    czech:{method:'fire',body:'opaque',coat:'silver',accent:'gold',amount:.64,wear:.27,ink:'#30c6cc',second:'#ffe6be'},
    frosted:{haze:.83,grain:.32,radius:.44,blur:.7,opacity:1,offset:0,core:'#007cae'},
  };
  const inputBefore=structuredClone(input),styleBefore=structuredClone(style);
  freeze(input);freeze(style);
  const result=applyMaterialStyle(input,style);
  assert.notEqual(result,input);
  assert.deepEqual(input,inputBefore);
  assert.deepEqual(style,styleBefore);
  assert.equal(result.shape,'rocailleSH');
  assert.equal(result.size,2.3);
  assert.equal(result.angle,35);
  assert.deepEqual(result.form,input.form);
  assert.notEqual(result.form,input.form);
  assert.equal(result.czech,undefined);
  assert.equal(result.frosted,undefined);
  assert.equal(result.finish?.version,2);
  const json=JSON.parse(JSON.stringify(result));
  assert.deepEqual(parseBead(json),json);
});

test('切换材质记住当前样式和修改，恢复原样也沿用新尺寸',()=>{
  const rack=materialRack();
  const initial={shape:'rocailleSH',material:'glass',color:'#33847c',size:2.3};
  let state={bead:initial,name:'方孔',source:{id:'my-own'}};
  rack.reset(initial,state.source);
  state=rack.select(state,'amber');
  state=rack.select(state,'amber','amber-wax');
  state.bead.color='#ab8123';
  state.bead.finish.nodes.at(-1).values.transmit=.83;
  state=rack.select(state,'wood');
  state.bead.size=3.8;
  state=rack.select(state,'amber');
  assert.equal(state.name,'蜜蜡');
  assert.equal(state.bead.color,'#ab8123');
  assert.equal(state.bead.finish.nodes.at(-1).values.transmit,.83);
  assert.equal(state.bead.size,3.8);
  state=rack.select(state,'glass');
  assert.equal(state.source.id,'my-own');
  assert.equal(state.bead.size,3.8);
  assert.equal(state.bead.color,initial.color);
});

test('流纹和冰花均影响实际像素，面板跳过已接线的输入与孤立节点',()=>{
  const bead=applyMaterialStyle({size:8,shape:'round'},materialStyles.amber.find(s=>s.id==='amber-flower'));
  const render=()=>renderPixels(bead,0,.2,'studio',84,24);
  const base=Buffer.from(render()),nodes=bead.finish.nodes,output=nodes.at(-1);
  for(const type of ['spangle','flow']){
    const {values}=nodes.find(n=>n.type===type),old=values.gain;
    values.gain=0;assert.ok(!Buffer.from(render()).equals(base),type);values.gain=old;
  }
  nodes.push(makeNode('grain','n20',10,50));
  output.links.transmit=nodes[0].id;
  const panel=materialFields(bead);
  assert.ok(!panel.surface.some(f=>f.id.endsWith(':transmit')));
  assert.deepEqual(panel.textures.map(t=>t.label).sort(),['冰花','蜡质流纹'].sort());
});
