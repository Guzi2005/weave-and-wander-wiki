import {regionSitesHTML} from '../public/library/article-toc.js';
import {withResearchPresets} from '../public/library/research-presets.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {countryFlagEmoji,renderWorldArticle,topologyGeometryPath,validateWorldMapData,worldCountryRoute} from '../public/library/world-map.js';

const readJson=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));

test('MNR country polygons are fully linked to UN M49 and render as SVG paths',async()=>{
  const [topology,data]=await Promise.all([readJson('../public/library/world-map.topo.json'),readJson('../public/library/world-m49.json')]);
  const {countries}=validateWorldMapData(topology,data);
  assert.equal(countries.length,212);
  assert.ok(countries.every(row=>/^\d{3}$/.test(row.m49Code)));
  const china=countries.find(row=>row.m49Codes.includes('156'));
  assert.equal(china.name,'中华人民共和国');
  assert.equal(worldCountryRoute(china),'world-156');
  const geometry=topology.objects['分国设色无底色'].geometries[china.featureIndex];
  assert.match(topologyGeometryPath(topology,geometry),/^M-?\d/);
  assert.match(topologyGeometryPath(topology,geometry),/Z/);
});

test('M49 country article uses official region hierarchy and retains composite map labels',async()=>{
  const data=await readJson('../public/library/world-m49.json');
  const china=renderWorldArticle('world-156',data);
  assert.match(china,/中华人民共和国/);
  assert.doesNotMatch(china,/亚洲/);
  assert.doesNotMatch(china,/东亚/);
  assert.match(china,/156/);
  assert.ok(renderWorldArticle('world-440',data).includes('href="#/atlas?country=lithuania&layer=counties"'));
  const palestine=renderWorldArticle('world-275',data);
  assert.match(palestine,/以色列\/巴勒斯坦/);
  assert.match(palestine,/ISR[\s\S]*PSE/);
  assert.doesNotMatch(palestine,/376、275|275、376/);
  assert.equal(renderWorldArticle('region-156',data),null);
});

test('country list flags use regional-indicator emoji and reject invalid codes',()=>{
  assert.equal(countryFlagEmoji('CN'),'🇨🇳');
  assert.equal(countryFlagEmoji('GB'),'🇬🇧');
  assert.equal(countryFlagEmoji(''),'');
  assert.equal(countryFlagEmoji('CHN'),'');
});

test('Japanese prefecture boundaries link to 47 pages and Kyoto only includes explicitly local records',async()=>{
  const [data,regions,shapes]=await Promise.all([
    readJson('../public/library/world-m49.json'),readJson('../public/library/japan-boundaries.json'),
    readFile(new URL('../public/library/japan-boundaries.svg',import.meta.url),'utf8')
  ]);
  const prefectures=regions.filter(row=>row.code.length===2);
  assert.equal(new Set(prefectures.map(row=>row.code)).size,47);
  const records=[
    {id:'crest',title:'纹族',place:'日本',blackSilk:{}},
    {id:'single',title:'旧樱纹',place:'日本',collection_id:'jp_sakura'},
    {id:'city-item',title:'京都市资料',source:{places:[{regionId:'world-392-26100'}]}}
  ];
  const japan=renderWorldArticle('world-392',data,records);
  assert.equal((japan.match(/href="#\/asset\/jp-kamon"/g)||[]).length,1);
  assert.doesNotMatch(japan,/#\/asset\/(?:crest|single)"/);
  for(const row of prefectures){
    const id='world-392-'+row.code;
    assert.ok(japan.includes('href="#/region/'+id+'"'));
    assert.ok(shapes.includes('id="jp-'+row.code+'"'));
    assert.ok(renderWorldArticle(id,data,records).includes('<h1>'+row.name+'</h1>'));
  }
  assert.ok(renderWorldArticle('world-392-26',data,records).includes('href="#/region/world-392-26100"'));
  const city=renderWorldArticle('world-392-26100',data,records);
  assert.doesNotMatch(japan,/来源网站|black-silk\/wordmark/);
  assert.doesNotMatch(city,/black-silk\/wordmark/);
  const sites=withResearchPresets([{kind:'websites',id:'second',title:'关联站点',nodeRefs:['#/region/world-392']}]).filter(row=>row.kind==='websites');
  const sidebar=regionSitesHTML('world-392',sites,'日本');
  assert.match(sidebar,/black-silk\/wordmark/);
  assert.match(sidebar,/关联站点/);
  assert.doesNotMatch(sidebar,/柳水町/);
  assert.doesNotMatch(regionSitesHTML('world-392-26100',sites),/柳水町|馬場染工業|公司地址与交通/);
  assert.equal(regionSitesHTML('world-392-01',sites),'');
  assert.ok(city.includes('href="#/asset/city-item"'));
  assert.doesNotMatch(city,/jp-kamon|旧樱纹/);
});

test('Natural Earth detail retains all M49 routes, border classes and Baltic geometry',async()=>{
  const [topology,data,original]=await Promise.all([
    readJson('../public/library/world-detail.topo.json'),readJson('../public/library/world-m49.json'),
    readJson('../public/library/world-map.topo.json')
  ]);
  const {countries}=validateWorldMapData(topology,data);
  assert.equal(countries.length,212);
  for(const name of ['已定国界','未定国界','停火线、军事分界线','地区界','地理背景']){
    assert.ok(topology.objects[name].geometries.length,name);
  }
  const lt=countries.find(row=>row.m49Code==='440');
  const pathFor=map=>topologyGeometryPath(map,map.objects['分国设色无底色'].geometries[lt.featureIndex]);
  const path=pathFor(topology);
  assert.ok(path.match(/[ML]/g).length>2*pathFor(original).match(/[ML]/g).length);
  // Check absolute positions after decoding TopoJSON's quantized deltas.
  const rings=path.split('Z').filter(text=>text.trim()).map(text=>
    [...text.matchAll(/[ML]([\d.-]+),([\d.-]+)/g)].map(match=>[Number(match[1]),Number(match[2])]));
  const {equalEarthPoint}=await import('../public/library/atlas-projection.js');
  function contains(location){
    const [x,y]=equalEarthPoint(location);
    let inside=false;
    for(const ring of rings){
      for(let i=1;i<ring.length;i++){
        const [x1,y1]=ring[i-1],[x2,y2]=ring[i];
        if((y1>y)!==(y2>y)&&x<(x2-x1)*(y-y1)/(y2-y1)+x1)inside=!inside;
      }
    }
    return inside;
  }
  assert.ok(contains([23.90,54.90]),'Kaunas');
  assert.ok(contains([25.28,54.69]),'Vilnius');
  assert.equal(contains([19.50,55.55]),false,'Baltic Sea');
  assert.equal(contains([24.11,56.95]),false,'Riga');
});

test('个人主页世界地图严格保留自然资源部原比例尺、争议地区中性填充与清晰国界/十段线样式', async () => {
  const [interestsJs, accountCss, mnr] = await Promise.all([
    readFile(new URL('../public/library/profile-interests.js', import.meta.url), 'utf8'),
    readFile(new URL('../public/account.css', import.meta.url), 'utf8'),
    readJson('../public/library/world-map.topo.json'),
  ]);
  assert.ok(interestsJs.includes("loadWorldMapData('mnr')"), 'uses MNR standard world topology');
  assert.ok(interestsJs.includes('profile-world-disputed') && interestsJs.includes('克什米尔地区'), 'fills disputed landmass neutrally');
  const [minX, minY, maxX, maxY] = mnr.bbox;
  assert.equal(Math.round(1000 * (maxY - minY) / (maxX - minX)), 625, 'MNR native aspect height is 625');
  assert.ok(accountCss.includes('aspect-ratio: 1000 / 625'), 'CSS matches undistorted MNR aspect ratio');
  assert.ok(accountCss.includes('.rm-world-border-national') && accountCss.includes('vector-effect: non-scaling-stroke'), 'national borders and ten-dash line stay legible');
  assert.ok(accountCss.includes('.rm-world-border-uncertain') && accountCss.includes('.rm-world-border-ceasefire'), 'distinct uncertain & ceasefire border styles');
});

test('个人主页支持地图查看/编辑切换、站点配色与滚轮缩放，以及隶书感小标题与工坊悬停显名', async () => {
  const [interestsJs, accountCss] = await Promise.all([
    readFile(new URL('../public/library/profile-interests.js', import.meta.url), 'utf8'),
    readFile(new URL('../public/account.css', import.meta.url), 'utf8'),
  ]);
  assert.ok(interestsJs.includes('data-editing="false"') && interestsJs.includes('data-world-editing="true"'), 'distinguishes view mode and edit mode');
  assert.match(accountCss, /--map-fresh-follow: var\(--sage\)/);
  assert.match(accountCss, /--map-fresh-visited: var\(--rust\)/);
  assert.doesNotMatch(interestsJs, /profile-world-note|底图采用/);
  assert.ok(interestsJs.includes("addEventListener('wheel'") && interestsJs.includes('data-zoom-action="reset"'), 'supports mouse wheel zoom and zoom controls');
  assert.ok(accountCss.includes('--profile-display-font: Ysabeau, "Wiki RunYuan 45W"'), 'defines RunYuan display font token');
  assert.match(accountCss, /\.profile-section-head h2\s*\{[^}]*var\(--profile-display-font\)/, 'section h2 uses lishu-feel display font');
  assert.match(accountCss, /\.profile-interests-head h2\s*\{[^}]*var\(--profile-display-font\)/, 'interests h2 uses lishu-feel display font');
  assert.match(accountCss, /\.profile-world-head h3\s*\{[^}]*var\(--profile-display-font\)/, 'world map h3 uses lishu-feel display font');
  assert.match(accountCss, /\.profile-work-link \.xp-work-thumb\s*\{[^}]*aspect-ratio:\s*1 \/ 1/, 'workshop thumbnails use square uncropped frame');
  assert.match(accountCss, /\.profile-work-meta\s*\{[^}]*opacity:\s*0/, 'workshop titles hidden by default');
  assert.match(accountCss, /\.profile-work-item:hover \.profile-work-meta[\s\S]*?opacity:\s*1/, 'workshop titles revealed on hover');
});

test('国家条目标题与可切换地图共用封面，保留原始 M49 及专用地图入口',async()=>{
  const data=await readJson('../public/library/world-m49.json');
  for(const row of data.countries){
    const html=renderWorldArticle('world-'+row.m49Code,data);
    assert.equal(html.match(/data-cover-country=/g)?.length,1,row.name);
    assert.match(html,/<header class="region-cover">[\s\S]*<h1>[^<]+<\/h1>[\s\S]*<\/header>/);
    assert.doesNotMatch(html,/class="lt-country-map"/);
  }
  for(const [code,key] of [['233','estonia'],['440','lithuania'],['156','china'],['356','world-356'],['275','world-376']]){
    assert.ok(renderWorldArticle('world-'+code,data).includes('data-cover-country="'+key+'"'));
  }
  for(const code of ['26','26100']){
    const page=renderWorldArticle('world-392-'+code,data);
    assert.ok(page.includes('data-cover-division="world-392-'+code+'"'));
    assert.doesNotMatch(page,/jp-division-map/);
  }
});

test('爱沙尼亚服饰四区关联历史教区，不覆盖行政县和 GREG',async()=>{
  const {mapEditions}=await import('../public/library/map-editions.js');
  const {dress,distribution}=mapEditions('estonia');
  const data=await readJson('../public/library/'+dress.file+'.geo.json');
  assert.equal(data.source.classification,dress.url);
  assert.deepEqual(data.features.map(f=>f.properties.name),['北部','西部','南部','群岛']);
  assert.equal(new Set(data.features.flatMap(f=>f.properties.parishes)).size,104);
  assert.ok(data.features[0].properties.parishes.includes('Simuna'));
  assert.equal(distribution.label,'历史分布（GREG，1960s初）');
});


test('国家封面按本地名称、英文名及三字母简称排版，图例和切换栏独立于地图',async()=>{
  const data=await readJson('../public/library/world-m49.json');
  const title=code=>renderWorldArticle('world-'+code,data).match(/<div class="region-cover-title">([\s\S]+?)<div class="region-cover-legend"/)[1];
  const ee=title('233');
  assert.match(ee,/爱沙尼亚[\s\S]*🇪🇪[\s\S]*Eesti[\s\S]*Estonia[\s\S]*EST/);
  assert.doesNotMatch(ee,/233|M49/);
  const us=title('840');
  assert.equal(us.match(/United States/g).length,1);
  assert.doesNotMatch(us,/🇺🇸/);
  assert.match(title('756'),/Schweiz/);
  for(const row of data.countries){
    const html=renderWorldArticle('world-'+row.m49Code,data);
    assert.ok(title(row.m49Code).includes('>'+row.isoAlpha3+'</abbr>'),row.name);
    assert.match(html,/region-cover-legend[\s\S]+?region-cover-map[\s\S]+?<\/div>\s*<div class="region-cover-switch"/);
  }
});

test('世界地图目录按洲列出每个国别地址，共用底图的条目各有入口',async()=>{
  const data=await readJson('../public/library/world-m49.json');
  const html=renderWorldArticle('abroad',data);
  const links=[...html.matchAll(/href="#\/region\/world-(\d{3})"/g)].map(m=>m[1]);
  assert.deepEqual(links.sort(),data.countries.flatMap(row=>row.m49Codes).sort());
  assert.equal(new Set(links).size,links.length);
  assert.equal(html.match(/class="world-directory-grid"/g).length,6);
  assert.match(html,/🇵🇸<\/span><span>巴勒斯坦/);
  assert.match(html,/🇮🇱<\/span><span>以色列/);
  assert.match(html,/🇪🇪<\/span><span>爱沙尼亚/);
});

test('海外一级区划沿用封面，按原区划代码聚焦并标注本地名称',async()=>{
  const {adminCountries}=await import('../public/library/adm1.js');
  for(const [code,country] of Object.entries(adminCountries)){
    for(const row of country.rows){
      const html=renderWorldArticle('world-'+code+'-'+row.id.toLowerCase(),{});
      assert.ok(html.startsWith('<header class="region-cover">'),row.id);
      assert.ok(html.includes('data-cover-country="'+country.key+'" data-cover-division="'+row.id+'"'),row.id);
      assert.match(html,/<bdi lang="[a-z]+">[^]*?<\/bdi>/);
      assert.equal(html.match(/<h1>/g)?.length,1);
      assert.doesNotMatch(html,/lang="undefined"|>undefined</);
    }
  }
  const minsk=renderWorldArticle('world-112-by-mi',{});
  assert.match(minsk,/lang="be".*Мінская вобласць.*lang="ru".*Минская область/);
  assert.match(renderWorldArticle('world-112-by-hm',{}),/Мінск<.*Минск</);
});

test('动态边界从发布版共享的 /library/ 加载，避免解析到版本化脚本目录',async()=>{
  const {adminCountries}=await import('../public/library/adm1.js');
  const source=await (await import('node:fs/promises')).readFile(new URL('../public/library/atlas-map-view.js',import.meta.url),'utf8');
  assert.doesNotMatch(source,/new URL\('\.\/'\+.*?\.geo\.json/);
  for(const {key,rows} of Object.values(adminCountries)){
    const geo=await readJson('../public/library/'+key+'.geo.json');
    const ids=new Set(geo.features.map(f=>f.properties.id));
    for(const row of rows)assert.ok(ids.has(row.id),row.id);
  }
});
