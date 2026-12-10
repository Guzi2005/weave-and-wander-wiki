import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {handleAccounts} from '../cloud/accounts.mjs';
import {STUDIO_PRESETS,instantiate} from '../public/experience/beads/materials.js';
import {parseBead,parseStrand,minimumLength,SHAPES,strandDrawing} from '../public/experience/beads/model.js';
import {catalogue,baseForm,applyShape} from '../public/experience/beads/library.js';
import {renderPixels} from '../public/experience/beads/render.js';

const sample=STUDIO_PRESETS[0].bead,pixels=(b,yaw=.42)=>renderPixels(b,yaw,.28,'studio',80,32);
test('独立珠形种子、锁定复刻和节点在图纸往返后保持稳定',()=>{
  const pearl=STUDIO_PRESETS.find(r=>r.bead.shape==='baroque').bead;
  const first=instantiate(pearl),second=instantiate(pearl);
  assert.notEqual(first.seed,second.seed);
  assert.notDeepEqual(pixels(first),pixels(second));
  assert.deepEqual(instantiate({...first,locked:true}),{...first,locked:true});
  const design={schema:'ww-bead-strand',version:1,length:32,beads:[first,second,...STUDIO_PRESETS.map(p=>p.bead)]};
  const loaded=parseStrand(JSON.parse(JSON.stringify(design)));
  assert.deepEqual(loaded,design);
  assert.deepEqual(pixels(loaded.beads[0]),pixels(first));
  assert.notEqual(strandDrawing({...design,beads:[first]}),strandDrawing({...design,beads:[second]}));
  const changed=structuredClone(sample);
  changed.finish.layers.reverse();
  assert.notDeepEqual(pixels(sample),pixels(changed));
  changed.finish.layers[0].enabled=false;
  assert.notDeepEqual(pixels(sample),pixels(changed));
  assert.notDeepEqual(pixels(sample),pixels(sample,1.2));
  for(const shape of Object.keys(SHAPES)){
    const data=pixels({...sample,shape});
    assert.ok(data.filter((_,i)=>i%4===3&&data[i]>0).length>150,shape);
  }
});
test('珠型自带尺寸快照，退架不改变排珠宽度，恶意节点不能进入图纸',()=>{
  const item={kind:'shape',shape:'round',name:'长珠',id:'custom',form:{...baseForm('custom'),length:1.5}};
  const b=applyShape(sample,item);
  assert.equal(minimumLength(Array(10).fill(b)),15);
  assert.equal(catalogue({site:{items:[{id:'base-round',deleted:true}]}}).shapes.some(r=>r.shape==='round'),false);
  assert.deepEqual(parseBead(b),b);
  for(const change of [{type:'script'},{amount:2},{scale:0},{color:'url(x)'}]){
    const bad=structuredClone(b);Object.assign(bad.finish.layers[0],change);
    assert.throws(()=>parseBead(bad));
  }
  assert.throws(()=>parseBead({...b,form:{...b.form,length:80}}));
  assert.throws(()=>parseBead({...b,seed:-1}));
  assert.throws(()=>parseBead({...b,finish:{...b.finish,layers:Array(6).fill(b.finish.layers[0])}}));
});

test('珠库按会话隔离，直接授予的管理员能发布、修改及下架，拒绝跨源和旧版本写入',async t=>{
  const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());
  sql.exec(readFileSync(new URL('../cloud/accounts.sql',import.meta.url),'utf8'));
  const db={prepare(query){
    const stmt=sql.prepare(query);
    const wrap=args=>({bind:(...values)=>wrap(values),first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})});
    return wrap([]);
  }};
  const base='https://wiki.example';
  const tokens=['a','b','c','d'].map(c=>c.repeat(64));
  tokens.forEach((token,i)=>{
    sql.prepare('INSERT INTO users VALUES (?,?,?,?,?)').run('u'+i,'u'+i+'@test.example','s','h',i<2?'reader':'admin');
    sql.prepare('INSERT INTO sessions VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),'u'+i,Date.now()+60000);
  });
  sql.prepare('INSERT INTO admin_grants VALUES (?,?)').run('u2',JSON.stringify(['users','content','invites','reviews']));
  async function call(index,body,method=body?'PUT':'GET',origin=base){
    const res=await handleAccounts(new Request(base+'/api/bead-library',{method,headers:{origin,'Content-Type':'application/json',cookie:'ww_session='+(tokens[index]||'')},body:body&&JSON.stringify(body)}),db);
    return {status:res.status,...await res.json()};
  }
  const row={scope:'mine',id:randomUUID(),revision:0,item:{name:'私人试样',kind:'preset',bead:sample}};
  assert.equal((await call(-1,row)).status,401);
  assert.equal((await call(0,row,'PUT','https://other.example')).status,403);
  assert.equal((await call(0,row)).status,200);
  assert.equal((await call(0,row)).status,409);
  assert.equal((await call(0)).mine.items[0].name,'私人试样');
  assert.deepEqual((await call(1)).mine.items,[]);
  assert.equal((await call(-1)).mine,null);
  const pub={...row,scope:'site'};
  for(const i of [0,2]){
    assert.equal((await call(i)).canPublish,false);
    assert.equal((await call(i,pub)).status,403);
  }
  assert.equal((await call(3)).canPublish,true);
  assert.equal((await call(3,pub)).status,200);
  assert.equal((await call(-1)).site.items[0].name,'私人试样');
  const shape={scope:'site',revision:1,id:'base-round',item:{kind:'shape',name:'改圆珠',shape:'round',form:baseForm('base-round')}};
  assert.equal((await call(1,{...shape,scope:'mine',revision:0})).status,403);
  assert.equal((await call(3,shape)).revision,2);
  assert.equal((await call(3,{...shape,revision:2},'DELETE')).revision,3);
  assert.equal((await call(0)).site.items.at(-1).deleted,true);
  assert.equal((await call(3,{...pub,revision:3},'DELETE')).revision,4);
  assert.equal((await call(0,{...row,revision:1},'DELETE')).items.length,0);
});
