import test from 'node:test';
import assert from 'node:assert/strict';
import {startingDraft} from '../public/experience/plaid/loom-editor.js';
import {draftFace,validateDraft,floatLengths,toggleCrossing} from '../public/experience/plaid/loom.js';
import {fromBallFlower} from '../public/experience/plaid/ball-flower.js';
import {validateProject,warpFaceUp,WEAVE_PERIOD} from '../public/experience/plaid/weave.js';
import {compactCode,parseBandCode} from '../public/experience/plaid/catalogue.js';
import {chartWif} from '../public/experience/plaid/chart-formats.js';
import {unitGrid} from '../public/experience/plaid/chart.js';

test('打开旧织法逐格保持交织点',()=>{
  for(const weave of Object.keys(WEAVE_PERIOD)){
    const d=validateDraft(startingDraft({weave})),face=draftFace(d);
    for(let x=0;x<d.threading.length;x++)for(let y=0;y<d.treadling.length;y++)
      assert.equal(face(x,y),warpFaceUp(weave,x,y));
  }
});
test('多踏板、整段浮线和单点改织',()=>{
  const d=startingDraft({weave:'plain'});
  assert.deepEqual(floatLengths(d),{warp:1,weft:1});
  assert.throws(()=>validateDraft({...d,treadling:[4]}));
  assert.throws(()=>validateDraft({...d,ends:Infinity}));
  d.treadling[0]=3;
  assert.equal(floatLengths(d).warp,Infinity);
  const next=draftFace(toggleCrossing(d,1,1));
  for(let x=0;x<2;x++)for(let y=0;y<2;y++)assert.equal(next(x,y),draftFace(d)(x,y)!==(x===1&&y===1));
});
test('两款皮球花导出全长 WIF，组织图缩放采样对齐',()=>{
  for(const [key,w,h] of [['pointed',132,140],['broken',328,360]]){
    const s=fromBallFlower('ball-'+key),g=unitGrid(s);
    assert.deepEqual(validateProject(JSON.parse(JSON.stringify(s))).draft,s.draft);
    assert.equal(g.warp.length,w);assert.equal(g.weft.length,h);
    const face=draftFace(s.draft);
    g.face.forEach((v,i)=>assert.equal(!!v,face(i%g.columns*g.step,Math.floor(i/g.columns)*g.step)));
    const wif=chartWif(s,s.name).replaceAll('\r','');
    for(const [name,count] of [['THREADING',w],['TREADLING',h]]){
      const rows=wif.split('['+name+']\n')[1].split('\n\n')[0].trim().split('\n');
      assert.equal(rows.length,count);
      rows.forEach((line,i)=>{
        const values=line.split('=')[1].split(',').map(Number);
        if(name==='THREADING')assert.deepEqual(values,[1+s.draft.threading[i%s.draft.threading.length]]);
        else assert.equal(values.reduce((m,j)=>m|(1<<(j-1)),0),s.draft.treadling[i]);
      });
    }
  }
});
test('嵌套色序倒排压缩后不丢根数',()=>{
  const a=parseBandCode('(~(#112233:4 #abcdef:2) (#112233:1)×2)×5');
  assert.equal(a[0].width,2);assert.equal(a.length,20);
  assert.deepEqual(parseBandCode(compactCode(a)),a);
  assert.throws(()=>parseBandCode('(#ffffff:1)×99'));
});
