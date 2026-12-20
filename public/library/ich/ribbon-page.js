import {breadcrumb} from '../breadcrumb.js';
import {techniques} from '../technique-catalog.js';
import {plateBands,medallion} from '../../experience/ribbon/model.js';

const inventory={href:'https://livingheritage-by.com/nks/2087/',
  title:'白俄罗斯非物质文化遗产清单 · Традыцыя ткацтва паясоў у Валожынскім раёне'};
const interview={href:'https://www.svaboda.org/a/autar-sajtu-spampavac-by-pra-arnamenty/27913243.html',
  title:'Радыё Свабода · Павал Шут 访谈',note:'。图样据署名 Spampavać.by 的红白纹样图版逐格转录，编号仅供本站检索。'};
const sources=[inventory,interview];

export function ribbonPage(el,row){
  const parent=techniques.find(t=>t.id===row.parent);
  const trail=[['研究资料','#/research'],['技艺与目录','#/research/techniques']];
  if(parent)trail.push([parent.title,parent.href]);
  const section=(key,title,...children)=>el('section',{'data-ai-section':'technique-'+row.id+':'+key},
    [el('h2',{text:title}),...children]);
  const link=(href,text)=>el('a',{href,text});
  const page=el('article',{class:'research-page ich-page ribbon-article'},[
    breadcrumb(el,...trail,row.title),el('h1',{class:'page-title',text:row.title})
  ]);
  if(!parent){
    page.append(el('div',{class:'ich-craft-windows'},techniques.filter(t=>t.parent===row.id).map(t=>
      el('a',{class:'ich-craft-window',href:t.href},[
        el('span',{class:'ich-craft-aperture'},[el('img',{src:t.cover,alt:'',width:256,height:256})]),
        el('span',{text:t.title})
      ]))));
    return page;
  }
  const sourceId=number=>row.id+'-source-'+number;
  const cite=source=>{
    const number=sources.indexOf(source)+1;
    const target=sourceId(number);
    const button=el('button',{type:'button',class:'ribbon-cite',text:'〔'+number+'〕',
      'aria-label':'查看参考资料 '+number,'aria-controls':target});
    button.onclick=()=>{
      const entry=page.querySelector('#'+target);
      entry.focus({preventScroll:true});
      entry.scrollIntoView({block:'center'});
    };
    return button;
  };
  page.append(
    section('weaving','沃洛任的织带技艺',
      el('p',{},['在',link('#/region/world-112','白俄罗斯'),'明斯克州的沃洛任地区，织带人把经线一端系在腰间，另一端套在伸直的腿上。这样，即使身边没有可以拴线的柱子，也能把经线绷紧。当地人把这种织法叫作“на нагу”（在腿上织）。',cite(inventory)]),
      el('p',{},['当地的花带宽不过两厘米。织带人用自纺的亚麻线、毛线，也用买来的棉线，把绛红、白、灰和粉色织进窄带，两头留穗或缀上流苏。今天，当地人仍在婚礼上使用这些带子。',cite(inventory)])),
    section('patterns','织带图样',
      el('p',{},['Spampavać.by 站长 Павал Шут 曾参照衬衫、巾帕等实物的图像重绘纹样。',cite(interview),' 以下六条按图版从上到下编号，原物、产地与传统名称尚待核实。']),
      el('ol',{class:'ap-sakura-plate ribbon-plate'},plateBands.map(b=>el('li',{},[
        el('a',{href:'#/experience/ribbon?preset='+b.id,'aria-label':'在织带生成器打开 '+b.id+' 号配方'},[
          el('img',{src:medallion(b.id),alt:'',width:144,height:144}),
          el('span',{text:b.id})
        ])
      ]))),
      link('#/experience/ribbon','打开织带生成器')),
    section('sources','参考资料与注释',el('ol',{class:'ich-sources'},sources.map(({href,title,note},i)=>
      el('li',{id:sourceId(i+1),tabindex:-1},[link(href,title),note]))))
  );
  return page;
}
