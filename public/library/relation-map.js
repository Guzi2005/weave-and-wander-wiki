import {imageCatalog,galleryImages,loadHeritageImages} from './image-library.js';
import {loadMediaAnnotations} from './image-taxonomy.js';
import {connectCatalog} from './catalog-links.js';
import {bookLinkTitle} from './book-link-title.js';
import {breadcrumb} from './breadcrumb.js';
import {overviewGraph,catalogSearchNodes} from './relation-overview.js';
import {illustrateEntries as illustrate} from './relation-art.js';
import {graphFinder} from './relation-search.js';
import {loadHeritageCatalog} from './ich/catalog-loader.js';
import {loadChinaCatalog} from './ich/china-catalog-loader.js';
import {loadEthnoRegions} from './ethno-regions.js';
import {connectForest} from './curved-forest.js';
import {mountPanorama} from './relation-entry.js';
import {buildRelations,relationRecords} from './relations.js';
import {loadKnowledgeBase} from './knowledge-base.js';

import {kinds} from './relation-groups.js';
import {connectAlbum} from './stickers/catalog.js';
const mapHref=href=>href.startsWith('#/relations?group=')?href:'#/relations?'+new URLSearchParams({focus:href});
const isAtlas=node=>node.href.startsWith('#/atlas/');
const isResearch=node=>node.href.startsWith('#/research/item/');
const idOf=node=>decodeURIComponent(node.href.split('/').pop());

export async function renderRelationMap({view,el,api,setNavCurrent,params,isStale,token,readOnly}){
  const focus=params.get('focus');
  setNavCurrent('atlas');
  view.replaceChildren(el('p',{role:'status',text:'正在读取条目关联…'}));
  const [bootstrap,catalog,knowledge,curated,heritage,china,ethnoRegions,preview,plateEdits,extra,annotations]=await Promise.all([
    api('/api/library/bootstrap'),api('/api/research'),loadKnowledgeBase(),api('/api/relations'),loadHeritageCatalog(),loadChinaCatalog(),
    loadEthnoRegions().catch(()=>null),focus?null:import('./asset-preview.js'),
    api('/api/section-edits').catch(()=>[]),
    focus?[]:loadHeritageImages().catch(()=>[]),focus?{}:loadMediaAnnotations({fresh:true})
  ]);
  if(isStale(token))return;
  const records=relationRecords(bootstrap,plateEdits);
  const data={...bootstrap.data,records,researchResources:catalog.resources};
  const items=focus?[]:preview.createAssetItems(data);
  const images=focus?[]:galleryImages(imageCatalog(data,items).rows,extra,annotations);
  let resources=catalog.resources,relations=curated.relations;
  const page=el('section',{class:'relation-map'});
  const notice=el('p',{role:'status',class:'rel-notice'});
  const button=text=>el('button',{type:'button',text});
  const link=(text,href)=>el('a',{href,text});
  const kind=n=>kinds[n.kind]||'条目';

  let disconnect=()=>{};
  function paint(){
    disconnect();
    const graph=buildRelations(bootstrap,resources,knowledge,relations,heritage,china,ethnoRegions,illustrate,records);
    connectAlbum(graph,plateEdits);
    connectCatalog(graph,plateEdits);
    const index=focus?graph:overviewGraph(graph,items,data.graphPreviews,{images,sections:plateEdits,records});
    const group=params.get('group');
    const node=index.get(focus||(group?'#/relations?group='+group:'#/relations'));
    const nodes=group&&node?.members?node.members:[...graph.values()];
    const destination=n=>n.landing&&!n.members?.length?n.landing:mapHref(n.href);
    const searchRows=focus||!node?nodes:catalogSearchNodes(node,graph,index);
    const finder=graphFinder(el,graph,searchRows,kind,destination);
    const trail=[['服饰图鉴','#/assets']];
    if(focus||group)trail.push(['知识图谱','#/relations']);
    const current=focus||group?node?.title||node?.label||'未找到条目':'知识图谱';
    const toolbar=el('div',{class:'kg-header'});
    page.replaceChildren(el('div',{class:'kg-heading'},[breadcrumb(el,...trail,current),toolbar]),notice);
    if(!node){page.append(el('p',{text:'当前条目未收录于关系图。'}),link('浏览关系图','#/relations'));return;}
    document.title=node.label+' · 知识图谱';
    if(!focus){
      const panel=el('div');
      finder.querySelector('input').placeholder=group?'在'+node.title+'中搜索':'搜索全站条目';
      page.append(panel);
      mountPanorama(panel,index,node.href,toolbar,finder);
      if(group){
        const list=el('ul',{class:'rel-results'});
        const next=button('显示更多');
        let offset=0;
        next.onclick=()=>{
          const batch=nodes.slice(offset,offset+60);
          list.append(...batch.map(n=>el('li',{},[link(n.label,destination(n))])));
          offset+=batch.length;
          next.hidden=offset>=nodes.length;
        };
        next.onclick();
        page.append(list,next);
      }
      return;
    }
    const center=el('div',{class:'rel-center'},[el('small',{text:kind(node)}),el('h2',{text:node.label}),link('打开条目 →',node.href)]);
    const forest=el('div',{class:'rel-forest cu-trees'});
    const viewport=el('section',{class:'rel-scroll',tabindex:0,'aria-label':node.label+'的关系图'},[forest]);
    const branch=(row,children)=>{
      row.classList.add('cu-node-row');
      return el('li',{class:'cu-node'},[row,children]);
    };
    const childrenBox=()=>el('div',{class:'cm-mind-children'},[el('ul')]);
    const redraw=()=>{disconnect();disconnect=connectForest(forest);};
    function draw(source,path){
      const children=childrenBox(),groups=new Map();
      for(const edge of source.edges){
        if(!graph.has(edge.href)||path.has(edge.href))continue;
        if(!groups.has(edge.label))groups.set(edge.label,[]);
        groups.get(edge.label).push(edge);
      }
      for(const [label,edges] of groups){
        const leaves=childrenBox(), groupButton=button(label+' · '+edges.length);
        const setOpen=open=>{
          leaves.hidden=!open;
          groupButton.setAttribute('aria-expanded',String(open));
          groupButton.textContent=label+' · '+edges.length+(open?' −':' ＋');
        };
        groupButton.onclick=()=>{setOpen(leaves.hidden);redraw();};
        setOpen(edges.length<=12);
        for(const edge of edges){
          const target=graph.get(edge.href),next=new Set([...path,target.href]);
          const row=el('div',{class:'rel-row'},[el('small',{text:kind(target)}),link(target.kind==='book'?bookLinkTitle(target.label):target.label,mapHref(target.href))]);
          const leaf=branch(row);
          if(target.edges.some(e=>graph.has(e.href)&&!next.has(e.href))){
            const toggle=button('＋');
            toggle.setAttribute('aria-label','展开或收起「'+target.label+'」的关联');
            toggle.setAttribute('aria-expanded','false');
            toggle.onclick=()=>{
              const nested=leaf.querySelector(':scope > .cm-mind-children');
              if(nested)nested.remove();else leaf.append(draw(target,next));
              toggle.textContent=nested?'＋':'−';
              toggle.setAttribute('aria-expanded',String(!nested));
              redraw();
            };
            row.append(toggle);
          }
          leaves.firstChild.append(leaf);
        }
        children.firstChild.append(branch(el('div',{class:'rel-group'},[groupButton]),leaves));
      }
      return children;
    }
    forest.append(el('ul',{class:'cu-tree'},[branch(center,draw(node,new Set([node.href])))]));
    const tree=el('details',{},[el('summary',{text:'按关系浏览'}),viewport]);
    const panel=el('div');
    page.append(panel,tree);
    mountPanorama(panel,graph,node.href,toolbar,finder);
    tree.ontoggle=()=>{if(tree.open)redraw()};
    requestAnimationFrame(()=>{if(forest.isConnected)redraw();});
    if(!readOnly)page.append(manager(node,nodes));
  }

  function manager(node,nodes){
    const panel=el('details',{class:'rel-editor'},[el('summary',{text:'管理当前条目的关联'})]);
    const form=el('form'),target=el('select',{'aria-label':'目标条目',required:''}),mode=el('select',{'aria-label':'操作'});
    const options=nodes.filter(n=>n.href!==node.href);
    const filter=el('input',{type:'search','aria-label':'筛选目标条目',placeholder:'按名称或档案编号筛选目标'});
    const titles=new Set(),duplicates=new Set();
    for(const n of options){
      const title=kind(n)+' · '+n.label;
      if(titles.has(title))duplicates.add(title);
      titles.add(title);
    }
    function filterTargets(){
      const query=filter.value.trim().toLowerCase(),previous=target.value;
      target.replaceChildren(el('option',{value:'',text:'选择目标条目'}));
      for(const n of options){
        if(![n.label,n.href,...(n.alternateNames||[])].join(' ').toLowerCase().includes(query))continue;
        const title=kind(n)+' · '+n.label;
        target.append(el('option',{value:n.href,text:duplicates.has(title)?title+' ('+n.href+')':title}));
      }
      target.value=previous;
      actions();
    }
    filter.oninput=filterTargets;
    const label=el('input',{placeholder:'如：同类纹样','aria-label':'自定义关系名称',maxlength:'48'});
    const save=el('button',{type:'submit',text:'添加关联'});
    function membership(other){
      if(!other)return;
      const resourceNode=isResearch(node)?node:isResearch(other)?other:null;
      const partner=resourceNode===node?other:node;
      if(!resourceNode||!(isAtlas(partner)||partner.kind==='ensemble'))return;
      const resource=resources.find(r=>r.id===idOf(resourceNode));
      if(resource)return {resource,field:isAtlas(partner)?'nodeRefs':'ensembleIds',value:isAtlas(partner)?partner.href:idOf(partner)};
    }
    function actions(){
      const other=options.find(n=>n.href===target.value),member=membership(other);
      mode.replaceChildren(el('option',{value:'custom',text:'自定义关联'}));
      if(member){
        const exists=member.resource[member.field]?.includes(member.value);
        mode.append(el('option',{value:exists?'drop':'attach',text:exists?'解除研究资料关联':'关联研究资料'}));
        mode.value=exists?'drop':'attach';
      }
      update();
    }
    function update(){label.hidden=mode.value!=='custom';label.required=!label.hidden;save.textContent=mode.value==='drop'?'解除关联':'添加关联';}
    target.onchange=actions;mode.onchange=update;filterTargets();
    const status=el('p',{role:'status'});
    let busy=false;
    async function change(operation){
      if(busy)return;
      busy=true;
      for(const b of panel.querySelectorAll('button'))b.disabled=true;
      try{
        await operation();
        if(isStale(token))return;
        notice.textContent='已保存，关系图已更新。';paint();page.querySelector('.rel-editor').open=true;
      }catch(error){status.textContent=error.message;}
      finally{busy=false;for(const b of panel.querySelectorAll('button'))b.disabled=false;}
    }
    form.onsubmit=e=>{
      e.preventDefault();const other=options.find(n=>n.href===target.value);if(!other)return;
      change(async()=>{
        if(mode.value==='custom'){await writeRelation('POST',{from:node.href,to:other.href,label:label.value.trim()});return;}
        const {resource,field,value}=membership(other),values=resource[field]||[];
        const next={...resource,[field]:mode.value==='drop'?values.filter(v=>v!==value):[...new Set([...values,value])]};
        const result=await api('/api/research/'+encodeURIComponent(resource.id),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});
        resources=resources.map(r=>r.id===resource.id?result.resource:r);
      });
    };
    async function writeRelation(method,relation){
      const result=await api('/api/relations',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(relation)});
      relations=result.relations;
    }
    form.append(filter,target,mode,label,save);panel.append(form,status);
    for(const edge of node.edges.filter(e=>e.relation)){
      const other=nodes.find(n=>n.href===edge.href);if(!other)continue;
      const remove=button('移除');remove.setAttribute('aria-label','移除'+edge.label+'：'+other.label);
      remove.onclick=()=>change(()=>writeRelation('DELETE',edge.relation));
      panel.append(el('div',{class:'rel-managed'},[el('span',{text:edge.label+' · '+other.label}),remove]));
    }
    if(node.kind==='ensemble'||isAtlas(node))panel.append(link('为此条目录入研究资料','#/research/edit?'+new URLSearchParams({focus:node.href})));
    if(isResearch(node))panel.append(link('编辑研究资料','#/research/edit/'+encodeURIComponent(idOf(node))));
    return panel;
  }
  paint();view.replaceChildren(page);
  return ()=>disconnect();
}
