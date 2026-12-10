import test from 'node:test';
import assert from 'node:assert/strict';
import {cutNames,gemMesh,roundness} from '../public/experience/beads/cuts.js';
import {parseBead,parseLibraryItem} from '../public/experience/beads/recipe.js';
import {toGraph} from '../public/experience/beads/graph.js';
import {applyShape,catalogue} from '../public/experience/beads/library.js';
import {materialNodes,STUDIO_PRESETS} from '../public/experience/beads/materials.js';
import {strandLayout} from '../public/experience/beads/model.js';
import {renderPixels} from '../public/experience/beads/render.js';
import {zoomAt} from '../public/experience/beads/turntable.js';

const stone={shape:'round',size:10,color:'#389794',material:'ceramic'};
const pixels=(bead,camera={})=>renderPixels(bead,0,0,'studio',101,24,camera);
const alpha=data=>data.filter((_,i)=>i%4===3);
test('十二种宝石切型均为闭合实体，可改珠、转向、保存入库',()=>{
  const {shapes}=catalogue();
  assert.equal(Object.keys(cutNames).length,12);
  for(const shape of Object.keys(cutNames)){
    const {vertices,faces}=gemMesh(shape),edges=new Map();
    for(const f of faces)f.forEach((a,i)=>{
      const b=f[(i+1)%f.length],key=Math.min(a,b)+':'+Math.max(a,b);
      assert.notEqual(a,b);edges.set(key,(edges.get(key)??0)+1);
    });
    assert.ok([...edges.values()].every(n=>n===2),shape);
    assert.ok(vertices.some(p=>p[2]>3)&&vertices.some(p=>p[2]<-5));
    const bead=applyShape({...stone,roundness:1},shapes.find(r=>r.shape===shape));
    assert.equal(roundness(bead),0);
    assert.deepEqual(parseLibraryItem({kind:'preset',bead,name:cutNames[shape]}).bead,bead);
    assert.notDeepEqual(alpha(pixels(bead)),alpha(pixels(bead,{yaw:1.25})));
    assert.equal(roundness(applyShape(bead,shapes[0])),1);
  }
});
test('圆润度改变轮廓，满值圆珠在不同视向保持同一曲面，兼容旧切面开关',()=>{
  const render=roundness=>pixels({...stone,roundness});
  assert.deepEqual(render(0),pixels({...stone,faceted:true}));
  assert.deepEqual(render(1),pixels({...stone,faceted:false}));
  assert.notDeepEqual(alpha(render(0)),alpha(render(.48)));
  assert.notDeepEqual(alpha(render(1)),alpha(render(.48)));
  assert.deepEqual(render(1),pixels(stone,{yaw:1.4}));
  assert.equal(parseBead({...stone,roundness:.37}).roundness,.37);
  for(const roundness of [1.01,-.1,NaN,'1'])assert.throws(()=>parseBead({...stone,roundness}));
  for(const shape of ['cowrie','baroque'])assert.deepEqual(pixels({...stone,shape,roundness:0}),pixels({...stone,shape}));
});
test('透光增强区保留边缘反射，图纸、图层与连线的上限一致',()=>{
  const clear={...stone,material:'glass',transmit:1.5};
  const finish=materialNodes(clear),graph=toGraph(finish);
  const data=alpha(pixels(clear)),middle=50*101+50;
  assert.ok(data[middle]<32&&data[middle]<alpha(pixels({...clear,transmit:1}))[middle]);
  assert.ok(data[middle+37]>data[middle]*2);
  assert.deepEqual(parseBead(clear),clear);
  for(const f of [finish,graph]){
    assert.deepEqual(parseBead({...clear,finish:f}).finish,f);
    assert.deepEqual(alpha(pixels({...clear,finish:f})),data);
  }
  assert.throws(()=>parseBead({...clear,transmit:1.51}));
  graph.nodes.at(-1).values.transmit=1.51;
  assert.throws(()=>parseBead({...clear,finish:graph}));
  for(const id of ['rutile','bubble']){
    const {bead}=STUDIO_PRESETS.find(p=>p.id==='studio-'+id);
    const changed=structuredClone(bead);
    changed.finish.layers.at(-1).enabled=false;
    assert.notDeepEqual(pixels(bead),pixels(changed));
  }
});
test('倾斜时近珠变大，反转俯仰时远近互换，平视图保留相等的珠径',()=>{
  const layout=pitch=>strandLayout({beads:Array(12).fill(stone),length:13},{pitch}).positions;
  const a=layout(.7),b=layout(-.7),flat=layout(0);
  assert.ok(a[0].scale<a[6].scale&&b[0].scale>b[6].scale);
  assert.equal(a[0].scale,b[6].scale);
  assert.ok(flat.every(p=>p.scale===flat[0].scale));
});
test('缩放保持观察点，双指可以同时平移，缩到原倍率重新居中',()=>{
  const camera={zoom:1,panX:0,panY:0};
  zoomAt(camera,3,.2,-.1,.07,.04);
  assert.ok(Math.abs(camera.panX+3*.2-.27)<1e-6);
  assert.ok(Math.abs(camera.panY-3*.1+.06)<1e-6);
  zoomAt(camera,30);assert.equal(camera.zoom,12);
  zoomAt(camera,.2);assert.equal(camera.zoom,1);assert.equal(Math.abs(camera.panX)+Math.abs(camera.panY),0);
  const data=pixels(stone,{width:201,height:101,panX:.5});
  assert.equal(data.length,201*101*4);
  assert.ok(data[(50*201+150)*4+3]>0&&data[(50*201+100)*4+3]===0);
});
