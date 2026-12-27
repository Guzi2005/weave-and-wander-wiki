import {workReference,citedWork} from '../cited-works.js';
import {buttonLesson} from './hat-lessons.js';
import {chineseKnots,knotShelf} from './chinese-knots.js';
import {catalog,knotMatches,knotIndex,tradition} from '../../experience/knots/routes.js';

const sources={
  'hat-knots':[
    ['《Дизайн технологи IX》2019 年版 · 第 28 页图 2.5、2.6','https://www.scribd.com/document/681210054/09-Design-Technology#page=28'],
    ['蒙古语大词典 · сампин','https://mongoltoli.mn/search.php?opt=1&ug_id=76245'],
    ['韩国国立民俗博物馆 · 조바위','https://folkency.nfm.go.kr/topic/detail/7180'],
    ['Intro to Maedeup · 生姜形结 · 第 3 页','https://dellacivetta.org/goldandjade/wp-content/uploads/sites/11/2020/02/IntroToMaedeup.pdf#page=3'],
    ['《매듭장》 · 菊花结 · 照片 116 起','https://koreantk.com/ktkp2014/asset/pdf/original/ko/0000000000003.view#page=101'],
    ['陈夏生《中国结的源流、应用与发展》 · 《紫禁城》2024 年第 6 期','https://www.dpm.org.cn/Uploads/File/2024/07/04/u66860c8def50f.pdf#page=3'],
    ['国立故宫博物院 · 黑貂便帽','https://digitalarchive.npm.gov.tw/Collection/Detail/67614?dep=U'],
    ['E. Bolor《Дээлний самфин зангидах》· 2014-07-13 · 图 1–23','https://ebolor.blogspot.com/2014/07/blog-post.html'],
    ['双线纽扣结 · 分步图解','https://zhongguojie.5000yan.com/62823.html']
  ],
  'chinese-knotting':[
    ['张露芳、彭建波、刘肖健《典型结艺产品三维结构快速设计方法》 · 2011 · 图 11–19','https://www.jcad.cn/en/article/pdf/preview/4901cb39-fcda-4729-a606-e92b61f28b02.pdf#page=5'],
    ['Carol Wang · 盘长结','https://chineseknotting.org/mystic/'],
    ['二回盘长结 · 分步走线','https://zhongguojie.5000yan.com/62866.html'],
    ['Carol Wang · 双钱结','https://chineseknotting.org/coin/howto2/'],
    ['Carol Wang · 平结','https://chineseknotting.org/square/howto-flat/'],
    ['Carol Wang · 中国结的构造与基本结','https://chineseknotting.org/#knots'],
    ['Carol Wang · 酢浆草结与团锦结','https://chineseknotting.org/cloverleaf/'],
    ['Carol Wang · 藻井结','https://chineseknotting.org/overhand/ceiling/'],
    ['Carol Wang · 连续结','https://chineseknotting.org/sennit/']
  ],
  'celtic-knotwork':[
    ['都柏林圣三一学院图书馆 · 《杜罗书》','https://www.tcd.ie/library/exhibitions/directors-choice/durrow/'],
    ['Matthew Kaplan、Elaine Cohen · Computer Generated Celtic Design · 2003','https://diglib.eg.org/items/4318434a-0c0e-4ea9-b017-a9d84a526e2c']
  ],
  mizuhiki:[
    ['日本国驻上海总领事馆 · 水引制作体验','https://www.shanghai.cn.emb-japan.go.jp/itpr_ja/11_000001_02367.html'],
    ['三谷純、五十嵐健夫 · 結び目と水引の CG モデル構築 · 2011','https://www.jst.go.jp/erato/igarashi/projects/layer/mizuhiki_2011.pdf'],
    ['Carol Wang · 淡路結び与双钱结的走线','https://chineseknotting.org/coin/howto2/']
  ]
};
const notes={
  'hat-knots':['蒙古国','蒙古教材先讲包芯布绳，再讲 сампин。斜裁窄布条，包住捻好的芯线，缝合后翻正。结成的扣头既可用于衣襟，也能缝在帽顶。'],
  'chinese-knotting':['中国','盘长的结心可拆看上下两层。编结时，绳子在边缘折回，围出结耳。试着把横向回数加一，再沿一端追踪它怎样回到另一端。'],
  'celtic-knotwork':['爱尔兰','《杜罗书》中，交织纹带围住福音书作者的象征图像。这里用方格演示绳带如何交替穿压。把交点换成折返，原先各自闭合的环有时会连成一条。地域关联取自这件手抄本。'],
  mizuhiki:['日本','水引用于系束礼物，也用于配饰。淡路结（あわじ結び）可进一步变化成梅花结。将多根纸绳排成扁束，转弯时观察内外两股的长度差。']
};
export function knotCitation(el,source,fragment=''){
  return el('sup',{'data-section-cite':JSON.stringify(source),'data-fragment':fragment});
}
export function knotReferenceCard(el,label,items){
  const template=el('template',{'data-source-site':''});
  const card=el('div',{class:'rm-toc-site'},[el('small',{text:label})]);
  for(const item of items){
    const [title,href]=Array.isArray(item)?item:[item.title,item.href||item.url];
    const link=el('a',{href,class:'kn-source-card'},[
      el('small',{text:new URL(href).hostname.replace(/^www\./,'')}),
      el('strong',{text:title})
    ]);
    if(/^https?:/i.test(href)){link.target='_blank';link.rel='noopener noreferrer';}
    card.append(link);
  }
  template.content.append(card);
  return template;
}
export function knotAtlas(el,row,section){
  const hats=row.id==='hat-knots',rows=catalog.filter(p=>p.group===row.id||hats&&p.id==='double-button');
  const [place,note]=notes[row.id],tags=[...new Set(rows.map(p=>p.category))];
  const routeSources=sources[row.id].map(([title,url],i)=>({
    id:row.id+'-route-'+(i+1),title,url,locator:''
  }));
  const handRows=row.id==='chinese-knotting'?[
    ['蛇结','https://zhongguojie.5000yan.com/62814.html','两端反向绕圈，后一端从前一圈中穿出。逐节抽紧可编成手链。'],
    ['吉祥结','https://chineseknotting.org/luck/howto4/','先按一个方向依次翻折四组绳耳，再反向翻折第二层，整理角上的小耳。'],
    ['单线纽扣结','https://zhongguojie.5000yan.com/62822.html','参照第 4 至 5 步，先交替穿过两个圈，再穿出三个圈。图集从左侧绳尾向回读。'],
    ['双线纽扣结','https://zhongguojie.5000yan.com/62823.html','另一种做法用对折后的两端分别绕回中央，保留顶环。']
  ]:[];
  const select=el('select',{},['全部',...tags].map(text=>el('option',{text})));
  const input=el('input',{type:'search',placeholder:'结名或别名',autocomplete:'off'});
  const list=el('div',{'aria-live':'polite'});
  const norm=v=>v.normalize('NFKC').trim().toLowerCase();
  function render(){
    const sections=[];
    const query=input.value.trim();
    const visible=rows;
    for(const tag of [...new Set(visible.map(p=>p.category))]){
      if(select.selectedIndex>0&&select.value!==tag)continue;
      const matches=visible.filter(r=>r.category===tag&&(knotMatches(r,query)||rows.includes(r)&&norm(row.title).includes(norm(query))));
      if(!matches.length)continue;
      sections.push(el('div',{},[el('h3',{text:tag}),el('div',{class:'kamon-family-links'},matches.map(p=>
        el('a',{class:'kamon-family',href:'#/experience/knots?preset='+p.id,title:tradition(p.id).name+' · '+p.title},[
          el('img',{src:'/experience/knots/'+p.id+'.webp',alt:'',width:64,height:64}),el('span',{text:p.title})
        ])))]));
    }
    list.replaceChildren(...(sections.length?sections:[el('p',{text:'没有匹配的结式'})]));
  }
  input.oninput=select.onchange=render;render();
  const form=el('form',{role:'search'},[el('label',{},['分类 ',select]),el('label',{},['检索 ',input])]);
  form.onsubmit=e=>e.preventDefault();
  function cited(text,...ids){
    return el('p',{},[text,...ids.map(i=>knotCitation(el,routeSources[i],text))]);
  }
  const reading=hats?[
    cited(note,0,1),
    cited('清宫黑貂便帽的红绒结周围缀有珠花。陈夏生将红绒顶结归为纽扣结。馆藏照片看不到内部穿线，双线法仅作编法对照。',5,6,8),
    cited('조바위 的帽顶敞开，串珠从额前跨到脑后。生姜形结左右成耳。《매듭장》图 116–128 中，左股穿过双圈，从右股下方挑入翻耳，再穿回双圈。第二次翻耳略小。图 129–131 依次挑第一、第三股，翻面后挑近身的一耳。收紧时先理结心，再匀七个外耳。',2,3,4)
  ]:row.id==='chinese-knotting'?[
    cited('许多中国结从上方引入两股绳，在结体内交替挑压，再从下方引出两股。正反两层常彼此对称。沿一股绳看它在哪里折回，就能分清向外伸出的耳与中央交织的结心。',5),
    cited('藻井结的绳段收在结心，没有向外伸出的耳。盘长结的绳路在边缘反复折回，横向多编一回，外缘的耳和内部的交点也跟着变化。',7,1,2),
    cited('把一个结或一组结按相同顺序反复编下去，就能从单个结饰延伸成一条绳链或编带。',8),
    cited('双钱结的绳路在结心交叠。双向平结则用左右两端交替绕过中间的芯线。',3,4)
  ]:row.id==='mizuhiki'?[cited(note,0,2),cited('在走线图中点击交叉处，可互换上下两股。',1)]:[cited(note,0,1)];
  return [
    ...(!hats?[el('a',{href:'#/region/'+row.regions[0],text:place})]:[]),
    ...(handRows.length?[chineseKnots(el,section,cited),el('h2',{text:'可编辑绳路'})]:[]),
    el('div',{class:'kamon-directory'},[form,list]),
    section('construction',handRows.length?'结心与结耳':'读图',...reading,...(handRows.length?[]:[el('p',{text:hats?'播放按图号标注动作。被手指和绳股遮住的背面走线由模型补足，交点号仅供对照本站走线图。':'分类按本站的图形与编结方式整理。图样为结构推演，点选可编辑。走线表按绳上的交点排序，未验证手工打结步骤。'})])),
    ...(hats||handRows.length?[section('steps',hats?'сампин · 包芯与收结':'双线纽扣结 · 两端回穿',
      hats?cited('教材图 2.5、2.6 画出包芯和成扣。下图按 E. Bolor 的蒙古袍扣示范绘制。图 8 红端从蓝线下穿过，图 9–10 穿上环，图 11–13 红、蓝两端先后从中央方孔穿出。不同帽顶的固定方式需另考。',0,7):el('p',{text:'红蓝代表同一根绳的两端，绿点标出线头。最后两次回穿共用中央孔，点图可转动结体、拖动绳头。'}),
      buttonLesson(el,hats?'sampin':'double-button'))]:[]),
    ...(hats?[section('hats','暖帽组合',el('div',{class:'kamon-family-links'},[
      ['manchu-warm','满族 · 红绒结顶暖帽'],['mongol-warm','蒙古族 · 四瓣暖帽'],['jobawi','朝鲜族 · 조바위']
    ].map(([id,text])=>el('a',{class:'kamon-family',href:'#/asset/node-'+id},[el('img',{src:'/assets/node-styles/'+id+'.webp',width:96,height:96,alt:''}),el('span',{text})]))))]:[]),
    ...(handRows.length?[section('hand','手工编法',el('ul',{},handRows.map(([name,href,desc],i)=>el('li',{},[
      el('strong',{text:name}),
      '　'+desc,
      knotCitation(el,{id:'chinese-knotting-hand-'+(i+1),title:name,url:href,locator:''},desc)
    ]))))]:[]),
    ...(handRows.length?[knotShelf(el,section),knotReferenceCard(el,'图例与书目',[['Carol Wang · Chinese Knotting',knotIndex],['Chinese Knotting Bibliography',knotIndex+'book/#chen1']])]:[]),
    ...sources[row.id].filter(([,url])=>citedWork(url)).map(([,url])=>{
      const holder=el('div',{});
      holder.innerHTML=workReference(url);
      return holder.firstElementChild;
    }),
    ...sources[row.id].slice(0,row.id==='chinese-knotting'?1:2).filter(([,url])=>!citedWork(url))
      .map(item=>knotReferenceCard(el,'图样参考',[item]))
  ];
}
