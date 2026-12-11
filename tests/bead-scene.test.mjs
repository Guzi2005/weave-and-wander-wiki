import test from 'node:test';
import assert from 'node:assert/strict';
import {cordGeometry,cordRaster} from '../public/experience/beads/cord-volume.js';
import {cordMaterials} from '../public/experience/beads/cord.js';
import {beadSupport} from '../public/experience/beads/render.js';
import {makePreset,strandLayout} from '../public/experience/beads/model.js';
import {renderScene,renderThumbnail} from '../public/experience/beads/scene.js';
import {galleryStrand,presetWall} from '../public/experience/beads/gallery.js';

test('银链相邻两环的截面互相垂直，绞股沿绳轴旋转',()=>{
  const point=(x,y,z)=>({x,y,z}),rings=[],plies=[];
  cordGeometry('silver',100,4,point,(a,b)=>rings.push([a,b]));
  const first=rings[4][0],second=rings[22][0];
  assert.ok(Math.abs(first.y*second.y+first.z*second.z)<1e-8);
  assert.ok(first.y*second.y<0&&first.z*second.z>0);
  for(const material of ['waxed','silk']){
    plies.length=0;
    cordGeometry(material,100,4,point,(a,b,r)=>plies.push({a,b,r}));
    assert.equal(plies.filter(s=>s.a.x===0).length,material==='silk'?5:3);
    assert.ok(plies.every(({a,r})=>Math.abs(Math.hypot(a.y,a.z)+r-2)<1e-7));
    assert.ok(plies.some(({a})=>a.z>.5)&&plies.some(({a})=>a.z<-.5));
  }
});

test('交叉穿绳按曲面深度遮挡，和提交顺序无关',()=>{
  const a=[{x:1,y:8.5,z:0},{x:15,y:8.5,z:0},2];
  const b=[{x:8.5,y:1,z:4},{x:8.5,y:15,z:4},1];
  const forward=cordRaster(16,16,'silver'),reverse=cordRaster(16,16,'silver');
  forward.segment(...a);forward.segment(...b);
  reverse.segment(...b);reverse.segment(...a);
  assert.deepEqual(forward.rgba,reverse.rgba);
  assert.equal(forward.depth[8*16+8],5);
  assert.ok(forward.depth[8*16+4]>forward.depth[9*16+4]);
});

test('穿绳微距图能够区分五种材质，空白款式和成串款式都能渲染',()=>{
  const colours=new Set();
  for(const material of Object.keys(cordMaterials)){
    const rgba=renderThumbnail({material,width:120,height:80});
    assert.equal(rgba.length,120*80*4);
    assert.equal(rgba[3],0);
    assert.equal(rgba.at(-1),0);
    const ink=rgba.filter((v,i)=>i%4===3&&v>180);
    assert.ok(ink.length>500&&ink.length<120*80*.6);
    colours.add(rgba.reduce((sum,v,i)=>sum+v*(1+i%4),0));
  }
  assert.equal(colours.size,5);
  for(const preset of ['empty','0','7']){
    const image=renderThumbnail({preset,width:168,height:104});
    assert.ok(image.some((v,i)=>i%4===3&&v>100));
  }
});

test('款式墙统一毫米比例，允许圈内混排且不遮挡其他珠串',()=>{
  const {width,height,pieces}=presetWall(),taken=new Set();
  for(const {key,path,x,y,w,h,mask} of pieces){
    const length=path.reduce((n,p,i)=>{
      const q=path[(i+1)%path.length];
      return n+Math.hypot(p.x-q.x,p.y-q.y);
    },0);
    assert.ok(Math.abs(length/(10*galleryStrand(key).length)-1)<.002);
    assert.ok(x>=1.5*w&&x+1.5*w<=width&&y>=1.5*h&&y+1.5*h<=height);
    for(let i=0;i<mask.length;i++)if(mask[i]){
      const cell=(y/3-h/2+Math.floor(i/w))*width/3+x/3-w/2+i%w;
      assert.ok(!taken.has(cell));
      taken.add(cell);
    }
  }
  const outer=pieces.find(p=>p.key==='3');
  assert.ok(pieces.some(p=>p!==outer&&Math.hypot(p.x-outer.x,p.y-outer.y)<outer.w));
});

test('亚像素线径沿倾斜路径保留连续覆盖，线宽不强制放大到一个像素',()=>{
  const line=cordRaster(80,48,'crystal');
  line.segment({x:0,y:2,z:0},{x:80,y:42,z:0},.15);
  for(let x=0;x<80;x++){
    let peak=0;
    for(let y=0;y<48;y++)peak=Math.max(peak,line.rgba[4*(y*80+x)+3]);
    assert.ok(peak>0&&peak<100);
  }
});

test('扁珠滚转后用实际支撑高度落在槽底和桌面，孔轴跟着升降',()=>{
  const bead={shape:'round',material:'glass',size:10,color:'#85a56c',form:{depth:.5}};
  const upright={...bead,angle:90};
  assert.equal(beadSupport(bead),.5);
  assert.equal(beadSupport(upright),1);
  const strand={length:18,beads:[bead,upright]};
  const {positions,pixelsPerMm}=strandLayout(strand,{pitch:.6,track:{scale:.8,dy:0}});
  assert.equal(positions[0].height,pixelsPerMm*5*.8*.5);
  assert.equal(positions[1].height,positions[0].height*2);
  const bare=strandLayout(strand,{pitch:.6}).positions;
  assert.ok(bare[0].height<0&&bare[1].height===0);
});

test('同一深度场裁切托盘、珠体和绳线，完全透明的绳线不投影',()=>{
  const strand=makePreset(0);
  const frame={width:192,height:192,unit:.5,cx:96,cy:96,pitch:.4,view:{},mode:'bracelet',
    layers:[{strand,scale:1,dx:0,dy:0}],stock:[],environment:'studio'};
  const board={W:2,H:1,halfW:192,halfH:192,depth:new Float32Array([500,-500])};
  const image=renderScene(frame,board);
  let ink=0;
  for(let i=0;i<192*192;i++){
    if(i%192<96)assert.equal(image[4*i+3],0);
    else if(image[4*i+3]>128)ink++;
  }
  assert.ok(ink>500);
  frame.layers[0].strand={length:18,beads:[],cord:{material:'silk',diameter:2,opacity:0}};
  assert.ok(!renderScene(frame).some(Boolean));
});
