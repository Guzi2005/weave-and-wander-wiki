import {props,propsHref,propFilter} from './prop-catalog.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {accessionHTML} from './catalog-type.js';
import {languageText,additionalNames} from './web-reference.js';
import {titleTags,compactTags} from './title-tags.js';
import {downloadMenu,mountActionMenu} from './asset-detail-ui.js';
import {lineIcon} from './line-icons.js?v=download-types';
import {createArticleToc} from './article-toc.js';
import {institutionReference} from './institution-reference.js';
import {withResearchPresets} from './research-presets.js';
import {mountRelationEntry} from './relation-entry.js';
import {esc} from './region-entry-cards.js';
import {limisDetails} from './limis.js';
import {researchEntryHref} from './research-routes.js';
import {mountImageView} from './image-view.js';
import {openDialog,closeDialog,bindDialogMotion} from './lightbox-motion.js';
import table from '../assets/guide/props/lem-b-1799.json' with {type:'json'};
import plantStand from '../assets/guide/props/lem-b-2456.json' with {type:'json'};
import chair from '../assets/guide/props/lem-b-694.json' with {type:'json'};
import stool from '../assets/guide/props/lem-b-968.json' with {type:'json'};
import cabinet from '../assets/guide/props/lem-b-2164.json' with {type:'json'};
import kitchenCupboard from '../assets/guide/props/lem-b-2375.json' with {type:'json'};
import bookcase from '../assets/guide/props/lem-b-2457.json' with {type:'json'};
import tailorTable from '../assets/guide/props/lem-b-2162.json' with {type:'json'};

const guide=['游戏指南','#/guide'];
const resources=withResearchPresets();
const external=(url,title)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' ↗</a>';
const photoRef=(index,label)=>'<button type="button" data-photo-ref="'+index+'">'+esc(label)+'</button>';

export function propDirectory(tag){
  const rows=props.filter(p=>!tag||p.tags.includes(tag));
  const filters=['全部',...new Set(props.flatMap(p=>p.tags))];
  return breadcrumbHTML(guide,'模型资产')+'<header class="ap-detail-heading"><div class="ap-heading-copy"><h1>模型资产</h1>'+
    '<nav class="mp-asset-links" aria-label="按标签筛选">'+filters.map((label,i)=>
      '<a class="ap-bookmark-tag" href="'+esc(i?propFilter(label):propsHref)+'"'+
      ((i?tag===label:!tag)?' aria-current="page"':'')+'>'+esc(label)+'</a>').join('')+'</nav></div></header>'+
    '<div class="prop-grid">'+rows.map(p=>'<a class="prop-card" href="'+p.href+'">'+
      '<img src="'+p.cover+'" alt="'+esc(p.title)+'三维模型">'+
      '<strong>'+accessionHTML(p.accession)+esc(p.title)+'</strong>'+
      '<small>'+languageText(p.original,p.lang)+'</small>'+compactTags(p.tagPaths[0])+(p.date?compactTags([p.date]):'')+'</a>').join('')+
    (rows.length?'':'<p>暂无符合此标签的模型。</p>')+'</div>';
}

const records={
  'WW-LIMIS-LEM-B-1799':{
    data:table,
    facts:p=>[
      ['类别','桌子'],['制作年代',p.date],
      ['制作与使用','<span class="mp-card-tags">'+titleTags([['立陶宛',p.countryHref],['考纳斯县',p.areaHref],['考纳斯',propFilter('考纳斯')]])+'</span>'],
      ['尺寸','长 58 × 宽 37.7 × 高 76 厘米'],['材料','木材'],['工艺','锯切、刨削、成型'],
      ['保存状况','良好。略有磨损，局部有划痕。'],
    ],
    translation:'这张上过光的木制小桌用来放置收音机。前腿带有曲线造型，中部另设一层搁板，用来放东西，上方有一个小抽屉。铁路职工、画家约纳斯·阿列克谢尤纳斯（Jonas Aleksejūnas）曾在考纳斯使用这张小桌。',
    reconstruction:photo=>
      '<p>模型按馆录长、宽、高以米为单位制作。正面照用于确定抽屉、搁板和桌腿的比例，左前方照用于估算前腿两侧的曲线、桌面出沿及搁板下的侧撑。模型中，前腿在搁板上方向前弯出，在搁板处收回，近地面又逐渐前伸。搁板按一整块连续的板面建模，四角为桌腿留出位置。'+photo(0,'图 1')+'、'+photo(1,'图 2')+'</p>'+
      '<p>板厚、拉手尺寸和磨损程度为估算值。背面按可见框架简化，两张馆图中的抽屉均已合上，模型中的抽屉内部、木滑道和 16.4 厘米的拉出行程均为估算。木纹由程序生成，模型未嵌入馆图。</p>'
  },
  'WW-LIMIS-LEM-B-968':{
    data:stool,
    facts:p=>[
      ['类别','无靠背椅'],['制作年代',p.date],
      ['制作地','<a href="'+p.countryHref+'">立陶宛</a>'],
      ['尺寸','高 44.5 厘米，座面直径 34 厘米'],['材料','木材'],['工艺','锯切、刨削、雕切、车削'],
      ['保存状况','尚可。凳身涂有地板漆，已有磨损和蛀虫损伤。']
    ],
    translation:'凳子的圆形座面略向下凹。三条雕切成形的凳腿嵌接在中央一根车削而成的立柱上。这类无靠背椅配合钢琴和簧风琴使用，有时也见于手艺人的作坊。',
    reconstruction:photo=>
      '<p>总高和座面直径采用馆方尺寸。对照'+photo(0,'全貌照')+'，沿中柱车出的环线定位三条弧腿的上端，三根横撑从下部的圆柱段分别接到凳腿内侧。对照'+photo(1,'座面俯照')+'，做出圆边、浅凹和座心斜置的方形接缝轮廓。</p>'+
      '<p>腿厚、三足间距、座面凹深和底面轮廓按照片估算。照片未显示内部接合方式。漆面、划痕和虫孔用程序模拟，未将馆图用作贴图。</p>'
  },
  'WW-LIMIS-LEM-B-2164':{
    data:cabinet,
    facts:p=>[
      ['类别','餐具柜'],['制作年代',p.date],
      ['制作与购入','<span class="mp-card-tags">'+titleTags([['立陶宛',p.countryHref],['潘涅维日县',p.areaHref],['潘涅维日',propFilter('潘涅维日')]])+'</span>'],
      ['使用地','<span class="mp-card-tags">'+titleTags(['库皮什基斯区','斯科迪尼艾村'].map(t=>[t,propFilter(t)]))+'</span>'],
      ['尺寸','长 132 × 宽 62 × 高 160 厘米'],['材料','木材、玻璃、金属'],
      ['工艺','锯切、刨削、镂切、贴木皮、装玻璃'],['保存状况','良好。局部磨损。']
    ],
    translation:'餐具柜由上下两部分组成，上部宽 42 厘米，下部宽 62 厘米。下部有两扇门和两只抽屉。柜门内侧有印章，印文为「Baldų prekyba „DUB“ Panevėžys, turgaus g-vė」（DUB 家具商行，潘涅维日，市场街），门牌号辨认不清。抽屉内也有印章。上部有三扇门，两侧为木门，中间一扇镶有玻璃。门上方有一座拱形开放搁架。柜身贴有木皮，粘贴着镂切成形的植物纹和几何纹装饰。购于潘涅维日（Panevėžys），曾在库皮什基斯区的斯科迪尼艾村（Skodiniai）使用。',
    reconstruction:photo=>
      '<p>按馆录的长、宽、高建模，上下两部分的宽度分别按前后进深 42 和 62 厘米处理。对照'+photo(0,'闭合照')+'，上柜两侧木门各饰一枝长茎花，下柜两扇门各饰三朵花。以四块门板的内框校正透视，按花心、分枝和水滴形垂饰的位置复原轮廓。上柜中央为四瓣花，两侧各有一枚花苞。下柜中央为四瓣花，两侧为三瓣花。花瓣凹槽、交叠的枝叶和下缘卷叶均以立体结构表现。门框和内侧装饰压条逐级过渡至门芯。花瓶形轮廓以内的底面从门芯平面下凹约 4.5 毫米，花枝从凹底起浮，上柜的交叉飘带和下柜的卷叶在边缘接入门芯。凹深、浮雕厚度、漆色和磨损按照片估算。拱架和两侧弧形托板的空隙均已镂空。</p>'+
      '<p>'+photo(1,'下柜开启照')+'可见一层从左到右贯通的横搁板。上柜内部、抽屉盒与滑道、柜背、五金及板厚按可见轮廓估算。模型设定上柜三扇门各开 90°，下柜两扇门各开 92°，两只抽屉各可拉出 39.5 厘米。印章的位置和印面在照片中难以辨清，仅在描述中保留印文。木纹由程序生成。</p>'
  },
  'WW-LIMIS-LEM-B-2162':{
    data:tailorTable,
    facts:p=>[
      ['类别','桌子'],
      ['制作地','<span class="mp-card-tags">'+titleTags([['立陶宛',p.countryHref],['克莱佩达县',p.areaHref],['克莱佩达区',propFilter('克莱佩达区')]])+'</span>'],
      ['尺寸','长 167 × 宽 83 × 高 79 厘米'],['搁板','宽 66 厘米，离地 33 厘米'],
      ['材料','木材'],['工艺','锯切、刨削、雕切'],['保存状况','良好。']
    ],
    translation:'这是一张框架结构的桌子，带一只抽屉。桌下的腿间装有一层宽 66 厘米的搁板，距底部 33 厘米。桌面用五块木板钉合而成。曾由一位裁缝使用。',
    reconstruction:photo=>
      '<p>桌身长、宽、高及搁板宽度和高度采用馆录尺寸。对照'+photo(0,'正面照')+'，桌面沿长边拼合五块木板，前沿两端附近各有一处嵌木。下层搁板按两道纵向接缝分成三块，板端在四条桌腿处开缺口。屉面略偏右，四边斜削，保留照片中无外露拉手的外形。</p>'+
      '<p>馆图只显示抽屉闭合时的正面。板厚、背面、嵌木接合方式、屉盒和滑道按可见比例估算。模型中的抽屉可拉出 45.6 厘米，末端仍有 9.2 厘米留在滑道上。木纹、划痕和磨损由程序模拟。</p>'
  },
  'WW-LIMIS-LEM-B-2457':{
    data:bookcase,
    facts:p=>[
      ['类别','书柜'],['制作年代','约 1925 年'],
      ['制作地','<span class="mp-card-tags">'+titleTags([['立陶宛',p.countryHref],['考纳斯县',p.areaHref],['考纳斯',propFilter('考纳斯')]])+'</span>'],
      ['运抵地','<span class="mp-card-tags">'+titleTags([['奥贝利艾',propFilter('奥贝利艾')]])+'</span>'],
      ['尺寸','宽 80 × 深 42 × 高 185 厘米'],['材料','木材、玻璃、金属'],
      ['工艺','刨削、锯切、雕切、线脚成型、装玻璃、贴木皮'],
      ['保存状况','尚可。柜身有磨损和多处划痕，局部木皮剥落，有污渍。']
    ],
    translation:'这座书柜可以上锁。柜身贴木皮，装有一扇平开门。门上镶有两块玻璃，饰有雕刻的花卉，配一只小金属拉手。柜内装有宽大的搁板。书柜从考纳斯（Kaunas）运至奥贝利艾（Obeliai）后，曾由阿方萨斯·扎乌卡（Alfonsas Zauka）使用。',
    reconstruction:photo=>
      '<p>柜身按馆录尺寸复原。对照'+photo(0,'左前方馆图')+'，两片玻璃之间的竖梃、下部雕花板和左侧拉手随整扇门向右打开。下门板先刻出内凹的花形轮廓，再沿主茎向两侧分出四枝垂花，顶端的叶片呈扇形展开。</p>'+
      '<p>透过玻璃能看到上部三格。下部由木板遮挡，按两格推定，四块通宽搁板连同底板共形成五层置物空间。柜背、板厚、铰链、雕刻深度和木纹按照片估算，模型开门角度为 101°。</p>'+
      '<p>柜顶的绣花盖布单独建模。垂角上的紫花、绿叶、黄色菱纹和镂空边按馆图复原，柜顶看不见的部分按素面处理。为给柜门让位，展示时先将垂角翻回柜顶。图中的书和茶杯未纳入模型。</p>'
  },
  'WW-LIMIS-LEM-B-2375':{
    data:kitchenCupboard,
    facts:p=>[
      ['类别','厨房小柜'],['制作年代',p.date],['尺寸','长 82 × 宽 52 × 高 94 厘米'],
      ['材料','木材、金属'],['工艺','锯切、刨削、线脚成型、雕切、刻划、车削'],
      ['保存状况','尚可。柜身有磨损和多处划痕，局部漆层磨去，柜脚等处溅有蓝漆。']
    ],
    translation:'这件厨房小柜用来收放餐具、用具和其他物品。柜身有两扇可上锁的平开门，上方有一只可上锁的大抽屉。前脚经车削成形，正面两侧的装饰经过车削、雕切和刻划。藏品提供者说，这是父母留给他的遗物。',
    reconstruction:photo=>
      '<p>外形尺寸取自馆录。对照'+photo(0,'闭合照')+'，两侧装饰柱各有一对横向卷饰。卷饰下方和上方的弧面各刻一组菱格，靠近中央长方饰块的两端各有一道半圆弧和七道放射状刻痕。桌面按完整状态补齐破损的边缘，保留圆边轮廓和木纹。</p>'+
      '<p>'+photo(1,'开启照')+'显示抽屉侧板、右门内框和一块横搁板。模型将搁板贯通左右，两扇柜门各能打开 90°，整只抽屉最多拉出 33.3 厘米。柜背、屉盒深度、滑道、铰链位置和刻槽深浅按照片估算。漆色和磨损由程序模拟。</p>'
  },
  'WW-LIMIS-LEM-B-2456':{
    data:plantStand,
    facts:p=>[
      ['类别','花架'],['制作年代',p.date],
      ['木工',plantStand.manufacturers.map(m=>esc(m.title)).join('<br>')],
      ['制作地','<span class="mp-card-tags">'+titleTags([['立陶宛',p.countryHref],['考纳斯县',p.areaHref],['考纳斯',propFilter('考纳斯')],['Kauko al.',propFilter('Kauko al.')]])+'</span>'],
      ['使用地','<span class="mp-card-tags">'+titleTags([['考纳斯',propFilter('考纳斯')]])+'</span>'],
      ['尺寸','高 92 × 宽 68 厘米'],['材料','木材'],['工艺','锯切、刨削'],
      ['保存状况','良好。略有磨损，局部有划痕。浇花在木材上留下了许多水渍。']
    ],
    translation:'这是一件涂过漆的木制花架，架腿略向外倾斜。架上有四块放置花盆的托板，顶部一块，中部三块。曾在考纳斯市民的住宅内使用。',
    reconstruction:photo=>
      '<p>总高和总宽按馆录制作。对照'+photo(0,'左前方馆图')+'，四腿从顶框下方向外张开。左右托板处在同一高度，中央托板低一阶，四角开缺口避让架腿。</p>'+
      '<p>两侧托板下各有前后两根托木。对照'+photo(0,'馆图中的托木末端')+'，左边的斜面较长，右边在板下留有一截短直边，斜面较陡。两边的斜面都在接近平底处略微转圆。</p>'+
      '<p>细斜撑上端平切，抵住托木。左前方的斜撑下端可见短平边，靠腿处还有一道窄面。模型在这里收窄斜撑两侧，在腿上开浅槽承接。馆方仅有一张照片，槽形与深度、背面接法、进深、层间距和切角均为复原估算。木纹、漆色和水渍由程序模拟。'+photo(0,'核对接缝')+'</p>'
  },
  'WW-LIMIS-LEM-B-694':{
    data:chair,
    facts:p=>[
      ['类别','靠背椅'],['制作年代',p.date],
      ['制作地','<span class="mp-card-tags">'+titleTags([['立陶宛',p.countryHref],['泰尔夏伊县',p.areaHref],['普伦盖区',propFilter('普伦盖区')],['普伦盖',propFilter('普伦盖')]])+'</span>'],
      ['尺寸','高 103 × 宽 44 × 长 46.5 厘米'],['材料','木材'],
      ['工艺','锯切、刨削、雕切、钻孔'],['保存状况','良好。少量轻微划痕，局部漆层磨损。']
    ],
    translation:'这把靠背椅表面上漆，木质构件以胶粘合。座面略微内凹，用不同大小的钻头钻出圆圈和五角星装饰。椅子由普伦盖（Plungė）的一位工匠制作。两次世界大战之间，这种椅子及相近款式的制作图纸曾在立陶宛广为流传。',
    reconstruction:photo=>
      '<p>按馆录总高建模。对照'+photo(0,'全貌照')+'，模型将 46.5 厘米作为前沿横向长度，44 厘米作为前后进深。两根后脚从近地处向座面下方收进，再向后斜伸至椅背。两根背板之间留空，下横档的底边起拱。</p>'+
      '<p>以'+photo(1,'椅面俯拍照')+'中的边框校正透视，逐孔定位。模型共开 141 个通孔，90 个小孔沿五角星轮廓和五条内线排列，51 个大孔组成外圈、角间的孔组和星心。孔径、座面下凹深度、后脚曲线和背面结构依据两张照片估算，木纹和磨损由程序模拟。</p>'
  }
};

function partControls(p){
  if(!p.parts)return '';
  const groups=p.parts.map(([label,...items])=>
    '<div role="group" aria-label="'+label+'"><span>'+label+'</span>'+
    items.map(([name,title])=>'<button type="button" aria-pressed="false" data-part="'+name+'">'+title+'</button>').join('')+'</div>');
  return '<div class="prop-actions" hidden>'+groups.join('')+
    '<div><button type="button" data-all="1">全部打开</button><button type="button" data-all="0">全部关闭</button></div></div>';
}

function heading(p){
  const names=additionalNames(p.title,[{text:p.original,lang:p.lang},{text:p.english,lang:'en'}],{inline:true});
  const option=(path,icon,label)=>'<a href="'+esc(path)+'" download>'+lineIcon(icon)+'<span>'+esc(label)+'</span></a>';
  const downloads=downloadMenu(
    option(p.model,'download-model',p.cloth?'书柜 GLB':'模型 GLB')+
    (p.cloth?option(p.cloth,'download-model','盖布 GLB'):'')+
    (p.game?'':option(p.model.replace(/\.glb$/,'.json'),'download-recipe','馆藏著录 JSON')+
    p.views.map(v=>option(v.photo,'images',v.label+' JPG')).join(''))
  );
  return '<header class="ap-detail-heading"><div class="ap-heading-copy">'+
    '<div class="ap-title-row"><h1>'+accessionHTML(p.accession)+'<span class="prop-name">'+esc(p.title)+'</span>'+names+'</h1>'+
    '<div class="ap-downloads">'+downloads+'</div></div>'+
    '<nav class="mp-asset-links" aria-label="标签">'+
    p.tagPaths.map(path=>titleTags(path.map(t=>[t,propFilter(t)]))).join('')+'</nav></div></header>';
}

function references(p,v,facts,cite){
  const museum=resources.find(r=>r.id===p.museum),site=resources.find(r=>r.id===p.site);
  return '<template data-source-site><section class="prop-facts" data-ai-section="'+p.id+':facts">'+
    '<h2>藏品信息</h2><dl class="kamon-metadata" aria-label="元数据">'+
    [...facts(p),['初始登记号',accessionHTML(v.primaryAccountingNo)],['目录编号','<span>'+v.id+cite+'</span>']]
      .map(([label,value])=>'<dt>'+label+'</dt><dd>'+value+'</dd>').join('')+'</dl></section></template>'+
    institutionReference(museum,'馆藏机构')+
    '<template data-source-site><div class="rm-toc-site"><small>来源站点</small>'+
    '<a class="rm-site-brand" href="'+researchEntryHref(site)+'"><img src="'+esc(site.logo)+'" alt="'+esc(site.title)+'"></a>'+
    '</div></template>';
}

function gamePropPage(p){
  return '<template data-source-site><section class="prop-facts" data-ai-section="'+p.id+':facts">'+
    '<h2>模型信息</h2><dl class="kamon-metadata" aria-label="元数据">'+
    '<dt>来源</dt><dd>Weave &amp; Wander</dd><dt>用途</dt><dd>员工休息</dd>'+
    '<dt>座位</dt><dd>3 席</dd><dt>格式</dt><dd>GLB</dd></dl></section></template>'+
    breadcrumbHTML(guide,['模型资产',propsHref],p.title)+heading(p)+
    '<div class="prop-pair prop-game" data-toc-title="三维模型">'+
    '<figure><div class="prop-stage"><div class="prop-canvas"></div><img src="'+p.cover+'" alt="长椅模型预览" draggable="false"></div>'+
    '<figcaption>'+p.views.map((v,i)=>'<button type="button" data-view="'+i+'">'+esc(v.label)+'</button>').join('')+
    '<button type="button" data-reset>复位</button><span data-hint role="status">正在载入模型…</span></figcaption></figure></div>'+
    '<section class="ap-detail-section" data-ai-section="'+p.id+':description"><h2>长椅与小睡</h2>'+
    '<p>长椅一端放着两只滚边靠垫，一只蓝底八角花，一只米色细条纹。长坐垫下的三只编织篮各对着一个座位。员工坐下时占一席，侧躺小睡时需要两个相邻的空位。</p>'+
    '<p><a href="#/guide?section=rest">游戏指南　长椅与小睡 →</a></p></section>';
}

function proofFigure(){
  return '<div class="prop-pair prop-proof" data-toc-title="叠合检验"><figure data-view="0">'+
    '<figcaption><div class="prop-modes" role="group" aria-label="叠合检验">'+
    '<button type="button" data-mode="photo"><span>实物</span>原图</button>'+
    '<button type="button" data-mode="overlay">叠合</button>'+
    '<button type="button" data-mode="model"><span>三维复刻</span></button>'+
    '<button type="button" data-mode="difference">差异</button></div>'+
    '<label>模型不透明度<input type="range" min="0" max="100" value="50"><output>50%</output></label>'+
    '<div class="prop-tools"><button type="button" data-image-zoom="out" aria-label="缩小">−</button>'+
    '<button type="button" data-image-zoom="in" aria-label="放大">＋</button>'+
    '<button type="button" data-reset data-image-zoom="reset">复位</button>'+
    '<button type="button" data-proof-open>放大原图</button></div>'+
    '<small data-hint role="status">正在载入模型…</small></figcaption>'+
    '<div class="prop-stage prop-photo" tabindex="0" aria-label="原图与模型叠合，滚轮或加减键缩放，放大后拖动或按方向键平移"><img alt="" draggable="false"></div>'+
    '<small data-credit></small><div class="prop-canvas" inert></div></figure></div>';
}

function mountProof(host,viewer,signal){
  const figure=host.closest('figure'),stage=figure.querySelector('.prop-photo');
  const controls=figure.querySelector('figcaption'),slider=controls.querySelector('input');
  const modes=controls.querySelectorAll('[data-mode]');
  let frame,mode,opacity=50;
  const stop=mountImageView(stage,stage.querySelector('img'),controls,null,next=>{
    frame=next;
    if(mode!=='model')viewer.setFrame(frame);
  });
  signal.addEventListener('abort',stop,{once:true});
  function show(next){
    const model=next==='model';
    if(mode==='model'&&!model)viewer.reset();
    if(model!==(mode==='model'))viewer.setFrame(model?{zoom:1,x:0,y:0}:frame);
    mode=next;
    figure.dataset.layer=mode;
    host.inert=!model;
    stage.inert=model;
    for(const button of modes)button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
    slider.value=mode==='photo'?0:mode==='overlay'?opacity:100;
    controls.querySelector('output').value=slider.value+'%';
    host.style.opacity=slider.valueAsNumber/100;
  }
  for(const button of modes)button.onclick=()=>show(button.dataset.mode);
  slider.oninput=()=>{
    opacity=slider.valueAsNumber;
    show('overlay');
  };
  show('overlay');
}

export function propPage(p){
  if(p.game)return gamePropPage(p);
  const {data:v,facts,translation,reconstruction}=records[p.id],info=v.inventoryInfo;
  const url='https://www.limis.lt/valuables/e/'+v.museum.id+'/'+v.id;
  const source={url,date:info.publicationDateTime.slice(0,10),modified:info.updateDateTime.slice(0,10)};
  const record={id:p.id,source,museumObject:{limis:v}};
  const cite='<sup><button type="button" data-prop-note aria-label="查看馆录出处">[1]</button></sup>';
  return references(p,v,facts,cite)+breadcrumbHTML(guide,['模型资产',propsHref],p.title)+heading(p)+
    (p.proof?proofFigure():'<div class="prop-pair" data-toc-title="实物与三维复刻">'+
    '<figure><button type="button" class="prop-stage prop-photo" aria-label="放大馆图"><img alt=""></button>'+
    '<figcaption><span>实物</span> '+(p.views.length===1?'<small data-view="0">'+esc(p.views[0].label)+'</small>':p.views.map((v,i)=>'<button type="button" data-view="'+i+'">'+esc(v.label)+'</button>').join(''))+'<small data-credit></small></figcaption></figure>'+
    '<figure><div class="prop-stage"><div class="prop-canvas"></div><img src="'+p.cover+'" alt="模型预览"></div>'+
    '<figcaption><span>三维复刻</span> <button type="button" data-drawer hidden>拉开抽屉</button>'+
    (p.cloth?'<button type="button" data-door hidden>打开柜门</button><button type="button" data-cloth hidden>隐藏盖布</button>':'')+
    (p.details||[]).map((v,i)=>'<button type="button" data-detail="'+i+'" hidden>'+esc(v.label)+'</button>').join('')+
    '<button type="button" data-reset>复位</button><small data-hint role="status">正在载入模型…</small></figcaption></figure>'+
    partControls(p)+'</div>')+
    '<section class="ap-detail-section" data-ai-section="'+p.id+':description" data-content-origin="translation" data-origin-url="'+url+'">'+
    '<h2>描述</h2><blockquote class="entry-original" lang="lt">'+esc(v.publicityInformation.replace(/<\/?p>/g,'').replaceAll('&nbsp;',' ').trim())+cite+'</blockquote>'+
    '<p>'+esc(translation)+cite+'</p></section>'+
    '<section class="ap-detail-section" data-ai-section="'+p.id+':reconstruction"><h2>复刻依据</h2>'+
    reconstruction(photoRef)+'</section>'+
    limisDetails(record,esc,{localViews:p.views})+
    '<footer class="rm-reference-footer"><details class="rm-sources"><summary>资料来源与许可</summary>'+
    '<ol><li tabindex="-1">'+esc(info.author.title)+' 编目，'+esc(v.museum.title)+'，'+external(url,v.title)+'，LIMIS，'+esc(v.inventoryNo)+'。见描述、制作、尺寸及保存状况各栏。发布与更新于 '+source.date+'，访问于 2026-12-30。</li></ol>'+
    '<p>馆图由 '+esc(v.museum.title)+' 提供，按 '+external(v.digitalObjectDataList[0].licence.link,'CC BY-NC-ND 4.0')+' 原样展示。图像许可仅适用于馆图。</p></details></footer>'+
    '<dialog class="prop-lightbox" aria-label="馆图放大"><div tabindex="0"><img alt="" draggable="false"></div>'+
    '<nav><button data-image-zoom="out" aria-label="缩小">−</button><button data-image-zoom="reset">原位</button>'+
    '<button data-image-zoom="in" aria-label="放大">＋</button><button data-close>关闭</button></nav></dialog>';
}

export function renderProps(view,path,params){
  const p=props.find(row=>row.href==='#'+path);
  document.title=(p?p.title:'模型资产')+' | W&W Wiki';
  const hostPage=document.createElement('div');
  hostPage.id='region-module';
  hostPage.innerHTML='<section class="rm-shell is-pattern-page is-asset-page"><article class="rm-article prop-page"></article></section>';
  view.replaceChildren(hostPage);
  const page=hostPage.querySelector('article');
  if(!p){
    page.innerHTML='#'+path===propsHref?propDirectory(params.get('tag')):'<p>模型资产不存在。<a href="'+propsHref+'">返回目录</a></p>';
    return;
  }
  page.innerHTML=propPage(p);
  const get=s=>page.querySelector(s);
  const events=new AbortController(),toc=createArticleToc([]);
  mountActionMenu(page,events.signal);
  mountRelationEntry(page,p.href);
  toc.mount(p.id,page);
  hostPage.addEventListener('click',event=>{
    if(event.target.closest('[data-prop-note]')){
      const panel=event.target.closest('.rm-article-toc.is-floating details');
      if(panel)panel.open=false;
      const sources=get('.rm-sources');
      sources.open=true;
      get('.rm-sources li').focus();
    }
    const ref=event.target.closest('[data-photo-ref]');
    if(ref){
      choose(Number(ref.dataset.photoRef));
      get('.prop-proof [data-mode="photo"]')?.click();
      (buttons[index]||get('.prop-photo')).focus({preventScroll:true});
      get('.prop-pair').scrollIntoView({block:'center'});
    }
  },{signal:events.signal});
  const photo=get('.prop-photo img'),host=get('.prop-canvas');
  const dialog=get('dialog'),stage=get('dialog div'),image=get('dialog img');
  const files=records[p.id]?.data.digitalObjectDataList;
  let viewer,stopImage,index=p.initial,disposed=false;
  const buttons=[...page.querySelectorAll('button[data-view]')];
  const details=[...page.querySelectorAll('[data-detail]')];
  function choose(i,detail){
    index=i;
    const v=p.views[i];
    buttons.forEach((button,j)=>button.setAttribute('aria-pressed',i===j));
    details.forEach(button=>button.setAttribute('aria-pressed',String(p.details[button.dataset.detail]===detail)));
    if(!photo){
      viewer?.view(i);
      return;
    }
    photo.src=v.photo;
    photo.alt=p.title+'（'+(detail?.label||v.label)+'）';
    photo.classList.toggle('is-detail',!!detail);
    if(detail){
      // Keep the original intact. Frame the same part of the closed photo
      // as the 3D camera, with the same extra space for narrow screens.
      const [x,y,height]=detail.photoFrame;
      const [w,h]=files[i].media.highestQualityImage.resolution.split('x').map(Number);
      photo.style.setProperty('--frame-height',h/height);
      photo.style.setProperty('--frame-shift','translate('+(-100*x/w)+'%,'+(-100*y/h)+'%)');
    }
    const info=files[i].descriptionMetadata.descriptionInfo;
    const byline=get('[data-credit]');
    byline.textContent=info.authors?.map(a=>a.title).join('、')||'';
    if(info.creationDateStr){
      const date=document.createElement('time');
      date.textContent=info.creationDateStr;
      byline.append(byline.textContent?'，':'',date);
    }
    viewer?.view(i,detail);
  }
  buttons.forEach((button,i)=>button.onclick=()=>choose(i));
  for(const button of details){
    const detail=p.details[button.dataset.detail];
    button.onclick=()=>choose(detail.view??p.initial,detail);
  }
  get('[data-reset]').onclick=()=>(p.game||p.details)?choose(p.initial):viewer?.reset();
  choose(index);
  if(dialog){
    bindDialogMotion(dialog);
    const openPhoto=get('[data-proof-open]')||get('.prop-photo');
    openPhoto.onclick=()=>{
      image.src=photo.src;
      image.alt=photo.alt;
      openDialog(dialog);
      stopImage=mountImageView(stage,image,get('dialog nav'));
      stage.focus();
    };
    // object-fit leaves transparent gutters inside the full-size image box.
    stage.onclick=event=>{
      if(stage.classList.contains('is-zoomed')||!image.naturalWidth)return;
      const rect=image.getBoundingClientRect();
      const fit=Math.min(rect.width/image.naturalWidth,rect.height/image.naturalHeight);
      if(Math.abs(event.clientX-rect.left-rect.width/2)>image.naturalWidth*fit/2||
         Math.abs(event.clientY-rect.top-rect.height/2)>image.naturalHeight*fit/2)closeDialog(dialog);
    };
    get('[data-close]').onclick=()=>closeDialog(dialog);
    dialog.onclose=()=>stopImage?.();
  }
  function fallback(){
    if(p.proof){
      const figure=host.closest('figure');
      figure.dataset.layer='photo';
      get('.prop-photo').inert=false;
      host.remove();
      for(const el of figure.querySelectorAll('.prop-modes,label,[data-image-zoom]'))el.hidden=true;
    }
    get('[data-hint]').textContent='三维视图暂时不可用';
    get('[data-reset]').hidden=true;
    for(const button of page.querySelectorAll('[data-drawer],[data-door],[data-cloth],[data-detail]'))button.hidden=true;
    if(p.parts)get('.prop-actions').hidden=true;
    if(p.game)buttons.forEach(button=>button.hidden=true);
  }
  import('./prop-viewer.js').then(({mountPropViewer})=>{
    if(disposed)return;
    viewer=mountPropViewer(host,p,fallback);
    viewer.view(index);
    if(p.proof)mountProof(host,viewer,events.signal);
  }).catch(error=>{console.error(error);fallback();});
  return ()=>{disposed=true;events.abort();toc.cleanup();viewer?.dispose();stopImage?.();dialog?.close();};
}
