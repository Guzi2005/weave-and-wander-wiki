import test from 'node:test';
import assert from 'node:assert/strict';
import {freshUnit,parseUnit,divisions,snapLine,reflection,unitSvg} from '../public/experience/pattern/unit.js';
import {packRecipe,unpackRecipe,recipeEditor} from '../public/experience/recipe-node.js';

test('棋盘格从等距变为九区，保留格数、配色与外框',()=>{
  const u=freshUnit(false);
  assert.deepEqual(divisions(5,u.x,100),[0,20,40,60,80,100]);
  u.w=720;u.h=450;u.x=[.2,.8];u.y=[.3,.7];
  const x=divisions(u.nx,u.x,u.w);
  assert.equal(x[6],144);assert.equal(x[12],576);assert.equal(x[18],720);
  const svg=unitSvg(u);
  assert.ok(svg.includes('720 450')&&svg.includes(u.colors[0])&&svg.includes(u.colors[1]));
  assert.equal(svg.match(/M/g).length,162);
});
test('直线尺保留长度，轴反射和柳叶组合支持抽屉配方往返',()=>{
  const line=snapLine([0,0,9,10],15);
  assert.ok(Math.abs(line[2]-line[3])<1e-6);
  assert.ok(Math.abs(Math.hypot(...line)-Math.hypot(9,10))<1e-6);
  assert.equal(reflection([50,0,50,100]),'-1 0 0 1 100 0');
  const u=freshUnit();
  u.grid=false;u.axis=[50,0,50,100];
  u.marks=['line','leaf'].map(type=>({type,size:15,bend:10,color:'#1f2121',group:3,points:line}));
  assert.match(unitSvg(u),/matrix\(-1 0 0 1 100 0\)/);
  const item=unpackRecipe(packRecipe({name:'花枝',payload:u}));
  assert.equal(recipeEditor(item.payload),'pattern');assert.deepEqual(item.payload,u);
  assert.throws(()=>parseUnit({...u,colors:['red','red','red']}));
  assert.throws(()=>parseUnit({...u,x:[.5,.2]}));
  assert.throws(()=>parseUnit({...u,marks:[{...u.marks[0],points:['invalid',1,2,3]}]}));
});
