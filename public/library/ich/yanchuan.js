import {knotDetail} from './chinese-knots.js';
import {ashleyBook} from '../ashley-book.js';
import {ornaments} from '../knot-patterns.js';
import {knotAtlas,knotCitation,knotReferenceCard} from './knot-atlas.js';
import {ribbonPage} from './ribbon-page.js';
import {breadcrumb} from '../breadcrumb.js';
import {regionHeading,ethnicHeading} from '../catalog-headings.js';
import {techniques} from '../technique-catalog.js';
import {refreshFootnotes} from '../section-sources.js';
import {createArticleToc} from '../article-toc.js';
export const yanchuan=techniques.find(row=>row.id==='yanchuan-buduihua');

export function renderTechnique({view,el,setNavCurrent,pathPart}){
  setNavCurrent('research');
  const row=techniques.find(item=>item.href==='#'+pathPart);
  const link=(href,text)=>el('a',{href,text});
  if(!row){
    document.title='404 · W&W Wiki';
    view.replaceChildren(el('h1',{text:'404 · 技艺条目未找到'}),link('#/research/techniques','返回技艺与目录'));
    return;
  }
  if(row.id==='ribbons'||row.parent==='ribbons'){
    document.title=row.title+' · W&W Wiki';
    view.replaceChildren(ribbonPage(el,row));
    return;
  }
  if(row.id==='knotting'||row.parent==='knotting'||row.parent==='chinese-knotting'){
    const root=techniques.find(t=>t.id==='knotting');
    const trail=[['研究资料','#/research'],['技艺与目录','#/research/techniques']];
    if(row.parent)trail.push([root.title,root.href]);
    document.title=row.title+' · W&W Wiki';
    const section=(key,title,...children)=>el('section',{'data-ai-section':'technique-'+row.id+':'+key},[el('h2',{text:title}),...children]);
    const yantai={id:'chinese-knotting-yantai',title:'烟台市博物馆《文博学堂 · 非遗盘扣》',url:'https://www.yantai.gov.cn/col/col57589/art/2026/art_846a02dbcc65400db59522c153971276.html',locator:''};
    const zzgx={id:'chinese-knotting-zzgx',title:'郑州高新区 · 传统绳结艺术（陈妹珍）',url:'https://www.zzgx.gov.cn/qndt/5007184.jhtml',locator:''};
    const ashley={id:'chinese-knotting-ashley',title:'Clifford W. Ashley《阿什利绳结大全》第 599、629 号',bookId:'WW-BIB-GB-ABOK-1993',locator:'原书第 101 页'};
    const dressExcerpt='在衣襟上，盘扣的扣头穿过扣襻，花形的部分则沿衣襟展开。';
    const dressText=dressExcerpt+'压襟、香袋和玉佩上的绳结还可以衔接佩物与垂穗。';
    const ashleyText='阿什利在《绳结大全》第 599 号记录了中国纽扣结在内衣和睡衣上的用法。第 629 号则由中国蝴蝶结变化出四个环耳。';
    const bookCard=el('template',{'data-source-book':''});
    bookCard.content.append(el('a',{class:'rm-toc-book',href:'#/asset/'+ashleyBook.id},[
      el('img',{src:ashleyBook.media[0].path,alt:''}),el('small',{text:'第 599、629 号'}),el('span',{text:ashleyBook.bookTitles.chinese})
    ]));
    const sourcesSection=el('section',{'data-ai-section':'technique-'+row.id+':sources',class:'rm-reference-footer','data-generated-notes':''},[
      el('details',{class:'rm-sources'},[el('summary',{text:'参考资料与注释'}),el('ol',{id:'knot-sources'})])
    ]);
    const parent=techniques.find(t=>t.id===row.parent);
    const tags=el('nav',{class:'mp-asset-links','aria-label':'条目标签'},[
      ...(parent?[el('a',{class:'ap-bookmark-tag',href:parent.href,text:parent.title})]:[]),
      ...row.regions.map(id=>el('a',{class:'ap-bookmark-tag',href:'#/region/'+id,text:regionHeading(id)})),
      ...row.ethnicities.map(id=>el('a',{class:'ap-bookmark-tag ap-community-tag',href:'#/ethnic/'+id,text:ethnicHeading(id)}))
    ]);
    const detail=row.parent==='chinese-knotting';
    if(detail)trail.push([parent.title,parent.href]);
    const body=detail?knotDetail(el,row,section):row.parent?[
      ...knotAtlas(el,row,section),
      ...(row.id==='hat-knots'?[sourcesSection]:[]),
      ...(row.id==='chinese-knotting'?[
      section('dress','服饰中的结饰',
        el('p',{},[dressText,knotCitation(el,yantai,dressExcerpt),knotCitation(el,zzgx,dressExcerpt)]),
        el('p',{},[ashleyText,knotCitation(el,ashley,ashleyText)])),
      sourcesSection,
      knotReferenceCard(el,'参考资料',[yantai,zzgx]),
      bookCard,
      knotReferenceCard(el,'原书',[['阿什利绳结大全 · 第 101 页',ashleyBook.source.url]])
    ]:[])
    ]:[
      el('div',{class:'ich-craft-windows'},techniques.filter(t=>t.parent===row.id).map(t=>el('a',{class:'ich-craft-window',href:t.href},[
        el('span',{class:'ich-craft-aperture'},[el('img',{src:t.cover,alt:'',width:256,height:256})]),el('span',{text:t.title})
      ]))),
      el('nav',{class:'ich-knot-routes','aria-label':'装饰结绳路'},ornaments.map(({id,label})=>
        el('a',{href:'#/asset/node-knot-'+id,title:label},[
          el('img',{src:'/assets/node-styles/knot-'+id+'.webp',alt:label,width:128,height:128})
        ])))
    ];
    const heading=el('h1',{class:'page-title',text:row.title});
    if(!row.parent)heading.append(el('a',{class:'ich-knot-tool',href:'#/experience/knots',title:'结艺编辑器'},[
      el('img',{src:'/experience/icons/folk-knots.webp',alt:'结艺编辑器',width:36,height:36})
    ]));
    const page=el('article',{class:'research-page ich-page'},[breadcrumb(el,...trail,row.title),heading,...(parent?[tags]:[]),...body]);
    if(row.parent){
      view.replaceChildren(el('div',{class:'research-article-layout'},[page]));
      refreshFootnotes(page);
      const toc=createArticleToc([]);
      toc.mount('technique:'+row.id,page);
      window.addEventListener('hashchange',()=>toc.cleanup(),{once:true});
    }else view.replaceChildren(page);
    return;
  }
  const facts=[];
  function fact(name,values){
    if(values.length)facts.push(el('dt',{text:name}),el('dd',{},values));
  }
  fact('地域',(row.regions||[]).map(id=>link('#/region/'+encodeURIComponent(id),regionHeading(id))));
  fact('民族',(row.ethnicities||[]).map(id=>link('#/ethnic/'+encodeURIComponent(id),ethnicHeading(id))));
  fact('图源',row.credit?[row.credit]:[]);
  fact('关联工具',(row.tools||[]).map(tool=>link(tool.href,tool.name)));
  view.replaceChildren(el('article',{class:'research-page ich-page'},[
    breadcrumb(el,['研究资料','#/research'],['技艺与目录','#/research/techniques'],row.title),
    el('h1',{class:'page-title',text:row.title}),
    row.cover?el('figure',{},[el('img',{src:row.cover,alt:row.title,width:256,height:256}),row.caption?el('figcaption',{text:row.caption}):null]):null,
    el('dl',{class:'ich-facts'},facts)
  ]));
  document.title=row.title+' · W&W Wiki';
}
