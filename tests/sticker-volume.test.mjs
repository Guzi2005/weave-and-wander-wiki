import {magazinePlates} from '../public/library/paper-issues.js';
import {sheets} from '../public/library/stickers/family-art.js';
import fixture from './fixtures/library-data.mjs';
import {createAssetPreview} from '../public/library/asset-preview.js';
import bibliography from '../public/library/research/book-bibliography.json' with {type:'json'};
import {ipPublications} from '../public/library/doll-directory.js';
import test from 'node:test';
import sharp from 'sharp';
import {checkedPage,scene,playPiece,photoScene,surprise,storeKey} from '../public/library/stickers/model.js';
import {pieceNoteStrips,pageInstructionStrip,noteSize} from '../public/library/stickers/caption.js';
import {sets,libraryPlate} from '../public/library/stickers/backdrops.js';
import {furniture,furnitureById} from '../public/library/stickers/furniture.js';
import {albumCitation} from '../public/library/stickers/reader.js';
import {roomLibrary} from '../public/library/stickers/scenery.js';
import {portraitGroup} from '../public/library/stickers/portraits.js';
import assert from 'node:assert/strict';
import {bookId,bookHref,contents,dollyBooks,rootHref,early,lane,daisy,issueAlbums,firstIssue,flightIssue,lettieBooks,dollyEditions,stickerBooks,albumBook,albumKey,world,albumPage} from '../public/library/stickers/books.js';
import {bookPlates,editKey,pageHref,albumPlates,allPlates,byId,wearable,players,slot,wearers} from '../public/library/stickers/plates.js';
import {connectAlbum,editions,volumeContents,bookLinks} from '../public/library/stickers/catalog.js';
import {bookIndexEntry,bookIndexMatches} from '../public/library/book-index.js';
import {bookIdentity} from '../public/library/book-archive.js';
import {includePrintBook} from '../public/library/uyghur-print-book.js';
import {existsSync} from 'node:fs';
import {mek,mekSite} from '../public/library/mek-berlin.js';
import {researchEntryHref} from '../public/library/research-routes.js';

const volumes=stickerBooks.map(record=>({kind:'books',id:record.id,record,title:record.title}));
const related=record=>ipPublications({record,id:record.id},volumes);

test('多莉与莱蒂的九册选本直接引用本版出版社原文，保留同角色书架',()=>{
  const db={...fixture,records:[]};
  includePrintBook(db);
  const preview=createAssetPreview(db);
  const editions=[...dollyBooks,...lettieBooks.filter(b=>b.source.year==='1981')];
  assert.equal(editions.length,9);
  for(const book of editions){
    const html=preview.render('asset:'+book.id);
    assert.doesNotMatch(book.notes,/简介：/);
    assert.ok(html.includes('同角色出版物'),book.id);
    if(book.id==='WW-BIB-DDCS-1984')assert.match(html,/1984 年版版权页 · Publisher’s Note/);
    const {text,source,url}=bibliography[book.id].introduction;
    assert.ok(html.includes('data-ai-section="'+book.id+':intro"'),book.id);
    assert.ok(html.includes('<p lang="en">'+text+'</p>')&&html.includes(source)&&html.includes(url),book.id);
    assert.ok(html.indexOf('<h2>内容简介</h2>')<html.indexOf('同角色出版物'),book.id);
  }
  const little=dollyBooks.find(book=>book.id==='WW-BIB-LDDPD-1985');
  const html=preview.render('asset:'+little.id);
  assert.match(html,/Publisher’s Note/);
  assert.match(html,/Billy Bumps, are equipped with eleven costumes each/);
  assert.ok(html.includes('048624931X')&&bookIndexMatches(bookIndexEntry(little),{subject:'Billy Bumps'}));
  assert.doesNotMatch(html,/小包被|棕色连身衣|粉色圆点裙/);
});

test('Dover selections keep their own covers and ISBNs, the linked plates belong only to 1978',()=>{
  const db={records:[]};
  includePrintBook(db);includePrintBook(db);
  assert.equal(db.records.filter(row=>row.id===bookId).length,1);
  const catalog=dollyBooks.map(b=>bookIndexEntry(b));
  for(const [i,b] of dollyBooks.entries()){
    const isbn=bookIdentity(b.id).isbn;
    assert.ok(existsSync('public'+b.media[0].path));
    assert.equal(catalog[i].readable,false);
    assert.equal(catalog.filter(item=>bookIndexMatches(item,{isbn,subject:'人偶'})).length,1);
    assert.equal(!!volumeContents(b.id),b.id===bookId);
    assert.equal(bookLinks(b.id).includes(rootHref),i===0);
    assert.ok(related(b).includes(i===0?dollyBooks[1].id:bookHref));
  }
  assert.ok(bookIndexMatches(catalog[0],{isbn:'9780486237114',publisher:'Dover',decade:'1970',subject:'环球旅行'}));
  const admin={id:bookId,title:'管理员校订',revision:3};
  db.records=[admin];includePrintBook(db);
  assert.equal(db.records.find(row=>row.id===bookId),admin);
});

test('原刊、选本、贴纸和明信片按 IP 独立著录，缺页不挂换装',()=>{
  assert.deepEqual([dollyEditions.length,lettieBooks.length],[10,24]);
  assert.equal(new Set(stickerBooks.map(b=>b.media[0].path)).size,63);
  for(const books of [dollyEditions,lettieBooks]){
    assert.deepEqual(books.map(b=>b.source.year),books.map(b=>b.source.year).sort());
    for(const b of books){
      assert.ok(existsSync('public'+b.media[0].path));
      const links=related(b);
      assert.doesNotMatch(bookLinks(b.id),/同角色出版物/);
      assert.ok(!links.includes('#/asset/'+b.id+'"'));
      assert.equal((links.match(/<img /g)||[]).length,books.length-1);
      for(const other of stickerBooks)if(b!==other)
        assert.equal(links.includes('#/asset/'+other.id+'"'),books.includes(other),b.id+' → '+other.id);
    }
  }
  for(const book of lettieBooks.slice(-2)){
    assert.ok(bookIndexMatches(bookIndexEntry(book),{isbn:bookIdentity(book.id).isbn,subject:'人偶'}));
    assert.doesNotMatch(bookLinks(book.id),/sb-game-entry/);
  }
  const [dolly]=albumPlates(early);
  const nodes=new Map([['#/research/books',{edges:[]}],['#/asset/'+firstIssue,{edges:[]}]]);
  connectAlbum(nodes);connectAlbum(nodes);
  assert.equal(nodes.get('#/asset/'+firstIssue).edges.filter(e=>e.href===pageHref(dolly)).length,1);
  assert.ok(nodes.get(pageHref(dolly)).edges.some(e=>e.href==='#/asset/'+firstIssue));
  assert.ok(bookLinks(firstIssue).includes(pageHref(dolly)));
  assert.doesNotMatch(bookLinks(flightIssue)+volumeContents(flightIssue),/sb-game-entry|plate=china/);
  for(const n of [34,35])assert.ok(existsSync('public/library/stickers/dingle-1913-'+n+'.jpg'));
});

test('黛西按原刊第 4 页归档，六件衣帽可重载，帽檐和试穿比例不变',async()=>{
  const [p]=albumPlates(daisy);
  const {width,height}=await sharp('public'+p.src).metadata();
  assert.deepEqual([width,height],[p.width,p.height]);
  const restored=checkedPage(p,structuredClone(p));
  assert.equal(restored.pieces.length,7);
  assert.ok(bookLinks(daisy.bookId).includes(daisy.href));
  assert.ok(volumeContents(daisy.bookId).includes(daisy.source));
  assert.ok(existsSync('public/library/stickers/daisy-room.jpg'));
  assert.notEqual(albumKey(daisy),albumKey(lane));
  assert.match(albumCitation({...daisy},p),/The Ladies’ Home Journal<\/cite>, 1911-03-15, .*第 4 页/);
  const outfits=restored.pieces.filter(q=>q.kind==='body'),hats=restored.pieces.filter(q=>q.kind==='head');
  assert.deepEqual([outfits.length,hats.length],[4,2]);
  for(const item of outfits)for(const hat of hats){
    const s=scene(restored);
    for(const q of [item,hat]){
      assert.equal(q.owner,'daisy');
      assert.equal(q.printScale,byId(p,q.id).printScale);
      playPiece(restored,s,q);
    }
    assert.ok(hat.front);
    assert.deepEqual(photoScene(restored,s).looks.daisy,{outfit:item.id,hat:hat.id});
  }
});

test('the contents follow the printed plates and page links retain their stable edit IDs',()=>{
  assert.deepEqual(contents.flatMap(p=>p.end?[p.number,p.end]:[p.number]),Array.from({length:16},(_,i)=>i+1));
  assert.deepEqual(bookPlates.map(p=>[p.number,p.id]),[[4,'japan'],[5,'china'],[6,'india'],[7,'egypt'],[8,'italy'],[9,'tyrol'],[10,'spain'],[11,'france'],[12,'holland'],[13,'scotland'],[14,'ireland'],[15,'christmas']]);
  const egypt=bookPlates.find(p=>p.id==='egypt');
  const row={id:'sticker-page:dolly-world-egypt',revision:2,changes:JSON.stringify([[0,'plate',JSON.stringify({...egypt,src:'/media/test.webp'})]])};
  assert.equal(row.id,editKey(egypt));
  assert.equal(editions([row]).find(p=>p.id==='egypt').revision,2);
  const html=volumeContents(bookId,[row]);
  assert.ok(html.includes('/media/test.webp'));
  assert.equal(html.match(/<figure>/g).length,15);
  assert.match(html,/15–16　圣诞篇/);
  assert.deepEqual(bookPlates.flatMap(p=>p.end?[p.number,p.end]:[p.number]),contents.slice(3).flatMap(p=>p.end?[p.number,p.end]:[p.number]));
  for(const [number,viewer] of [[9,20],[11,24],[12,25],[14,29],[15,32]]){
    assert.ok(bookPlates.find(p=>p.number===number).source.endsWith('#page='+viewer));
  }
  for(const p of bookPlates.filter(p=>['japan','spain','scotland'].includes(p.id)))assert.ok(html.includes(p.source));
  for(const p of bookPlates)assert.ok(html.includes('href="'+pageHref(p)+'"'));
  assert.ok(html.includes('data-ai-section="'+bookId+':contents"'));
});

test('the 1978 book sidebar uses the game screenshot and links back to the holding museum',()=>{
  const links=bookLinks(bookId);
  assert.match(links,/<template data-source-site>[^]*?sb-game-entry[^]*?dressing-room\.jpg[^]*?<\/template>/);
  assert.ok(links.includes(researchEntryHref(mek)));
  assert.ok(mek.relatedLinks.some(ref=>ref.href===bookHref));
  const href='#/research/item/'+mek.id;
  const graph=new Map([['#/research/books',{edges:[]}],[href,{href,edges:[]}]]);
  connectAlbum(graph);connectAlbum(graph);
  assert.deepEqual(graph.get(href).edges,[{href:bookHref,label:'馆藏图书'}]);
  assert.deepEqual(graph.get(bookHref).edges.filter(e=>e.href===href),[{href,label:'馆藏机构'}]);
  assert.ok(mek.relatedResources.includes(mekSite.id));
  assert.ok(mekSite.relatedResources.includes(mek.id));
  for(const path of [mek.logo,mek.cover,'/library/stickers/dressing-room.jpg'])assert.ok(existsSync('public'+path));
});

test('connecting the album twice preserves the book, its cover and other graph edges',()=>{
  const shelf='#/research/books';
  const graph=new Map([[shelf,{edges:[{href:bookHref}]}],[bookHref,{cover:'front.jpg',edges:[{href:shelf},{href:'#/existing'}]}]]);
  connectAlbum(graph);connectAlbum(graph);
  assert.equal(graph.get(bookHref).cover,'front.jpg');
  assert.deepEqual(graph.get(bookHref).edges.map(e=>e.href),[shelf,'#/existing',rootHref,early.href]);
  assert.deepEqual(graph.get(rootHref).edges.map(e=>e.href),[bookHref,...bookPlates.map(p=>pageHref(p))]);
  assert.deepEqual(graph.get(shelf).edges.map(e=>e.href),[bookHref,albumBook(lane),albumBook(daisy),...issueAlbums.map(albumBook),'#/asset/WW-BIB-PCE-1934']);
});

const duoIssues=[
  ['WW-BIB-LHJ-191008','WW-PD-75104D285A8F',19,34,[8,7],[3,2]],
  ['WW-BIB-LHJ-19100901','WW-PD-LHJ-19100901',21,35,[8,8],[4,3]]
];
async function checkIssueLinks(album,p){
  const {bookId}=album;
  const image=await sharp('public'+p.src).metadata();
  assert.deepEqual([p.width,p.height],[image.width,image.height]);
  assert.ok(existsSync('public/library/stickers/'+album.key+'-room.jpg'));
  assert.equal(bookLinks(bookId),bookLinks(album.imageId));
  const asset='#/asset/'+album.imageId;
  const nodes=new Map([[asset,{edges:[]}],['#/research/books',{edges:[]}]]);
  connectAlbum(nodes);connectAlbum(nodes);
  assert.equal(nodes.get(asset).edges.filter(e=>e.href===pageHref(p)).length,1);
  assert.ok(nodes.get(pageHref(p)).edges.some(e=>e.href===asset));
  assert.ok(bookLinks(bookId).includes(album.model));
  assert.ok(volumeContents(bookId).includes(album.imageId));
  assert.ok(albumCitation(album,p).includes(album.book.split(' · ')[0]));
  return nodes;
}

test('原刊换装保留各自的页码、扫描、模特、衣橱和存档',async()=>{
  const printed=[
    ['WW-BIB-LHJ-191503',22,'betty',16],['WW-BIB-LHJ-191505',20,'billy',15],['WW-BIB-PR-193008',53,'dolly',8]
  ];
  assert.equal(new Set(issueAlbums.map(albumKey)).size,magazinePlates.length);
  for(const [bookId,number,actor,count] of printed){
    const album=issueAlbums.find(a=>a.bookId===bookId),[p]=albumPlates(album);
    assert.equal(p.number,number);
    assert.deepEqual(players(p).map(d=>[d.id,d.name]),[[actor,album.model]]);
    assert.equal(p.pieces.filter(t=>t.owner===actor).length,count);
    await checkIssueLinks(album,p);
    checkedPage(p,p);
    const s=scene(p);
    for(const t of p.pieces.filter(wearable)){
      assert.deepEqual(wearers(p,t).map(d=>d.id),[t.owner]);
      playPiece(p,s,t);
      assert.equal(s.looks[t.owner][slot(t)],t.id);
      assert.equal(s.actor,actor);
      if(t.kind==='head'&&t.id!=='hair')assert.ok(t.front,t.id);
    }
    const saved=scene(p,JSON.parse(JSON.stringify(s)));
    assert.deepEqual(saved.looks,s.looks);
    if(actor==='betty'){
      assert.equal(s.looks.doll.outfit,'toy-gown');
      assert.equal(s.looks.doll.hat,'toy-lace');
      assert.ok(s.props.some(t=>t.id==='doll'));
    }
    if(actor==='dolly')assert.deepEqual([s.looks.dolly.leftShoe,s.looks.dolly.rightShoe],['left-shoe','right-shoe']);
  }
  assert.match(bookLinks('WW-BIB-LHJ-191710'),/betty\/halloween/);
});

test('补录的原刊换装逐件保留墨线、穿戴定位和原图注，整页说明及活动附记单列',async()=>{
  assert.equal(sheets.length,35);
  assert.deepEqual(new Set(issueAlbums.map(a=>a.bookId)),new Set(magazinePlates.map(p=>p.id)));
  const totals={person:0,clothes:0,prop:0};
  const notes=[];
  for(const {id} of sheets){
    const album=issueAlbums.find(a=>a.key===id);
    const [p]=albumPlates(album);
    checkedPage(p,structuredClone(p));
    await checkIssueLinks(album,p);
    assert.deepEqual(p.inkSettings,{ink:20,gap:0,smooth:0});
    const boxes=pageInstructionStrip(p)?.boxes||[];
    assert.equal(boxes.length,id==='polly'?0:1);
    assert.equal(!!p.notice,['country','bob'].includes(id));
    if(p.notice)boxes.push(p.notice);
    for(const t of p.pieces){
      assert.match(t.path,/^M[\d MZ]+Z$/);
      totals[wearable(t)?'clothes':t.kind]++;
      assert.equal(!!t.caption,!!t.note);
      if(t.note)notes.push(id+'/'+t.id);
      for(const strip of pieceNoteStrips(t))boxes.push(...strip.boxes);
      if(!wearable(t))continue;
      assert.deepEqual(wearers(p,t).map(d=>d.id),[t.owner]);
      const s=scene(p,{actor:t.owner});
      playPiece(p,s,t);
      assert.equal(scene(p,s).looks[t.owner][slot(t)],t.id);
    }
    for(const [x,y,w,h] of boxes)
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=p.width&&y+h<=p.height,id);
  }
  assert.deepEqual(totals,{person:89,clothes:479,prop:59});
  assert.deepEqual(notes,['homecoming/lettie','polly/polly','polly/hat','polly/veil','polly/bouquet']);
});

const partyIssues=[
  ['japan',2,8,4,0],['norway',3,13,0,9],['germany',1,14,1,11],['austria',2,15,0,15],
  ['italy',2,14,1,15],['spain',2,12,0,12],['france',1,13,10,23],['netherlands',2,15,0,15],
  ['britain',2,12,0,12],['america',1,17,0,17]
];

test('环球派对各期保留原页尺寸、双向链接、衣装归属与原刊字条',async()=>{
  const keys=new Set();
  for(const [key,cast,count,props,notes] of partyIssues){
    const album=issueAlbums.find(a=>a.key==='lane-'+key);
    const [base]=albumPlates(album),p=checkedPage(base,structuredClone(base));
    await checkIssueLinks(album,p);
    keys.add(editKey(p));
    assert.equal(new Set(p.pieces.map(t=>t.id)).size,p.pieces.length);
    assert.equal(players(p).length,cast);
    assert.equal(p.pieces.filter(wearable).length,count);
    assert.equal(p.pieces.filter(t=>t.kind==='prop').length,props);
    assert.equal(p.pieces.filter(t=>t.note).length,notes);
    const strips=[pageInstructionStrip(p)];
    for(const t of p.pieces){
      assert.equal(!!t.caption,!!t.note,key+' '+t.id);
      strips.push(...pieceNoteStrips(t));
      if(!wearable(t))continue;
      assert.deepEqual(wearers(p,t).map(d=>d.id),[t.owner]);
      assert.deepEqual(t.fit.slice(2),[1,1]);
      const s=scene(p,{actor:t.owner});
      playPiece(p,s,t);
      assert.equal(scene(p,s).looks[t.owner][slot(t)],t.id);
    }
    for(const strip of strips)for(const [x,y,w,h] of strip.boxes)
      assert.ok(x>=0&&y>=0&&x+w<=p.width&&y+h<=p.height,key);
  }
  assert.equal(keys.size,partyIssues.length);
  const party=allPlates.filter(p=>p.id==='swiss'||p.id.startsWith('lane-'));
  assert.equal(party.length,13);
  assert.ok(party.every(p=>pageInstructionStrip(p)));
});

test('图注与剪贴说明分别取自原页，管理员更改图注框后不再拼接旧框',()=>{
  const p=allPlates.find(p=>p.id==='lane-russia'),t=p.pieces.find(t=>t.noteParts);
  const [strip]=pieceNoteStrips(t);
  assert.equal(strip.boxes.length,2);
  assert.equal(noteSize(strip.boxes).width,strip.boxes[0][2]+strip.boxes[1][2]);
  const edited=structuredClone(p);
  const box=[1,2,80,20];
  byId(edited,t.id).note=box;
  const item=byId(checkedPage(p,edited),t.id);
  assert.deepEqual(pieceNoteStrips(item)[0].boxes,[box]);
  assert.deepEqual(pieceNoteStrips({caption:'无原图'}),[]);
  assert.equal(pieceNoteStrips({note:box,instructionNote:box}).length,1);
  assert.deepEqual(pieceNoteStrips({note:box,instructionNote:[50,80,60,20]}).map(s=>s.kind),['note','instruction']);
});

for(const [bookId,imageId,number,scan,counts,hats] of duoIssues){
  test('莱蒂环球派对双人原刊的图版、分人试穿和存档 '+bookId,async()=>{
    const album=issueAlbums.find(a=>a.bookId===bookId);
    assert.equal(album.imageId,imageId);
    const [base]=albumPlates(album),p=checkedPage(base,structuredClone(base));
    assert.equal(p.number,number);
    assert.equal(p.src,'/assets/research/paper-dolls/ives-'+scan+'.webp');
    assert.equal(new Set(p.pieces.map(t=>t.id)).size,p.pieces.length);
    assert.deepEqual(players(p).map(d=>d.id),['girl','boy']);
    const nodes=await checkIssueLinks(album,p);
    const s=scene(p);
    for(const [i,actor] of players(p).entries()){
      const other=actor.id==='boy'?'girl':'boy',before=structuredClone(s.looks[other]);
      playPiece(p,s,actor);
      const own=p.pieces.filter(t=>wearable(t)&&t.owner===actor.id);
      assert.equal(own.length,counts[i]);
      assert.equal(own.filter(t=>t.kind==='head').length,hats[i]);
      const href=pageHref(p,actor);
      for(const t of own){
        assert.deepEqual(wearers(p,t).map(d=>d.id),[actor.id]);
        assert.ok(nodes.get(href).edges.some(e=>e.href===pageHref(p,t)));
        assert.ok(nodes.get(pageHref(p,t)).edges.some(e=>e.href===href));
        assert.deepEqual(t.fit.slice(2),[1,1]);
        // The vertical axis through the head must cross the fitted cutout.
        const center=actor.box[0]+actor.box[2]/2;
        assert.ok(Math.abs(t.fit[0]+t.box[2]/2-center)<t.box[2]/4,t.id);
        if(t.kind==='head')assert.ok(t.front);
        playPiece(p,s,t,undefined,other);
        assert.deepEqual(s.looks[other],before);
        playPiece(p,s,t);
        assert.equal(s.looks[actor.id][slot(t)],t.id);
        assert.equal(s.actor,actor.id);
        assert.deepEqual(s.looks[other],before);
      }
    }
    assert.deepEqual(s.cast,['girl','boy']);
    if(scan===34){
      playPiece(p,s,byId(p,'narcissus'),[175,610]);
      assert.equal(s.props[0].id,'narcissus');
    }else{
      const scarf=byId(p,'scarf');
      assert.ok(scarf.face&&scarf.holes.length===1);
      playPiece(p,s,scarf);
      assert.deepEqual(s.looks.girl,{outfit:'scarf'});
      assert.ok(s.looks.boy.hat);
    }
    assert.deepEqual(scene(p,JSON.parse(JSON.stringify(s))),s);
  });
}

test('贴纸书页脚引用选本图版号或原刊页码，不显示图片链接和处理说明',()=>{
  for(const album of [early,world])for(const page of albumPlates(album)){
    const html=albumCitation(album,page);
    assert.equal(html,'Grace G. Drayton, <cite>Dolly Dingle Paper Dolls</cite> (New York: Dover Publications, 1978), <span class="sb-locator">'+albumPage(album,page)+'.</span>');
  }
  const cite=id=>albumCitation(world,bookPlates.find(p=>p.id===id));
  assert.match(cite('scotland'),/图版 13\./);
  assert.match(cite('christmas'),/图版 15–16\./);
  // The router can import a separately versioned copy of the album metadata.
  assert.equal(albumCitation({...lane},albumPlates(lane)[0]),'Sheila Young, “Two Little Swiss Girls,” <cite>The Ladies’ Home Journal</cite>, 1910-12-15, <span class="sb-locator">第 22 页.</span>');
});

test('开篇三图、环球旅行与瑞士原刊按图集翻页、关联和保存',()=>{
  const first=albumPlates(early),[swiss]=albumPlates(lane);
  assert.deepEqual(first.map(p=>[p.number,p.original]),contents.slice(0,3).map(p=>[p.number,p.title]));
  assert.deepEqual(first.map(p=>p.id),['dingle','billie','kitty']);
  assert.equal(albumKey(world),storeKey);
  assert.equal(new Set([early,world,lane].map(albumKey)).size,3);
  assert.equal(new Set(allPlates.map(editKey)).size,allPlates.length);
  assert.equal(albumPage(lane,swiss),'第 22 页');
  assert.equal(swiss.source,lane.source);
  assert.ok(swiss.pieces.filter(wearable).every(p=>p.inferred));
  assert.ok(volumeContents(lane.bookId).includes(lane.source));
  assert.ok(volumeContents(bookId).includes('data-ai-section="'+bookId+':early"'));
  assert.ok(!volumeContents(bookId).includes(lane.href));
  const nodes=new Map([['#/research/books',{edges:[]}]]);
  connectAlbum(nodes);connectAlbum(nodes);
  for(const a of [early,world,lane]){
    assert.deepEqual(nodes.get(a.href).edges.map(e=>e.href),[albumBook(a),...albumPlates(a).map(p=>pageHref(p))]);
    assert.ok(bookLinks(a.bookId).includes(a.href));
    for(const p of albumPlates(a))assert.ok(pageHref(p).startsWith(a.href+'?plate='));
  }
  assert.equal(nodes.get(pageHref(first[1],byId(first[1],'look-right'))).edges[0].href,pageHref(first[1],byId(first[1],'billie')));
  assert.deepEqual([...first,swiss].flatMap(page=>page.pieces.map(p=>portraitGroup(p,page)).filter(Boolean)),
    ['lead','toys','lead','toys','lead','pets','lead','lead']);
});

test('开篇和瑞士图版的原图尺寸、版型与 66 个贴片可以复读',async()=>{
  const added=[...albumPlates(early),...albumPlates(lane)];
  assert.equal(added.flatMap(page=>page.pieces).length,66);
  for(const page of added){
    const {width,height}=await sharp('public'+page.src).metadata();
    assert.deepEqual([width,height],[page.width,page.height]);
    const checked=checkedPage(page,JSON.parse(JSON.stringify(page)));
    assert.equal(new Set(checked.pieces.map(p=>p.id)).size,page.pieces.length);
    for(const p of checked.pieces){
      const s=scene(checked);
      playPiece(checked,s,p);
      assert.deepEqual(photoScene(checked,s),s,p.id);
    }
  }
  for(const s of sets){
    assert.ok(s.url.startsWith('https://')&&s.label&&existsSync('public/library/stickers/'+s.file+'.webp'));
    assert.equal(photoScene(added[0],{background:s.id}).background,s.id);
  }
});

test('纸屋布景沿用来源题名，分版收录 118 件道具，跨书册保存且不写入本页裁片',async()=>{
  const library=sets.find(s=>s.id==='glue-library');
  assert.equal(library.title,'The Library');
  assert.equal(library.url,libraryPlate);
  assert.equal(sets.find(s=>s.id==='toyshop').title,'Jack and the Giant Killer · Scene 12');
  assert.equal(sets.find(s=>s.id==='hearth').title,'Zimmer · Nr. 5872');
  const book=furniture.filter(p=>p.furniture==='library');
  assert.equal(book.length,34);
  assert.equal(new Set(book.map(p=>parseInt(p.id.slice(5),10))).size,31);
  const press=sets.find(s=>s.id==='glue-press');
  assert.equal(press.title,'The House That Glue Built · 1905-04-02');
  assert.match(press.detail,/剪报局部/);
  const kitchen=sets.find(s=>s.id==='glue-kitchen');
  assert.equal(kitchen.title,'The kitchen');
  assert.match(kitchen.detail,/已粘贴/);
  assert.equal(sets.find(s=>s.id==='glue-cambridge').title,'The Nursery');
  for(const [group,count] of Object.entries({nursery:30,kitchen:35,cambridge:19})){
    assert.equal(furniture.filter(p=>p.furniture===group).length,count);
    assert.equal(sets.filter(s=>s.furniture===group).length,1);
  }
  const sheets={
    library:await sharp('public/library/stickers/glue-furniture.webp').metadata(),
    nursery:await sharp('public/library/stickers/glue-nursery.webp').metadata(),
    press:await sharp('public/library/stickers/glue-press.webp').metadata(),
    kitchen:await sharp('public/library/stickers/glue-kitchen.webp').metadata(),
    cambridge:await sharp('public/library/stickers/glue-cambridge.webp').metadata()
  };
  const [p]=albumPlates(lane);
  const state=scene(p,{background:library.id});
  for(const f of furniture){
    assert.equal(furnitureById(f.id),f);
    assert.equal(byId(p,f.id),undefined);
    const {width,height}=sheets[f.sheet||f.furniture];
    const [x,y,w,h]=f.box;
    assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height);
    playPiece(p,state,f);
  }
  assert.equal(state.props.length,118);
  assert.ok(state.props.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  assert.ok(state.props.find(p=>p.id==='glue-16').behind);
  const table=furnitureById('glue-1');
  playPiece(p,state,table,[101,423]);
  Object.assign(state.props.at(-1),{angle:35,scale:1.4,behind:true});
  const saved=photoScene(p,JSON.parse(JSON.stringify(state)));
  assert.deepEqual(saved.props,state.props);
  assert.equal(saved.background,library.id);
  playPiece(p,saved,table);
  assert.equal(saved.props.length,117);
  assert.deepEqual(scene(p,{props:[{id:'glue-unknown',x:20,y:20,angle:0,scale:1}]}).props,[]);
});

test('纸房子布景的预览与原画比例一致，保留独立来源',async()=>{
  assert.equal(new Set(sets.map(s=>s.file)).size,sets.length);
  assert.equal(new Set(sets.map(s=>s.url)).size,sets.length);
  const base='public/library/stickers/';
  for(const {id,file} of sets){
    const large=await sharp(base+file+'.webp').metadata();
    const small=await sharp(base+'previews/'+file+'.webp').metadata();
    assert.equal(small.width,320,id);
    assert.equal(small.height,Math.round(320*large.height/large.width),id);
    if(id==='glue-press')assert.deepEqual([large.width,large.height],[388,212]);
    else if(sets.find(s=>s.id===id).fold)assert.ok(large.width>=736&&large.height>=752,id);
    else assert.ok(large.width>=1150&&large.height>=860,id);
  }
});

test('布景按需解码，同一本书共享已加载画面，失败后可重试',async t=>{
  const original=globalThis.Image,requests=[];
  t.after(()=>{if(original)globalThis.Image=original;else delete globalThis.Image});
  globalThis.Image=class {
    async decode(){
      requests.push(this.src);
      if(requests.length===1)throw Error('offline');
    }
  };
  const room=roomLibrary();
  await room.load('paper');await room.load('travel');
  assert.equal(requests.length,0);
  assert.equal(await room.load('parrot'),null);
  const [a,b]=await Promise.all([room.load('parrot'),room.load('parrot')]);
  assert.equal(a.src,'/library/stickers/parrot.webp');
  assert.equal(a,b);
  assert.equal(await room.load('parrot'),a);
  assert.equal(requests.length,2);
  const [thumb,preview]=await Promise.all([room.load('toyshop',true),room.load('toyshop',true)]);
  assert.equal(thumb,preview);
  assert.equal(thumb.src,'/library/stickers/previews/scene-toyshop.webp');
  assert.equal(room.images.has('toyshop'),false);
  assert.equal((await room.load('toyshop')).src,'/library/stickers/scene-toyshop.webp');
  assert.equal(await room.load('toyshop',true),thumb);
  assert.equal(requests.length,4);
  assert.equal(new Set(sets.map(s=>s.id)).size,sets.length);
  for(const id of ['parrot','banquet','carpet','boudoir','playroom']){
    const set=sets.find(s=>s.id===id);
    const meta=await sharp('public/library/stickers/'+set.file+'.webp').metadata();
    assert.ok(meta.width>=1600&&meta.height>=960);
  }
});

test('换表情保留衣帽，整身雨衣只替换帽子，旧存档不串用其他人物的衣橱',()=>{
  const [,boy,cat]=albumPlates(early),[swiss]=albumPlates(lane);
  const dress=(page,s,...ids)=>ids.forEach(id=>playPiece(page,s,byId(page,id)));
  const b=scene(boy);
  dress(boy,b,'rider','look-left','hat','look-right');
  assert.deepEqual(b.looks.billie,{outfit:'rider',hat:'hat',expression:'look-right'});
  surprise(boy,b,()=>0);
  assert.equal(b.looks.billie.expression,'look-right');
  const c=scene(cat);
  dress(cat,c,'side','bow','rain');
  assert.deepEqual(c.looks.kitty,{outfit:'rain',expression:'side'});
  dress(cat,c,'bonnet');
  assert.deepEqual(c.looks.kitty,{hat:'bonnet',expression:'side'});
  assert.deepEqual(scene(swiss,{looks:{front:{outfit:'daily'},profile:{expression:'white'}}}).looks,{front:{},profile:{}});
});
