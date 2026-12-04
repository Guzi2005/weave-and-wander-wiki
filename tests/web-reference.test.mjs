import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createStore} from '../lib/store.mjs';
import {buildServer} from '../server.mjs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {addFourDCultureRecords} from '../lib/fourdculture.mjs';
import {catalogText,languageRun} from '../public/library/catalog-type.js';
import {additionalNames,languageText,namedTitle,nameLines,readNameLines,referenceUrl,webReference} from '../public/library/web-reference.js';

test('按著录语言显示本名、英语及英美异名，保留用户原有的标题',()=>{
  const names=[{lang:'lt',text:'vyžos'},{lang:'en',text:'bast shoes'}];
  assert.equal(namedTitle('树皮编鞋（vyžos）',names),'树皮编鞋');
  assert.match(additionalNames('树皮编鞋（vyžos）',names),/lang="en">bast shoes/);
  assert.doesNotMatch(additionalNames('树皮编鞋（vyžos）',names),/🇬🇧/);
  assert.match(additionalNames('树皮编鞋（vyžos）',names),/🇱🇹.*lang="lt">vyžos/);
  assert.equal(namedTitle('关于 vyžos 的笔记（修订本）',names),'关于 <span class="catalog-latin" lang="lt">vyžos</span> 的笔记（修订本）');
  assert.equal(languageText('<编目>',undefined),'&lt;编目&gt;');
  const db={records:[]};
  addFourDCultureRecords(db);
  const trousers=db.records.find(record=>record.id==='WW-4DC-LT-TROUSERS');
  assert.match(additionalNames(trousers.title,trousers.names),/🇬🇧.*trousers.*🇺🇸.*pants/);
  assert.match(trousers.citations[0].passage,/pants/);
  for(const lang of ['en','en-GB','en-US','en-CA']){
    assert.equal(languageText('Sample',lang),`<span lang="${lang}">Sample</span>`);
    assert.doesNotMatch(webReference({title:'Sample',section:'Introduction',language:lang}),/entry-language-flag/);
  }
  assert.match(namedTitle('trousers',trousers.names),/🇬🇧/);
  assert.match(additionalNames('trousers',trousers.names),/🇺🇸/);
  assert.doesNotMatch(additionalNames('含 trousers 的标题',trousers.names),/🇬🇧|🇺🇸/);
});

test('来源著录保留规范地址，链接到页面段落或图注，已有锚点可作为后备',()=>{
  const source={author:'某机构',title:'Regional names',language:'en',site:'Collection',
    date:'2024-01-01',accessed:'2026-12-04',url:'https://example.org/research?q=a#chapter',passage:'A-B, fig. 1'};
  assert.equal(referenceUrl(source),'https://example.org/research?q=a#chapter:~:text=A%2DB%2C%20fig.%201');
  assert.equal(referenceUrl({...source,anchor:'figure1',passage:null}),'https://example.org/research?q=a#figure1');
  assert.equal(referenceUrl({url:'javascript:alert(1)'}),'');
  const html=webReference(source);
  for(const text of ['某机构','Regional names',' ↗','[EB/OL]','Collection','2024-01-01','2026-12-04','https://example.org/research?q=a#chapter'])assert.ok(html.includes(text));
});

test('既有编目可补入原页图注定位，并保留人工修改及其他网站的自建资料',()=>{
  const id='WW-4DC-LT-FIG-17';
  const fresh={records:[]};
  addFourDCultureRecords(fresh);
  const figure=fresh.records.find(record=>record.id===id);
  const previous={id,title:'校订标题',source:{site_id:'fourdculture',url:figure.source.url,title:'4DCulture · Lithuania'},media:[{originalUrl:figure.media[0].originalUrl,label:'校订图注'}]};
  const own={id:'WW-4DC-LT-VYZOS',title:'独立编目',source:{site_id:'another-site'}};
  const db={records:[previous,own]};
  addFourDCultureRecords(db);
  assert.equal(previous.title,'校订标题');
  assert.equal(previous.source.title,'Lithuania');
  assert.equal(previous.media[0].label,'校订图注');
  assert.match(previous.media[0].passage,/Figure 17/);
  assert.equal(own.names,undefined);
});

test('本地著录可新增或修改多语种名称，修改正文仅移除属于已删观察的事实引文',async t=>{
  const dir=mkdtempSync(path.join(tmpdir(),'ww-name-editor-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const seedFile=path.join(dir,'seed.json'),dataFile=path.join(dir,'data.json');
  const bibliography={title:'Lithuania',url:'https://example.org/source'};
  const independent={text:'译名依据',source:'译名表'};
  writeFileSync(seedFile,JSON.stringify({records:[{id:'WW-TEST',title:'旧条目',observations:['甲','乙'],citations:[
    bibliography,independent,{text:'甲',source:'旧版'},{text:'乙',source:'新版'}
  ]}],questions:[]}));
  const store=createStore({dataFile,seedFile});
  store.load();
  const names=readNameLines('lt | vyžos\nen-us | bast shoes');
  assert.deepEqual(readNameLines(nameLines(names)),names);
  assert.equal(names[1].lang,'en-US');
  for(const bad of [' | word','text','en | ','wrong_tag | word'])assert.throws(()=>readNameLines(bad));
  const created=store.create({title:'树皮鞋',names});
  assert.deepEqual(created.names,names);
  assert.throws(()=>store.patch(created.id,{names:[{lang:'en?',text:'trousers'}]}),/语种/);
  assert.deepEqual(store.get(created.id).record.names,names);
  const edited=store.patch('WW-TEST',{names,observations:['乙']});
  assert.deepEqual(edited.citations,[bibliography,independent,{text:'乙',source:'新版'}]);
  assert.deepEqual(store.patch('WW-TEST',{notes:'补记'}).names,names);
  assert.deepEqual(store.patch('WW-TEST',{names:[]}).names,[]);

  const university=withResearchPresets().find(r=>r.id==='kaunas-university-of-technology');
  const fields={title:university.title,kind:'institutions',institutionType:'大学',cover:university.cover,summary:'本地注释'};
  const server=buildServer(store,{auth:{current:()=>({role:'admin'})},mediaDir:path.join(dir,'media')});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const response=await fetch(`http://127.0.0.1:${server.address().port}/api/research/${university.id}`,{
    method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields)
  });
  assert.equal(response.status,200);
  const {resource:first}=await response.json();
  assert.equal(first.revision,1);
  assert.deepEqual(first.names,university.names);
  assert.deepEqual(first.sources,university.sources);
  assert.equal(first.logo,university.logo);
  assert.throws(()=>store.saveResearch(fields,university.id),/已被更新/);
  const updated=store.saveResearch({...fields,revision:1,names},university.id);
  assert.deepEqual(updated.names,names);
  assert.deepEqual(updated.sources,university.sources);
  store.load();
  assert.equal(store.researchResources().filter(r=>r.id===university.id).length,1);
});

test('多词拉丁原名保持连续，语种与文字分开处理',()=>{
  for(const [lang,text] of [['pl','Bory Tucholskie'],['lt','Mažoji Lietuva'],['uk-Latn','Kyiv'],['bg-Latn','Beli Mel'],['vi','Hà Nội']]){
    assert.equal(languageRun(text,lang),`<span class="catalog-latin" lang="${lang}">${text}</span>`);
  }
  assert.doesNotMatch(languageRun('Київ','uk'),/catalog-latin/);
  assert.doesNotMatch(languageRun('English words','en-US'),/catalog-latin/);
  assert.match(languageRun('Київ (Kyiv)','uk'),/Київ \(<span class="catalog-latin" lang="uk">Kyiv<\/span>\)/);
  assert.match(catalogText('The Bory Tucholskie Region',[],{pl:['Bory Tucholskie']}),/^The <span.*lang="pl">Bory Tucholskie<\/span> Region$/);
  assert.doesNotMatch(catalogText('KupiškioXYZ民族志博物馆'),/catalog-latin/);
  assert.match(catalogText('Kupiškio馆藏 <i>'),/&lt;i&gt;/);
});
