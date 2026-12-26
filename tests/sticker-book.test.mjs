import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {collection,series,plates,people,wearable,byId,rootHref,pageHref,editKey} from '../public/library/stickers/plates.js';
import {scene,photoScene,layout,applyPiece,placed,related,currentPage,checkedPage} from '../public/library/stickers/model.js';
import {roomSrc} from '../public/library/stickers/scenery.js';
import {connectAlbum,keywords} from '../public/library/stickers/catalog.js';
import {writePlate} from '../public/library/stickers/editor.js';
import {validSection} from '../cloud/accounts.mjs';

const [egypt,china,india,italy]=plates;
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
    applyPiece(page,current,page.pieces.find(p=>p.kind==='prop'));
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
test('seven independent plates and their cut pieces use one coordinate system per page',async()=>{
  assert.equal(collection.historical,true);
  assert.equal(plates.length,7);
  const pieces=plates.flatMap(p=>p.pieces);
  assert.deepEqual([plates.flatMap(people).length,pieces.filter(wearable).length,pieces.filter(p=>p.kind==='prop').length],[13,38,16]);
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
  s.looks.dolly.hat='hat';s.props.push({id:'hat'},null);
  const restored=scene(italy,s);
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
  assert.equal(nodes.get('#/research/books').edges.length,1);
  assert.equal(nodes.get(rootHref).edges.length,8);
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
