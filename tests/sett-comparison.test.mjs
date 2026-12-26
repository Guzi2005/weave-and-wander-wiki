import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {references,segments} from '../public/library/sett-comparison.js';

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
        cursor+=Math.round(span*840);
      }
      assert.equal(cursor,840);
      parts.push(bands);
    }
    const raw=await source.removeAlpha().raw().toBuffer();
    const cover=await sharp(root+id+'.webp').resize(420,420).raw().toBuffer();
    const [xs,ys]=parts.map(bands=>bands.flatMap(([pos,size,,span])=>{
      const n=Math.round(span*420);
      return Array.from({length:n},(_,i)=>Math.floor(pos+(i+.5)*size/n));
    }));
    for(const horizontal of [true,false]){
      const a=new Float64Array(420),b=new Float64Array(420);
      for(let y=0;y<420;y++)for(let x=0;x<420;x++){
        const i=horizontal?x:y;
        a[i]+=raw[(ys[y]*width+xs[x])*3];
        b[i]+=cover[(y*420+x)*3];
      }
      const center=v=>{const mean=v.reduce((x,y)=>x+y)/v.length;return v.map(n=>n-mean)};
      const dot=(v,w)=>v.reduce((s,n,i)=>s+n*w[i],0);
      const u=center(a),v=center(b);
      const score=dot(u,v)/Math.sqrt(dot(u,u)*dot(v,v));
      assert.ok(score>.88,'色带相关系数 '+score);
    }
  });
}
