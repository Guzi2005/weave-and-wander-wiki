import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sharp from 'sharp';
import {addLemCostume} from '../lib/lem-costume.mjs';
import {addLimisSkirts} from '../lib/limis-skirt.mjs';
import {lemOrigin} from '../public/library/lem-origins.js';
import {lemProof} from '../public/library/lem-proof.js';
import {limisDetails} from '../public/library/limis.js';
import {buildRelations} from '../public/library/relations.js';
import {skirtViews} from '../public/library/lem-study.js';
import catalog from '../public/assets/catalog.json' with {type:'json'};

const file=p=>readFileSync(new URL('../public'+p,import.meta.url));
const db={records:[]};
addLemCostume(db);
addLemCostume(db);
test('1979 套装分件登记，分别保留原始著录、馆图、产地与配套关系',async()=>{
  assert.equal(db.records.length,2);
  const graph=buildRelations({data:structuredClone(db)});
  for(const [i,r] of db.records.entries()){
    const v=r.museumObject.limis;
    assert.equal(v.id,[815781371,815788033][i]);
    assert.equal(v.inventoryNo,'LEM PAD 1079/'+(i+1));
    assert.equal(v.primaryAccountingNo,'LEM P 717/'+(i+1));
    assert.equal(r.date_text,'1979');
    assert.equal(r.museumObject.designer,'Vitalija Lamauskaitė');
    assert.deepEqual(v,JSON.parse(file(r.museumObject.metadataPath)));
    assert.deepEqual(lemOrigin(r.id).tagIds,['world-440','lt-county-ku','lt-municipality-kaisiadorys','lt-geonames-595110']);
    assert.equal(r.media.length,2);
    for(const m of r.media){
      const {width,height}=await sharp(file(m.path)).metadata();
      assert.deepEqual([width,height],[m.width,m.height]);
    }
    assert.equal(limisDetails(r,String).match(/data-lem-detail=/g).length,4);
    const href='#/asset/'+r.id;
    for(const x of ['#/asset/'+db.records[1-i].id,'#/research/item/limis','#/research/item/lem-lithuania','#/region/world-440',lemOrigin(r.id).href]){
      assert.ok(graph.get(href).edges.some(e=>e.href===x));
      assert.ok(graph.get(x).edges.some(e=>e.href===href));
    }
    assert.ok(!graph.get(href).edges.some(e=>e.href.includes('limis-sijonai')));
  }
});

test('裙摆与围裙下缘沿网格量取，合穿保留独立毛线束、拼接腰头和两条带尾',()=>{
  for(const part of ['1','2','set','linen']){
    const data=file('/assets/models/'+(part==='linen'?'lem_ad_1062':'lem_pad_1079_'+part)+'.glb');
    assert.ok(data.length<20*1024*1024);
    const g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
    const buffer=28+data.readUInt32LE(12);
    const mesh=name=>g.meshes.find(m=>m.name.startsWith(name));
    const rowWidth=(name,n,fromEnd=0)=>{
      const a=g.accessors[mesh(name).primitives[0].attributes.POSITION];
      const start=buffer+g.bufferViews[a.bufferView].byteOffset+12*(a.count-(n+1)*(fromEnd+1));
      let length=0;
      for(let i=0;i<n;i++){
        length+=Math.hypot(...[0,4,8].map(k=>data.readFloatLE(start+12*i+k)-data.readFloatLE(start+12*i+k+12)));
      }
      return length;
    };
    if(part==='linen'){
      for(let i=1;i<=4;i++)for(const row of [0,52,64]){
        assert.ok(Math.abs(rowWidth('Panel '+i,150,row)-.76)<.0001);
      }
      continue;
    }
    if(part!=='2'){
      assert.ok(mesh('Belt 2'));
      for(const row of [0,23,38,66])assert.ok(Math.abs(rowWidth('Gathered skirt',660,row)-2.98)<.0001);
    }
    if(part!=='1'){
      assert.ok(Math.abs(rowWidth('Wool panel',334)-1.08)<.0001);
      const vectors=(name,type)=>{
        const a=g.accessors[mesh(name).primitives[0].attributes[type]];
        return new Float32Array(data.buffer,data.byteOffset+buffer+g.bufferViews[a.bufferView].byteOffset,a.count*3);
      };
      // Every tape runs from the eleven points of the sewn edge to the
      // hemmed tail. Consecutive rows must actually share triangle indices.
      const band=vectors('White waistband','POSITION');
      const tails=g.meshes.filter(m=>m.name.startsWith('Twisted tape'));
      assert.equal(tails.length,2);
      for(const [end,{name}] of tails.entries()){
        const pos=vectors(name,'POSITION'),rows=pos.length/33;
        assert.ok(Number.isInteger(rows));
        const ix=g.accessors[mesh(name).primitives[0].indices];
        const ids=new Uint16Array(data.buffer,data.byteOffset+buffer+g.bufferViews[ix.bufferView].byteOffset,ix.count);
        assert.equal(ix.componentType,5123);
        for(let i=0;i<=10;i++){
          const seam=(241*i+240*end)*3;
          assert.deepEqual(pos.subarray(i*3,i*3+3),band.subarray(seam,seam+3));
        }
        assert.equal(ids.length,60*(rows-1));
        for(let j=1;j<rows;j++){
          const index=11*(j-1),k=60*(j-1);
          assert.deepEqual([...ids.subarray(k,k+3)],[index,index+11,index+1]);
          for(let i=0;i<=10;i++){
            const x=(index+i)*3;
            assert.ok(Math.hypot(...[0,1,2].map(n=>pos[x+n]-pos[x+n+33]))<.009,name);
          }
        }
        assert.ok(pos[1]-pos.at(-2)>.30);
      }
      const flowers=g.meshes.filter(m=>m.name.startsWith('Fifty flowers'));
      assert.equal(flowers.length,5);
      // At the centre of the blue-white and pink-white flowers the
      // four dark islands each carry two separate light picks.
      for(const [row,col] of [[2,5],[3,4],[5,4]]){
        const colors=vectors('Fifty flowers · wool yarn · row '+row,'COLOR_0');
        const repeat=colors.length/10,step=5*3*3;
        const start=repeat*col+(repeat-4*5*step)/2;
        for(let cell=0;cell<4;cell++){
          const red=pick=>colors[start+(cell*5+pick)*step+21];
          assert.ok(red(0)>red(2)*1.6&&red(4)>red(2)*1.6,'paired white picks in row '+row);
        }
      }
    }
  }
});
test('检验页有原图、叠合、复刻及差异，三件各有双面渲染，毛裙另有黄灰交织近照',async()=>{
  const data={records:[]};addLimisSkirts(data);
  const rows=[...db.records,data.records.find(r=>r.id.endsWith('AD-1062'))];
  for(const r of rows){
    const html=lemProof(r);
    const wool=r.id.endsWith('1079-1');
    assert.equal(html.match(/data-proof-view=/g).length,wool?6:r.id.endsWith('1079-2')?8:5);
    if(wool){
      assert.ok(html.includes('黄灰交织'));
      const macro=await sharp(file(r.museumObject.metadataPath.replace('.json','-proof-3.webp'))).metadata();
      assert.deepEqual([macro.width,macro.height],[1200,840]);
    }
    assert.equal(html.match(/data-proof-mode=/g).length,4);
    assert.ok(html.includes('复刻层不透明度'));
    for(const i of [1,2]){
      const render=await sharp(file(r.museumObject.metadataPath.replace('.json','-proof-'+i+'.webp'))).metadata();
      assert.ok(render.height>=2800&&render.hasAlpha);
    }
    if(r.id.includes('PAD'))assert.ok(skirtViews(catalog.assets[r.id].model).outfit);
    else for(const label of ['线束形状','行列疏密','黑绒边宽度'])assert.ok(html.includes(label));
  }
  assert.equal(lemProof(data.records[0]),'');
});
