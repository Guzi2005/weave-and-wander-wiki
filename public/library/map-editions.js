import {fuLayer} from './fu-places.js';
import {workReference,citedWork} from './cited-works.js';
import {talveAreas,talveMap} from './cultural-areas.js';
import {languageText} from './web-reference.js';
import {estonianRegionIndex} from './estonian-regions.js';
import {gregRegion,gregLabel} from './greg.js';
import coverage from './atlas-coverage.json' with {type:'json'};
import {hasGreg} from './greg.js';
import additions from './atlas-countries.json' with {type:'json'};
import {costumeLocalities} from './costume-localities.js';
import {mapBooks} from './map-sources.js';
import {garmentLayer,latgalePlaces} from './latgale-places.js';

const editions={
  poland:{
    ethnic:['Zylik','PL-DPG-2016','据 2016 年版第 31 页附图概绘，按连续色区合并展示，图中列出的地方群体可能共享一个色区。'],
    costume:['PTL','PL-APSL','从波兰民族学会分册目录中选取可定位的地名。']
  },
  belarus:{
    ethnic:['Цітоў','BY-SUTD-2026','据 2026 年会议论文集第 176 页图 1 概绘。原图署名 В. С. Цітоў，以过渡带表示十九世纪至二十世纪初的六个历史民族志区域。本站沿过渡带中部概绘分界。'],
    costume:['Раманюк','BY-BNA-1981','米哈西·拉马纽克编著，明斯克 1981 年版。']
  },
  russia:{
    ethnic:['Манаков','RU-MANAKOV-14','据 А. Г. Манаков 2012 年论文第 27 页图 2 概绘，展示十一个主区，原图的 IIIа、Vа 两个次区分别并入 III、V。'],
    costume:['苏联科学院','RU-IEA-1967','据苏联科学院民族志研究所 1967 年版图集，主题为十九世纪中叶至二十世纪初的俄罗斯族农民服饰。']
  }
};
const gregNote='GREG 依据苏联《世界民族图集》整理 20 世纪 60 年代初的族群分布。同一族群跨国同色，混居区条纹表示多个族群共居，不表示人口比例，原图分类沿用当时的称谓。留白表示图源未覆盖，不代表无人居住。';
for(const {key} of Object.values(additions))editions[key]={distribution:['GREG','GREG-2010',gregNote]};
for(const [code,{key}] of Object.entries(coverage)){
  if(hasGreg(code))editions[key]={distribution:['GREG','GREG-2010',gregNote]};
}
editions.australia={distribution:['GREG','GREG-2010',gregNote]};
export const japanMap={key:'japan',type:'都道府县'};
editions.japan={distribution:['GREG','GREG-2010',gregNote+' 日本部分只列日本人和阿伊努人两类。北海道的五处阿伊努人图斑不代表其全部传统活动范围，原图也未单列琉球人。']};
export function mapEditions(country){
  const views={};
  if(country==='finland')views.culture=talveMap;
  if(country==='estonia')views.parishes={
    label:'历史教区（RA / EKI）',file:'estonia-parishes',
    url:'https://geoportaal.maaruum.ee/est/ruumiandmed/haldus-ja-asustusjaotus/ajalooline-haldusjaotus-p827.html',
    note:'爱沙尼亚国家档案馆与爱沙尼亚语言研究所的 Kihelkond kuni 1917 图层记录了 1917 年以前的历史教区（kihelkond）。这里保留原图层的 106 个地域单元，边界经简化。现行行政区划与传统服饰分区另列。'
  };
  if(country==='estonia')views.dress={
    label:'服饰分区（ER）',org:'rahvaroivas',file:'estonia-dress',url:'https://rahvaroivad.ee/regioonid',
    note:'依 Eesti Rahvarõivad 的北部、西部、南部、群岛四区目录，合并爱沙尼亚国家档案馆与爱沙尼亚语言研究所 1917 年以前的 104 个同名教区。本站概绘，未匹配的地方留白。'
  };
  if(country==='latvia')views.culture={
    label:'民族志区域（CSB）',file:'latvia-lands',url:'https://data.gov.lv/dati/dataset/vesturiskas-zemes',
    note:'拉脱维亚中央统计局依据《拉脱维亚历史地域法》附件及历史地图整理五个历史文化区。法定名称为历史地域（vēsturiskās zemes），与现行自治市、城市分界不同。本站简化了边界线。'
  };
  if(['latvia','estonia'].includes(country))views.fu=fuLayer(country);
  if(country==='latvia')views.textilebase=garmentLayer;
  const versions={...editions[country]};
  if(!versions.distribution&&(['poland','belarus','russia','china','lithuania',''].includes(country)||gregRegion(country))){
    versions.distribution=['GREG','GREG-2010',gregNote];
  }
  for(const [key,[suffix,id,note]] of Object.entries(versions)){
    const points=key==='costume'?costumeLocalities[country]:null;
    if(points&&!points.length)continue;
    const book=mapBooks.find(b=>b.id==='WW-BIB-'+id);
    const distribution=key==='distribution';
    const title=points?'服饰':'民族志区域';
    views[key]={label:distribution?gregLabel:title+'（'+suffix+'）',book,note,points,file:distribution?'greg':undefined};
  }
  if(country==='ireland')views.provinces={label:'传统省份（爱尔兰旅游局）',file:'ireland-provinces',
    url:'https://www.ireland.com/en-us/help-and-advice/practical-information/irelands-counties-and-provinces/',
    note:'按爱尔兰旅游局列出的郡与传统省份对应关系合并。阿尔斯特只显示共和国境内的卡文、多尼戈尔和莫纳亨三郡。'};
  return views;
}

export function mapSourceId(country,layer){
  if(country==='lithuania'&&layer==='ethnic')return 'ekgt';
  const view=mapEditions(country)[layer];
  return view?.org||view?.book?.org||'';
}

// Before GREG had a separate category, its public URLs used layer=ethnic.
export function resolveMapLayer(country,layer){
  const views=mapEditions(country);
  if(layer==='ethnic'&&editions[country]?.distribution)return 'distribution';
  return Object.hasOwn(views,layer)?layer:'';
}

// Research leads are separate from rendered layers. Topic maps and museum
// collections alone do not define the limits of a cultural region.
const culturalStudies={
  japan:['国立历史民俗博物馆 · 地域性研究','https://rekihaku.repo.nii.ac.jp/record/511/files/kenkyuhokoku_035_08.pdf#page=17','日本民俗学对地域类型与文化领域有不同划分。大林太良比较东西、南北及沿海文化，文化厅《日本民俗地图》第八卷则专论衣生活。'],
  estonia:['爱沙尼亚露天博物馆 · 导览','https://pood.evm.ee/en/toode/guide-to-the-estonian-open-air-museum/','馆内按北部、西部、南部和岛屿组织乡村建筑展陈。四区可用于比较聚落文化，展区布局本身不能确定地理界线。'],
  ukraine:['利沃夫大学 · 历史民族志分区研究','https://ojstest.lnu.edu.ua/bulletins/index.php/history/article/download/752/768#page=1','乌克兰历史民族志分区须结合地方文化与历史沿革考察。行政区和自然地理分区各有不同的划分依据。'],
  germany:['波恩大学 · 德国民俗地图集','https://www.iak.uni-bonn.de/de/museen/adv','图集按民俗项目绘制分布图。调查范围跨越今天的德国国界，各项习俗的分布也有差异。'],
  france:['欧洲与地中海文明博物馆 · 范热内普藏品','https://mucem.org/les-collections-du-mucem/explorez-les-collections/?author=Arnold+Van+Gennep','《法国民俗地图集》的调查问卷可用于追溯民俗采集方法，问卷本身未划定全国文化区。'],
  mongolia:['蒙古国立大学 · 巴达姆哈坦田野影像','https://catalog.num.edu.mn/cgi-bin/koha/opac-ISBDdetail.pl?biblionumber=139914','田野照片记录地方服饰、礼仪与日常生活。拍摄地点仅能定位个案。'],
  uk:['爱丁堡大学 · 苏格兰研究档案','https://sssa-search.is.ed.ac.uk/','档案收录苏格兰地方民俗资料，覆盖范围限于区域研究。'],
  ireland:['爱尔兰国家民俗收藏','https://www.duchas.ie/en/info/cbe-collections','地方民俗调查与传统四省的划分依据不同。地图中的传统省份单独列出。'],
  usa:['史密森学会 · 美洲印第安人国家博物馆','https://americanindian.si.edu/exhibitions/infinityofnations/arctic-subarctic.html','该展览按美洲原住民文化区组织馆藏。北极与亚北极等文化区跨越国界，适用范围限于相应的原住民文化。']
};

export function mapVersionSection(country,code,esc){
  const admin=country.source?'<a href="'+esc(country.source)+'">'+esc(country.credit)+'</a>':country.key==='japan'?'<a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html">日本国土交通省 · 国土数值信息 N03</a> · 2025-01-01':country.key==='latvia'?'<a href="https://www.geoboundaries.org/api/current/gbOpen/LVA/ADM1/">Geoportal of Latvia / geoBoundaries 2021</a> · CC BY 4.0。按 2025 年 7 月调整，将瓦拉克利亚尼并入马多纳。':country.key==='russia'?
    '<a href="https://www.geoboundaries.org/">geoBoundaries</a> · OpenStreetMap 贡献者 / Wambacher，ODbL 1.0':
    '<a href="https://www.naturalearthdata.com/downloads/10m-cultural-vectors/">Natural Earth 1∶1000 万一级行政区</a>';

  const scope={australia:'含六州及三个本土领地。AU-JBT 为本站代号。',uk:'按四个构成国合并。',ireland:'按共和国 26 个传统郡合并，地方政府辖区另有划分。',france:'含本土 13 个大区和 5 个海外大区。',finland:'含奥兰自治区。',usa:'含 50 州及华盛顿哥伦比亚特区。',ukraine:'含克里米亚自治共和国、基辅市和塞瓦斯托波尔市。'}[country.key]||'';
  const layers=[],books=new Map();
  const countryUrl='#/atlas?country='+country.key;
  const layer=(href,label,note)=>'<div class="edition-layer"><a href="'+href+'">'+esc(label)+'</a><p>'+note+'</p></div>';
  layers.push(layer(countryUrl,country.type==='行政区划'?country.type:country.type+' · 行政区划',admin+(coverage[code]&&!country.source?' 5.1.1，按图源版本展示。':'')+(additions[code]&&country.key!=='latvia'?' 5.1.1。':'')+scope));
  let index=country.key==='estonia'?estonianRegionIndex():'';
  if(country.key==='bulgaria'){
    const original='https://geography.bg/publication/magazines/item/691-vol10-1942-11';
    const appendix='https://www.tourism.government.bg/bg/node/6118';
    const names=[['多布罗加人','Добруджанци'],['色雷斯人','Тракийци'],['鲁普齐人','Рупци'],['波良齐人','Полянци'],
      ['巴尔干山区人','Балканци'],['绍普人','Шопи'],['马其顿人','Македонци']];
    index='<h3>瓦卡雷尔斯基的七组划分</h3>'+
      '<p>据保加利亚国家区域发展中心 2014 年报告转述，瓦卡雷尔斯基以方言和日常生活文化为依据，在当时的地域范围内区分七组。他指出，组与组之间的界线往往并不明确。'+
      '<a href="#/asset/WW-BIB-BG-NCRD-2014-7">[1] 附件七第 2 页「民族志划分」及图 1</a></p>'+
      '<details class="edition-index"><summary>历史分组名称（7）</summary><ul>'+
      names.map(([zh,bg])=>'<li>'+zh+' '+languageText(bg,'bg')+'</li>').join('')+
      '</ul><p>中文为图例译名。原刊目录按 1942 年第 10 卷著录，报告书目另记索非亚 1943 年。'+
      '<a href="#/asset/WW-BIB-BG-VAKARELSKI-X">[2] 原刊题录</a> · <a href="'+appendix+'">[1] 附件七第 5 页书目</a></p></details>'+
      workReference(original)+workReference(appendix);
  }
  if(country.key==='finland'){
    index='<details class="edition-index"><summary>芬兰民间文化区及分区（'+talveAreas.length+'）</summary><ul>'+
      talveAreas.map(area=>'<li><a href="'+esc(area.href)+'"><strong>'+esc(area.code+' · '+area.name)+'</strong>'+
        '<span>'+languageText(area.nativeName,'fi')+'</span></a></li>').join('')+
      '</ul><a href="'+talveMap.url+'">原图编号与芬兰语图例 · '+talveMap.locator+'</a></details>'+workReference(talveMap.url);
  }
  for(const [key,{label,book,note,points,url}] of Object.entries(mapEditions(country.key))){
    if(country.key==='finland'&&key==='culture'){
      layers.push(layer(esc(talveMap.href),label,esc(note)+' <a href="#/asset/'+talveMap.work+'?pdfPage=40">[1] '+talveMap.locator+'</a>'));
      continue;
    }
    if(!book){
      layers.push(layer(countryUrl+'&amp;layer='+key,label,esc(note)+' <a href="'+url+'">分区出处</a>'));
      continue;
    }
    books.set(book.id,book.chinese);
    layers.push(layer(countryUrl+'&amp;layer='+key,label,esc(note)+(points?'标记仅指示文献中的地点，不代表服饰流行范围。':'图面按本站底图裁切，界线仅供比较。')));
    if(points)index='<details class="edition-index"><summary>服饰地点（'+points.length+'）</summary><ul>'+points.map(p=>
      '<li><a href="'+esc(p.url)+'"><strong>'+esc(p.name)+'</strong><span>'+esc(p.nativeName)+'</span><small>'+esc(p.ref)+'</small></a></li>').join('')+
      '</ul>地点坐标来自 <a href="https://www.geonames.org/">GeoNames</a>（CC BY 4.0）。</details>';
  }
  if(country.key==='estonia')index='<p><a href="https://geoportaal.maaruum.ee/est/ruumiandmed/haldus-ja-asustusjaotus/ajalooline-haldusjaotus-p827.html">历史教区底图 · Kihelkond kuni 1917</a>（Rahvusarhiiv、Eesti Keele Instituut）</p>'+index;
  if(country.key==='latvia')index='<details class="edition-index"><summary>服饰著录地（Textilebase）</summary><ul>'+latgalePlaces.map(p=>
    '<li><a href="'+esc(p.href)+'">'+esc(p.label)+'</a> · <a href="'+esc(p.records)+'">相关展品</a></li>').join('')+
    '</ul><a href="https://reprexbase.eu/textilebase/Item:Q141">Textilebase Q141</a> · <a href="https://www.geonames.org/search.html?country=RU&amp;q=Pitalovo">GeoNames · Abrene</a></details>'+index;
  if(country.key==='poland')books.set('WW-BIB-FDCAP-1991','波兰民间舞蹈与服饰图集');
  if(country.key==='japan'){
    for(const book of mapBooks.filter(b=>b.country==='日本'))books.set(book.id,book.chinese);
  }
  const study=culturalStudies[country.key];
  const reading=study&&citedWork(study[1])?workReference(study[1]):study?'<h3>文化区研究</h3><p>'+esc(study[2])+' <a href="'+esc(study[1])+'">'+esc(study[0])+'</a></p>':
    country.key==='latvia'?'<p><a href="https://likumi.lv/ta/id/324253-latviesu-vesturisko-zemju-likums">《拉脱维亚历史地域法》及附件</a> · <a href="https://data.gov.lv/dati/dataset/vesturiskas-zemes">拉脱维亚中央统计局 · 历史地域边界数据</a></p>':'';
  const refs=[...books].map(([id,title])=>'<template data-source-site><div class="rm-toc-site"><small>参考图书</small><a href="#/asset/'+id+'">'+esc(title)+'</a></div></template>').join('');
  return '<section class="region-entry-section edition-panel" data-ai-section="world-'+code+':map-editions"><h2>地图版本</h2><div class="edition-layers">'+layers.join('')+'</div>'+index+reading+
    refs+'</section>';
}
