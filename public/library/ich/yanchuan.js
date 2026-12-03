import {breadcrumb} from '../breadcrumb.js';
import {regionHeading,ethnicHeading} from '../catalog-headings.js';
import {techniques} from '../technique-catalog.js';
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
