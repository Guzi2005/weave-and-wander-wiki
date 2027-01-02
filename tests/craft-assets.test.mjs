import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Quaternion} from '../public/vendor/three/build/three.module.js';
import {configureWheel,dyeFraction} from '../public/library/craft-motion.js';

function read(name){
  const data=typeof name==='string'?readFileSync(new URL('../public/assets/guide/props/'+name+'.glb',import.meta.url)):name;
  assert.equal(data.readUInt32LE(8),data.length);
  const end=data.readUInt32LE(12)+20,doc=JSON.parse(data.subarray(20,end).toString());
  assert.equal(end+8+doc.buffers[0].byteLength,data.length);
  const node=s=>doc.nodes.find(n=>n.name===s);
  const track=(clip,part,path='translation')=>{
    const a=doc.animations.find(a=>a.name===clip);
    const c=a.channels.find(c=>doc.nodes[c.target.node].name===part&&c.target.path===path);
    const {bufferView,count}=doc.accessors[a.samplers[c.sampler].output];
    const {byteOffset}=doc.bufferViews[bufferView],len=path==='rotation'?4:3;
    return Array.from({length:count},(_,i)=>Array.from({length:len},(_,j)=>
      data.readFloatLE(end+8+byteOffset+4*(i*len+j))));
  };
  return {doc,node,track,data};
}
const near=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);
const v=a=>new Vector3(...a);
test('EM 4969 一周内踏板铰点、连杆和曲柄闭合，纺翼、线轴及两条带绳各自运动',()=>{
  const {track,node}=read('lnm-em-4969');
  const rotations=n=>track('Spin',n,'rotation').map(q=>new Quaternion(...q).normalize());
  const rod=track('Spin','Pitman'),axis=rotations('Pitman'),crank=rotations('Crank');
  const pedal=rotations('Treadle'),wheel=rotations('Flywheel');
  for(let i=0;i<rod.length;i++){
    const toe=v([0,0,-.282]).applyQuaternion(pedal[i]).add(v(node('Treadle').translation));
    near(toe.distanceTo(v(rod[i])),0);
    const pin=v([0,-.037,-.145]).applyQuaternion(crank[i]).add(v(node('Crank').translation));
    near(v([0,.475,0]).applyQuaternion(axis[i]).add(toe).distanceTo(pin),0);
    near(wheel[i].angleTo(crank[i]),0);
  }
  for(const [part,turns] of [['Flywheel',1],['Flyer',8],['Bobbin',9]]){
    const list=rotations(part).map(q=>q.normalize());
    near(list.slice(1).reduce((s,q,i)=>s+q.angleTo(list[i]),0),Math.PI*2*turns);
    if(turns>1){
      const seam=part+'BandJoint';
      const route=track('Spin',seam).map(v);
      near(route.slice(1).reduce((s,p,i)=>s+p.distanceTo(route[i]),0),Math.PI*2*.286,.001);
      const full=track(part+'Band',seam).map(v);
      near(full[0].distanceTo(full.at(-1)),0);
    }
  }
});
test('纺车换件下载保留全部动作及原二进制数据，三个部件组可独立选择',async()=>{
  const {data,doc}=read('lnm-em-4969');
  const opts={Legs:'13488',Hub:'4969',Spokes:'13735'};
  const blob=configureWheel(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),opts);
  const copy=read(Buffer.from(await blob.arrayBuffer()));
  assert.deepEqual(copy.doc.animations,doc.animations);
  assert.ok(copy.data.subarray(-doc.buffers[0].byteLength).equals(data.subarray(-doc.buffers[0].byteLength)));
  for(const [key,id] of Object.entries(opts)){
    const visible=copy.doc.nodes.filter(n=>n.name.startsWith(key)&&n.scale[0]);
    assert.deepEqual(visible.map(n=>n.name),[key+id]);
  }
});
test('L.186 五片花综依次提起，勾梁对准选中格，两片地综反向运动',()=>{
  const {track}=read('laoguanshan-l186'),t=n=>track('Weave',n);
  const shafts=[1,2,3,4,5].map(i=>t('Pattern'+i)),hook=t('HookBeam'),slide=t('SlidingFrames');
  const a=t('GroundA'),b=t('GroundB'),shuttle=t('Shuttle');
  const picked=new Set();
  for(let i=0;i<hook.length;i++){
    const up=shafts.filter(s=>s[i][1]>0);
    assert.ok(up.length<=1);
    if(up.length){
      const [x,y]=up[0][i];picked.add(x);near(hook[i][0],x);near(slide[i][1]-y,.013);near(a[i][1],0);
    }
    near(a[i][1]+b[i][1],0);
    if(Math.abs(shuttle[i][2])<.375)assert.ok(Math.abs(a[i][1])>.08||up[0][i][1]>.1);
  }
  assert.equal(picked.size,5);
});
test('染缸各盖独立开合，陶瓮容积、挂布提降和火床盖可核验',()=>{
  near(dyeFraction(-.09,2),0);
  near(dyeFraction(-.546,0),0);
  assert.ok(dyeFraction(-.546,1)>.7);
  assert.ok(dyeFraction(-.546,1)<dyeFraction(-.546,2));
  for(const name of ['indigo-vat','indigo-yard']){
    const {node,track}=read(name),yard=name==='indigo-yard';
    for(let i=1;i<=(yard?4:1);i++){
      const lid=track('Uncover'+i,'Lid'+i);
      near(lid[0][1],yard ? .803:.814);
      near(lid.at(-1)[1],yard ? .790+.344*Math.sin(1.45):.412);
      if(yard){
        const jar=node('Jar'+i),[x,,z]=jar.translation;
        near(jar.extras.litres,180,.01);
        near(lid.at(-1)[0],Math.sign(x)*1.02);
        for(const [action,tool] of [['Dip','DipRod'],['Stir','Paddle']]){
          const path=track(action+(i===1?'':i),tool);
          assert.deepEqual(path[0],path.at(-1));
          const [tx,y,tz]=path[(path.length-1)/2];
          near(y,action==='Dip' ? .825:.854);
          near(Math.hypot(tx-x,tz-z),action==='Dip'?0:.125);
          for(const [px,py,pz] of path){
            if(py<1.333&&pz>-.8)assert.ok(Math.hypot(px-x,pz-z)<.13);
          }
        }
      }
    }
    const travel=track('Dip','DipRod');
    assert.deepEqual(travel[0],travel.at(-1));
    near(travel[(travel.length-1)/2][1],yard ? .825:.836);
    if(yard){
      near(track('Vent','FireCover').at(-1)[2],.418);
      for(const key of ['WindowBay','Hanks','FrontBank','CutFace','RammedEarth','Hearth','Basket','Pail']){
        assert.ok(Number.isInteger(node(key).mesh),key);
      }
    }
    else assert.ok(track('Stir','Paddle').length>80);
  }
});
