import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildBraidAssembly} from '../public/library/braid-assembly.js';
import {createBraidMotion} from '../public/library/braid-motion.js';
import {waistTieGeometry} from '../public/library/tied-strip.js';

// A thick strip with open cut ends is one cylinder. Every ordinary edge
// belongs to two triangles; only the two 8-vertex end rings have free edges.
function checkStrip(geometry,first,count,closed=false){
  const parent=Array.from({length:count},(_,i)=>i);
  function find(i){while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i];}return i;}
  const edges=new Map(),idx=geometry.index.array;
  for(let i=0;i<idx.length;i+=3){
    if(idx[i]<first||idx[i]>=first+count)continue;
    for(let j=0;j<3;j++){
      const a=idx[i+j]-first,b=idx[i+(j+1)%3]-first;
      assert.ok(a>=0&&a<count&&b>=0&&b<count);
      parent[find(a)]=find(b);
      const key=Math.min(a,b)*count+Math.max(a,b);
      edges.set(key,(edges.get(key)||0)+1);
    }
  }
  assert.equal(new Set(parent.map((_,i)=>find(i))).size,1);
  const boundary=[...edges].filter(([,n])=>n===1);
  assert.equal(boundary.length,closed?0:16);
  assert.ok([...edges.values()].every(n=>n===1||n===2));
  for(const [key] of boundary){
    const a=Math.floor(key/count),b=key%count;
    assert.ok((a<8&&b<8)||(a>=count-8&&b>=count-8));
  }
}

for(const style of ['single-loop','bow']){
  test(style+' 发绳及腰带自一端到另一端为单片连通网格',()=>{
    const waist=waistTieGeometry(style);
    checkStrip(waist,0,waist.attributes.position.count,true);
    const params={guide_curve:[[0,0,0],[0,-1,0]],tie_style:style,length:1,weave_mode:'classic'};
    const hair=buildBraidAssembly(params);
    const [left,right]=hair.userData.ribbonMotion;
    assert.equal(left.direction,-1);assert.equal(right.direction,1);
    const first=left.start-8*(left.centers.length-1),end=right.start+8*right.centers.length;
    checkStrip(hair,first,end-first);
    const motion=createBraidMotion(hair,params);
    for(let i=0;i<15;i++)motion.advance(.016,.1);
    assert.ok(hair.attributes.position.array.every(Number.isFinite));
    waist.dispose();hair.dispose();
  });
}

test('摩梭无结腰带闭合且无垂带，调整结位不改变环腰方向',()=>{
  const wrap=waistTieGeometry('wrap','mosuo',{width:.124,height:1.346});
  checkStrip(wrap,0,wrap.attributes.position.count,true);
  assert.equal(wrap.userData.ribbonMotion.length,0);
  wrap.computeBoundingBox();
  assert.ok(Math.abs(wrap.boundingBox.max.y-1.408)<.0001);
  const side=waistTieGeometry('bow','mosuo',{angle:90,tailRatio:.5});
  const [left,right]=side.userData.ribbonMotion;
  assert.ok(left.centers[0][0]>.322 && right.centers[0][0]>.322);
  assert.ok(right.centers.at(-1)[1]>left.centers.at(-1)[1]);
});
