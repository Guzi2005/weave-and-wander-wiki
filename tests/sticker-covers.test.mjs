import test from 'node:test';
import assert from 'node:assert/strict';
import {allPlates,byId} from '../public/library/stickers/plates.js';
import {currentPage,checkedPage} from '../public/library/stickers/model.js';
import {writePlate} from '../public/library/stickers/editor.js';
import {fitText,coveredScan} from '../public/library/stickers/covers.js';
import {validSection} from '../cloud/accounts.mjs';

const matsue=allPlates.find(p=>p.id==='lands-matsue');
test('松江篇默认遮盖旗面，保留姓名条与原始贴片，旧版校订沿用默认遮盖',()=>{
  const [x,y,w,h]=matsue.covers[0].box;
  assert.ok(x<=550&&y<=265&&x+w>=930&&y+h>=502);
  assert.ok(y+h<=byId(matsue,'matsue').note[1]);
  assert.match(matsue.contentWarning,/旭日旗/);
  const {covers,...legacy}=matsue;
  assert.deepEqual(checkedPage(matsue,legacy).covers,covers);
  assert.equal(byId(matsue,'flag').kind,'prop');
  assert.equal(coveredScan(legacy,123),123);
});

test('遮盖单独保存，空白、换行、多贴纸和显式清空都能往返，不上传扫描件',async()=>{
  const page=structuredClone(matsue);
  for(const covers of [[{box:[80,50,120,82],text:''},{box:[530,247,435,260],text:'图版\n<说明>'}],[]]){
    let row;
    page.covers=covers;
    await writePlate(async(url,init)=>{
      assert.equal(url,'/api/admin/section-edits');
      const body=JSON.parse(init.body);assert.ok(validSection(body));
      row={...body,changes:JSON.stringify(body.changes),revision:2};return row;
    },checkedPage(matsue,page));
    const restored=currentPage(matsue,[row]);
    assert.deepEqual(restored.covers,covers);
    assert.equal(restored.src,matsue.src);
    assert.equal(byId(restored,'matsue').caption,byId(matsue,'matsue').caption);
  }
  assert.equal(matsue.covers.length,1);
});

test('遮盖范围和文字校验',()=>{
  for(const box of [[0,0,0,20],[1520,0,30,20],[-1,2,40,40],[2,2,5,Infinity],[0,2040,30,20]]){
    assert.throws(()=>checkedPage(matsue,{...matsue,covers:[{box,text:''}]}),/遮盖/);
  }
  for(const text of [null,'字'.repeat(121)]){
    assert.throws(()=>checkedPage(matsue,{...matsue,covers:[{box:[0,0,30,20],text}]}),/遮盖/);
  }
});

test('遮盖文字适配宽高，保留手动换行',()=>{
  const ctx={measureText:s=>({width:Array.from(s).length*100})};
  const text='原图说明\n请留意';
  const large=fitText(ctx,text,400,200);
  assert.deepEqual(large.lines,['原图说明','请留意']);
  const small=fitText(ctx,text,40,70);
  assert.ok(small.size<large.size&&small.size>0);
  assert.equal(small.lines.join(''),'原图说明请留意');
  assert.ok(small.lines.length*small.size*1.3<=70);
  assert.ok(small.lines.every(line=>line.length*small.size<=40));
});
