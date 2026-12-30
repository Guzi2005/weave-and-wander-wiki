import test from 'node:test';
import assert from 'node:assert/strict';
import {readerUser,setGuestView,hasPermission} from '../public/library/account-permissions.js';
import {lineIcon} from '../public/library/line-icons.js';

test('访客视图只隐藏当前管理员的阅读权限，切回时沿用原授权',t=>{
  const data=new Map();
  const original=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'sessionStorage',original);
    else delete globalThis.sessionStorage;
  });
  Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{
    getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)
  }});
  const admin=Object.freeze({id:17,role:'admin',permissions:['reviews']});
  const member={id:17,role:'member'};
  assert.equal(readerUser(admin),admin);
  assert.equal(setGuestView(admin,true),true);
  assert.equal(readerUser({...admin}),null);
  assert.equal(hasPermission(readerUser(admin),'reviews'),false);
  assert.equal(hasPermission(admin,'reviews'),true);
  for(const user of [null,undefined,member,{...admin,id:18}])assert.equal(readerUser(user),user);
  assert.equal(setGuestView(member,false),false);
  assert.equal(readerUser(admin),null);
  assert.equal(setGuestView(admin,false),true);
  assert.equal(hasPermission(readerUser(admin),'reviews'),true);
  assert.equal(hasPermission(readerUser(admin),'content'),false);
  assert.equal(data.size,0);
  for(const icon of ['eye','pencil','search'])assert.ok(lineIcon(icon).includes('data-symbol="'+icon+'"'));
});
