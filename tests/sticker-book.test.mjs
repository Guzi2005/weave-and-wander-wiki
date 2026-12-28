import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {collection,series,plates,people,players,movable,wearable,byId,rootHref,pageHref,editKey} from '../public/library/stickers/plates.js';
import {scene,photoScene,layout,applyPiece,placed,related,currentPage,checkedPage,playPiece,enterPlay,stageView,inView,turnAngle} from '../public/library/stickers/model.js';
import {roomSrc} from '../public/library/stickers/scenery.js';
import {connectAlbum,keywords} from '../public/library/stickers/catalog.js';
import {albums,albumBook} from '../public/library/stickers/books.js';
import {writePlate} from '../public/library/stickers/editor.js';
import {validSection} from '../cloud/accounts.mjs';
import {bubblePosition} from '../public/library/stickers/plate-bubble.js';

const [egypt,china,india,italy]=plates;
test('图注气泡优先靠书页外侧，窄屏避让贴纸，四角和高贴片不溢出',()=>{
  const wide={left:9,right:1241,top:9,bottom:891};
  const piece={left:640,right:850,top:350,bottom:650};
  assert.equal(bubblePosition(piece,296,236,wide).side,'left');
  assert.equal(bubblePosition({...piece,left:375,right:565},296,236,wide).side,'right');
  const narrow={left:9,right:366,top:9,bottom:803};
  const middle={left:190,right:298,top:435,bottom:585};
  const above=bubblePosition(middle,296,236,narrow,{x:240,y:490});
  assert.equal(above.side,'bottom');assert.ok(above.y+236<middle.top);
  const below=bubblePosition({...middle,top:50,bottom:190},296,236,narrow);
  assert.equal(below.side,'top');assert.ok(below.y>190);
  for(const x of [10,180,364])for(const y of [12,390,791]){
    const pos=bubblePosition({left:9,right:365,top:10,bottom:799},296,272,narrow,{x,y});
    assert.ok(pos.x>=9&&pos.x+296<=366&&pos.y>=9&&pos.y+272<=803);
    assert.ok(pos.y>y||pos.y+272<y);
    assert.ok(pos.tip>=16&&pos.tip<=280);
  }
});
test('日本篇玩偶能在多莉身旁单独穿脱和服，保留图注归属和旧搭配',()=>{
  const page=plates.find(p=>p.id==='japan');
  const doll=byId(page,'cherry'),suit=byId(page,'cherry-kimono');
  assert.deepEqual(players(page).map(p=>p.id),['dolly']);
  assert.deepEqual(related(page,doll).map(p=>p.id),['cherry-kimono','fan']);
  const s=scene(page,{actor:doll.id,looks:{cherry:{outfit:suit.id},dolly:{outfit:'coat'}}});
  enterPlay(page,s);
  assert.equal(s.actor,'dolly');assert.equal(s.props[0].id,doll.id);
  s.props[0].angle=37;
  playPiece(page,s,suit);
  assert.equal(placed(s,suit.id),false);
  playPiece(page,s,suit);
  playPiece(page,s,doll,[1000,220]);
  assert.equal(s.props[0].angle,37);assert.equal(s.props.length,1);
  assert.equal(s.looks.dolly.outfit,'coat');assert.equal(s.looks.cherry.outfit,suit.id);
  assert.deepEqual(photoScene(page,s),s);
  playPiece(page,s,doll);assert.equal(s.props.length,0);assert.ok(!placed(s,suit.id));
  playPiece(page,s,doll);assert.ok(placed(s,suit.id));
});
test('舞台横向和纵向的空白均可摆放道具，缩小窗口不会改写原位置',()=>{
  const wide=stageView(1600,940),narrow=stageView(380,620);
  assert.deepEqual(wide,{width:1600,height:940,x:420,y:0});
  const s=scene(egypt);
  playPiece(egypt,s,byId(egypt,'toy'),[-210,150]);
  const [toy]=scene(egypt,s).props;
  assert.equal(inView(toy,narrow).x,12);assert.equal(inView(toy,wide).x,-210);
  assert.equal(inView({...toy,y:-180},narrow).y,-180);
});
test('头饰角度随照片保存，摘下或换装时清除，翻转跨越半圈连续',()=>{
  const s=scene(china);
  playPiece(china,s,byId(china,'hat'));s.looks.dolly.hatAngle=24;
  assert.deepEqual(photoScene(china,s),s);
  playPiece(china,s,byId(china,'wig'));assert.equal(s.looks.dolly.hatAngle,undefined);
  s.looks.dolly.hatAngle=Infinity;assert.equal(scene(china,s).looks.dolly.hatAngle,undefined);
  playPiece(china,s,byId(china,'wig'));assert.deepEqual(s.looks.dolly,{});
  assert.equal(turnAngle(-179,-4),177);assert.equal(turnAngle(178,5),-177);
});
test('a printed page uses a single scale and fits the full extent of every doll and accessory',()=>{
  for(const page of plates){
    const scale=layout(page,people(page)[0].id).scale;
    assert.ok(scale>0);
    for(const doll of people(page)){
      const frame=layout(page,doll.id);
      assert.equal(frame.scale,scale);
      for(const p of page.pieces.filter(p=>p===doll||wearable(p)&&p.owner===doll.id)){
        const [x,y]=p.fit||p.box;
        if(wearable(p))assert.deepEqual(p.fit.slice(2),[1,1]);
        const left=380+(x-frame.center)*scale,top=878+(y-frame.baseline)*scale;
        assert.ok(left>=0&&left+p.box[2]*scale<=760&&top>=0&&top+p.box[3]*scale<=940,p.id);
      }
    }
    for(const p of page.pieces.filter(p=>p.kind==='prop')){
      const s=scene(page);applyPiece(page,s,p);
      const [{x,y,scale:factor}]=s.props;
      assert.equal(factor,1);
      assert.ok(x>=p.box[2]*scale/2&&y+p.box[3]*scale/2<=940,p.id);
    }
  }
});
test('legacy costume corrections keep placement and notes without reviving stretch or shear',()=>{
  const copy=structuredClone(egypt);
  Object.assign(byId(copy,'robe'),{fit:[622,1015,1,1.08],warp:[2,4,-10,2],name:'长袍'});
  const restored=byId(checkedPage(egypt,copy),'robe');
  assert.deepEqual(restored.fit,[622,1015,1,1]);
  assert.equal(restored.warp,undefined);
  assert.equal(restored.name,'长袍');
  for(const [page,key] of [[india,'prince'],[egypt,'robe']]){
    assert.equal(byId(page,key).kind,'body');
    assert.ok(!byId(page,key).coversLegs);
  }
  assert.ok(!byId(china,'dolly').facePath);
});
test('the 1917 magazine series and its 1978 Dover collection are searchable as separate bibliographic facts',()=>{
  assert.equal(series.year,1917);assert.equal(series.edition,1978);
  for(const p of plates){
    const text=keywords(p);
    for(const key of ['Dolly Dingle Paper Dolls','Pictorial Review','0486237117'])assert.ok(text.includes(key));
  }
});
test('dressing room opens in the illustrated room while legacy photos retain their original stage',async()=>{
  const art=await sharp('public'+roomSrc).metadata();
  assert.equal(art.format,'webp');
  assert.ok(art.width>=1600&&art.height>=940);
  for(const page of plates){
    const current=scene(page);
    assert.equal(current.background,'room');
    playPiece(page,current,page.pieces.find(movable));
    const {background,...legacy}=current;
    assert.deepEqual(photoScene(page,legacy),{...current,background:'travel'});
    for(const name of [background,'travel','paper']){
      const saved={...current,background:name};
      assert.deepEqual(photoScene(page,saved),saved);
      assert.deepEqual(scene(page,saved),saved);
    }
    assert.equal(scene(page,{background:'other'}).background,'room');
  }
});
test('twelve independent chapters and their cut pieces use one coordinate system per page',async()=>{
  assert.equal(collection.historical,true);
  assert.equal(plates.length,12);
  const pieces=plates.flatMap(p=>p.pieces);
  assert.deepEqual([plates.flatMap(people).length,pieces.filter(wearable).length,pieces.filter(p=>p.kind==='prop').length],[26,71,25]);
  const hrefs=new Set();
  for(const page of plates){
    const {width,height}=await sharp('public'+page.src).metadata();
    assert.deepEqual([width,height],[page.width,page.height]);
    assert.equal(checkedPage(page,page).pieces.length,page.pieces.length);
    for(const piece of page.pieces){
      assert.ok(!hrefs.has(pageHref(page,piece)));hrefs.add(pageHref(page,piece));
      const [x,y,w,h]=piece.box;
      assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height,piece.id);
      const s=scene(page);applyPiece(page,s,piece);
      if(wearable(piece))assert.equal(s.actor,piece.owner);
      if(piece.kind!=='person'){
        assert.ok(placed(s,piece.id));applyPiece(page,s,piece);assert.ok(!placed(s,piece.id));
      }
    }
  }
  assert.match(keywords(plates.find(p=>p.id==='ireland')),/Kitty Mavourneen/);
  assert.match(keywords(plates.find(p=>p.id==='france')),/Suzette/);
  const christmas=plates.find(p=>p.id==='christmas');
  assert.deepEqual(related(christmas,byId(christmas,'alice')).map(p=>p.id),
    ['gown','nightgown','street','pink','alice-hat','bed']);
  assert.equal(byId(egypt,'veil').holes.length,2);
  assert.equal(byId(india,'sari').holes.length,1);
  assert.ok(byId(china,'wig').wax);
  assert.doesNotMatch(keywords(china),/chinaman/i);
});
test('props move independently, no duplicate copies, invalid saved state cannot dress the wrong person',()=>{
  const s=scene(italy);
  for(const key of ['costume','scarf','guitar','hat','toy'])applyPiece(italy,s,byId(italy,key));
  assert.deepEqual(s.looks,{dolly:{outfit:'costume',hat:'scarf'},beppo:{outfit:'guitar',hat:'hat'}});
  applyPiece(italy,s,byId(italy,'toy'),[257,416]);
  assert.equal(s.props.length,1);
  assert.equal(s.props[0].y,416);
  assert.equal(s.actor,'beppo');
  assert.equal(related(italy,byId(italy,'beppo')).some(p=>p.id==='toy'),false);
  s.looks.beppo.outfit='flower';s.looks.dolly.hat='guitar';s.props.push({id:'hat'},null);
  const restored=scene(italy,s);
  assert.equal(restored.looks.beppo.outfit,undefined);
  assert.equal(restored.looks.dolly.hat,undefined);assert.equal(restored.props.length,1);
  assert.equal(scene(china,s).props.length,0);
});
test('face cutouts and separate hats are exclusive, ordinary clothes respect the head slot',()=>{
  const s=scene(india);
  for(const key of ['bonnet','grey'])applyPiece(india,s,byId(india,key));
  assert.deepEqual(s.looks.dolly,{hat:'bonnet',outfit:'grey'});
  applyPiece(india,s,byId(india,'sari'));
  assert.deepEqual(s.looks.dolly,{outfit:'sari'});
  applyPiece(india,s,byId(india,'bonnet'));
  assert.deepEqual(s.looks.dolly,{hat:'bonnet'});
});
test('global graph orbits only worn pieces and retains page and scenery links',()=>{
  const nodes=new Map([['#/research/books',{edges:[]}]]);
  connectAlbum(nodes);connectAlbum(nodes);
  const publications=new Set(albums.filter(a=>!a.museum).map(albumBook));
  assert.deepEqual(nodes.get('#/research/books').edges.map(e=>e.href),[...publications]);
  assert.equal(nodes.get(rootHref).edges.length,13);
  for(const p of plates)for(const item of p.pieces){
    const n=nodes.get(pageHref(p,item));assert.ok(n);
    if(wearable(item))assert.equal(n.partOf,pageHref(p,byId(p,item.owner)));
    else assert.equal(n.partOf,undefined);
    for(const edge of n.edges)assert.ok(nodes.get(edge.href).edges.some(back=>back.href===n.href));
  }
});
test('the two Scottish shoes stay on the correct feet when changing clothes, dolls and photos',()=>{
  const page=plates.find(p=>p.id==='scotland');
  const s=scene(page);
  for(const id of ['costume','left-shoe','right-shoe','bonnet','dress','plaid'])applyPiece(page,s,byId(page,id));
  assert.deepEqual(s.looks.dolly,{leftShoe:'left-shoe',rightShoe:'right-shoe',hat:'bonnet',outfit:'dress'});
  assert.deepEqual(s.looks.mary,{outfit:'plaid'});
  assert.deepEqual(photoScene(page,s),s);
  s.looks.dolly.rightShoe='left-shoe';
  assert.equal(scene(page,s).looks.dolly.rightShoe,undefined);
});
test('admin correction replaces only the current plate, version and edits round trip through section API',async()=>{
  let row;
  const api=async(url,init)=>{
    if(url==='/api/media')return {path:'/media/ww-research-123.webp'};
    assert.equal(url,'/api/admin/section-edits');
    const body=JSON.parse(init.body);assert.ok(validSection(body));
    row={...body,changes:JSON.stringify(body.changes),revision:body.revision+1};return row;
  };
  const copy=structuredClone(italy);
  byId(copy,'guitar').name='吉他贴片';
  const image={toDataURL:()=> 'data:image/webp;base64,dGVzdA=='};
  const edited=await writePlate(api,copy,image);
  assert.equal(edited.revision,1);assert.equal(row.id,editKey(italy));
  assert.equal(currentPage(italy,[row]).src,edited.src);
  assert.equal(currentPage(egypt,[row]),egypt);
  assert.equal(byId(currentPage(italy,[row]),'guitar').name,'吉他贴片');
  assert.throws(()=>checkedPage(italy,{...edited,src:'https://example.org/plate.webp'}));
  byId(copy,'costume').owner='hat';
  assert.throws(()=>checkedPage(italy,copy));
  await assert.rejects(writePlate(async()=>{throw Error('版本冲突')},italy,null),/版本冲突/);
});
