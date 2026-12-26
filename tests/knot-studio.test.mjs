import test from 'node:test';
import assert from 'node:assert/strict';
import {accessSync} from 'node:fs';
import {recipe,catalog,groups} from '../public/experience/knots/routes.js';
import {weave} from '../public/experience/knots/weave.js';
import {relax} from '../public/experience/knots/space.js';
import {authority} from '../public/library/authority.js';
test('catalog covers and independent technique identifiers',()=>{
  for(const key of Object.keys(groups))assert.ok(authority(key).code);
  for(const {id} of catalog){
    accessSync('public/experience/knots/'+id+'.webp');
    const s=recipe(id),g=weave(s);
    assert.ok(g.cuts.length);
    assert.equal(g.lines.reduce((n,l)=>n+l.hits.length,0),2*g.cuts.length);
    for(const {pair:[a,b]} of g.cuts)assert.notEqual(a.up,b.up);
    s.flip[0]=true;
    assert.deepEqual(weave(s).cuts.map(c=>c.pair[0].up),g.cuts.map((c,i)=>i?c.pair[0].up:!c.pair[0].up));
  }
});
test('folded rectangular panel retains both tails across dimensions',()=>{
  for(let w=1;w<=4;w++)for(let h=1;h<=4;h++){
    const s={...recipe('pan2'),w,h};
    const g=weave(s);
    assert.equal(g.lines.length,1);
    assert.equal(g.lines[0].closed,false);
    assert.equal(g.cuts.length,16*w*h+2*(w+h));
  }
});
test('tile rerouting changes link count without leaving loose ends',()=>{
  const s=recipe('panel'),g=weave(s);
  s.tiles['0,0']=1;
  const changed=weave(s);
  assert.equal(changed.cuts.length,g.cuts.length-1);
  assert.notEqual(changed.lines.length,g.lines.length);
  assert.ok(changed.lines.every(l=>l.closed));
});
test('free two-cord crossing can be reversed in space',()=>{
  const s={...recipe('coin'),paths:[{points:[[-30,0],[30,0]]},{points:[[0,-30],[0,30]]}]};
  for(const flip of [true,false]){
    s.flip[0]=flip;
    const g=weave(s),[a,b]=relax(g,s);
    const middle=l=>l[Math.floor(l.length/2)].z;
    assert.equal(middle(a)>middle(b),!flip);
    assert.ok(Math.abs(middle(a)-middle(b))>.95*s.diameter);
  }
});
test('all families settle into finite curves, cinching changes rest state',()=>{
  for(const id of ['pan2','awaji','border','square']){
    const s=recipe(id),g=weave(s),a=relax(g,s).flat(),b=relax(g,{...s,tension:100}).flat();
    assert.ok(a.every(p=>Number.isFinite(p.length())));
    assert.ok(a.some((p,i)=>p.distanceTo(b[i])>.01));
  }
});
import {readKnot} from '../public/experience/knots/file.js';
test('project format preserves settings and rejects malformed paths',()=>{
  const s=recipe('pan2'),save=()=>JSON.stringify({schema:'ww-knot-1',recipe:s});
  s.flip[0]=true;
  assert.deepEqual(readKnot(save()),s);
  s.paths=[{points:[[0,0],[0,0]]}];
  assert.throws(()=>readKnot(save()));
  s.paths=null;s.colors[0]='not a color';
  assert.throws(()=>readKnot(save()));
});
import {simulate} from '../public/experience/knots/physics.js';
import {moduleFor,project,addModule,compose,plug,removeModule} from '../public/experience/knots/assembly.js';

test('three new routes have paired crossings and repeatable snake units',()=>{
  const s=recipe('snake'),g=weave(s);
  assert.equal(g.lines.length,2);
  assert.equal(g.cuts.length,8*s.w);
  s.w=6;assert.equal(weave(s).cuts.length,48);
  for(const id of ['button','luck']){
    const node=moduleFor(id);
    assert.equal(project(node).ports.length,2);
    assert.ok(weave(node.state).cuts.length>=8);
  }
});
test('pulling preserves centreline length and separates nonadjacent capsules',()=>{
  for(const p of catalog){
    const s={...recipe(p.id),tension:100};
    const r=simulate(weave(s),s);
    assert.ok(Math.abs(1-r.length/r.rest)<.005,p.id);
    assert.ok(r.clearance>=s.diameter*.99,p.id);
  }
});
test('connect, reverse, disconnect, and reopen bead and tassel assembly',()=>{
  const s=recipe('coin'),graph=s.graph={nodes:[],edges:[]};
  for(const id of ['snake','bead','tassel'])addModule(graph,moduleFor(id));
  assert.equal(graph.edges.length,2);
  const g=compose(s);
  assert.equal(g.lines.length,2);
  assert.equal(g.modules[1].line,g.modules[2].line);
  const data=JSON.stringify({schema:'ww-knot-1',recipe:s});
  const loaded=readKnot(data);
  assert.deepEqual(compose(loaded).paths,g.paths);
  plug(graph,'0:0','1:0');assert.equal(compose(s).lines.length,2);
  removeModule(graph,1);assert.equal(graph.edges.length,0);
  assert.equal(compose(s).lines.length,3);
  graph.edges=[['0:0','0:0']];
  assert.throws(()=>readKnot(JSON.stringify({schema:'ww-knot-1',recipe:s})));
});

test('打包保留每款原始绳长与交叉上下顺序',()=>{
  for(const {id} of catalog){
    const s=recipe(id),before=weave(s);
    const after=compose({...s,graph:{nodes:[moduleFor(id,s)],edges:[]}});
    assert.deepEqual(after.cuts.map(c=>c.pair[0].up),before.cuts.map(c=>c.pair[0].up),id);
    assert.equal(after.lines.length,before.lines.length,id);
    after.lines.forEach((l,i)=>assert.ok(Math.abs(l.len-before.lines[i].len)<1e-6,id));
  }
});
