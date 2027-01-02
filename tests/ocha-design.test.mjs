import test from 'node:test';
import assert from 'node:assert/strict';
import {elevation} from '../public/experience/fabric-layout/design.js';
import {newLayout,styles} from '../public/experience/fabric-layout/model.js';

test('设计稿按裁片的局部坐标投影，展开和翻面都不改变纸样',()=>{
  for(const key in styles){
    const {paper}=newLayout(key),before=JSON.stringify(paper);
    for(const back of [false,true]){
      const {forms,extent}=elevation(paper,back);
      assert.ok(forms.length&&extent.h>0&&extent.w>0);
      for(const {i,outline,matrix:[a,b,c,d]} of forms){
        assert.ok(outline.flat().every(Number.isFinite));
        assert.equal(Math.abs(a*d-b*c),1);
        assert.ok(!paper.pieces[i].name.endsWith('里布'));
      }
    }
    assert.equal(JSON.stringify(paper),before);
  }
});
test('袷袢前后身分开，袖片沿折线共用两面，里布可独立着色',()=>{
  const {paper}=newLayout('chapan');
  const names=(...args)=>elevation(paper,...args).forms.map(o=>paper.pieces[o.i].name);
  assert.ok(names(false).includes('左前身')&&!names(false).includes('左后身'));
  assert.ok(names(true).includes('左后身')&&names(true).includes('左袖')&&names(false).includes('左袖'));
  assert.ok(names(false,true).includes('左前身里布'));
  assert.equal(elevation(paper).forms.find(o=>o.i===4).outline.some(([,y])=>y===0),true);
});

test('正背面袖缘都与袖折线相接，袷袢袖口无悬空',()=>{
  for(const key in styles)for(const back of [true,false]){
    const {paper}=newLayout(key),{forms}=elevation(paper,back);
    for(const {i,outline} of forms.filter(o=>/袖缘|袖口|挑花带/.test(paper.pieces[o.i].name))){
      const seam=paper.pieces.find(p=>p.place===paper.pieces[i].place&&p.name.endsWith('袖'));
      const y=elevation(paper,back).forms.find(o=>paper.pieces[o.i]===seam).outline;
      assert.equal(Math.min(...outline.map(pt=>pt[1])),Math.min(...y.map(pt=>pt[1])));
      if(key!=='chapan')continue;
      const sleeve=forms.find(o=>paper.pieces[o.i].name===paper.pieces[i].name.slice(0,2));
      assert.equal(outline.filter(a=>sleeve.outline.some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-5)).length,2);
    }
  }
});

test('宽袖设计稿按接袖和袖口围收量，纸样仍保留裁剪宽度',()=>{
  for(const key of ['short','long'])for(const back of [true,false]){
    const {paper}=newLayout(key),{forms}=elevation(paper,back);
    const find=name=>forms.find(o=>paper.pieces[o.i].name===name);
    const arm=find('左袖'),band=find('左袖口'),panel=find(back?'左后片':'左前片');
    const length=Math.abs(arm.outline.at(-1)[0]-arm.outline[0][0]);
    assert.equal(arm.depthAt(0),panel.outline[3][1]);
    assert.equal(arm.depthAt(length),Math.max(...band.outline.map(a=>a[1])));
    assert.ok(arm.depthAt(length/2)>arm.depthAt(length));
    assert.equal(paper.pieces[arm.i].points.length,7);
  }
});
