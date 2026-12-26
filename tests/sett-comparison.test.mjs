import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {references,segments} from '../public/library/sett-comparison.js';

import {CLANS} from '../public/experience/plaid/catalogue.js';

test('Black 每项配方都有独立图版，织样经纬截取根数相同',()=>{
  const items=CLANS.filter(t=>t.bookId==='WW-BIB-BLACK-TARTANS-1959');
  assert.equal(new Set(items.map(t=>references[t.id].page)).size,11);
  for(const {id} of items){
    const r=references[id];
    assert.ok(r.url.endsWith('#page='+r.page));
    if(r.phase!==undefined)assert.equal(r.x.at(-1)[0]-r.x[0][0],r.y.at(-1)[0]-r.y[0][0]);
  }
});

const root='public/assets/patterns/tartan/';
for(const [id,ref] of Object.entries(references)){
  test(id+' 原图与复刻的经纬色带同位',async()=>{
    const source=sharp(root+'references/'+ref.file+'.png');
    const {width,height}=await source.metadata();
    const parts=[];
    for(const axis of ['x','y']){
      const bands=segments(ref,axis);
      let cursor=0;
      for(const [pos,size,start,span] of bands){
        assert.ok(size>0&&pos>=0&&pos+size<=(axis==='x'?width:height));
        assert.equal(Math.round(start*840),cursor);
        cursor=Math.round((start+span)*840);
      }
      assert.equal(cursor,840);
      parts.push(bands);
    }
    const raw=await source.removeAlpha().raw().toBuffer();
    const cover=await sharp(root+id+'.webp').resize(420,420).raw().toBuffer();
    const [xs,ys]=parts.map(bands=>bands.flatMap(([pos,size,start,span])=>{
      const n=Math.round((start+span)*420)-Math.round(start*420);
      return Array.from({length:n},(_,i)=>Math.floor(pos+(i+.5)*size/n));
    }));
    for(const horizontal of [true,false]){
      const channels=ref.phase===undefined?1:3;
      const a=new Float64Array(420*channels),b=new Float64Array(420*channels);
      for(let y=0;y<420;y++)for(let x=0;x<420;x++){
        const i=horizontal?x:y;
        for(let k=0;k<channels;k++){
          a[k*420+i]+=raw[(ys[y]*width+xs[x])*3+k];
          b[k*420+i]+=cover[(y*420+x)*3+k];
        }
      }
      const center=v=>{
        for(let k=0;k<channels;k++){
          const plane=v.subarray(k*420,(k+1)*420);
          const mean=plane.reduce((x,y)=>x+y)/plane.length;
          for(let i=0;i<plane.length;i++)plane[i]-=mean;
        }
        return v;
      };
      const dot=(v,w)=>v.reduce((s,n,i)=>s+n*w[i],0);
      const u=center(a),v=center(b);
      const score=dot(u,v)/Math.sqrt(dot(u,u)*dot(v,v));
      assert.ok(score>.88,'色带相关系数 '+score);
    }
  });
}
