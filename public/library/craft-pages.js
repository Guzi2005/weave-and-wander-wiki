import {toolMap,placeTags} from './limis-tool-place.js';
import {spinningTools} from './lnm-spinning.js';
import {limisDetails} from './limis.js';
import {esc} from './region-entry-cards.js';
import {institutionReference} from './institution-reference.js';
import {researchEntryHref} from './research-routes.js';

const tool=n=>spinningTools.find(t=>t.slide===n);
const wheel=tool(28).record;
const button=(action,title)=>'<button type="button" data-craft="'+action+'">'+title+'</button>';
const stepper=button('play','开始')+button('step','单步')+button('slow','慢速');
const wheelOptions='<label>车腿<select data-variant="Legs"><option value="4969">原式四脚</option><option value="13488">多节车木</option></select></label>'+
  '<label>轮毂<select data-variant="Hub"><option value="4969">原式</option><option value="13488">束腰式</option></select></label>'+
  '<label>轮辐<select data-variant="Spokes"><option value="4969">十六辐</option><option value="13735">八辐</option></select></label>';
const available={
  wheel:stepper+button('bands','卸下带绳')+wheelOptions,
  loom:stepper+'<label>选花综<select data-shaft>'+[1,2,3,4,5].map(n=>'<option value="'+n+'">第 '+n+' 片</option>').join('')+'</select></label>',
  vat:button('lid1','开盖')+button('stir','搅染液')+button('dip','浸染')+button('wash','换布'),
  yard:'<label>选缸<select data-vat>'+['左前缸','右前缸','左后缸','右后缸'].map((s,i)=>'<option value="'+(i+1)+'">'+s+'</option>').join('')+'</select></label>'+
    button('cover','开盖')+button('stir','搅染液')+button('dip','浸染')+button('wash','换布')+
    button('vent','打开火床')+button('earth','查看剖面')+button('bay','收起窗架')
};
const meta={
  wheel:{
    facts:[['使用地',placeTags(tool(28))],['年代','20 世纪上半叶'],['高度','114 厘米'],['轮径','58 厘米'],['材料与工艺','木材、车削、雕刻'],['初始登记号',wheel.primaryAccountingNo]],
    sources:[
      ['立陶宛国家博物馆，LIMIS，LNM EM 4969，描述与尺寸',tool(28).source],
      ['Laima Lapėnaitė，纺纱工具展，第 26、28、31 页。演示影像由 Silvestras Samsonas 拍摄，CC BY-NC-ND 4.0',tool(28).reference.url],
      ['LNM EM 13488，斜座板卧式纺车',tool(27).source],
      ['LNM EM 13735，立式纺车',tool(29).source],
      ['Lietuvos nacionalinis muziejus，两幅馆图原样展示，CC BY 4.0',wheel.digitalObjectDataList[0].licence.link]
    ],
    description:'这是一台脚踏式立式木纺车，带有车削部件。四边形座板下有四条腿，两根立柱之间竖装十六辐大轮，上方固定一只线轴。曾在维尔纽斯使用。',
    reconstruction:[
      ['按两幅馆图定位轮轴、车架、踏板和后方曲柄。点击踏板或飞轮可启停，单步前进八分之一圈。卸下带绳后，踏板仍能带动大轮，纺翼与线轴停住。',1],
      ['馆图中没有装好的传动带。第 31 页视频演示的是卧式纺车。这里参考它的带路，推定为双带传动。大轮转一圈，纺翼转八圈、线轴转九圈，速比和曲柄行程均为模拟值。',2],
      ['“多节车木”和“束腰式”借鉴 EM 13488 的车腿与轮毂外形，调整轴长并保留本机四脚布局。',3],
      ['八辐轮参照 EM 13735，轮径适配本机。换件只用于试配，复位返回原式。',4]
    ]
  },
  loom:{
    facts:[['出土地','成都天回镇老官山二号汉墓'],['年代','西汉'],['出土模型','长 85、宽 26、高 50 厘米'],['推定工作尺度','长 5.10、宽 1.56、高 3 米'],['结构','滑框式一勾多综']],
    sources:[
      ['赵丰等，Antiquity 91（2017），表 1、图 4–6 及 Loom L.186 一节','https://doi.org/10.15184/aqy.2016.267'],
      ['中国丝绸博物馆，成都老官山汉墓出土提花织机的复原研究','https://www.chinasilkmuseum.com/ngcxg/info_11.aspx?itemid=28182'],
      ['中国丝绸博物馆，成都老官山汉代提花织机的复原研究，互动展示动画介绍','https://www.chinasilkmuseum.com/info_151.aspx?itemid=27981']
    ],
    description:'四台出土织机模型中，L.186 以滑框带动勾梁。移动有齿横杆选中花综，踏下轴蹑，滑框升起，勾梁随之提综。另有两片地综由滑轮与踏板控制。',
    reconstruction:[
      ['按论文的六倍工作尺度搭建。两侧分格各有十九格，表现留存的五片花综。选花综可直接移到该片的开口位置，单步查看选综、提综、投梭与打纬。',1],
      ['花综所在格、穿综分组、连动行程和梭筘动作按演示需要推定。经线用分组线束演示开口，布头配色仅用于辨认经纬。',2]
    ]
  },
  vat:{
    facts:[['原型','三浦染屋捐赠的堤烧蓝染瓮'],['资料地点','日本仙台'],['器高','约 80 厘米'],['口径','约 74 厘米'],['底径','约 26 厘米']],
    sources:[['仙台市文化财调查报告书第 375 集，PDF 第 12 页，蓝染用瓮尺寸及搅拌记录','https://sitereports.nabunken.go.jp/files/attach/4/4786/3485_1_%E4%BB%99%E5%8F%B0%E6%97%A7%E5%9F%8E%E4%B8%8B%E7%94%BA%E3%81%AB%E6%89%80%E5%9C%A8%E3%81%99%E3%82%8B%E6%B0%91%E4%BF%97%E6%96%87%E5%8C%96%E8%B2%A1%E8%AA%BF%E6%9F%BB%E5%A0%B1%E5%91%8A%E6%9B%B8.pdf#page=12']],
    description:'仙台的调查记录给出一件堤烧蓝染瓮的高、口径与底径，并记载了染工搅拌蓝液的做法。',
    reconstruction:[['按三个尺寸重建上宽下窄的中空器身。单缸独立陈列，缸腹曲线、可移木盖、搅棒和挂布架为工坊操作设计。浸染后提布显色，多次浸染逐步加深，颜色为示意。',1]]
  },
  yard:{
    facts:[['原型','日下田蓝染工房'],['所在地','日本栃木县益子町'],['原场地','常滑烧蓝染瓮 72 口'],['单瓮容量','180 升'],['复刻范围','四口缸与中央火床']],
    sources:[['益子町，藍染め甕場，文化财说明及现场照片','https://www.town.mashiko.lg.jp/cultural_property.php?code=4&mode=detail'],
      ['益子町，日下田邸（染色工房併用），梁架与竹顶棚','https://www.town.mashiko.lg.jp/cultural_property.php?code=1&mode=detail'],
      ['Japan House London，日下田正工房访谈与现场影像','https://www.japanhouselondon.uk/whats-on/aizome-indigo-dyeing-workshop-visit-conversation-with-higeta-tadashi/']],
    description:'日下田染坊西侧埋有七十二口常滑烧蓝染瓮。工匠用三和土夯实瓮周的地面，四瓮中央留一处火床。每年有半年在这里燃烧锯末或稻壳，维持蓝液发酵所需的温度。',
    reconstruction:[
      ['按现场照片复原一组四缸、坡口和削角拼板盖。内壁按每口 180 升推算，缸距、地下断面及木盖停放位置均为推定。查看剖面时沿前排缸心切开土层，保留完整陶瓮。',1],
      ['取一段临窗木构，表现梁架与竹排顶棚。窗格分档、晾纱杆和器具布置按游戏操作空间安排。',2],
      ['点击木盖可选缸并移开盖板，点击染液可浸染。每口缸都能搅动、下布、提布。连续浸染沿用同一块布，换布后清零。布料出缸后的显色是交互示意。',3]]
  }
};

export function craftPage(p,heading,breadcrumb,resources){
  const data=meta[p.craft],hasPhoto=p.craft==='wheel';
  const foot=i=>'<sup><button type="button" data-prop-note="'+i+'" aria-label="资料来源 '+i+'">['+i+']</button></sup>';
  const section=(key,title,body)=>'<section class="ap-detail-section" data-ai-section="'+p.id+':'+key+'"><h2>'+title+'</h2>'+body+'</section>';
  const source=resources.find(r=>r.id===p.site);
  const side='<template data-source-site><section class="prop-facts" data-ai-section="'+p.id+':facts"><h2>模型信息</h2><dl class="kamon-metadata">'+
    data.facts.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl></section></template>'+
    (hasPhoto?toolMap(tool(28))+institutionReference(resources.find(r=>r.id===p.museum),'馆藏机构')+
      '<template data-source-site><div class="rm-toc-site"><small>来源站点</small><a class="rm-site-brand" href="'+researchEntryHref(source)+'"><img src="'+esc(source.logo)+'" alt="LIMIS"></a></div></template>':'');
  const views=p.views.map((v,i)=>'<button type="button" data-view="'+i+'">'+v.label+'</button>').join('');
  const medium='<div class="prop-pair craft-stage '+(hasPhoto?'':'prop-game')+'" data-toc-title="三维复刻">'+
    (hasPhoto?'<figure><button type="button" class="prop-stage prop-photo" aria-label="放大馆图"><img alt=""></button><figcaption><span>实物</span>'+views+'<small data-credit></small></figcaption></figure>':'')+
    '<figure><div class="prop-stage prop-model"><div class="prop-canvas"></div><img src="'+p.cover+'" alt="模型预览"></div><figcaption><span>三维复刻</span>'+
    (hasPhoto?'':views)+'<button type="button" data-reset>复位</button><small data-hint role="status">正在载入模型…</small></figcaption></figure>'+
    '<div class="prop-actions" hidden>'+available[p.craft]+'<output data-motion></output></div></div>';
  const original=hasPhoto?'<blockquote class="entry-original" lang="lt">'+esc(wheel.publicityInformation.replace(/<\/?p>/g,' ').trim())+foot(1)+'</blockquote>':'';
  const info=wheel.inventoryInfo;
  const record=hasPhoto?limisDetails({id:p.id,museumObject:{limis:wheel},source:{url:tool(28).source,
    date:info.publicationDateTime.slice(0,10),modified:info.updateDateTime.slice(0,10)}},esc,{localViews:p.views}):'';
  return side+breadcrumb+heading+medium+section('description','描述',original+'<p>'+data.description+foot(1)+'</p>')+
    section('reconstruction','复刻依据',data.reconstruction.map(([t,i])=>'<p>'+t+foot(i)+'</p>').join('')+
      (hasPhoto?'<p>整机原型　<a href="'+esc(p.imageEntry)+'">'+p.accession+'</a>　<a href="'+researchEntryHref(resources.find(r=>r.id===p.exhibition))+'">纺纱工具展第 28 页</a></p>'+
        p.componentEntries.map(([href,part])=>'<p>'+part+'参考　<a href="'+esc(href)+'">'+spinningTools.find(r=>r.href===href).accession+'</a></p>').join(''):''))+
    record+'<footer class="rm-reference-footer"><details class="rm-sources"><summary>资料来源与许可</summary><ol>'+
    data.sources.map(([t,url])=>'<li tabindex="-1"><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(t)+'</a></li>').join('')+
    '</ol><p>访问于 '+(p.craft==='yard'?'2027-01-02':'2027-01-01')+'。模型独立绘制，外部图版与演示影像的权利归各自权利人。</p></details></footer>';
}
