import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {galleryRequest,gallerySchema} from '../cloud/gallery.mjs';
import {createShelf} from '../public/experience/shelf-store.js';

test('工坊公开版本、授权、双向署名、撤回及举报下架',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec("CREATE TABLE users(id TEXT PRIMARY KEY);CREATE TABLE account_profiles(uid TEXT,username TEXT);INSERT INTO users VALUES('a'),('b');INSERT INTO account_profiles VALUES('a','作者甲'),('b','作者乙');"+gallerySchema);
  const call=(uid,q={},body)=>galleryRequest(uid?{id:uid}:null,uid==='admin',body?'POST':'GET',new URLSearchParams(q),body&&{uid,...body},
    (sql,args)=>db.prepare(sql).all(...args),ops=>ops.map(([sql,args])=>db.prepare(sql).run(...args)));
  const publish={action:'publish',draft:'a1',title:'甲的色卡',base:0,kind:'palette',payload:{schema:'ww-color-set',colors:['#123456']},
    category:'recipe',access:'view',site:true,preview:'data:image/webp;base64,UklGRkE='};
  const [status,{id}]=await call('a',{},publish);
  assert.equal(status,200);
  const post=(action,extra={})=>call('b',{},{action,id,...extra});
  const detail=async id=>(await call('',{id}))[1];
  assert.equal((await detail(id)).row.payload,undefined);
  assert.equal((await post('use'))[0],403);
  assert.equal((await post('adapt'))[0],403);
  assert.equal((await post('star'))[0],200);
  assert.equal((await call('b',{tab:'stars'}))[1].rows.length,1);
  assert.equal((await call('a',{},publish))[0],409);
  await call('a',{},{action:'policy',id,access:'use',site:false});
  const [,material]=await post('use');
  assert.equal((await post('adapt'))[0],403);
  assert.equal(material.source.version,1);
  const derived={...publish,draft:'b1',title:'乙的织带',category:'work',kind:'drawing',payload:{schema:'ww-ribbon',colors:[material.payload.colors]},access:'adapt',sources:[material.source]};
  const [,b]=await call('b',{},derived);
  assert.equal((await detail(b.id)).sources[0].author,'作者甲');
  assert.equal((await detail(id)).uses[0].id,b.id);
  await call('a',{},{...publish,access:'use',base:1,payload:{...publish.payload,colors:['#abcdef']}});
  assert.equal((await detail(b.id)).sources[0].version,1);
  assert.equal((await call('a',{},{action:'adapt',id:b.id}))[1].payload.colors[0][0],'#123456');
  assert.equal((await post('withdraw'))[0],403);
  await call('a',{},{action:'withdraw',id});
  assert.equal((await post('use'))[0],404);
  assert.equal((await call('b',{},{...derived,draft:'new'}))[0],403);
  assert.equal((await call('a',{},{action:'use',id:b.id}))[1].payload.schema,'ww-drawing-file');
  assert.equal((await call('b',{}, {...derived,base:1}))[0],200);
  assert.equal((await detail(b.id)).sources[0].author,'作者甲');
  await call('a',{},{action:'flag',id:b.id,reason:'请复核'});
  assert.equal((await call('b',{tab:'reports'}))[0],403);
  assert.equal((await call('admin',{tab:'reports'}))[1].rows.length,1);
  assert.equal((await call('a',{},{action:'block',id:b.id}))[0],403);
  await call('admin',{},{action:'block',id:b.id});
  assert.equal((await call('',{id:b.id}))[0],404);
  assert.equal((await call('b',{},{...derived,base:1}))[0],403);
});
test('抽屉引用素材不可覆盖，另存和续编保留署名',()=>{
  let data=null;
  const shelf=createShelf({getItem:()=>data,setItem:(key,v)=>{data=v}});
  const material={relation:'use',id:'uuid',version:1};
  const row=shelf.put({kind:'palette',payload:{},name:'卡',material});
  assert.equal(shelf.begin(row.id),false);
  assert.throws(()=>shelf.put(row));
  shelf.use(row);
  const drawing=shelf.put({kind:'drawing',payload:{},name:'织带'});
  shelf.begin(drawing.id);
  assert.deepEqual(shelf.put({kind:'drawing',payload:{},name:'另存'}).sources,[material]);
});

test('邮票精选只公开署名与单元图，锁定版本并在撤权、撤回或下架后退出',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec("CREATE TABLE users(id TEXT PRIMARY KEY);CREATE TABLE account_profiles(uid TEXT,username TEXT);INSERT INTO users VALUES('a'),('b');INSERT INTO account_profiles VALUES('a','作者甲'),('b','作者乙');"+gallerySchema);
  const call=(uid,q={},body)=>galleryRequest(uid?{id:uid}:null,uid==='admin',body?'POST':'GET',new URLSearchParams(q),body&&{uid,...body},
    (sql,args)=>db.prepare(sql).all(...args),ops=>ops.map(([sql,args])=>db.prepare(sql).run(...args)));

  const tile='data:image/webp;base64,UklGRkE=';
  const publish={action:'publish',draft:'t',title:'春',base:0,kind:'drawing',category:'work',access:'view',site:false,
    preview:'data:image/webp;base64,UklGRkI=',payload:{schema:'ww-tape',preview:tile,secret:'配方'}};
  const [, {id}]=await call('a',{},publish);
  const act=(action,extra={},user='admin')=>call(user,{},{action,id,version:1,...extra});
  const pick=async()=>(await call('',{tab:'stamp-tape'}))[1].tape;
  const allow=site=>act('policy',{access:'view',site},'a');
  assert.equal((await act('feature'))[0],403);
  assert.equal((await call('a',{tab:'tapes'}))[0],403);
  await allow(true);
  assert.equal((await act('feature',{},'a'))[0],403);
  assert.equal((await act('feature'))[0],200);
  assert.deepEqual({...await pick()},{id,title:'春',author:'作者甲',version:1,tile});
  await call('a',{},{...publish,title:'秋',base:1,site:true});
  assert.equal((await pick()).title,'春');
  assert.equal((await call('admin',{tab:'tapes'}))[1].rows[0].featured,1);
  assert.equal((await act('feature'))[0],403);
  const feature=()=>act('feature',{version:2});
  await feature();
  assert.equal((await pick()).title,'秋');
  await act('unfeature',{pinned:2});
  assert.equal(await pick(),null);
  await feature();await allow(false);await allow(true);
  assert.equal(await pick(),null);
  await feature();await act('withdraw',{},'a');
  assert.equal(await pick(),null);
  await call('a',{},{...publish,base:2,site:true});
  assert.equal(await pick(),null);
  await act('feature',{version:3});await act('block');
  assert.equal(await pick(),null);
});
