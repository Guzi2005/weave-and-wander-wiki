import test from 'node:test';
import assert from 'node:assert/strict';
import {CZECH_PRESETS} from '../public/experience/beads/czech.js';
import {applyColourway,colourways,currentColourway} from '../public/experience/beads/colourways.js';
import {craftChoice} from '../public/experience/beads/craft-panel.js';
import {parseBead,parseLibraryItem} from '../public/experience/beads/recipe.js';
import {pressedMould} from '../public/experience/beads/pressed-mould.js';
import {makeNode,toGraph} from '../public/experience/beads/graph.js';
import {renderPixels} from '../public/experience/beads/render.js';
import {parseStrand,minimumLength} from '../public/experience/beads/model.js';

const plates=CZECH_PRESETS.filter(p=>['seahorse','dragonfly'].includes(p.bead.shape));
const stamp=bead=>renderPixels(bead,0,.31,'studio',89,23,{yaw:.23});
test('海马与桌切蜻蜓两面默认为凹刻，切换凸雕只改变纹样处的高度',()=>{
  assert.equal(plates.length,2);
  for(const {bead} of plates){
    const {shape,form,czech}=bead;
    assert.equal(form.imprint,'recessed');
    const raised=craftChoice(bead,{dataset:{cz:'imprint'},value:'raised'});
    assert.equal(raised.form.imprint,'raised');
    assert.deepEqual(raised.czech,czech);
    assert.deepEqual(parseBead(raised),raised);
    const mesh=f=>pressedMould(shape,f,czech.method);
    const plain=mesh({...form,relief:0}),incised=mesh(form),embossed=mesh(raised.form);
    const counts=[0,0];
    for(const [i,[,,z]] of plain.vertices.entries()){
      const a=Math.abs(incised.vertices[i][2]),b=Math.abs(embossed.vertices[i][2]);
      assert.ok(a<=Math.abs(z)+1e-6&&Math.abs(z)<=b+1e-6);
      if(Math.abs(z)-a>.24&&b-Math.abs(z)>.24)counts[Number(z>0)]++;
    }
    assert.ok(counts.every(n=>n>60),shape);
    assert.notDeepEqual(stamp(bead),stamp(raised));
    assert.throws(()=>parseBead({...bead,form:{...form,imprint:'other'}}));
    assert.throws(()=>parseBead({...raised,shape:'oval'}));
  }
});

test('两种牌珠的经典配色可保存并按参数识别，不覆盖自定尺寸和压模',()=>{
  assert.equal(colourways.dragonfly.length,5);
  assert.equal(colourways.seahorse.length,13);
  const beads=[];
  for(const {bead} of plates){
    const {shape}=bead;
    assert.ok(currentColourway(bead));
    const custom={...bead,angle:77,size:13,form:{...bead.form,imprint:'raised',pattern:.8,relief:.31}};
    for(const {id,name} of colourways[shape]){
      const updated=applyColourway(custom,id);
      const saved=parseLibraryItem({kind:'preset',name,bead:updated}).bead;
      assert.equal(currentColourway(saved).id,id);
      assert.deepEqual(saved.form,custom.form);
      assert.equal(saved.angle,77);assert.equal(saved.size,13);
      assert.equal(saved.czech.method,bead.czech.method);
      beads.push(saved);
    }
  }
  const strand={schema:'ww-bead-strand',version:1,length:minimumLength(beads),beads};
  assert.deepEqual(parseStrand(JSON.parse(JSON.stringify(strand))),strand);
});

test('切换玻璃配色不拆透光连线，手动更改颜色后取消快选高亮',()=>{
  const {bead}=plates.find(p=>p.bead.shape==='seahorse');
  const finish=toGraph(bead.finish);
  finish.nodes.push(makeNode('cloud','n1',0,200));
  finish.nodes[0].links.transmit='n1';
  const next=applyColourway({...bead,finish},'lagoon');
  assert.deepEqual(parseBead(next).finish,finish);
  assert.equal(currentColourway({...next,color:'#123456'}),undefined);
  assert.equal(applyColourway(bead,'lagoon').finish.surface.transmit,.83);
  assert.equal(bead.finish.surface.transmit,.16);
});

test('八种捷克珠的经典配色覆盖所有原样珠，切换与保存保留压模和工艺',()=>{
  assert.equal(Object.keys(colourways).length,8);
  for(const {bead} of CZECH_PRESETS){
    assert.ok(currentColourway(bead));
    const rows=colourways[bead.shape];
    assert.ok(rows.length>=2);
    for(const {id,name} of rows){
      const next=applyColourway(bead,id);
      const saved=parseLibraryItem({kind:'preset',name,bead:next}).bead;
      assert.equal(currentColourway(saved)?.id,id);
      assert.equal(saved.czech.method,bead.czech.method);
      if(saved.czech.accent==='ink'){
        const custom={...saved,czech:{...saved.czech,ink:'#112233'}};
        assert.equal(currentColourway(custom),undefined);
      }
    }
  }
});
