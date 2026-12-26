import {catalog} from '../../experience/knots/routes.js';

const sources={
  'chinese-knotting':[
    ['张露芳、彭建波、刘肖健《典型结艺产品三维结构快速设计方法》 · 2011 · 图 11–19','https://www.jcad.cn/en/article/pdf/preview/4901cb39-fcda-4729-a606-e92b61f28b02.pdf#page=5'],
    ['Carol Wang · 盘长结','https://chineseknotting.org/mystic/'],
    ['二回盘长结 · 分步走线','https://zhongguojie.5000yan.com/62866.html'],
    ['Carol Wang · 双钱结','https://chineseknotting.org/coin/howto2/'],
    ['Carol Wang · 平结','https://chineseknotting.org/square/howto-flat/']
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
  const rows=catalog.filter(p=>p.group===row.id);
  const [place,note]=notes[row.id],tags=[...new Set(rows.map(p=>p.category))];
  const routeSources=sources[row.id].map(([title,url],i)=>({
    id:row.id+'-route-'+(i+1),title,url,locator:''
  }));
  const handRows=row.id==='chinese-knotting'?[
    ['蛇结','https://zhongguojie.5000yan.com/62814.html','两端反向绕圈，后一端从前一圈中穿出。逐节抽紧可编成手链。'],
    ['吉祥结','https://chineseknotting.org/luck/howto4/','先按一个方向依次翻折四组绳耳，再反向翻折第二层，整理角上的小耳。'],
    ['单线纽扣结','https://zhongguojie.5000yan.com/62822.html','参照第 4 至 5 步，先交替穿过两个圈，再穿出三个圈。图集从左侧绳尾向回读。'],
    ['双线纽扣结','https://chineseknotting.org/button/howto1/','另一种做法用对折后的两端分别绕回中央，保留顶环。']
  ]:[];
  const select=el('select',{},['全部',...tags].map(text=>el('option',{text})));
  const input=el('input',{type:'search',placeholder:'结名或别名',autocomplete:'off'});
  const list=el('div',{'aria-live':'polite'});
  const norm=v=>v.normalize('NFKC').trim().toLowerCase();
  function render(){
    const sections=[];
    for(const tag of tags){
      if(select.selectedIndex>0&&select.value!==tag)continue;
      const matches=rows.filter(r=>r.category===tag&&norm([row.title,r.category,r.title,r.alias].join(' ')).includes(norm(input.value)));
      if(!matches.length)continue;
      sections.push(el('div',{},[el('h3',{text:tag}),el('div',{class:'kamon-family-links'},matches.map(p=>
        el('a',{class:'kamon-family',href:'#/experience/knots?preset='+p.id},[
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
  const reading=row.id==='chinese-knotting'?[
    cited(note,0,1,2),
    cited('双钱结的绳路在结心交叠。双向平结则用左右两端交替绕过中间的芯线。',3,4)
  ]:row.id==='mizuhiki'?[cited(note,0,2),cited('在走线图中点击交叉处，可互换上下两股。',1)]:[cited(note,0,1)];
  return [
    el('a',{href:'#/region/'+row.regions[0],text:place}),
    el('div',{class:'kamon-directory'},[form,list]),
    section('construction','读图',...reading,el('p',{text:'分类按本站的图形与编结方式整理。图样为结构推演，点选可编辑。走线表按绳上的交点排序，未验证手工打结步骤。'})),
    ...(handRows.length?[section('hand','手工编法',el('ul',{},handRows.map(([name,href,desc],i)=>el('li',{},[
      el('strong',{text:name}),
      '　'+desc,
      knotCitation(el,{id:'chinese-knotting-hand-'+(i+1),title:name,url:href,locator:''},desc)
    ]))))]:[]),
    knotReferenceCard(el,'图样参考',sources[row.id].slice(0,row.id==='chinese-knotting'?1:2))
  ];
}
