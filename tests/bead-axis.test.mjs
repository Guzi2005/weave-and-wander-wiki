import test from 'node:test';
import assert from 'node:assert/strict';
import {materialSettings} from '../public/experience/beads/material-panel.js';
import {materialStyles} from '../public/experience/beads/material-styles.js';
import {frostPanel} from '../public/experience/beads/frost-panel.js';
import {FROST_PRESETS} from '../public/experience/beads/frosted.js';
import {axisInput} from '../public/experience/beads/parameter-axis.js';
import {toGraph} from '../public/experience/beads/graph.js';

test('材质与磨砂的参数轴和右侧输入使用相同范围、步进及初值',()=>{
  const {bead}=materialStyles.amber.find(s=>s.id==='amber-swirl');
  const amber=materialSettings({...bead,finish:toGraph(bead.finish)});
  const frost=frostPanel(FROST_PRESETS[0].bead);
  for(const panel of [amber,frost]){
    const ranges=[...panel.matchAll(/<input type="range"[^>]+>/g)];
    const numbers=[...panel.matchAll(/<input type="number" data-axis-value[^>]+>/g)];
    assert.ok(ranges.length>0);
    assert.equal(numbers.length,ranges.length);
    const bounds=tag=>tag.match(/(?:min|max|step|value)="[^"]+"/g);
    ranges.forEach(([range],i)=>assert.deepEqual(bounds(range),bounds(numbers[i][0])));
  }
  assert.match(amber,/min="0\.5" max="24" step="0\.1"/);
  assert.match(frost,/min="-100" max="100"/);
  assert.match(frost,/max="150"/);
});

test('拖动同步数字，输入沿用同一参数轴，越界、空值和已接线的输入不写入',()=>{
  const row={querySelector:selector=>selector==='[data-axis-value]'?number:range};
  const range={type:'range',closest:()=>row,hasAttribute:()=>false,value:'25'};
  const number={type:'number',closest:()=>row,hasAttribute:()=>true,validity:{valid:true},
    get valueAsNumber(){return this.value===''?NaN:Number(this.value);}};
  assert.equal(axisInput(range),range);
  assert.equal(number.value,'25');
  number.value='-70';
  assert.equal(axisInput(number),range);
  assert.equal(range.value,'-70');
  number.value='';
  assert.equal(axisInput(number),null);
  number.value='200';
  number.validity.valid=false;
  assert.equal(axisInput(number),null);
  number.validity.valid=true;
  number.value='0';
  range.disabled=true;
  assert.equal(axisInput(number),null);
  assert.equal(range.value,'-70');
});
