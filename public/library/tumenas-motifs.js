import {bookId, pdf, types, regions} from './lt-xix.js';

export function page(first,last=first) {
  const label=first===last?first:first+'–'+last;
  return `<sup><a href="${pdf}#page=${first-1}" target="_blank" rel="noopener" aria-label="原书第 ${label} 页，打开扫描页">〔${label}〕</a></sup>`;
}

// The 2003 paper and 2002 monograph number similar drawings differently.
// Key 25 in Table 10 is not the cat's paw (XIX.25).
const concordance={1:1,2:2,3:3,7:7,13:12,14:13,16:15,17:16,19:18,22:21,23:22,24:23,25:24,26:25,27:27,29:28,32:31,34:33,35:34,38:37};

export const chapters=[
  [9,156,'小云杉','祖基亚织工称它为 <i>eglutė、eglalė、eglala</i>。加劳内还记录了 <i>šluotelė</i>（小扫帚）。拉脱维亚材料把枝梢比作针叶，后来有研究者称它为“莱玛的扫帚”。',156,
   '作者把树冠上成簇的枝条、传说中劳梅的扫帚和织带上的分枝形联系起来，推测它与命运女神莱玛（Laima）、劳梅（Laumė）及生命树有关。他对“莱玛之记”这一名称的来历持保留意见。',159,163],
  [6,168,'带钩屋顶','钩可只在屋脊，也可沿整个斜边排列。两枚相对时，外轮廓近似带钩菱形。祖基亚与奥克施泰蒂亚把繁简不同的变体都叫作 <i>žirgeliai、žirgelis、arklukai、arkliukas</i>（小马）。',169,
   '书中对照拉脱维亚出土的 11–13 世纪织带、成对的屋脊饰和树旁双骑士。作者借“小马”这个名字，把两侧成对的形象解释为神话中的孪生者。',182,185],
  [3,190,'伸枝菱形与小玫瑰','苏瓦尔基亚和尼穆纳斯河彼岸的祖基亚一带用 <i>erškėtėlis</i> 一类的野蔷薇名，祖基亚另有 <i>roželė</i>。把相对两顶伸枝的端点横竖相接，便能构成星形。拉脱维亚文献又记有“小太阳”和“玫瑰”两说。',190,
   '作者把星与花的轮廓同北俄织物及民歌并读。歌中战士落马，血化为玫瑰。作者据此讨论生命力，并提出太阳和生命树之花两种解释。',192,194],
  [5,197,'带钩菱形与蛙、蟹','表 XXX 的 1a 在侧顶伸钩，1b 在上下顶折两次，两者都可叫 <i>vėželis</i>。侧顶带钩的也叫 <i>varlytė</i>（小蛙）。祖基亚把钩伸得特别长的一型叫 <i>vėžiukai</i>。',198,
   '作者对照拉脱维亚的蟾蜍名称、其他地区的蛙纹及蛙形生育图像，提出土地的丰产、分娩与再生三层含义。书中的“山羊蹄”异名只见于个别记录，作者怀疑有误。',199,201],
  [29,203,'齿状菱形','图 32 所列称呼有 <i>obuolukų</i>（小苹果）和 <i>vilko gerklė</i>（狼喉）。<i>žųsiažarnis</i> 一名有争议，另两位记录者分别把相近名称配给齿状折线和回折纹。',203,
   '作者从苹果、狼、鹅在民间叙事和洗礼习俗中的角色追索丰产与受洗的联系，并假设锯齿可能由伸枝菱形演化而来。',204,205],
  [33,208,'小蛇','拉脱维亚语称 <i lang="lv">zalktis</i>。库尔兰鲁察瓦一带用方言里的“虫”称蛇。加劳内记过立陶宛语 <i>kirminėlis</i>（小虫），却没配图，图梅纳斯只把它列为可能的对应。',208,
   '作者把蛇在神话中往来不同领域的能力解释为中介作用。对考古器物上蛇形与日、月的联系，他另列为一种推测。',209,211],
  [34,213,'卍形与半卍形','立陶宛织带多见两侧截短的半形。作者在西部织带及马里扬泊列地区的头巾端部找到完整形，后者见图 36。',213,
   '作者从波罗的海考古器物上符号的配置推测它与天体、太阳有关。他明确质疑部分名称的可靠性，包括拉脱维亚材料所称的“莱玛十字”和“佩尔库纳斯十字”。',214,215],
  [2,216,'小十字','祖基亚的斜十字有 <i>kryžiukas</i> 和 <i>krikštelis</i> 两种叫法。作者沿第二个词追溯到 <i>krikštas</i>，并列举墓地纪念物、屋内受尊崇的角落和洗礼等用语。',216,
   '第 216 页从祝圣、庇护的词义讨论护佑作用。结论又提出火与太阳的解释。两层解释分别来自语词和跨文化比较。',216,216],
  [1,217,'菱形','迪耶韦尼什克斯（Dieveniškės）一带称 <i>varnos akutė</i>（乌鸦的小眼睛），德鲁斯基宁凯（Druskininkai）附近有 <i>varnos akytia、varnakis</i>。祖基亚另有一位织工把连菱纹叫作 <i>riešutukas</i>（小坚果）。',217,
   '“眼”既可指天上的太阳，也可指沼泽和泉眼。把范围缩到“乌鸦眼”后，作者援引战争歌谣中乌鸦与死亡同现的例子，侧重地下世界与大地的解释。',217,218]
];

const details={
  4:['祖基亚称带点菱形为“小眼睛”（<i>akutė</i>）。作者在此特指表 XIX 第 4 类，随后才转到第 1 类的“乌鸦眼”。',217],
  7:['表 XIX 将“小马”单列为第 7 类，第 6 类带钩屋顶的别名里也有 <i>žirgelių</i>。称名录第 96、96a、96b 项还区分小马、屋顶小马和用于蛙形的马名。',115],
  8:['称名录第 50b 项把 <i>ožkapėdė</i>（山羊足）配给两对顶伸枝的菱形。相邻条目还把相近的蹄足名配给 V 形、蟹形与心形。',114],
  10:['祖基亚地方纹样表 XX 第 9 图将斜置的格窗长方形与网格中的玫瑰、菱形网格等并列。',86],
  11:['书中说明把菱形对顶的伸枝横竖相接可得到星形，形似玫瑰与星的结合。称名录第 99c 项也把星名记在玫瑰名下。',190],
  13:['称名录第 53 项列出 <i>panevalio、panevalos、panevalės</i>。作者将这组名字与 <i>dimučių</i> 同归到织物制作方式一类。',114,116],
  15:['称名录第 96 项把 <i>arklio galvukės</i>（小马头）与 <i>žirgelio、arkliuko</i> 同列。表 XIX 仍按形态把马头与小马分开。',115],
  16:['称名录第 42b 项把五格十字叫作小烛台，紧邻的 42a 项把同一称呼配给星形十字。',114],
  18:['作者在构形分类中把耙齿十字、小耙及折齿耙并列讨论。称名录另以“梳子”（<i>šukų</i>）指耙形。',74,74,114],
  19:['称名录第 20 项列耙名，第 20a 项将耙名用于卍形，第 80 项则将梳子名用于耙形。',113,114],
  21:['<i>vingelio、lankučio</i> 一类名字取自弯曲的动作。祖基亚表 XX 第 2 图把横折线与菱形并置，第 3 图单列横折线。',116,116,86],
  22:['表 XIX 所记的 <i>gvazdikėlių</i> 是石竹花名。称名录第 22 项按花名归类，表 XIX 则把四个 V 的排列用作图形名称。',113],
  23:['第 42a 项以小烛台称星形十字，第 42b 项用同一名称指五格十字。另有野蔷薇类名称用于烛台纹，见第 15a 项。',113,114],
  25:['称名录第 24、25 项分别列猫足和用猫足称山羊蹄的例子。第 63a、99a 项又记录了猫足纹的玫瑰名和星名。',113,115],
  27:['图梅纳斯引塔莫沙伊蒂斯将“鹅肠”一类名称用于回折纹的记录，同时指出另有研究者把它归入齿形折线。',203],
  24:['专著把两端折钩、中间两枚并列菱形的图例归在蛙形与星形十字之间。2003 年表 10 第 25 图的名称改作星形小蟹。下表数值对应专著的过渡型。',83],
  28:['第 50 项下的山羊蹄名指向 V 形，50a–c 又分列蟹、伸枝菱形和心形。第 70 项另列蔓越莓的几种说法。',114],
  31:['作者把 <i>kriputės</i> 归入由动作描述形状的名称，与表示弯曲、折转的其他叫法列在一起。',116],
  35:['文献中“鹅肠”一名曾分别用来描述齿形折线、齿状菱形和回折纹。作者指出，共有的齿状边缘可能是同名的原因。',203],
  36:['作者将卍形玫瑰与带心形的玫瑰、网格中的玫瑰等列入地方纹样比较，见表 XXV 与相邻正文。',93],
  37:['作者在地方变体比较中并列卍形小蟹、卍形玫瑰，以及伸枝末端带三个钩的蛙形。',93]
};

export const motifPic=t=>`<img loading="lazy" src="/assets/patterns/lt-op/xix-${t.no}.webp" alt="${t.zh}">`;
export const names=t=>!t.folk?'':t.folk.split(', ').map((s,i)=>`<i lang="lt">${s}</i> ${t.folkZh?.[i]||''}`).join('、');
export function commentary(no,cite=page){
  const chapter=chapters.find(c=>c[0]===no);
  if(chapter){
    const [,start,,text,end,hypothesis,a,b]=chapter;
    return `<p>${text}${cite(start,end)}</p><p><b>作者推测　</b>${hypothesis}${cite(a,b)}${cite([33,34].includes(no)?225:224)}</p>`;
  }
  const d=details[no];
  return d?`<p>${d[0]}${cite(d[1],d[2])}${d[3]?cite(d[3]):''}</p>`:'';
}

export function bandNote(key,id,sourceFooter){
  if(!key.startsWith('lt-10-'))return '';
  const no=concordance[Number(key.slice(6))],t=types[no-1];
  if(!t)return '';
  const ref=sourceFooter?.({record_id:bookId,pages:'表 XIX，第 '+no+' 类',url:pdf+'#page='+t.page})||'';
  return `${ref}<link rel="stylesheet" href="/library/lt-xix.css"><link rel="stylesheet" href="/library/tumenas.css"><section class="ap-detail-section lt-reading" data-ai-section="${id}:regional-reading">
    <h2>地方称谓与分布</h2>
    <p>表 XIX 第 ${no} 类　<i lang="lt">${t.lt}</i>${t.folk?'　'+names(t):''}${page(t.page+1)}</p>
    ${commentary(no)}
    <dl class="tm-regions">${regions.map((name,i)=>`<div><dt>${name}</dt><dd>${typeof t.values[i]==='number'?t.values[i]+'%':t.values[i]??'空白'}</dd></div>`).join('')}</dl>
    <small>各区纹样变体计数中的占比。横杠与空白照录。${page(31)}${page(t.page+1)}　<a href="#/asset/${bookId}">专著笔记</a></small>
  </section>`;
}
