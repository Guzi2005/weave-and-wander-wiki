import {basics,more} from '../knot-types.js';
import {knotBooks} from '../knot-books.js';
import {techniques} from '../technique-catalog.js';

export function chineseKnots(el,section,cited){
  const gallery=rows=>el('div',{class:'ck-examples'},rows.map(([id,label,,en])=>
    el('a',{href:techniques.find(t=>t.id==='ck-'+id).href,title:en},[
      el('img',{src:'/library/ich/ck-'+id+'.webp',alt:'',width:120,height:120}),
      el('span',{text:label})
    ])));
  const names=el('table',{},[
    el('thead',{},[el('tr',{},['结名','英文','日文','韩文'].map(text=>el('th',{text})))]),
    el('tbody',{},[...basics,...more].map(([,name,,en,ja,ko])=>el('tr',{},
      [name,en,ja,ko].map((term,i)=>el('td',{text:term||'—',lang:['zh','en','ja','ko'][i]})))))
  ]);
  return section('basic','十一种基本结',
    cited('陈夏生《中國結》第一册列出十一种基本结。对照前两图，沿外缘数一圈，四耳的称酢浆草结，六耳的称团锦结。Carol Wang 在图集中把两者放在一起，便于对照耳数与结心的变化。',5,6),
    gallery(basics),el('h3',{text:'其他结类'}),gallery(more),
    el('small',{text:'图例与译名据 Carol Wang · Chinese Knotting'}),
    el('details',{class:'ck-glossary'},[el('summary',{text:'结名译名对照'}),el('div',{},[names])]));
}

export function knotShelf(el,section){
  const books=knotBooks.filter(b=>/^WW-BIB-CK-CHEN/.test(b.id));
  return section('chen-books','陈夏生著作',el('div',{class:'ck-examples ck-shelf'},books.map(b=>
    el('a',{href:'#/asset/'+b.id,title:b.source.title},[
      el('img',{src:b.media[0].path,alt:'',loading:'lazy'}),
      el('span',{text:b.title})
    ]))));
}

// Keyed by the source illustration number. Each note follows its linked knot page.
const structure={
  0:'双联结的两股绳互相扣住。Carol Wang 将它与航海绳结中的双股 Matthew Walker 结对照。',
  1:'沿绳端绕两个环各走一圈，可以看到交叉都在同一层。双钱结由这一层绳路构成。',
  2:'同一绳路可以用不同方式收紧。收成紧实的扣头时，留在外面的绳环可作扣襻。',
  3:'十字结用一根绳走出四股冠结起头的结构。沿交叉处逐股看，四个方向依次相压。',
  4:'六耳团锦结与四耳酢浆草结同属一类。沿结心外围数一圈，六个绳耳依次排开。',
  5:'四组绳耳按顺序翻折，再反向翻折一层。收紧时要保留四角的小耳。',
  6:'星辰结由酢浆草结变化而来。陈夏生在《中國結 3》中将它列为第十四种基本结。',
  7:'宝结把酢浆草结向侧面扩展。在结心的同一边，可以看到多个并排的绳圈。',
  8:'把四个方形酢浆草结排成两行两列，再合并相邻的绳路，就能看出二回盘长结的结构。',
  9:'图集以「花箍結」和「花箍系列」标注这组编结图例。',
  10:'从单结可以变化出多种结式。图集把万字结和藻井结都归在这一类。',
  11:'左右两端轮流绕过中间的芯线。对照相邻两次绕线，可以看出起手方向相反。',
  12:'把一个结或一组结沿着绳子反复编下去，就能形成链状或带状的连续结。',
  13:'藻井结的绳段收在结心，外缘没有伸出的绳耳。《中國結 3》还收有横向延长的变化式。',
  14:'图集将万字结归在单结的变化式中。沿中心向外看，四个弯折的方向一致。',
  15:'四个绳耳围绕结心。沿绳路分层看，结心相当于用一根绳上下叠编两个冠结。'
};
const presets={1:['coin'],2:['button','double-button'],5:['luck'],8:['pan2'],11:['square']};
export function knotDetail(el,row,section){
  const siblings=techniques.filter(t=>t.parent===row.parent&&t.basic===row.basic);
  const book=knotBooks.find(b=>b.id==='WW-BIB-CK-CHEN1');
  const links=el('template',{'data-source-site':''});
  links.content.append(el('div',{class:'rm-toc-site'},[
    el('small',{text:'图例与译名'}),
    el('a',{class:'kn-source-card',href:'https://chineseknotting.org/'+row.path,target:'_blank',rel:'noopener noreferrer'},[
      el('small',{text:'Carol Wang · Chinese Knotting'}),el('strong',{text:row.names[0]})
    ])
  ]));
  const refs=[links];
  if([1,5,10,11,14].includes(row.number)){
    links.content.firstElementChild.append(el('a',{class:'kn-source-card',href:'https://chineseknotting.org/'+(({1:'coin/',5:'luck/howto4/',11:'square/howto-flat/'})[row.number]||'#knots'),target:'_blank',rel:'noopener noreferrer',text:'编法与分类'}));
  }
  if(row.basic){
    const source=el('template',{'data-source-book':''});
    source.content.append(el('a',{class:'rm-toc-book',href:'#/asset/'+book.id},[
      el('img',{src:book.media[0].path,alt:''}),el('span',{text:book.source.title})
    ]));
    refs.push(source);
  }
  const variants=presets[row.number]||[];
  return [
    section('example',row.basic?'基本结':'结类图例',
      el('div',{class:'ck-detail'},[
        el('img',{src:row.cover,alt:row.title,width:240,height:240}),
        el('dl',{class:'ich-facts'},row.names.flatMap((text,i)=>[
          el('dt',{text:['英文','日文','韩文'][i]}),el('dd',{text,lang:['en','ja','ko'][i]})
        ]))
      ]),
      el('p',{text:structure[row.number]}),
      ...variants.map(id=>el('a',{class:'ap-bookmark-tag',href:'#/experience/knots?preset='+id,
        text:({button:'单线纽扣结','double-button':'双线纽扣结'})[id]||'编辑绳路'}))),
    section('related',row.basic?'其他基本结':'其他结类',el('div',{class:'ck-examples'},siblings.filter(t=>t!==row).map(t=>
      el('a',{href:t.href},[el('img',{src:t.cover,alt:''}),el('span',{text:t.title})])))),
    ...refs
  ];
}
