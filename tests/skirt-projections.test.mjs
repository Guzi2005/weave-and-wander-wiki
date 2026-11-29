import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLayerMesh,defaultSkirt,skirtSegments} from '../public/experience/skirt-model.js';
import {buildProjection} from '../public/experience/skirt-projections.js';

const near=(a,b,eps=2e-5)=>assert.ok(Math.abs(a-b)<eps,`${a} is not near ${b}`);
test('layer projection buffers preserve mesh order and shared seam positions',()=>{
  const d=defaultSkirt();
  for(const mode of ['flat','fan']){
    let previous;
    for(let index=0;index<d.layers.length;index++){
      const projection=buildProjection(d,index,mode),mesh=buildLayerMesh(d,index);
      assert.equal(projection.length,mesh.positions.length);
      const row=(mesh.columns+1)*3;
      if(previous)assert.deepEqual(previous,projection.slice(0,row));
      previous=projection.slice(-row);
    }
  }
});
test('flat garment shows half circumference; its UV faces meet only at the side folds',()=>{
  const d=defaultSkirt(),columns=skirtSegments(d),p=buildProjection(d,0,'flat');
  near(p[columns*3/4*3]-p[columns/4*3],d.waist/200);
  near(p[0],0);near(p[1],d.length/100);assert.ok(p[2]<p[columns/2*3+2]);
  near(p[columns/4*3+2],0);near(p[0],p[columns*3]);
});
test('sector arc lengths match physical waist and hem, including inverted cones and cylindrical skirts',()=>{
  for(const [waist,hem,length] of [[68,300,92],[110,100,40],[100,100,88],[100,100.00001,88],[50,360,40]]){
    const d={...defaultSkirt(),waist,hem,length},columns=skirtSegments(d),row=(columns+1)*3;
    const first=buildProjection(d,0,'fan'),last=buildProjection(d,d.layers.length-1,'fan');
    for(const [ring,width] of [[first.subarray(0,row),waist],[last.subarray(-row),hem]]){
      assert.ok(ring.every(Number.isFinite));let arc=0;
      for(let i=3;i<ring.length;i+=3)arc+=Math.hypot(ring[i]-ring[i-3],ring[i+1]-ring[i-2]);
      near(arc,width/100);assert.ok(ring[0]<ring[ring.length-3]);
    }
    near(first[columns/2*3+1]-last[last.length-row+columns/2*3+1],Math.hypot(length,(hem-waist)/(2*Math.PI))/100);
  }
});

test('fan retains each layer’s pleats; the flat drawing has no embossed folds',()=>{
  const d=defaultSkirt(),n=skirtSegments(d),row=n+1;
  for(const mode of ['flat','fan']){
    d.layers.forEach((layer,index)=>{
      const p=buildProjection(d,index,mode),mid=14*row;
      // Inside the front quarter the flat depth envelope is positive and
      // slowly varying; divide it out to count the material's periodic folds.
      const h=i=>p[3*(mid+i)+2]/(mode==='flat'?Math.cos(2*Math.PI*(i/n-.5)):1);
      const start=Math.ceil(n*.375),end=Math.floor(n*.625);
      const heights=Array.from({length:end-start+1},(_,j)=>h(start+j));
      const valleys=heights.filter((h,i)=>h<heights[i-1]&&h<heights[i+1]).length;
      if(layer.pleats && mode==='fan'){
        assert.equal(valleys,layer.pleats/4);
        assert.ok(Math.max(...heights)-Math.min(...heights)>.002);
      }else assert.ok(Math.max(...heights)-Math.min(...heights)<1e-8);
    });
  }
});
test('fan wings fold into the same side, with shared UV centre and separated flat faces',()=>{
  const d=defaultSkirt(),n=skirtSegments(d);
  for(let layer=0;layer<d.layers.length;layer++){
    const fan=buildProjection(d,layer,'fan'),flat=buildProjection(d,layer,'flat');
    for(let i=1;i<n;i++){
      const k=((n+1)*14+i)*3;
      assert.equal(Math.sign(fan[k]),Math.sign(flat[k]));
      if(i>n*.25&&i<n*.75)assert.ok(flat[k+2]>0);
      if(i<n*.25||i>n*.75)assert.ok(flat[k+2]<0);
    }
  }
});
