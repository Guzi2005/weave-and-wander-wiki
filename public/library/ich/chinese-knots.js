import {knotBooks} from '../knot-books.js';
import {knotIndex} from '../../experience/knots/routes.js';

// Image IDs follow Carol Wang's home page, followed by three detail pages.
// Names in the last two columns are glossary entries, never provenance tags.
const basics=[
  [15,'四耳酢浆草结','cloverleaf/#howto4','4 Cloverleaf Knot','几帳結び','생쪽매듭'],
  [4,'六耳团锦结','cloverleaf/#howto6','6 Cloverleaf Knot / Round Brocade Knot'],
  [2,'纽扣结','button/#howto1','Chinese Button Knot','玉結び','연봉매듭'],
  [0,'双联结','connection/#howto2','Double Connection Knot','双聯結び','도래매듭'],
  [1,'双钱结','coin/howto2/','Double Coin Knot','淡路結び','날개매듭'],
  [14,'万字结','overhand/sauvastika/','Sauvastika Knot','総角結び','잠자리매듭'],
  [3,'十字结','cross/','Cross Knot','叶結び','정자매듭'],
  [11,'平结','square/','Square Knot','平結び','평매듭'],
  [13,'藻井结','overhand/ceiling/','Plafond Knot','国結び','안경매듭'],
  [8,'二回盘长结','mystic/','2 × 2 Mystic Knot','玉房結び','국화매듭'],
  [5,'吉祥结','luck/','Good Luck Knot','菊結び','동심결매듭']
];
const more=[
  [6,'星辰结','stellar/','Stellar Knots','星形結び'],
  [7,'宝结','bao/','Treasure Knots','宝結','매화매듭'],
  [9,'花箍结','#knots','Braided Knots'],
  [10,'单结变化','overhand/','Overhand Knots'],
  [12,'连续结','sennit/','Sennits / Knot Chains']
];

export function chineseKnots(el,section,cited){
  const gallery=rows=>el('div',{class:'ck-examples'},rows.map(([id,label,path,en])=>
    el('a',{href:knotIndex+path,title:en,target:'_blank',rel:'noopener noreferrer'},[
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
