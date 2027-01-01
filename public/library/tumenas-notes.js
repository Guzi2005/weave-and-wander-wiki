import {limisImages} from './limis-images.js';
import {webReference} from './web-reference.js';
import {bookId,pdf,types} from './lt-xix.js';
import {chapters,commentary,motifPic,names} from './tumenas-motifs.js';

// One bibliography entry per book, with a separate return target for each citation.
function bookCitations(){
  let use=0;
  return function page(first,last=first){
    const label=first===last?String(first):first+'–'+last;
    return `<sup><a href="#lt-note-book" id="lt-ref-book-${++use}" data-lt-note="book" data-lt-pages="${label}" data-lt-pdf="${first-1}" aria-describedby="lt-note-book" aria-label="第 ${label} 页，查看文末引文">〔${label}〕</a></sup>`;
  };
}

export function tumenasReference(record){
  if(record?.id!==bookId)return '';
  return `<div class="lt-notes tm-book-notes">
    <div id="lt-note-book" tabindex="-1" data-lt-source="Vytautas Tumėnas，《立陶宛传统挑织带纹样：类型学与语义学》，Vilnius，Diemedis，2002">
      ${webReference({...record.source,site:'Vilnius: Diemedis, 2002. Lietuvos etnologija, 9. Lituanistika'},{compact:true})}
      <a data-lt-scan href="${pdf}" target="_blank" rel="noopener">原书扫描件</a>
      <a data-lt-return hidden aria-label="返回正文引用处">↩</a>
    </div><div role="tooltip" class="lt-tip" hidden></div></div>`;
}

function section(page,key,title,native,start,body) {
  return `<section class="ap-detail-section lt-reading" data-ai-section="${bookId}:${key}">
    <h2>${title}</h2><div class="tm-original" lang="lt">${native} ${page(start)}</div>${body}</section>`;
}

function table(caption,labels,rows){
  return `<div class="tm-scroll" tabindex="0" aria-label="${caption}"><table><caption>${caption}</caption><thead><tr>${labels.map(l=>'<th scope="col">'+l+'</th>').join('')}</tr></thead><tbody>${rows.map(([head,...cells])=>'<tr><th scope="row">'+head+'</th>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
}

function intro(page){
  return section(page,'reading-notes','前言','Pratarmė',11,`
    <p>在口传和亲手传授的技艺里，反复临摹前人的图样也是传递知识的方式。图梅纳斯把织工保留下来的旧形式与讲述图样时使用的词放在一起研究。书中的“原型”是他比较不同年代与地区的材料后提出的构形假说。${page(11,12)}${page(109)}${page(220,221)}</p>
    <p>这部专著由作者 1998 年在维陶塔斯大帝大学提交的民族学博士论文扩写而成。田野工作跨 1987–1998 年。书中地名、方言称呼与图版分散在正文、章末注和书后图录中。以下按原书章次译述，〔〕内为原书印页。${page(253)}${page(117,123)}${page(242,251)}</p>`)+
  section(page,'methods','导论','Įvadas',12,`
    <h3>研究对象与前人图录</h3>
    <p>作者研究的是从经线中挑出花纹的织带。主纹与地组织共用同一带面。广布于不同大陆的斜线几何纹，在织带上还受到带宽、挑线方式和重复次序的限制。${page(12,14)}${page(252)}</p>
    <p>表 II 把塔莫沙伊蒂斯夫妇《Lithuanian Sashes》中的风格化线图同原件图样配对。到称名研究时，作者又剔除了两份只有名字而没有相应图形的资料，分别列有 23 个和 46 个名称。${page(19,20)}${page(112)}</p>
    <h3>材料和抽样</h3>
    ${table('不同章节的计数对象',['材料','数量','取样范围与限制'],[
      ['研究总量','4,560 条','实物、照片和绘图。调查期间另有绘图或摄影记录的 180 条，其中 42 条为私人收藏。蓬斯克教区已不存的 16 条靠旧照片入考。'+page(27,28)],
      ['方法章','491 条','奥克施泰蒂亚 114，萨莫吉希亚 91，小立陶宛居民和库尔斯人 86。祖基亚、苏瓦尔基亚各选 100 条，优先取至少在三条带上出现的装饰。下文又记苏瓦尔基亚每五条抽一条，祖基亚每八条抽一条。'+page(31)],
      ['地区比较','444 条','第 81 页重复列出 114、91、86 三数，未列其余两组各自的条数。此处与第 31 页相差 47 条，两处数字并存。'+page(80,81)],
      ['地区百分比','按变体累计','先数一条带上同类符号有多少不同变体，再按地区汇总。分母是该地区各类的合计，不能换算成佩戴人数或有此纹样的织带条数。'+page(31)]
    ])}
    <p>早期藏品有的只有馆员按形制判定的地区。田野调查时，还能说出旧纹名的受访者主要是祖基亚和苏瓦尔基亚的年长妇女。五地都有图样可比，口述名称的覆盖面却窄得多。${page(28,29)}</p>`);
}

function forms(page){
  return section(page,'forms','Ⅰ　装饰形态的多样性','Ornamento formų įvairovė',47,`
    <h3>1　挑织带装饰的独立体系</h3>
    <p>民间对彩纹常用 <i lang="lt">margieji raštai</i>，作者从这一称法读出闪动、变化的感觉。图 1 将西伯利亚的两条挑织带与一条毛巾的带状装饰并置，图 3 又展示里加 12–14 世纪渔网浮子上的所有权标记。相同轮廓可以出现在不同材质和用途的物件上。${page(47)}${page(50,54)}</p>
    <p>地图 1 比较 18 世纪末至 20 世纪上半叶的四级分布密度。南部和西部祖基亚、苏瓦尔基亚、小立陶宛及萨莫吉希亚海岸较密。中部萨莫吉希亚等地虽少见织带，也留有构图复杂的实例。表 V 展示奥克施泰蒂亚早期的多纹带，表 VI 则列拉脱维亚例。${page(48,50)}${page(62,65)}${page(221)}${page(251)}</p>
    <h3>织法与年代</h3>
    <p>图梅纳斯认为，片织带常用偶数根线构成纹线，转入挑织后常见奇数根线。许多早期母题仍在使用。考古织带往往在同一循环里组合更多符号，近代民族志藏品则更讲究给单个符号加饰边、安排花地。作者因而反对把技术更新直接等同于构图日益复杂。${page(54,61)}${page(220,221)}</p>
    <h3>2　纹样特征与地域差异</h3>
    <p>一点占一根线，常用的十字高、宽各三根线。以带长为纵向，带宽为横向，沿纵、横、斜三向延伸这些基本形。五组轮廓分别为纯斜、纯横、斜横、纵横和三向混合。斜线见于各区，斜横与纵横组合在南部尤为突出。${page(70,71)}${page(79,80)}${page(256)}</p>
    <p>表 X–XVIII 顺次比较单线、压缩单线、以底色勾边、细线随形、复线、宽线开格、耙齿、点饰与锯齿。文字另有一支，亲友祝愿或流行歌曲的词句可贯穿全带，也能与纹饰相间，见彩图 V 第 4–9 例。${page(74,79)}</p>
    ${table('五个民族志区域的构图与常见纹样',['区域','类型数¹','地区实例与图版'],[
      ['祖基亚','28','菱形 12.5%，小玫瑰 9.25%。表 XX 第 2 图在菱形间穿插横向折线，第 5 图将玫瑰置入网格。棋盘错排、斜向回折也很突出。'+page(82)+page(86)+page(223)],
      ['奥克施泰蒂亚','16','小十字 15%，小玫瑰 14%，小耙 7%。常见窄边和单一主纹栏，中等间隔最常见。西部还保存了多种对称法混排的长带。'+page(82,83)+page(96)+page(222)+page(256)],
      ['苏瓦尔基亚','35','小云杉 7%，带钩屋顶 8%。表 XXI 有耙齿蛇、相向并加横档的云杉、带钩折端的半卍形。五栏 ABCBA 布局见彩图 VIII 第 3 例。'+page(82)+page(86,87)+page(257)],
      ['萨莫吉希亚','16','菱形 16%，四个 V 组成的十字 8%。宽素边夹单栏与三栏并见。沿海还见两栏 AB、三栏各不相同的 ABC。'+page(82,83)+page(222)+page(256,257)],
      ['小立陶宛','21','小蛇 16%，双顶伸枝菱形 14%。表 XXII 的蛇纹有 34 个变体，多为双联形，心形有 17 个变体。多纹带中可连续转换对称方式。'+page(82,84)+page(87,90)+page(222)]
    ])}
    <small>¹ 类型数照录结论第 8 项，跨区重见。表 XIX 第 33 类在萨莫吉希亚栏留白，第 34 类记 3%，而次页文字称当地未见第 34 类。${page(84,85)}${page(221)}　<a href="#/asset/WW-PAT-LT-10">五区地图与表 XIX 全部 37 类图样</a></small>
    <h3>构图、花地与节奏</h3>
    <p>作者按断续与连续两类边饰讨论对称。断续类归纳八种结构，连续类七种，一条带可兼用两类。沿带长展开的纹栏有单栏、AB、ABA、ABC 和 ABCBA 等排列。纵向色条会将同一个符号分成几块，也能恰好分隔纹栏。横向换色则可在新一组花纹开始时划出边界。${page(94,98)}${page(222,223)}</p>
    ${table('沿带长测量两枚主纹之间的底纹',['节奏','底纹长 ∶ 主纹长','原书实例与分布'],[
      ['疏','1 ∶ 1','表 XIV 第 3、6–11 例。苏瓦尔基亚、萨莫吉希亚较常见。'+page(77)+page(96)],
      ['中','0.5 ∶ 1','表 XIV 第 2、12 例。五区都有，以奥克施泰蒂亚突出。'+page(77)+page(96)],
      ['密','＜ 0.5 ∶ 1','表 X 第 4、5、9–11 例。祖基亚与小立陶宛常见。'+page(75)+page(96)]
    ])}
    <p>计算花和地中不同的符号，1–2 个归少纹，3–6 个归杂纹。超过 6 个时再看循环，次序固定的归多纹，次序不固定的称 <i lang="lt">šimtaraštės</i>（百纹带）。同一母题还可反向或翻转花地。作者以此区分 26 种构图。${page(98,105)}</p>
    <dl class="lt-repeat"><dt>+A　+A　+A　+A</dt><dd>同向相接，或以素地、线隔开。${page(98)}</dd><dt>+A　+V　+A　+V</dt><dd>同一母题正立、倒置相间。${page(99)}</dd><dt>+A　−A　+A　−A</dt><dd>花与地轮流显出同形。翻到双面带背面，花地互换。${page(98,99)}</dd></dl>`);
}

function meanings(page){
  const row=no=>{
    const t=types[no-1];
    return [motifPic(t)+'<br>'+no+'　'+t.zh,'<i lang="lt">'+t.lt+'</i><br>'+names(t)+page(t.page+1),commentary(no,page)];
  };
  return section(page,'semantics','Ⅱ　意义与神话世界','Reikšmės ir mitinis pasaulis',109,`
    <h3>1　织带符号的语义环境</h3>
    <h4>谁给花纹起名</h4>
    <p>博物馆登记卡上写着花名，未必出自织工之口。有些记录没有引号，编目人也会用熟悉的术语概括一幅图。作者重视方言形式，尤其留意不同地点对同一图形反复使用的俗称。他把可与实物或图形配对的名字编成词表，异名和同名异形用字母续排。${page(112,115)}</p>
    <p>词表汇集 381 个名称，分成 231 组。正文及英文摘要记为 99 种图形，结论第 21 条却记为 116 种。词表中的序号指称名，分布表 XIX 的序号指形态，例如词表第 9 项与分布表第 9 类不能直接互查。${page(115)}${page(224)}${page(258,259)}</p>
    ${table('一名多形和一形多名',['称名录条次','民间比拟','所指图形'],[
      ['15、15a、15b','野蔷薇、烛台、十字','用植物、器物和几何形状形容同一组形。'+page(113)],
      ['42a、42b','小烛台','星形十字和五格十字都能这样叫。'+page(114)],
      ['63a、69、71','玫瑰、雪花、鹿迹','玫瑰可以指猫爪，雪花可以指玫瑰形，鹿迹又能指蛙或玫瑰。'+page(114)],
      ['86a、86b','小蟹','一例归 panevala，另一例归带卍形转折的耙。'+page(115)],
      ['96a、96b','马','一例指屋顶，另一例指蛙。'+page(115)],
      ['99a、99b、99c','星星','分别指猫爪、鹅肠和玫瑰。'+page(115)]
    ])}
    <p>命名还会换一个观察角度。形似桦树叶、燕麦穗、梳子、烛台或华夫饼，是拿身边的事物作比。弯折一类名称着眼于线条怎样走，另有从织法得名的组合。字母 S、Z 和纸牌、棋盘也进入了命名词汇。${page(115,117)}</p>
    <h4>把带子系在什么地方</h4>
    <p>作者从 <i lang="lt">juosta</i> 及相关动词追问缠绕、围束和连结之间的联系。图 9 复原了二十世纪初耶兹纳斯一带的头部系法。到了婚礼和葬礼，受赠者、系结地点以及带子连着的物品都成了辨别用途的线索。${page(124,126)}</p>
    ${table('婚礼、送葬和许愿中的织带',['地点','场合','带子与物件的关系'],[
      ['Priekulė','婚礼','给男、女媒人的礼物系在悬挂的婚礼花园装饰上。'+page(126)],
      ['Šventoji','库尔斯人葬礼','把毛巾、手套等礼物捆好，分赠掘墓人、抬棺人、执十字架者和车夫。马笼头和车横木也系上礼物。图 10 复原了马笼头的系法。'+page(126,127)],
      ['小立陶宛','十九世纪婚礼','装饰马头和马鬃。与送葬时相同的系结部位，在这里属于迎亲行列。'+page(128)],
      ['苏瓦尔基亚及相邻祖基亚','教堂婚礼','把捐给教堂的带子拼缝成毯，供新人站立。维尔基亚的安塔纳斯·尤什卡博物馆藏例由 60 条带子拼成。'+page(132)],
      ['Druskininkai','圣诞节赠礼','神父收到约 50 条带子，后来缝成马披。'+page(132)],
      ['祖基亚','新娘出行','二十世纪初，新娘往田界标志上抛带子，给路旁十字架系带，也把带子赠给拦门者。'+page(132)],
      ['Zervynos 和立陶宛北部','十字架与树','图 16 摄于 1996 年，十字架上系的是围裙。北部祈病愈的记述中还见用过的毛巾和缎带。'+page(135)]
    ])}
    <h4>成卷、分裁与织造禁忌</h4>
    <p>小立陶宛和萨莫吉希亚海岸的 <i>rištuvai</i> 或 <i>prievytai</i> 可以长达 10–20 米。整卷保存，用时裁下至多约 3 米。库尔斯人先顺长缠，再交叉绕成八字，收成卵形。把这种卷法同蛋、蛇和太阳联系起来，是作者对形态的解释。${page(137)}</p>
    <p>采录的禁忌把纱线的性质同时间、风向相连。北风时避免整经，想让羊毛柔软则选双日剪毛。这些说法和织带护佑摇篮的记述，分别出现在生产和育儿的语境中。${page(142)}${page(129)}</p>
    <h3>2　花纹与神话世界观的联系</h3>
    ${chapters.map(([no,start,title])=>{
      const t=types[no-1];
      return `<h4 class="tm-motif">${motifPic(t)}${title} ${page(start)}</h4>
        <div>表 XIX 第 ${no} 类　<i lang="lt">${t.lt}</i>　${names(t)}${page(t.page+1)}</div>${commentary(no,page)}`;
    }).join('')}
    ${table('在称名录和地方纹样表中交叉查找',['表 XIX','类名与俗称','形态和异名'],[4,7,8,10,11,13,15,16,18,19,21,22,23,24,25,27,28,31,35,36,37].map(row))}`);
}

function museumPhotos(page){
  const items=limisImages.filter(r=>r.sash);
  function group(rows){
    return `<div class="tm-sashes">${rows.map(row=>`<a href="${row.href}" aria-label="${row.accession}，${row.title}">
      <img loading="lazy" referrerpolicy="no-referrer" src="${row.cover}" alt="${row.title}">
      <small>${row.sash.locators.map(s=>s.figure).join('、')}</small><bdi class="ap-accession">${row.accession}</bdi></a>`).join('')}</div>`;
  }
  const identified=items.filter(r=>!r.sash.uncertain);
  const pending=items.filter(r=>r.sash.uncertain);
  return `<section class="ap-detail-section lt-reading tm-museum" data-ai-section="${bookId}:museum-sashes">
    <h2>织带馆藏对照</h2>
    <p>下列彩照编号沿用书末目录，影像取自 LIMIS 各馆的实物摄影。原书彩色插页尚未取得。${page(249,250)}</p>
    ${group(identified.filter(r=>r.sash.locators[0].page>=249))}
    <p>彩照 V/8 的文字织带 <a href="https://www.limis.lt/valuables/e/805391/369538347" target="_blank" rel="noopener">ŠAM E–O 2519</a> 有馆藏著录，未见公开配图。${page(249)}</p>
    <h3>表 IV 所列织带</h3>
    ${group(identified.filter(r=>r.sash.locators[0].page===242))}
    <small>表 IV 见原书第 58 页，馆藏号见第 242 页。${page(58)}${page(242)}</small>
    <h3>待核对的图号</h3>
    ${pending.map(row=>`<div class="tm-pending">${group([row])}<p>${row.sash.uncertain}${page(row.sash.locators[0].page)}${row.accession==='LNDM LA 1846'?page(203):''}</p></div>`).join('')}
  </section>`;
}

function endMatter(page){
  return section(page,'conclusions','结论','Išvados',220,`
    <p>在作者的构形分析中，一枚符号可以通过抽去局部、增加枝杈、并置或倒转成为另一枚符号。田野称呼有时保留这种联系，有时改从负形或局部取名。因此，同一幅织带既可按组织和构图比较，又可按织工所说的名字追踪它在地区间的变体。${page(220,224)}</p>
    <p>把婚姻双方联在一起、把礼物系给送葬者、把供物留在树上，都是作者讨论“系结”的起点。他进一步把带子联系到生命树和双生神话，并将彩虹的俗称 <i>Laumės juosta</i> 与槲寄生的俗称 <i>Laumės šluota</i> 并读。这里的“带”和“扫帚”是神话比较中的词义线索。${page(223,225)}</p>`)+
    [['collections','博物馆藏品','Muziejų eksponatai',226],['archives','档案材料','Archyvinė medžiaga',227],['literature-index','原书参考文献','Literatūra',229],['illustrations','插图目录','Iliustracijos',242],['summary','英文摘要','Summary',252],['plates','英文图目','List of Illustrations',261],['places','地名索引','Vietovardžių rodyklė',271]]
    .map(([key,title,lt,p])=>section(page,key,title,lt,p,key==='illustrations'?`<div>表格 ${page(242)}　绘图与照片 ${page(244)}　彩色照片 ${page(249)}　地图 ${page(251)}</div>`:'')).join('');
}

export function tumenasNotes(id){
  if(id!==bookId)return '';
  const page=bookCitations();
  return '<link rel="stylesheet" href="/library/lt-xix.css"><link rel="stylesheet" href="/library/tumenas.css">'+intro(page)+forms(page)+meanings(page)+endMatter(page)+museumPhotos(page);
}
