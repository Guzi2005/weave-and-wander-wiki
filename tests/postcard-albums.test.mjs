import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {tuckSite} from '../public/library/tuck-site.js';
import {cardPictures,cardSets} from '../public/library/card-catalog.js';
import {cardPicture,cardView} from '../public/library/playing-cards.js';
import {postcardBackFrame} from '../public/library/card-turn.js';
import {validSection} from '../cloud/accounts.mjs';

const view=query=>cardView(new URLSearchParams('category=postcards&'+query)).html;
const east=cardSets.find(s=>s.id==='postcard-pavlishin');
const national=cardSets.find(s=>s.id==='postcard-peoples-of-russia');

test('明信片逐张沿用正面画幅，异向地址面只转九十度，同向保留，含各版背面',async()=>{
  async function dimensions(pic){
    const {width,height}=await sharp('public'+pic.original).metadata();
    return {naturalWidth:width,naturalHeight:height};
  }
  let upright=0,rotated=0;
  for(const set of cardSets.filter(s=>s.postcardSeries)){
    for(const face of set.faces){
      const front=await dimensions(face);
      for(const back of face.backs){
        const frame=postcardBackFrame(front,await dimensions(back));
        const html=cardPicture(back,false,false,frame);
        assert.ok(html.includes('viewBox="0 0 '+front.naturalWidth+' '+front.naturalHeight+'"'));
        assert.match(html,/preserveAspectRatio="xMidYMid meet"/);
        assert.equal(html.split(back.cover).length,2);
        assert.equal(html.includes('rotate('),front.naturalHeight>front.naturalWidth);
        if(frame.rotate)assert.ok(html.includes(set===east?'rotate(-90)':'rotate(90)'));
        if(frame.rotate)rotated++;else upright++;
        assert.match(cardPicture(back),/^<img /);
      }
    }
  }
  assert.deepEqual([rotated,upright],[76,26]);
  const portrait={naturalWidth:600,naturalHeight:900};
  assert.equal(postcardBackFrame(portrait,portrait).rotate,false);
  assert.equal(postcardBackFrame({naturalWidth:900,naturalHeight:600},portrait).rotate,true);
});

test('TuckDB 逐张回链原件，封套不重复，地址面按藏品号和版本配对',async()=>{
  const sets=cardSets.filter(s=>s.site===tuckSite);
  assert.deepEqual(sets.map(s=>[s.faces.length,s.extras.length]),[[6,8],[6,10],[6,6],[6,8],[21,22],[6,7],[6,6],[12,15],[5,5]]);
  const seen=new Set();
  for(const set of sets){
    const html=view('set='+set.id);
    assert.ok(html.includes(tuckSite.logo)&&html.includes(set.source));
    assert.ok(tuckSite.relatedLinks.some(link=>link.href===set.href));
    assert.equal(html.match(/data-thumb=/g).length,set.faces.length+set.extras.filter(pic=>!pic.pairedWith).length);
    for(const pic of set.faces){
      assert.ok(pic.originalUrl.startsWith(tuckSite.url+'items/'+pic.id+'-'));
      assert.ok(!seen.has(pic.originalUrl));
      seen.add(pic.originalUrl);
      assert.ok(pic.backs.length);
      const {width,height}=await sharp('public'+pic.original).metadata();
      assert.equal(pic.ratio,width+'/'+height);
      for(const back of pic.backs){
        assert.equal(back.pairedWith,pic.id);
        assert.deepEqual(back.people,pic.people);
        assert.equal(back.originalUrl,pic.originalUrl);
        assert.equal(cardPictures.get(back.key),back);
        const plate=view('set='+set.id+'&plate='+back.id);
        assert.ok(plate.includes('href="'+pic.originalUrl+'"'));
        assert.ok(plate.includes('lang="en">'+pic.inscriptions[0]));
        assert.ok(!html.includes(back.original));
        assert.ok(validSection({id:back.key,revision:0,changes:[[0,'cover','/media/test.png']]}));
        const meta=await sharp('public'+back.original).metadata();
        assert.ok(meta.width>meta.height&&meta.width>=1200);
      }
    }
  }
  assert.equal(seen.size,74);
});

test('按片上族称分支和地名标注，职业、教别和地区旧称不自动生成族名',()=>{
  const face=id=>cardSets.flatMap(s=>s.faces).find(p=>p.sourceId===String(id));
  assert.deepEqual(face(94018).people,['切尔克斯人']);
  assert.deepEqual(face(94014).people,[]);
  assert.deepEqual(face(108688).people,['扬克顿苏人','苏族']);
  assert.deepEqual(face(108689).people,['苏族']);
  assert.deepEqual(face(108685).people,[]);
  assert.deepEqual(face(78371).people,['托达人']);
  assert.deepEqual(face(78366).people,[]);
  assert.ok(!face(78370));
  assert.match(view('set=postcard-tuck-8973'),/78370-some-galiant-pioneers-61st-regiment/);
  assert.deepEqual(face(117465).people,['希卡里亚阿帕奇人','阿帕奇人']);
  assert.deepEqual(face(117467).people,['梅斯卡莱罗阿帕奇人','阿帕奇人']);
  assert.deepEqual(face(48060).depicted,['world-800']);
  assert.deepEqual(face(48060).people,['阿乔利人']);
  for(const id of [68174,68177,69474,118581,118582,88374])assert.deepEqual(face(id).people,[]);
  assert.deepEqual(face(68173).backs.map(p=>p.title),['无寄外说明','有寄外说明']);
  assert.deepEqual(face(68174).backs.map(p=>p.title),['有寄外说明','无寄外说明']);
  assert.equal(new Set([140981,48065,137971].map(id=>face(id).backs[0].cover)).size,3);
});

test('明信片总数只含正面，散张独立浏览，套系不混入卡牌',()=>{
  const shelf=view('');
  assert.match(shelf,/aria-label="收录 118 张"/);
  assert.equal(shelf.split('href="#/asset/images-WW-RO-STOMFF-2065"').length,2);
  assert.equal(shelf.match(/data-cover-set=/g).length,11);
  assert.equal(shelf.match(/data-thumb=/g).length,5);
  assert.match(view('set=postcard-ukraine'),/放大身穿传统服饰的乌克兰女子/);
  for(const deck of [east,national]){
    assert.ok(shelf.includes(deck.href));
    assert.ok(!cardView(new URLSearchParams('category=playing')).html.includes(deck.href));
    const html=view('set='+deck.id);
    assert.ok(html.includes('data-ai-section="cards-'+deck.id+':context"'));
    assert.ok(html.includes(deck.source));
  }
  assert.equal(national.faces.length,11);
  assert.equal(national.faces.find(p=>p.id==='tatar').people.length,2);
  assert.ok(national.faces.every(p=>!p.backs.length));
  assert.match(view('set='+national.id),/全套 14 张/);
});

test('帕夫利申套系保留 23 对独立原件、16 个族名、封套内外及三语题记',async()=>{
  assert.equal(east.faces.length,23);
  assert.equal(new Set(east.faces.flatMap(p=>p.people)).size,16);
  assert.equal(east.images.length,48);
  const html=view('set='+east.id+'&plate=back-23');
  assert.match(html,/data-thumb="22"[^>]+aria-current="true"/);
  assert.equal(html.match(/data-thumb=/g).length,25);
  assert.match(html,/Негидальцы/);
  assert.match(html,/The Negidals/);
  assert.match(html,/ニギダリシ/);
  assert.ok(east.extras.some(p=>p.id==='wrapper')&&east.extras.some(p=>p.id==='imprint'));
  assert.deepEqual([4,13,9,15].map(n=>east.faces[n-1].inscriptions[0]),['Ороки','Орочи','Эвенки','Эвены']);
  for(const pic of east.faces){
    assert.equal(pic.backs.length,1);
    const [back]=pic.backs;
    assert.equal(back.pairedWith,pic.id);
    assert.equal(back.id,'back-'+pic.id);
    assert.equal(pic.inscriptions.length,3);
    assert.ok(!html.includes(back.original));
    assert.ok(html.includes(pic.thumbnail));
    const [a,b]=await Promise.all([pic,back].map(p=>sharp('public'+p.original).metadata()));
    assert.ok(a.height>3400&&b.width>3400&&Math.abs(a.width-b.height)<6);
  }
  for(const pic of [...national.images,...east.images]){
    assert.equal(cardPictures.get(pic.key),pic);
    assert.ok(validSection({id:pic.key,revision:0,changes:[[0,'cover','/media/test.png']]}));
    if(pic.thumbnail)assert.ok((await sharp('public'+pic.thumbnail).metadata()).width>600);
  }
});
