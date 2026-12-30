import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {applyCardPictures,cardPictures,coverPayload} from '../public/library/card-catalog.js';
import {cardCategories,imageNavigation} from '../public/library/image-navigation.js';
import {validSection,sectionPayload} from '../cloud/accounts.mjs';
import {placeTags,findTags} from '../public/library/place-tags.js';
import {bookmarkChains} from '../public/library/bookmark-tags.js';
import {cardPicture,cardSets,cardView} from '../public/library/playing-cards.js';
import {pieceAngle} from '../public/library/card-turn.js';
import {galleryImages,imageLibrary} from '../public/library/image-library.js';

test('Golly Misfitz 按服饰人物选录，同底图的牌面各有入口',()=>{
  const set=cardSets.find(s=>s.id==='golly-misfitz');
  assert.deepEqual(set.faces.map(p=>p.id),['1-3','1-5','1-6','2-3','2-4','2-5','2-6','3-5','3-6','4-2','4-4']);
  assert.equal(set.faces.find(p=>p.id==='3-5').title,'日本');
  const rows=set.faces.map(card=>({card,href:card.href,cover:card.cover}));
  assert.equal(galleryImages(rows,rows).length,11);
  for(const pic of set.faces){
    const [x,y,w,h]=pic.rect;
    assert.ok(x>=0&&y>=0&&x+w<=1200&&y+h<=pic.height);
    const {html}=cardView(new URLSearchParams(pic.href.split('?')[1]));
    assert.ok(html.includes('放大'+pic.title));
    const caption=html.match(/<figcaption[^>]*>(.*?)<\/figcaption>/s)[1];
    assert.ok(pic.depicted.length);
    assert.deepEqual([...caption.matchAll(/data-tag-id="([^"]+)"/g)].map(m=>m[1]),pic.depicted);
    assert.ok(caption.includes(pic.title));
    assert.doesNotMatch(caption,/伦敦|题材/);
    assert.doesNotMatch(html,/image-tabs|image-toolbar/);
  }
  const detail=plate=>cardView(new URLSearchParams('set=golly-misfitz&plate='+plate)).html.split('<figcaption')[1].split('</figcaption>')[0];
  assert.match(detail('1-5'),/world-756">瑞士/);
  assert.doesNotMatch(detail('1-5'),/world-826/);
  assert.match(detail('3-6'),/北美原住民<.*area-021/);
  assert.doesNotMatch(detail('rules'),/data-tag-id/);
  const old=cardView(new URLSearchParams('set=golly-misfitz&plate=4'));
  assert.ok(old.html.includes('放大布洛涅女孩'));
  const {html}=cardView(new URLSearchParams());
  assert.match(html,/image-tabs/);
  assert.ok(html.includes('box.jpg')&&html.includes('<svg'));
});

test('套牌页保留套名、国家标签及可展开的来源元数据',()=>{
  for(const suffix of ['','&plate=rules','&plate=1-3']){
    const {html}=cardView(new URLSearchParams('set=golly-misfitz'+suffix));
    assert.match(html,/<h1>Golly Misfitz<\/h1>/);
    assert.match(html,/href="#\/region\/world-826">英国<\/a>/);
    assert.doesNotMatch(html,/英国 · 伦敦|deck-note|<footer>|image-heading|ich-page/);
    assert.match(html,/<dl class="ich-facts deck-facts"[^>]*>.*<\/dl><div class="deck-text"><section data-ai-section="cards-golly-misfitz:edition"/s);
    const facts=html.match(/<dl [^>]*aria-label="元数据"[^>]*>([\s\S]*?)<\/dl>/)[1];
    for(const value of ['伦敦','The World of Playing Cards',cardSets[0].source])assert.ok(facts.includes(value));
    assert.doesNotMatch(facts,/来源作者|来源更新|Rex Pitts|2022-11-17/);
    assert.match(facts,/<a [^>]*>The World of Playing Cards ↗<\/a>/);
    assert.match(facts,/<dt>发行<\/dt>.*world-826.*city-gb-london.*C\. W\. Faulkner/);
    assert.doesNotMatch(facts,/<dt>发行地/);
  }
});

test('牌背按套复用，三套 Misfitz 共用原图并分别保存修订',()=>{
  const decks=cardSets.filter(set=>set.id.endsWith('-misfitz'));
  const backs=decks.map(set=>set.extras.find(pic=>pic.id==='back'));
  assert.equal(new Set(backs.map(pic=>pic.key)).size,3);
  assert.equal(new Set(backs.map(pic=>pic.original)).size,1);
  for(const set of decks){
    const back=set.extras.find(pic=>pic.id==='back');
    for(const face of set.faces)assert.equal(face.backs[0],back);
  }
  try{
    applyCardPictures([{id:backs[1].key,revision:1,changes:'[[0,"cover","/media/test.png"]]'}]);
    assert.equal(backs[1].cover,'/media/test.png');
    assert.equal(backs[0].cover,backs[0].original);
    assert.equal(backs[2].cover,backs[2].original);
  }finally{applyCardPictures([]);}
});

test('Misfitz 从头到脚逐片翻面，逆向播放时从脚先收回',()=>{
  const sides=ms=>[0,1,2].map(i=>pieceAngle(ms,i)>Math.PI/2?'背':'正').join('');
  const frames=[0,200,365,560];
  assert.deepEqual(frames.map(sides),['正正正','背正正','背背正','背背背']);
  assert.deepEqual(frames.reverse().map(sides),['背背背','背背正','背正正','正正正']);
  assert.equal(pieceAngle(0,0),0);
  assert.equal(pieceAngle(560,2),Math.PI);
});

test('Misfitz 整组翻面时横置三张同源牌背，单独查看牌背仍为原片',()=>{
  const sets=cardSets.filter(set=>set.id.endsWith('-misfitz'));
  assert.equal(sets.flatMap(set=>set.faces).length,59);
  const ids=new Set();
  for(const face of sets.flatMap(set=>set.faces)){
    const [back]=face.backs,[,,width,height]=face.rect;
    const html=cardPicture(back,false,false,{width,height});
    assert.ok(html.includes(`viewBox="0 0 ${width} ${height}"`));
    assert.equal(html.split(back.cover).length-1,1);
    const id=html.match(/<image id="([^"]+)"/)[1];
    assert.ok(!ids.has(id));
    ids.add(id);
    assert.deepEqual([...html.matchAll(/<use href="#([^"]+)" transform="translate\(([\d.]+) ([\d.]+)\) rotate\(90\)"/g)]
      .map(([,ref,x,y])=>[ref,Number(x),Number(y)]),[0,1,2].map(i=>[id,width,height/3*i]));
    assert.match(cardPicture(back),/^<img /);
  }
  const simple=cardSets.find(s=>s.id==='postcard-pavlishin').faces[0].backs[0];
  assert.equal(cardPicture(simple,false,false,{width:400,height:855}),cardPicture(simple));
});

test('卡牌和明信片的收录数位于最前一幅封面图内',()=>{
  for(const category of cardCategories){
    const {html}=cardView(new URLSearchParams('category='+category.id));
    for(const set of cardSets.filter(set=>set.category===category&&set.coverFaces)){
      const cover=html.split('data-cover-set="'+set.id+'">')[1].split('</div>')[0];
      const art=cover.split('<span class="deck-front"><span class="deck-art">')[1];
      assert.ok(art.includes('data-card-image="'+set.coverFaces.at(-1).key+'"'),set.id);
      assert.ok(art.includes('class="deck-count" aria-label="收录 '+set.faces.length+' 张"'),set.id);
    }
  }
});

test('卡牌分类、发行地层级、随附资料和说明书各条',()=>{
  const set=cardSets[0],{html}=cardView(new URLSearchParams('set='+set.id));
  assert.equal(findTags(placeTags,'London')[0].id,set.publisherPlaces[1]);
  assert.deepEqual(bookmarkChains(set.publisherPlaces.map(id=>'tag:'+id),placeTags),[[0,1]]);
  assert.match(html,/class="ap-bookmark-tag" data-primary-tag href="[^"]+topic=cards&amp;category=playing">卡牌/);
  const extras=html.match(/<nav class="deck-strip deck-extras"[^>]*>(.*?)<\/nav>/s)[1];
  assert.deepEqual([...extras.matchAll(/&plate=([^"]+)/g)].map(m=>m[1]),['box','back','rules']);
  assert.equal(set.rules.length,6);
  for(const word of ['12 枚','半副牌','换牌','出错牌','平分','变体玩法','整副牌'])assert.ok(html.includes(word));
});

test('影像只列卡片，两大类并列，火柴盒贴纸从栏目直接进入',()=>{
  const view=query=>cardView(new URLSearchParams(query)).html;
  assert.match(imageNavigation(),/>卡片<\/a>/);
  assert.doesNotMatch(imageNavigation(),/>卡牌<\/a>/);
  assert.deepEqual(cardCategories.map(c=>c.name),['卡牌','明信片']);
  assert.match(view(''),/火柴盒贴纸/);
  for(const category of cardCategories){
    const html=view('category='+category.id);
    assert.doesNotMatch(html,/火柴盒贴纸/);
    for(const set of cardSets)assert.equal(html.includes('href="'+set.href+'"'),set.category===category);
  }
  const labels=cardSets.find(s=>s.id==='ussr-1965');
  assert.equal(labels.faces.length,18);
  assert.equal(labels.category,undefined);
  assert.match(view('set=ussr-1965&plate=karelia-blue'),/放大卡累利阿（蓝版）/);
  assert.doesNotMatch(view('set=ussr-1965'),/卡牌|明信片/);
  assert.equal(cardSets.filter(s=>s.category?.id==='postcards'&&!s.postcardSeries).length,5);
  assert.equal(cardPictures.size,cardSets.flatMap(s=>s.images).length);
  for(const set of cardSets){
    assert.ok(view(set.href.split('?')[1]).includes(set.source));
    for(const pic of set.images){
      if(set.numbers)assert.ok(pic.original.startsWith('https://cdn.shopify.com/s/files/1/0855/7127/3032/files/'));
      else if(set.postalCover)assert.equal(pic.original,'https://www.limis.lt/api/media/image/190000006889891/190000007173278/false');
      else if(pic.linked){
        assert.equal(set.id,'warriors');
        assert.equal(pic.original,pic.originalUrl);
      }else assert.ok(existsSync('public'+pic.original),pic.original);
    }
  }
});

test('同底图卡牌独立矫正，保存后不二次裁切，恢复时保留版本',()=>{
  const [a,b]=cardSets[0].faces;
  const render=()=>cardView(new URLSearchParams(a.href.split('?')[1])).html;
  assert.equal(a.original,b.original);
  try{
    const input={id:a.key,revision:0,changes:[[0,'cover','/media/test.png']]};
    assert.ok(validSection(input));
    const apply=(changes,revision)=>applyCardPictures([{id:a.key,changes,revision}]);
    apply(sectionPayload(input),1);
    assert.match(render(),/<img data-card-image="card-picture:golly-misfitz:1-3" src="\/media\/test.png"/);
    assert.equal(b.cover,b.original);
    for(const changes of ['[[0,"cover",""]]','{','[[0,"cover","/media/../other.png"]]']){
      apply(changes,2);
      assert.equal(a.cover,a.original);
      assert.equal(a.revision,2);
      assert.match(render(),/<svg data-card-image="card-picture:golly-misfitz:1-3"/);
    }
  }finally{applyCardPictures([]);}
});

test('两套 Misfitz、奥地利九州和爱沙尼亚、蒙古服饰牌逐图对照原始扫描',async()=>{
  const sharp=(await import('sharp')).default;
  const tags=new Map(placeTags.map(n=>[n.id,n]));
  for(const [id,count] of Object.entries({'many-folk-misfitz':24,'national-misfitz':24,'trachten-quartett':36,ethnographic:16,'national-costume':33})){
    const deck=cardSets.find(s=>s.id===id);
    assert.equal(deck.faces.length,count);
    assert.equal(new Set(deck.faces.map(pic=>pic.key)).size,count);
    for(const pic of deck.faces){
      const {width,height}=await sharp('public'+pic.original).metadata();
      assert.deepEqual([width,height],[pic.width,pic.height]);
      const [x,y,w,h]=pic.rect;
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height);
      for(const [i,key] of pic.depicted.entries()){
        assert.ok(tags.has(key),key);
        if(i)assert.equal(tags.get(key).parentId,pic.depicted[i-1]);
      }
      const {html}=cardView(new URLSearchParams(pic.href.split('?')[1]));
      assert.ok(html.includes('aria-label="放大'+pic.title+'"'));
      assert.ok(!html.includes('undefined'));
    }
  }
  const many=cardSets.find(s=>s.id==='many-folk-misfitz');
  assert.deepEqual(many.faces[5].depicted,['world-826','gb-eng']);
  assert.deepEqual(many.faces[6].depicted,['area-150','lapland']);
  assert.equal(many.rules.length,6);
  assert.deepEqual(cardSets.find(s=>s.id==='trachten-quartett').faces[24].depicted,['world-040','at-7','at-7-local-1']);
});

test('爱沙尼亚牌盒和十六张牌各自透明裁切，扇排封面与管理员修订共用图像',()=>{
  const set=cardSets.find(s=>s.id==='ethnographic');
  assert.equal(set.images.length,17);
  const listing=()=>cardView(new URLSearchParams('category=playing')).html;
  const cover=listing().split('data-cover-set="ethnographic">')[1].split('</div>')[0];
  assert.equal((cover.match(/<clipPath /g)||[]).length,4);
  const detail=()=>cardView(new URLSearchParams('set=ethnographic&plate=box')).html;
  const html=detail();
  const ids=[...html.matchAll(/<clipPath id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,35);
  assert.equal(new Set(ids).size,ids.length);
  for(const pic of set.images){
    const [x,y,w,h]=pic.rect;
    assert.ok(x>=0&&y>=0&&x+w<=pic.width&&y+h<=pic.height);
    assert.match(pic.path,/^M.*Z$/);
    assert.ok(html.includes('d="'+pic.path+'"'));
  }
  const box=set.extras[0];
  try{
    applyCardPictures([{id:box.key,revision:1,changes:'[[0,"cover","/media/edited.png"]]'}]);
    assert.ok(listing().includes('/media/edited.png'));
    assert.ok(!detail().includes(box.path));
    assert.ok(detail().includes(set.faces[0].path));
  }finally{applyCardPictures([])}
  assert.ok(detail().includes(box.path));
});


test('卡片和卡牌两级封面用选定的服饰牌，牌盒垫底，展示牌不重复',()=>{
  const sets=cardSets.filter(s=>s.category?.id==='playing');
  for(const query of ['','category=playing']){
    const {html}=cardView(new URLSearchParams(query));
    for(const set of sets){
      const box=set.extras.find(p=>p.id==='box');
      const faces=set.coverFaces;
      assert.equal(faces.length,box?3:4,set.id);
      assert.equal(new Set(faces).size,faces.length,set.id);
      assert.ok(faces.every(p=>set.faces.includes(p)&&p.title!=='风景'),set.id);
      const cover=html.split('data-cover-set="'+set.id+'">')[1].split('</div>')[0];
      const keys=[...cover.matchAll(/data-card-image="([^"]+)"/g)].map(m=>m[1]);
      assert.deepEqual(keys,[box,...faces].filter(Boolean).map(p=>p.key),set.id);
    }
  }
  const front=id=>sets.find(s=>s.id===id).coverFaces.at(-1).title;
  assert.equal(front('trachten-quartett'),'女子');
  assert.match(front('african-renaissance'),/ Q$/);
  assert.match(front('bretagne'),/Pont-Aven/);
});

test('哥萨克封面只取完整牌，选图独立保存并复用矫正图，恢复默认保留版本号',()=>{
  const deck=cardSets.find(s=>s.id==='cossack');
  assert.deepEqual(deck.defaultCover.map(pic=>pic.title),['牌盒','Joker','♣5','♠7']);
  assert.ok(deck.defaultCover.every(pic=>pic.rect[3]>pic.rect[2]));
  const [box,joker,five,seven]=deck.defaultCover;
  const custom=[seven,box,deck.extras.at(-1),five];
  const payload=coverPayload(deck,custom);
  assert.ok(validSection(payload));
  assert.equal(payload.id,'card-cover:cossack');
  assert.equal(payload.revision,0);
  const row={id:payload.id,changes:sectionPayload(payload),revision:1};
  const edited={id:five.key,revision:4,changes:'[[0,"cover","/media/edited.png"]]'};
  try{
    applyCardPictures([row,edited]);
    assert.deepEqual(deck.coverParts,custom);
    assert.equal(deck.coverFaces.at(-1),five);
    for(const query of ['','category=playing']){
      const {html}=cardView(new URLSearchParams(query));
      const art=html.split('data-cover-set="cossack">')[1].split('</div>')[0];
      assert.deepEqual([...art.matchAll(/data-card-image="([^"]+)"/g)].map(m=>m[1]),custom.map(p=>p.key));
      assert.ok(art.includes('/media/edited.png'));
      assert.ok(html.includes('data-card-edit="'+seven.key+'"><a href="'+deck.href+'"'));
      assert.doesNotMatch(html,/data-pick-cover/);
    }
    const reset=coverPayload(deck,deck.defaultCover);
    assert.equal(reset.revision,1);
    assert.deepEqual(reset.changes,[]);
    assert.ok(validSection(reset));
    applyCardPictures([{...row,revision:2,changes:sectionPayload(reset)},edited]);
    assert.equal(deck.coverParts,deck.defaultCover);
    assert.equal(deck.coverRevision,2);
    assert.equal(five.revision,4);
    assert.equal(five.cover,'/media/edited.png');
    assert.throws(()=>coverPayload(deck,[box,joker,seven,seven]));
    assert.throws(()=>coverPayload(deck,[cardSets[0].faces[0],joker,five,seven]));
    for(const changes of ['{','{}','[]',row.changes.replace('2-4','2-6'),row.changes.replace('2-4','missing')]){
      applyCardPictures([{...row,changes}]);
      assert.equal(deck.coverParts,deck.defaultCover);
    }
  }finally{applyCardPictures([]);}
});

test('各套卡牌和明信片的主图例图可互换，组图不跨套',()=>{
  const sets=cardSets.filter(s=>s.defaultCover);
  const rows=sets.map(set=>{
    const input=coverPayload(set,set.defaultCover.slice().reverse());
    assert.ok(validSection(input));
    return {id:input.id,revision:1,changes:sectionPayload(input)};
  });
  try{
    applyCardPictures(rows);
    for(const set of sets)assert.deepEqual(set.coverParts,set.defaultCover.slice().reverse(),set.id);
  }finally{applyCardPictures([]);}
});

test('影像首页以代表图进入各栏目，筛选时保留紧凑的栏目导航',()=>{
  const page=query=>imageLibrary({records:[]},new URLSearchParams(query)).html;
  const nav=page('').match(/<span class="image-shelves"[\s\S]*?<\/nav>/)[0];
    assert.deepEqual([...nav.matchAll(/topic=([a-z-]+)"/g)].map(m=>m[1]),['illustrations','stamps','first-day-covers','cards','loose','tools','paintings','paper-dolls','dolls','textile-samples']);
  for(const set of cardSets.filter(s=>['golly-misfitz','ethnographic'].includes(s.id))){
    assert.ok(nav.includes('data-card-image="'+set.coverFaces.at(-1).key+'"'));
  }
  assert.doesNotMatch(page('source=cards'),/image-shelves/);
});

test('卡片按套系、散张和直属集合陈列，牌面与附属图版共享灯箱顺序',()=>{
  const view=query=>cardView(new URLSearchParams(query)).html;
  const root=view('');
  assert.equal(root.match(/<nav class="deck-shelf/g).length,3);
  assert.equal(root.match(/data-cover-set=/g).length,57);
  const prints=view('category=postcards');
  assert.equal(prints.match(/data-open-plate=/g).length,5);
  assert.equal(prints.match(/data-thumb=/g).length,5);
  assert.match(prints,/type="range"/);
  for(const set of cardSets.filter(s=>!s.postalCover&&s.category?.id!=='postcards')){
    const html=view('set='+set.id);
    assert.doesNotMatch(html,/<article|deck-layer/);
    assert.match(html,/<aside [^>]+id="deck-info" hidden>/);
    const order=Array.from(set.images.filter(pic=>!pic.pairedWith).keys());
    for(const attr of ['data-open-plate','data-thumb']){
      assert.deepEqual([...html.matchAll(new RegExp(attr+'="(\\d+)"','g'))].map(m=>Number(m[1])),order);
    }
    assert.equal((html.match(/data-ai-section=/g)||[]).length,Number(Boolean(set.excerpt))+Number(Boolean(set.rules))+Number(Boolean(set.context)));
    assert.match(html,/data-action="compare"/);
  }
});

test('蒙古套牌按国别陈列，厂商前嵌套中国与浙江，原套和收录量分别著录',()=>{
  const html=cardView(new URLSearchParams('set=national-costume')).html;
  const heading=html.match(/<header class="deck-heading">([\s\S]*?)<\/header>/)[1];
  assert.match(heading,/class="deck-count"[^>]*>33<\/span>/);
  assert.match(heading,/href="#\/region\/world-496">蒙古<\/a>/);
  assert.doesNotMatch(heading,/中国|浙江|33 张<|54 张/);
  assert.match(html,/<dt>印制<\/dt><dd>.*data-title-path.*>中国<\/a><a [^>]*href="#\/region\/330000">浙江<\/a>.*Wuyi Giant Colour Printing Co\., Ltd\.<\/span>/);
  assert.doesNotMatch(html,/<dt>印制地|图录公开的六幅合图|牌面未列/);
  assert.match(html,/<dt>全套<\/dt><dd>54 张<\/dd>/);
  assert.match(html,/data-content-origin="original"[^>]*>[\s\S]*?<blockquote [^>]*lang="en"[^>]*>All 54 cards [^<]*perhaps performing a religious Mongolian dance\.<\/blockquote>/);
  assert.ok(html.includes('Peter Burnett'));
  assert.deepEqual(bookmarkChains(['tag:world-156','tag:cn-zj'],placeTags),[[0,1]]);
});

test('卡牌入口按玩法分组，每套只出现一次，保留各组原顺序和直达链接',()=>{
  const view=query=>cardView(new URLSearchParams(query)).html;
  const playing=cardSets.filter(s=>s.category?.id==='playing');
  const groups=[...view('category=playing').matchAll(/<section class="deck-game">\s*<h2 class="deck-group" data-toc-title="([^"]+)">([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/g)];
  assert.deepEqual(groups.map(m=>m[1]),['拼人牌','四联牌','家庭牌','教育游戏牌','扑克牌']);
  const found=groups.map(([,title,heading,html])=>{
    const ids=[...html.matchAll(/data-cover-set="([^"]+)"/g)].map(m=>m[1]);
    assert.ok(heading.startsWith(title)&&heading.includes('aria-label="收录 '+ids.length+' 套"'));
    const members=playing.filter(set=>ids.includes(set.id));
    assert.deepEqual(ids,members.map(set=>set.id));
    for(const set of members)assert.ok(html.includes('href="'+set.href+'"'));
    return ids;
  });
  assert.deepEqual(found.slice(0,4),[
    ['golly-misfitz','many-folk-misfitz','national-misfitz'],
    ['trachten-quartett','kostuum-kwartet'],['happy-families'],['nationalities']
  ]);
  assert.deepEqual(found.flat().sort(),playing.map(s=>s.id).sort());
  for(const query of ['','category=postcards','set=many-folk-misfitz'])assert.doesNotMatch(view(query),/deck-by-play/);
});

test('卡牌封面与标题共用方形计数和套牌地域，每套简介有署名及原文链接',()=>{
  const view=query=>cardView(new URLSearchParams(query)).html;
  const directory=view('category=playing');
  assert.match(directory,/<input aria-label="每行列数"[^>]*value="4"><output>4 列<\/output>/);
  const playing=cardSets.filter(s=>s.category?.id==='playing');
  assert.equal(directory.match(/class="deck-count"/g).length,playing.length+1+5);
  assert.doesNotMatch(directory,/>\d+ (张|套)</);
  for(const set of playing){
    const html=view('set='+set.id);
    assert.ok(html.includes('cite="'+set.source+'">'+set.excerpt+'</blockquote>'));
    assert.ok(html.includes(set.excerptBy));
    const heading=html.split('</header>')[0];
    for(const id of [...set.locations,...(set.subjectPlaces||[])])assert.ok(heading.includes('data-tag-id="'+id+'"'),set.id);
    if(set.subject)assert.ok(heading.includes(set.subject),set.id);
    for(const id of set.publisherPlaces||[]){
      assert.ok(html.match(/<dl class="deck-imprint".*?<\/dl>/s)[0].includes('data-tag-id="'+id+'"'),set.id);
      if(!set.locations.includes(id)&&!set.subjectPlaces?.includes(id))assert.ok(!heading.includes('data-tag-id="'+id+'"'),set.id);
    }
    if(set.publisherPlaces?.length>1)assert.deepEqual(bookmarkChains(set.publisherPlaces.map(id=>'tag:'+id),placeTags),[Array.from(set.publisherPlaces.keys())]);
  }
});

test('卡片封面和套牌将主题、牌面地域与制作、众筹和品牌分行',()=>{
  const view=query=>cardView(new URLSearchParams(query)).html;
  const warriors=cardSets.find(s=>s.id==='warriors');
  for(const pic of warriors.faces)assert.deepEqual(pic.depicted,['world-840']);
  const [header,rest]=view('set=warriors').split('</header>');
  assert.match(header,/主题.*北美原住民.*>美国<.*美国文化.*民族与原住民/);
  assert.doesNotMatch(header,/乌克兰|SPCC|Kickstarter/);
  assert.match(rest,/^<dl class="deck-imprint".*设计、制造与发行.*乌克兰.*SPCC.*众筹.*Kickstarter.*2018 年.*<\/dl>/);
  assert.doesNotMatch(rest,/manufacturer\/spcc|theme\/kickstarter|<dt>站点档案/);
  const facts=rest.match(/<dl class="ich-facts deck-facts".*?<\/dl>/s)[0];
  assert.equal(facts.match(/The World of Playing Cards ↗/g).length,1);
  assert.ok(facts.includes('href="'+warriors.source+'"'));
  assert.match(rest,/<a class="rm-site-brand" href="#\/research\//);
  for(const query of ['','category=playing']){
    const cover=view(query).split('data-cover-set="warriors"')[1].split('</a>')[0];
    assert.match(cover,/北美原住民.*美国.*<\/small><small class="deck-origin">.*乌克兰/);
    assert.doesNotMatch(cover,/<a /);
  }
  const [okinawa,details]=view('set=okinawa').split('</header>');
  assert.match(okinawa,/日本.*冲绳/);
  assert.doesNotMatch(okinawa,/美国|Bicycle/);
  assert.match(details,/美国.*品牌.*Bicycle/);
  const [postcard,imprint]=view('set=postcard-tuck-9051').split('</header>');
  assert.match(postcard,/印度/);
  assert.doesNotMatch(postcard,/英国/);
  assert.match(imprint,/发行.*英国.*伦敦.*印制/);
  assert.match(view('set=ussr-1965'),/<dl class="deck-imprint"[^>]*>.*橙版.*巴尔瑙尔火柴厂.*蓝版.*鲍里索夫联合厂.*1965 年/);
});

test('二十二套图录按可见牌面计数，附图独立定位，可逐张编辑并在原图范围内裁切',async()=>{
  const sharp=(await import('sharp')).default;
  const counts={mongol:[18,2],'mongolian-playing-cards':[7,3],'nomadic-life':[21,1],
    'mask-dancing':[26,2],'african-renaissance':[20,5],'arab-2141':[18,2],
    bretagne:[17,3],'baralla-galega':[19,3],'black-white-whisky':[15,1],
    tahiti:[18,2],kazakh:[26,4],korchma:[12,1],maori:[16,2],cossack:[26,3],eastern:[22,2],
    'folk-cards':[14,6],georgia:[30,2],'schweizer-trachten':[39,12],'happy-families':[44,4],
    istorines:[19,1],cardon:[22,3],'folklore-169':[28,11]};
  const sizes=new Map(),tags=new Set(placeTags.map(p=>p.id));
  for(const [id,expected] of Object.entries(counts)){
    const set=cardSets.find(s=>s.id===id);
    assert.deepEqual([set.faces.length,set.extras.length],expected);
    const topic=id==='schweizer-trachten'?'Fashion & Costume':'Ethnic & Indigenous';
    assert.ok(set.topics.some(t=>t.name===topic),id);
    const html=cardView(new URLSearchParams('set='+id)).html;
    assert.ok(!html.includes('undefined'));
    for(const place of [...set.locations,...(set.subjectPlaces||[]),...(set.publisherPlaces||[])]){
      assert.ok(tags.has(place)&&html.includes('data-tag-id="'+place+'"'),place);
    }
    for(const pic of set.images){
      if(!sizes.has(pic.original))sizes.set(pic.original,await sharp('public'+pic.original).metadata());
      const {width,height}=sizes.get(pic.original);
      assert.deepEqual([pic.width,pic.height],[width,height]);
      const [x,y,w,h]=pic.rect;
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height,pic.key);
      assert.ok(html.includes('data-card-edit="'+pic.key+'"'));
      assert.equal(cardPictures.get(pic.key),pic);
    }
  }
  assert.equal(sizes.size,118);
});

test('卡牌引言署明图录，原文主题、地域、分组与实物说明分开著录',()=>{
  const view=q=>cardView(new URLSearchParams(q)).html;
  const intro=view('category=playing');
  assert.match(intro,/data-ai-section="cards-playing:intro" data-content-origin="translation">\s*<h2>引言<\/h2>/);
  assert.match(intro,/<p lang="zh-Hans">长久以来，纸牌上就描绘着世界各地的民族与传统习俗。<\/p>\s*<figure lang="en">/);
  assert.match(intro,/blockquote cite="https:\/\/www.wopc.co.uk\/explore\/theme\/ethnic\/">Playing cards have long/);
  assert.doesNotMatch(view('category=postcards'),/deck-intro/);
  const mongol=view('set=mongolian-playing-cards&plate=back');
  assert.match(mongol,/area-142[^>]*>亚洲<.*world-496[^>]*>蒙古</);
  assert.match(mongol,/放大牌盒/);
  assert.match(mongol,/deck-main[^>]*aria-label="放大牌背"/);
  assert.doesNotMatch(mongol,/<dt>印制|<dt>发行/);
  const mask=view('set=mask-dancing');
  assert.match(mask,/新加坡.*Sherson.*印制.*蒙古.*乌兰巴托.*Tul Co Ltd/);
  assert.match(mask,/♥Q  WHITE TARA/);
  const africa=view('set=african-renaissance');
  assert.match(africa,/科萨人 Xhosa/);
  assert.match(africa,/Nkosi’s Haven 致谢卡/);
  const arab=view('set=arab-2141');
  assert.match(arab,/东方主义/);
  assert.match(arab,/梅花　图阿雷格人/);
  assert.match(view('set=bretagne'),/♣D  Bigoudène/);
  assert.match(view('set=baralla-galega'),/西班牙.*加利西亚.*拉科鲁尼亚/);
  assert.match(view('set=black-white-whisky'),/日本.*京都.*Nintendo Playing Cards Co Ltd/);
});
