import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {addFourDCultureRecords} from '../lib/fourdculture.mjs';
import {externalLinkMark} from '../public/library/external-link.js';
import {renderWorldArticle} from '../public/library/world-map.js';

test('站点条目保留已有资料，图版、出处与双向关联均可解析',()=>{
  const db={records:[{id:'personal',title:'手记'}]};
  addFourDCultureRecords(db);
  const records=db.records.filter(record=>record.source?.site_id==='fourdculture');
  const byId=new Map(db.records.map(record=>[record.id,record]));
  assert.equal(db.records.length,byId.size);
  assert.equal(new Set(records.map(record=>record.source.country)).size,5);
  for(const record of records){
    assert.match(record.source.url,/^https:\/\/platform\.4dculture\.eu\/portfolio-item\//);
    assert.ok(record.source.section && record.observations[0]);
    for(const id of record.related_ids)assert.ok(byId.get(id)?.related_ids.includes(record.id));
    for(const media of record.media){
      assert.ok(statSync(new URL('../public'+media.path,import.meta.url)).size>0);
      assert.ok(media.label && media.width>0 && media.height>0);
      assert.equal(new URL(media.originalUrl).hostname,'platform.4dculture.eu');
    }
  }
  assert.equal(records.filter(r=>r.source.country==='立陶宛'&&r.category==='地区').length,5);
  const map=JSON.parse(readFileSync(new URL('../public/library/world-m49.json',import.meta.url)));
  const article=renderWorldArticle('world-440',map,records);
  assert.ok(article.includes('#/region/world-440/ethno/aukstaitija'));
  assert.doesNotMatch(article,/资料状态|Beli Mel/);
  const shoes=byId.get('WW-4DC-LT-VYZOS');
  assert.ok(shoes.related_ids.includes('WW-4DC-LT-FIG-17'));
  assert.match(byId.get('WW-4DC-LT-FIG-17').media[0].label,/6623.*6624/);
  assert.equal(byId.get('WW-4DC-LT-MEDPADZIAI').media.length,0);
  shoes.title='已校订的名称';
  const before=structuredClone(db);
  addFourDCultureRecords(db);
  assert.deepEqual(db,before);
});

test('采集影像按藏品或图中内容题名，迁移时保留另行编写的名称和图注',()=>{
  const db={records:[]};
  addFourDCultureRecords(db);
  const plates=db.records.filter(record=>record.category==='图像'&&record.source.site_id==='fourdculture');
  assert.ok(plates.every(record=>record.media.length===1));
  const media=plates.flatMap(record=>record.media);
  assert.equal(media.length,83);
  assert.equal(new Set(media.map(item=>item.title)).size,83);
  assert.equal(new Set(media.map(item=>item.originalUrl)).size,83);
  assert.ok(media.every(item=>item.title && !/篇图|图\s*\d|无编号照片/.test(item.title)));
  const hat=db.records.find(row=>row.id==='WW-4DC-LT-FIG-15');
  const shirt=db.records.find(row=>row.id==='WW-4DC-LT-FIG-01');
  const oldCaption='图 15 · 毡帽，BKM GEK 4217。';
  hat.title='毡帽（立陶宛篇图 15）';
  hat.media[0].label=oldCaption;
  delete hat.media[0].title;
  hat.observations=[oldCaption,'后续校勘'];
  shirt.title='校订后的衬衫题名';
  shirt.media[0].title='用户给图像的标目';
  shirt.media[0].label='用户的图注';
  addFourDCultureRecords(db);
  assert.equal(hat.title,'Biržų地方博物馆“Sėla”藏高冠毡帽');
  assert.equal(hat.media[0].title,hat.title);
  assert.match(hat.media[0].label,/Biržų地方博物馆“Sėla”，BKM GEK 4217/);
  assert.deepEqual(hat.observations,[hat.media[0].label,'后续校勘']);
  assert.equal(hat.source.figure,'图 15');
  assert.ok(hat.citations.some(c=>c.author==='Biržų krašto muziejus „Sėla“'));
  assert.equal(shirt.title,'校订后的衬衫题名');
  assert.equal(shirt.media[0].title,'用户给图像的标目');
  assert.equal(shirt.media[0].label,'用户的图注');
});

test('馆名保留专名并翻译机构类别，旧图题与用户改题各自处理',()=>{
  const db={records:[]};
  addFourDCultureRecords(db);
  const shoes=db.records.find(r=>r.id==='WW-4DC-LT-FIG-17');
  const shirt=db.records.find(r=>r.id==='WW-4DC-LT-FIG-01');
  const clogs=db.records.find(r=>r.id==='WW-LIMIS-ZM-E-1819');
  shoes.title=shoes.media[0].title='库皮什基斯民族志博物馆藏两双树皮编鞋';
  shoes.media[0].label='两双编鞋的说明已由用户核实';
  shirt.observations=[shirt.media[0].label='图 1 · 衬衫，Kupiškis 民族志博物馆（KEM），GEK 135.823。'];
  clogs.title='木底鞋的自订题名';
  clogs.media[0].title='扎纳维凯博物馆藏黑皮无后帮木底鞋';
  clogs.media[0].label='扎纳维凯博物馆藏，ZM E 1819。黑色皮面以钉固定在木底上，鞋口有横带，后跟敞开。';
  addFourDCultureRecords(db);
  assert.equal(shoes.title,'Kupiškio民族志博物馆藏两双树皮编鞋');
  assert.equal(shoes.media[0].title,shoes.title);
  assert.ok(shoes.citations.some(c=>c.quote?.includes('Kupiškio etnografijos muziejus')));
  assert.equal(shoes.media[0].label,'两双编鞋的说明已由用户核实');
  assert.ok(shoes.citations.some(c=>c.author==='Kupiškio muziejus' && c.url==='https://kupiskiomuziejus.lt/apie-mus/'));
  assert.match(shirt.observations[0],/Kupiškio民族志博物馆（KEM）/);
  assert.equal(shirt.media[0].label,shirt.observations[0]);
  assert.equal(clogs.source.author,'Zanavykų muziejus');
  assert.equal(clogs.title,'木底鞋的自订题名');
  assert.equal(clogs.media[0].title,'Zanavykų博物馆藏黑皮无后帮木底鞋');
  assert.match(clogs.media[0].label,/^Zanavykų博物馆藏，ZM E 1819/);
});

test('四国的逐图记录尊重原始合版、地方归属及印刷来源',()=>{
  const db={records:[]};addFourDCultureRecords(db);
  const get=key=>db.records.find(row=>row.id==='WW-4DC-'+key);
  const perCountry={保加利亚:22,德国:14,希腊:11,葡萄牙:18};
  for(const [country,count] of Object.entries(perCountry)){
    const plates=db.records.filter(r=>r.category==='图像' && r.source.country===country);
    assert.equal(plates.length,count);
    for(const plate of plates){
      assert.ok(plate.source.figure && plate.source.passage);
      assert.ok(plate.related_ids.some(id=>db.records.find(r=>r.id===id)?.category!=='地区'));
      for(const place of plate.source.places||[]){
        const entry=db.records.find(r=>place.href==='#/asset/'+r.id);
        assert.equal(entry?.category,'地区');
        assert.ok(entry.related_ids.includes(plate.id));
      }
    }
  }
  assert.match(get('BG-FIG-11-12').source.figure,/11.*12/);
  assert.notEqual(get('DE-FIG-04A').media[0].originalUrl,get('DE-FIG-04B').media[0].originalUrl);
  assert.equal(get('BG-FIG-05').source.regionHref,'#/region/world-807');
  assert.equal(get('DE-FIG-12').source.regionLabel,'德国');
  for(const key of ['GR-FIG-10','GR-FIG-11','PT-FIG-WEDDING-DANCE']){
    assert.equal(get(key).source.regionHref,undefined);
    assert.deepEqual(get(key).source.places,[]);
  }
  assert.notEqual(get('DE-FIG-02').citations[0].title,get('DE-FIG-02').citations[1].title);
  const group=get('BG-SUKMAN');
  const editorRelated='WW-PERSONAL-TEST';
  group.related_ids=[editorRelated];
  group.media[0].label='校订后的村名';
  group.media[1].label='图 4｜General Inzovo 村的 sukman。图引自 Komitska、Borisova（2005）。';
  const oldBooks=get('DE-FIG-02').citations;
  get('DE-FIG-02').citations=[{author:oldBooks[0].author,title:oldBooks[0].title,notes:'我的书目备注'}];
  addFourDCultureRecords(db);
  assert.ok(group.related_ids.includes(editorRelated));
  assert.ok(group.related_ids.includes(get('BG-FIG-03').id));
  assert.equal(group.media[0].label,'校订后的村名');
  assert.equal(group.media[1].label,get('BG-FIG-04').media[0].label);
  assert.equal(get('DE-FIG-02').citations.length,3);
  assert.equal(get('DE-FIG-02').citations[0].notes,'我的书目备注');
});

test('外链标记按实际目标的源区分站内外',()=>{
  const page='https://wiki.test/index.html';
  for(const url of ['#/asset/one','/images/a.png','https://wiki.test/new','mailto:reader@example.org']){
    assert.equal(externalLinkMark(url,page),'');
  }
  assert.equal(externalLinkMark('https://platform.4dculture.eu/',page),' ↗');
});
