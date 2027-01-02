import test from 'node:test';
import assert from 'node:assert/strict';
import {plates,byId,people,wearable} from '../public/library/stickers/plates.js';
import {layout,checkedPage} from '../public/library/stickers/model.js';
import {moveFit,recut,noteBox,reassign,history,brimPath,brushSegment,revertedPiece} from '../public/library/stickers/editor-model.js';
import {brim} from '../public/library/stickers/paint.js';
import {editorHTML} from '../public/library/stickers/editor-ui.js';
import {canvasView} from '../public/library/stickers/editor-view.js';

test('示意线按视窗和屏幕密度重画，最大缩放及平移后仍与取点坐标重合',t=>{
  const scan={width:800,height:600,style:{}},screen={devicePixelRatio:1};
  let calls,changeResolution,point;
  const ctx={
    resetTransform(){calls=[]},clearRect(...args){calls.push(args)},
    scale(...args){calls.push(args)},translate(...args){calls.push(args)}
  };
  const overlay={getContext:()=>ctx,setAttribute(){},remove(){}};
  const host={
    clientWidth:400,clientHeight:300,querySelector:()=>scan,append(node){assert.equal(node,overlay)},
    getBoundingClientRect:()=>({left:0,top:0}),dataset:{},focus(){},setPointerCapture(){}
  };
  const mocks={
    window:screen,document:{createElement:()=>overlay},ResizeObserver:class{observe(){}disconnect(){}},
    matchMedia:()=>({addEventListener(_,fn){changeResolution=fn},removeEventListener(){}})
  };
  for(const [key,value] of Object.entries(mocks)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
    globalThis[key]=value;
  }
  const view=canvasView(host,{margin:()=>0,change:()=>view.beginGuides(),hover:at=>{point=at}});
  view.reset();
  assert.deepEqual(calls,[[0,0,400,300],[1,1],[0,0],[.5,.5]]);
  view.zoom(16);
  host.onpointerdown({button:1,pointerId:1,clientX:200,clientY:150});
  host.onpointermove({pointerId:1,clientX:232,clientY:134});
  screen.devicePixelRatio=2;changeResolution();
  assert.deepEqual([overlay.width,overlay.height],[800,600]);
  assert.deepEqual(calls,[[0,0,800,600],[2,2],[-2968,-2266],[8,8]]);
  assert.deepEqual([scan.width,scan.height],[800,600]);
  host.removeAttribute=()=>{};
  host.onpointerup({pointerId:1,clientX:232,clientY:134});
  host.onpointermove({clientX:232,clientY:134});
  assert.deepEqual(point,[400,300]);
  view.destroy();
});

test('分片线可双向描画并自动延长至帽檐两侧，校订保留材质原图和贴片角度',()=>{
  const page=plates.find(p=>p.id==='japan'),edit=structuredClone(page);
  const line=[[400,730],[505,678],[650,720]],hat=byId(edit,'hat');
  assert.equal(brimPath(line),brimPath([...line].reverse()));
  assert.throws(()=>brimPath([line[0],line[2],line[1]]));
  assert.throws(()=>brimPath([line[0]]));
  hat.brim=brimPath(line);
  for(const id of ['cherry','hat','fan'])byId(edit,id).angle=-13;
  const saved=checkedPage(page,edit);
  for(const id of ['cherry','hat','fan'])assert.equal(byId(saved,id).angle,-13);
  assert.equal(brim(byId(saved,'hat')),hat.brim);
  assert.equal(byId(saved,'hat').path,byId(page,'hat').path);
  hat.brim=null;assert.equal(brim(byId(checkedPage(page,edit),'hat')),null);
  hat.angle=181;assert.throws(()=>checkedPage(page,edit));
});

test('分片画笔保留不相连的前片和全后片，原裁片不变',()=>{
  for(const action of ['brim-line','brim-front','brim-back'])assert.ok(editorHTML().includes(action));
  const page=plates.find(p=>p.id==='japan'),edit=structuredClone(page);
  for(const path of ['M420 710L425 717L445 716ZM510 700L515 720L525 723Z','M0 0Z']){
    byId(edit,'hat').brim=path;
    const hat=byId(checkedPage(page,edit),'hat');
    assert.equal(brim(hat),path);
    assert.equal(hat.path,byId(page,'hat').path);
  }
});

test('分片曲线跟随间断印线并固定端点，竖排帽檐按佩戴方向剪开',()=>{
  const line=[[12,50],[110,50]];
  const light=(x,y)=>Math.round(y)===54&&x%12<9?25:220;
  const d=brimPath(line,0,light);
  assert.match(d,/L12 50C/);
  assert.match(d,/ 54[ CL]/);
  assert.match(d,/ 110 50L/);
  assert.equal(d,brimPath([...line].reverse(),0,light));
  const cap=[[655,580],[555,753],[672,963]];
  const slit=brimPath(cap,90);
  assert.equal(slit,brimPath([...cap].reverse(),90));
  assert.match(slit,/555 753C/);
  assert.doesNotMatch(slit,/NaN|Infinity/);
});

test('a proof drag uses the fixed frame and does not accumulate movement between events',()=>{
  for(const page of plates)for(const p of page.pieces.filter(wearable)){
    const frame=layout(page,p.owner),piece=structuredClone(p);
    moveFit(piece,frame,p.fit,47,-13);
    moveFit(piece,frame,p.fit,-8*frame.scale,12*frame.scale);
    assert.deepEqual(piece.fit,[p.fit[0]-8,p.fit[1]+12,1,1]);
    moveFit(piece,frame,p.fit,0,0);
    assert.deepEqual(piece,p);
  }
});

test('recutting and changing the owner keep the printed ink anchored to the neckline',()=>{
  for(const base of plates){
    const page=structuredClone(base);
    for(const piece of page.pieces.filter(wearable)){
      const initial=piece.fit.slice(),origin=piece.box.slice(),owner=piece.owner;
      for(const actor of people(page))reassign(page,piece,actor.id);
      reassign(page,piece,owner);
      assert.deepEqual(piece.fit,initial);
      recut(piece,'M50 30 250 28 245 380 47 390Z');
      assert.deepEqual(piece.box,[47,28,203,362]);
      for(const i of [0,1])assert.equal(piece.fit[i]-piece.box[i],initial[i]-origin[i]);
      assert.throws(()=>recut(piece,'M0 0 1 0 3 0Z'),/轮廓/);
      assert.throws(()=>reassign(page,piece,null),/纸偶/);
    }
    assert.doesNotThrow(()=>checkedPage(base,page));
  }
});

test('caption drag works in both directions, clamps translation and pins the opposite corner',()=>{
  const page={width:150,height:120},box=[20,10,80,50];
  assert.deepEqual(noteBox(page,null,'new',[100,60],[20,10]),box);
  assert.deepEqual(noteBox(page,box,0,[22,11],[30,40]),[30,40,70,20]);
  assert.deepEqual(noteBox(page,box,1,[99,9],[70,30]),[20,30,50,30]);
  assert.deepEqual(noteBox(page,box,'move',[25,20],[140,0]),[70,0,80,50]);
});

test('the edit history coalesces nudges, preserves scans, and invalidates redo after a new stroke',()=>{
  const historyStack=history(),scan={};
  historyStack.record({x:0,scan},'hat');
  historyStack.record({x:1,scan},'hat');
  historyStack.record({x:2,scan});
  assert.equal(historyStack.undo({x:3}).scan,scan);
  assert.equal(historyStack.undo({x:2}).x,0);
  assert.equal(historyStack.canUndo,false);
  assert.equal(historyStack.redo({x:0}).x,2);
  historyStack.record({x:2});
  assert.equal(historyStack.canRedo,false);
});

test('the editor has one command per action and no placement sliders',()=>{
  const html=editorHTML();
  const ids=[...html.matchAll(/data-do="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const action of ['undo','redo','home','ink','pan','locate','remove-note','reset'])assert.ok(ids.includes(action));
  assert.doesNotMatch(html,/data-control="fit/);
});

test('折耳独立于修边工具栏，分别还原时保留另一组修改和试穿偏移',()=>{
  const html=editorHTML();
  assert.match(html,/class="sb-ed-modes".*?data-do="trim".*?data-do="tab".*?data-do="notes"/);
  assert.doesNotMatch(html.split('data-for="trim"')[1].split('data-for="tab"')[0],/折耳/);
  const original=plates.flatMap(page=>page.pieces).find(p=>wearable(p)&&p.tabs.length);
  const edited=structuredClone(original);
  edited.fit[0]+=12;
  edited.fits={second:{fit:edited.fit.slice()}};
  recut(edited,'M10 20 120 20 120 80 10 80Z');
  edited.tabs[0][0]+=15;
  edited.holes=['M20 30 30 40 40 30Z'];
  const folded=revertedPiece(edited,original,'tab');
  assert.deepEqual(folded,{...edited,tabs:original.tabs});
  const trimmed=revertedPiece(edited,original,'trim');
  assert.deepEqual(trimmed.tabs,edited.tabs);
  for(const key of ['path','holes','box'])assert.deepEqual(trimmed[key],original[key]);
  assert.deepEqual(trimmed.fit.slice(0,2),[original.fit[0]+12,original.fit[1]]);
  assert.deepEqual(trimmed.fits.second.fit,trimmed.fit);
});

test('Shift 单击接续上一笔，拖动以按下点为起点，预览只保留最终直线',()=>{
  const a=[10,10],b=[80,50],end=[135,87];
  const draw=brushSegment(b,a,1,true);
  assert.deepEqual(draw(b,true),[a,b]);
  assert.deepEqual(draw([95,125],true),[b,[95,125]]);
  assert.deepEqual(draw(end,false),[b,end]);
  const free=brushSegment(b,a,1,false);
  assert.equal(free([60,44],false),null);
  assert.deepEqual(free(end,true),[b,end]);
  assert.deepEqual(brushSegment(b,null,2,true)(end,true),[b,end]);
});
