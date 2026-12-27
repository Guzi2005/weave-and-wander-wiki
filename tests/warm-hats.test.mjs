import test from 'node:test';
import assert from 'node:assert/strict';
import {hats,parts,wornWarmHat} from '../public/library/warm-hat-model.js';
import {recipe} from '../public/experience/knots/routes.js';
import {weave} from '../public/experience/knots/weave.js';
import {readKnot} from '../public/experience/knots/file.js';
import {moduleFor,project} from '../public/experience/knots/assembly.js';

test('帽饰绳路改变耳宽保留交点、线端与材质',()=>{
  for(const [id,n,ports] of [['double-button',22,2],['sampin',15,2],['ginger',12,4],['gukhwa',72,2]]){
    for(let ear=16;ear<=40;ear++){
      const s={...recipe(id),ear,material:'cotton',style:'twist'};
      assert.equal(weave(s).cuts.length,n,id+' '+ear);
      assert.equal(project(moduleFor(id,s)).ports.length,ports);
      const json=JSON.stringify({schema:'ww-knot-1',recipe:s});
      assert.deepEqual(readKnot(json),s);
      assert.throws(()=>readKnot(json.replace('twist','invalid')));
    }
  }
});
test('七类帽饰共用佩戴基准，结饰与流苏可以替换或独立隐藏',()=>{
  for(const [id,spec] of Object.entries(hats)){
    const hat=wornWarmHat(id,{});
    assert.deepEqual(hat.children.map(n=>n.name),Object.keys(parts));
    assert.equal(hat.position.y,.292+.103);
    assert.ok(hat.getObjectByName(spec.knot));
    for(const node of hat.children)if(node.visible)assert.ok(node.children.length,node.name);
    hat.userData.advance(.016,0,.4);
    hat.traverse(o=>{if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));});
  }
  const alternative=wornWarmHat('jobawi',{flower:true,drops:false});
  assert.equal(alternative.getObjectByName('drops').visible,false);
  assert.equal(alternative.getObjectByName('knot').children.filter(o=>o.name==='gukhwa').length,2);
});

import {lesson,interval} from '../public/experience/knots/lesson.js';

test('帽结回放只扩展绳段，改线后不沿用原图号',()=>{
  for(const id of ['sampin','double-button','gukhwa']){
    const s=recipe(id),g=weave(s),rows=lesson(g,s);
    let prev=interval(rows,0);
    for(let i=1;i<=rows.length*10;i++){
      const now=interval(rows,i/10);
      assert.ok(now.lo<=prev.lo&&now.hi>=prev.hi);
      prev=now;
    }
    assert.deepEqual([prev.lo,prev.hi,prev.dress],[0,1,1]);
    assert.equal(lesson(g,{...s,flip:{0:true}})[0][2],'沿绳穿绕');
    if(id==='sampin'){
      const [red,blue]=g.cuts[7].pair;
      assert.ok(red.d<blue.d&&!red.up&&blue.up);
      assert.ok(rows[6][0]===0&&rows[6][1]<1);
    }
  }
});

import {simulate} from '../public/experience/knots/physics.js';
test('сампин 收结保持双脚在底部并排，抽紧不增长绳料，拖动后仍有独立接触',()=>{
  for(const ear of [16,22,40]){
    const s={...recipe('sampin'),ear,tension:0},g=weave(s);
    const loose=simulate(g,s),tight=simulate(g,{...s,tension:100});
    assert.equal(loose.rest,tight.rest);
    assert.ok(tight.dressing.length>1);
    const line=tight.strands[0],d=s.diameter;
    for(const i of [0,-1]){
      const foot=line.at(i);
      assert.ok(foot.y<loose.strands[0].at(i).y-d*.4);
      assert.ok(line.slice(3,-3).every(p=>p.y>foot.y+d));
    }
    assert.ok(line[0].distanceTo(line.at(-1))<d*1.2);
    const grip=tight.grip(0,0),target=line[0].clone();
    target.y-=d*2;
    for(let i=0;i<10;i++)grip(target);
    const end=grip(target,true);
    assert.ok(Math.abs(end.length/end.rest-1)<.005);
    assert.ok(end.clearance>d*.99);
    assert.ok(line[0].y<line.at(-1).y-d);
    assert.equal(simulate(g,{...s,flip:{0:true}}).dressing,null);
  }
});
