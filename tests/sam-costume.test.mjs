import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {picks,face,inverse} from '../public/library/sam-bands.js';
import {element,tapeColour,locate,dotFields,dotLines,dotPosition} from '../public/library/sam-tape.js';
// Frozen front projection for belt regression only. Never served by the Wiki.
const studyPath=file=>(file.startsWith('sam-')?'tests/fixtures/':'public/assets/research/limis/')+file;
import {addSamCostume} from '../lib/sam-costume.mjs';
import {limisDetails} from '../public/library/limis.js';
import {limisImages} from '../public/library/limis-images.js';
import {imageLibrary} from '../public/library/image-library.js';

test('同题照片逐张保存，正面限定，纺纱器物与现场照分列',()=>{
  const group=limisImages.find(r=>r.record.id===50000014592710);
  assert.deepEqual(group.members.map(r=>r.id),[50000014592710,50000014591730]);
  assert.ok(group.members.every(r=>r.title===group.record.title&&r.creationDateStr==='1902-07-27'));
  assert.deepEqual(limisImages.filter(r=>[150000030049408,150000029994450].includes(r.record.id))
    .map(r=>r.views.map(v=>v.obj.id)),[[150000030049431],[150000029994488]]);
  const photos=limisImages.filter(r=>r.show==='limis-spindles');
  const tools=photos.filter(r=>r.tool);
  assert.equal(photos.length-tools.length,3);
  assert.deepEqual(['纺杆','纺锤','插针'].map(k=>tools.filter(t=>t.type===k).length),[7,5,1]);
  assert.equal(tools.flatMap(r=>r.views).filter(v=>v.src.startsWith('/')).length,26);
  assert.equal(tools.flatMap(r=>r.views).length,29);
  const {html}=imageLibrary({records:[]},new URLSearchParams(tools[0].shelf.split('?')[1]));
  for(const row of photos)assert.equal(html.includes(row.href),row.tool);
});
test('ŠAM E–O 23 共用一个馆号，六个 GLB 均有对应网格与封面',async()=>{
  const db={records:[]};
  addSamCostume(db);addSamCostume(db);
  const [set,...parts]=db.records;
  assert.equal(parts.length,5);

  assert.ok(parts.every(p=>p.parent_id===set.id&&!p.museumObject&&p.status==='试作'));
  assert.equal(set.museumObject.accession,'ŠAM E–O 23/1-5');
  assert.doesNotMatch(limisDetails(set,String),/data-(sam|tape|dot)-study/);
  const {assets}=JSON.parse(readFileSync('public/assets/catalog.json'));
  for(const entry of db.records){
    const {model,cover}=assets[entry.id];
    assert.ok((await sharp('public'+cover).metadata()).hasAlpha);
    const bytes=readFileSync('public/assets/models/'+model+'.glb');
    const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
    const names=doc.nodes.map(n=>n.name);
    const groups=new Set(names.map(n=>n.split('_')[0].toLowerCase()));
    const part=model.split('_').at(-1);
    const expected=entry===set?['vest','apron','skirt','belt','necklace','shirt']:[part];
    assert.deepEqual(groups,new Set(expected));
    if(entry===set){
      const shirt=doc.nodes.filter(n=>n.name.startsWith('Shirt_'));
      assert.deepEqual(shirt.map(n=>n.name),['Shirt_Body','Shirt_ArmL','Shirt_ArmR']);
      assert.ok(shirt.every(n=>n.extras?.role==='try-on'));
    }
    if(groups.has('necklace')){
      assert.ok(!names.includes('Display_bust'));
      for(const ring of ['inner','outer']){
        const bead=kind=>doc.meshes[doc.nodes[names.indexOf('Necklace_'+ring+'_'+kind)].mesh].primitives[0];
        const clear=bead('gold'),wax=bead('wax');
        assert.equal(doc.accessors[clear.attributes.POSITION].count,doc.accessors[wax.attributes.POSITION].count);
        assert.ok(doc.materials[clear.material].extensions.KHR_materials_transmission.transmissionFactor>.6);
        assert.ok(!doc.materials[wax.material].extensions.KHR_materials_transmission);
        assert.ok(names.includes('Necklace_'+ring+'_cord'));
      }
    }
    if(groups.has('vest')){
      const index=names.indexOf('Vest_pleats');
      const primitive=doc.meshes[doc.nodes[index].mesh].primitives[0];
      const a=doc.accessors[primitive.attributes.POSITION];
      const data=20+bytes.readUInt32LE(12)+8+doc.bufferViews[a.bufferView].byteOffset;
      // At three heights the face advances right, doubles back and then
      // returns under the right edge, including across the centre front.
      for(let fold=0;fold<31;fold++)for(const row of [2,12,21]){
        const x=k=>bytes.readFloatLE(data+12*((fold*25+row)*15+k));
        assert.ok(x(6)>x(0)&&x(6)>x(10)&&x(14)>x(10));
        if(fold<30)assert.ok(Math.abs(x(14)-x(375))<1e-6);
      }
    }
    if(groups.has('belt')){
      for(const part of ['wrap_and_knot','short','long'])assert.ok(names.includes('Belt_'+part));
      for(const tag of ['short','long']){
        verifyFringe(bytes,doc,tag);
        const node=doc.nodes.find(n=>n.name==='Belt_'+tag+'_picks');
        const attr=doc.meshes[node.mesh].primitives[0].attributes.POSITION;
        const points=dotFields.filter(f=>f.long===(tag==='long')).flatMap(dotLines).flatMap(l=>l.points);
        assert.equal(doc.accessors[attr].count,points.length*7*9);
      }
    }
    for(const a of doc.accessors)if(a.min)assert.ok([...a.min,...a.max].every(Number.isFinite));
  }
});
// Inspect both exported GLBs. Each path is an ordered series of eight-vertex rings.
function verifyFringe(bytes,doc,tag){
  const bin=28+bytes.readUInt32LE(12);
  function attribute(kind,key){
    const node=doc.nodes.find(n=>n.name==='Belt_'+tag+'_'+kind);
    const prim=doc.meshes[node.mesh].primitives[0];
    const a=doc.accessors[prim.attributes[key]];
    const offset=bin+doc.bufferViews[a.bufferView].byteOffset+(a.byteOffset||0);
    return Array.from({length:a.count},(_,i)=>[0,4,8].map(k=>bytes.readFloatLE(offset+12*i+k)));
  }
  const colours=new Set();
  for(const [r,g,b] of attribute('fringe','COLOR_0')){
    assert.ok(r>g&&g>b);
    assert.ok(g/r<.05||g/r>.7);
    colours.add(g/r<.05?'红':'白');
  }
  assert.equal(colours.size,2);
  const points=attribute('cross','POSITION');
  const stride=8*93;
  assert.ok(points.length>=2*stride&&points.length%stride===0);
  for(let i=0;i<points.length;i+=stride){
    const line=points.slice(i,i+stride).filter((_,j)=>j%8===0);
    const left=line[0],right=line.at(-1);
    assert.ok(left[0]<right[0]);
    assert.ok(Math.max(...line.map(p=>p[1]))>Math.max(left[1],right[1])+.035);
    for(let j=1;j<line.length;j++){
      assert.ok(Math.hypot(...line[j].map((x,k)=>x-line[j-1][k]))<.006);
    }
  }
}

test('原图同坐标叠合，左右织带和前腰的 RGB 逐通道平均绝对差',async()=>{
  const [a,b]=await Promise.all(['limis-211140388.jpg','sam-eo-23-front.webp'].map(async f=>{
    const im=sharp(studyPath(f));
    const {width,height}=await im.metadata();
    assert.deepEqual([width,height],[781,2048]);
    return im.ensureAlpha().raw().toBuffer();
  }));
  for(const [x1,x2,y1,y2,limit] of [
    [297,320,965,1490,21],[415,447,958,1688,25],[205,580,778,879,40],
    [478,607,936,1032,26],[478,607,1148,1250,25],[478,607,1350,1454,24],
    [478,607,1550,1655,27],[178,274,1729,1828,28],
    [350,485,1700,1865,52],[253,340,1784,1940,46]
  ]){
    let d=0;
    for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++){
      const i=(781*y+x)*4;
      assert.ok(b[i+3]);
      for(let k=i;k<i+3;k++)d+=Math.abs(a[k]-b[k]);
    }
    assert.ok(d/((x2-x1)*(y2-y1)*3)<limit);
  }
});

test('围裙五层图案的半周期不等价，主纹与上下两边相位相反',()=>{
  assert.equal(face.length,20);
  for(const line of [face,inverse]){
    for(let k=1;k<line.length;k++)assert.notEqual(line.slice(k)+line.slice(0,k),line);
  }
  assert.deepEqual(picks.map(part=>part.map(row=>row===face?'A':'B').join('')),['AB','B','ABBA','B','BA']);
  assert.ok([...face].every((c,i)=>c!==inverse[i]));
});

test('希奥利艾织带分区按元素排布，长带循环，短带保留错位与折角',()=>{
  const repeat=Array.from({length:50},(_,r)=>Array.from({length:15},(_,i)=>element(true,i-7,r+26)).join('|'));
  for(let d=1;d<50;d++)assert.notDeepEqual([...repeat.slice(d),...repeat.slice(0,d)],repeat);
  for(let r=26;r<76;r++)for(let i=-7;i<=7;i++)assert.equal(element(true,i,r),element(true,i,r+50));
  assert.equal(element(true,0,39),'diamond');
  assert.equal(element(true,4,39),'diagonal');
  assert.equal(element(true,0,64),'');
  assert.equal(element(true,2,64),'hook');
  assert.equal(element(false,-4,53),'diamond');
  assert.equal(element(false,3,100),'angle');
  assert.equal(element(false,3,133),'angle');
  for(const x of [7.7,8.45,9.5,10.8,11.75]){
    assert.equal(tapeColour(false,x,28),tapeColour(false,-x,28));
    assert.notEqual(tapeColour(false,x,28),tapeColour(false,x,29));
    assert.equal(tapeColour(false,x,28),tapeColour(false,x,30));
  }
});

test('希奥利艾长短带的内外边纹分别比对原图',async()=>{
  const [a,b]=await Promise.all(['limis-211140388.jpg','sam-eo-23-front.webp'].map(f=>
    sharp(studyPath(f)).removeAlpha().raw().toBuffer()));
  for(const long of [false,true])for(const sign of [-1,1]){
    let sum=0,count=0;
    for(let row=10;row<=250;row+=.5)for(let x=7.6;x<11.8;x+=.5){
      const [u,v]=locate(long,row,x*sign);
      const offset=3*(781*Math.floor(v)+Math.floor(u));
      for(let i=offset;i<offset+3;i++){sum+=Math.abs(a[i]-b[i]);count++;}
    }
    assert.ok(sum/count<30,'边纹 RGB 平均绝对差 '+sum/count);
  }
});

test('两带斜列逐行换相，短带中段不补齐空格，长带末端截止于收尾',()=>{
  const lines=dotFields.map(dotLines);
  assert.equal(lines.flat().length,44);
  assert.deepEqual(lines[0].map(l=>l.offset),[-8,-4,4,8]);
  assert.deepEqual(lines[1].map(l=>l.offset),[-6,-2,4,8]);
  assert.deepEqual(lines[1].map(l=>l.points.length),[8,8,6,7]);
  for(const i of [2,3]){
    assert.deepEqual(lines[i].map(l=>[l.offset,l.points.length]),[[-6,8],[6,7]]);
    const start=dotFields[i].start;
    for(const [x,y] of [[1,20],[0,5],[0,9],[0,17],[0,21]])assert.equal(element(false,x,start+y),'');
  }
  for(const field of dotFields)for(const line of dotLines(field)){
    const {points}=line;
    for(const [i,{col,row}] of points.entries()){
      assert.equal(element(field.long,col,row),'diagonal');
      assert.equal(Math.abs((row+col)%2),1);
      assert.ok(row<=(field.long?296:258));
      if(i)assert.deepEqual([col-points[i-1].col,row-points[i-1].row],[1,1]);
    }
  }
});

test('正面重投影保留短带第 3、4 组红点，点间露出底色',async()=>{
  const imgs=await Promise.all(['limis-211140388.jpg','sam-eo-23-front.webp'].map(file=>
    sharp(studyPath(file)).removeAlpha().raw().toBuffer()));
  for(const field of dotFields.slice(2,4))for(const line of dotLines(field)){
    const scores=imgs.map(pixels=>{
      const redness=([x,y])=>{
        const i=3*(781*Math.floor(y)+Math.floor(x));
        return 1-pixels[i+1]/Math.max(1,pixels[i]);
      };
      let sum=0,contrast=0;
      for(const point of line.points){
        const [x,y]=dotPosition(false,point);
        const centre=redness(locate(false,y,x));
        sum+=centre;
        contrast+=centre-(redness(locate(false,y-1,x))+redness(locate(false,y+1,x)))/2;
      }
      return [sum/line.points.length,contrast/line.points.length];
    });
    assert.ok(scores[1][1]>.18);
    assert.ok(Math.abs(scores[0][0]-scores[1][0])<.16);
  }
});

test('胸台按实际长度开放，审核工具不在公开目录',async()=>{
  const {formChoices}=await import('../public/library/museum-fit.js');
  const {fitsBust,canDisplayStrands,fitsCollar}=await import('../public/experience/beads/bust-fit.js');
  const {makePreset,strandLayers}=await import('../public/experience/beads/model.js');
  const {makeWeave,museumIndex,syliankaIndex}=await import('../public/experience/beads/weave-model.js');
  const {beadLayout}=await import('../public/experience/beads/weave-layout.js');
  for(const key of [2,'clover','simuna-multicolor-1','simuna-multicolor-2','simuna-red-1','simuna-red-2','sam-eo-23','ainu-necklace','nmp-seeds',0]){
    const d=makePreset(key);
    const mode=d.mode,layers=strandLayers(d);
    assert.equal(canDisplayStrands({mode,layers}),!['ainu-necklace','nmp-seeds',0].includes(key));
    if(mode==='necklace'){
      layers.push({length:127,beads:[d.beads[0]]});
      assert.equal(canDisplayStrands({mode,layers}),false);
    }
  }
  for(const i of [museumIndex,syliankaIndex]){
    const d=makeWeave(i),g=beadLayout(d,true);
    assert.ok(fitsCollar(d,g));
    assert.ok(!fitsCollar({...d,cordLength:40},g));
  }
  const id='WW-LIMIS-SAM-EO-23-NECKLACE',model='sam_eo_23_necklace';
  assert.match(formChoices(model,id),/data-sam-bust hidden aria-pressed="false"/);
  assert.doesNotMatch(formChoices('sam_eo_23_set'),/data-sam-bust/);
  const bytes=readFileSync('public/assets/models/'+model+'.glb');
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  assert.ok(fitsBust(doc.nodes.find(n=>n.name==='Necklace_inner_gold').extras.strandLengthsMm));
  for(const bad of [[],null,[639,761],[300],[NaN]])assert.ok(!fitsBust(bad));
  for(const file of ['library/sam-study.js','library/sam-tape-study.js','library/sam-dot-study.js','assets/research/limis/sam-eo-23-front.webp'])
    assert.throws(()=>readFileSync('public/'+file),{code:'ENOENT'});
});
test('没有半裙骨骼时，胸台能反复切换并随条目卸载',async t=>{
  const {fitting}=await import('../public/library/museum-fit.js');
  const {GLTFLoader}=await import('../public/vendor/three/addons/loaders/GLTFLoader.js');
  const {Group}=await import('../public/vendor/three/build/three.module.js');
  const model=new Group(),stand={setAttribute(k,v){this[k]=v;}};
  model.userData.strandLengthsMm=[639,697];
  const ui={dataset:{},querySelectorAll:()=>[],querySelector:key=>key==='[data-sam-bust]'?stand:{}};
  const controller=new AbortController();
  t.mock.method(GLTFLoader.prototype,'loadAsync',async()=>({scene:new Group()}));
  const fit=fitting({querySelector:()=>ui},'sam_eo_23_necklace',model,()=>null,controller.signal);
  for(const kind of ['bust','source','bust']){
    await fit.change(kind);
    assert.equal(ui.dataset.body,kind);
    assert.equal(model.children.length,kind==='bust'?1:0);
  }
  fit.cancel();
  assert.equal(model.children.length,0);
  assert.equal(stand.onclick,null);
});

test('胸台按弧长放置不同长度的项链，同长叠戴分开落位',async()=>{
  const {GLTFLoader}=await import('../public/vendor/three/addons/loaders/GLTFLoader.js');
  const {supportSurface,drape}=await import('../public/experience/beads/bust-viewer.js');
  const data=readFileSync('public/assets/research/limis/sam-bust.glb');
  const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  const surface=supportSurface(scene);
  let last=Infinity;
  for(const mm of [350,400,420,503,571,636,697,760]){
    const curve=drape(surface,mm,.004);
    assert.ok(Math.abs(1000*curve.getLength()-mm)<1.5);
    const front=curve.getPointAt(0),nape=curve.getPointAt(.5);
    assert.ok(front.y<nape.y&&front.y<last&&front.z>0&&nape.z<0);
    last=front.y;
  }
  const a=drape(surface,400,.003),b=drape(surface,400,.003,13);
  assert.ok(a.getPointAt(0).distanceTo(b.getPointAt(0))>.006);
});
test('双圈项链的预设能往返编辑，两串独立，与模型逐珠同序同尺寸',async()=>{
  const {makePreset,parseStrand,strandLayers}=await import('../public/experience/beads/model.js');
  const {strands}=await import('../tools/sam-necklace.mjs');
  const {amberForm}=await import('../public/experience/beads/necklace-sam.js');
  const seeds=new Set();
  const design=parseStrand(JSON.parse(JSON.stringify(makePreset('sam-eo-23'))));
  assert.equal(design.mode,'necklace');
  const layers=strandLayers(design);
  assert.equal(layers.length,2);
  for(const [k,layer] of layers.entries()){
    assert.equal(layer.beads.length,strands[k].beads.length);
    assert.ok(Math.abs(layer.length*10-strands[k].length*.72)<1);
    for(const [i,b] of layer.beads.entries()){
      const source=strands[k].beads[i];
      assert.equal(b.material,'amber');
      assert.equal(b.finish.surface.transmit>.5,!source.flat);
      if(source.flat){
        assert.ok(!b.randomForm&&b.seed===undefined);
      }else{
        assert.deepEqual({randomForm:b.randomForm,seed:b.seed,variation:b.variation},amberForm(source.seed));
        assert.ok(!seeds.has(b.seed)&&b.variation>0);
        seeds.add(b.seed);
      }
      assert.ok(Math.abs(b.size-1.44*source.radius)<.002);
      assert.ok(Math.abs(b.size*b.form.length-1.44*source.half)<.002);
    }
  }
  layers[0].beads[0].finish.surface.transmit=0;
  assert.ok(makePreset('sam-eo-23').beads[0].finish.surface.transmit>.5);
});
test('两圈按穿线方向交替闭合，垂点和颈侧间距以正面照为准',async()=>{
  const {strands,axialProfile}=await import('../tools/sam-necklace.mjs');
  for(const [k,{beads}] of strands.entries()){
    assert.equal(beads.length%2,0);
    assert.ok(Math.abs(beads[0].centre.y-(k?364:328))<1);
    for(const [j,b] of beads.entries()){
      const next=beads[(j+1)%beads.length];
      assert.notEqual(b.flat,next.flat);
      const ratio=b.half/b.radius;
      if(b.flat){
        assert.ok(ratio>.81&&ratio<.89);
        assert.ok(axialProfile(.5,b)>.49*b.radius);
        assert.ok(axialProfile(.95,b)<axialProfile(1,b));
      }else assert.ok(ratio>.93&&ratio<1.05);
      const chord=next.centre.clone().sub(b.centre);
      assert.ok(Math.abs(chord.length()-b.half-next.half)<.7);
      assert.ok(chord.normalize().dot(b.tangent)>.93);
      assert.ok(strands[1-k].beads.every(n=>b.centre.distanceTo(n.centre)>11));
    }
  }
});
