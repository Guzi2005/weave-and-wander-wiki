import {researchWall} from './library/research-wall.js';
import {breadcrumb} from './library/breadcrumb.js';
import {createAssetItems,renderBookshelf} from './library/asset-preview.js';
import {mountRelationEntry} from './library/relation-entry.js';
import {atlasNodes,atlasRecords} from './atlas.js';
import {activeTopics,INITIAL_TOPICS} from './library/library-management.js';
import {loadKnowledgeBase} from './library/knowledge-base.js';
import {chinaIchMuseum,withResearchPresets} from './library/research-presets.js';
import {mountCurationCover} from './library/curation-cover.js';
import {createArticleToc} from './library/article-toc.js';
const curations=[
  {id:'eight-pointed-star',name:'八角星与人们',cover:'/assets/research/eight-pointed-star-cover.png'},
  {id:'game-basics',name:'游戏基础资产',topic:'topic-game-basics',cover:'/assets/research/game-basics-cover.png'}
];
const curationHref=id=>'#/research/curation/'+id;

const directories={books:'图书画册',institutions:'人文机构',exhibitions:'展览',websites:'站点'};
const editableKinds=['institutions','exhibitions','websites'];
const home='#/research';
const itemHref=id=>home+'/item/'+encodeURIComponent(id);
const assetHref=id=>'#/asset/'+encodeURIComponent(id);
const institutionCategories=[
  {slug:'museums',label:'博物馆'},
  {slug:'specialist-libraries',label:'专题图书馆'},
  {slug:'reconstruction-studios',label:'复原工作室'}
];
const categoryOf=r=>r.institutionType||'博物馆';
const categoryHref=category=>home+'/institutions/'+category.slug;
const institutionPolicy='以博物馆为主，图书馆限服饰、纺织或相关研究领域的专题图书馆。';

const humanitiesResources=[
  {id:'cnarts',title:'中国艺术研究院',kind:'humanities',summary:'艺术研究、艺术教育与非物质文化遗产保护机构。',url:'https://www.zgysyjy.org.cn/index.html',cover:'/assets/institution-cnarts.png'},
  {id:'cnarts-library',title:'中国艺术研究院艺术与文献馆',kind:'humanities',institutionType:'专题图书馆',summary:'中国艺术研究院的艺术文献收藏与服务机构。',url:'https://lib.zgysyjy.org.cn/',cover:'/assets/research/cnarts-library-building-cutout.png'},
];
const externalSites=[
  {id:'china-folklore',title:'中国民俗学网',kind:'websites',external:true,summary:'中国民俗学会主办的民俗学研究与信息平台。',url:'https://www.chinafolklore.org/',cover:'/assets/china-folklore-logo.gif'},
  {id:'shadow-digital-museum',title:'皮影数字博物馆',kind:'websites',external:true,coverFit:'contain',summary:'中国美术学院皮影数字博物馆，展示皮影艺术与相关数字资源。',url:'https://shadow.caa.edu.cn/',cover:'/assets/research/shadow-digital-museum-logo.png'},
  {id:'chinese-traditional-music-archive',title:'中国传统音乐录音档案',kind:'websites',external:true,summary:'中国艺术研究院建设的中国传统音乐录音档案与专题资源平台。',url:'https://www.ctmsa-cnaa.com/#/',cover:'/assets/research/chinese-traditional-music-archive-home.png'},
];

export async function renderResearch({view,el,api,setNavCurrent,pathPart,params,isStale,token,readOnly}){
  setNavCurrent('research');
  const [catalog,bootstrap,knowledge]=await Promise.all([api('/api/research'),api('/api/library/bootstrap'),loadKnowledgeBase()]);
  if(isStale(token))return;
  const resources=withResearchPresets([...catalog.resources,...externalSites]),records=atlasRecords(bootstrap);
  const topics=[...new Map([...INITIAL_TOPICS,...activeTopics(bootstrap.state?.topics||[])].map(t=>[t.id,t])).values()];
  const nodes=atlasNodes(records,topics,knowledge,resources),ensembles=records.filter(r=>r.record_type==='ensemble');
  const books=records.filter(r=>r._bookFormatIds?.length).map(r=>({id:r.id,title:r.title,kind:'books',summary:[r.source?.author,r.source?.year,r.bookFormat].filter(Boolean).join(' · '),cover:r.media?.[0]?.path,url:r.source?.url}));
  const [, ,section,rawId]=pathPart.split('/');
  const id=rawId&&decodeURIComponent(rawId),entry=resources.find(r=>r.id===id);
  const category=institutionCategories.find(row=>row.slug===id);
  const page=el('article',{class:'research-page'});
  let inlineRegionRefs=[];
  const link=(href,text,cls='')=>el('a',{href,text,class:cls});
  const nav=(links,label)=>el('nav',{class:'research-links','aria-label':label},links);
  const heading=title=>{page.append(el('h1',{text:title}));document.title=title+' · W&W Wiki';};
  const crumb=(...segments)=>page.append(breadcrumb(el,['研究资料',home],...segments));
  function card(r){
    if(r.id===chinaIchMuseum.id){
      return el('a',{class:'research-museum-card',href:itemHref(r.id)},[
        el('img',{src:r.cover,alt:'中国工艺美术馆、中国非物质文化遗产馆馆舍',loading:'lazy'}),
        el('h3',{text:'中国工艺美术馆 中国非物质文化遗产馆'})
      ]);
    }
    if(r.kind==='humanities'||(r.kind==='institutions'&&r.cover)){
      const external=r.kind==='humanities';
      return el('a',{class:'institution-mark',href:external?r.url:itemHref(r.id),...(external?{target:'_blank',rel:'noopener noreferrer'}:{})},[
        el('img',{src:r.cover,alt:r.title,loading:'lazy'})
      ]);
    }
    const cover=el('div',{class:'research-cover'});
    cover.dataset.fallback=directories[r.kind];
    if(r.cover){
      const img=el('img',{src:r.cover,alt:'',loading:'lazy'});
      img.onerror=()=>img.remove();cover.append(img);
    }
    if(r.url)try{cover.append(el('small',{text:new URL(r.url).hostname}));}catch{}
    if(r.kind==='websites'){
      const external=Boolean(r.external);
      return el('a',{class:'research-card research-card-website'+(r.coverFit==='contain'?' research-card-site-logo':''),href:external?r.url:itemHref(r.id),...(external?{target:'_blank',rel:'noopener noreferrer'}:{}),'aria-label':r.title},[cover,el('div',{class:'research-caption'},[el('h3',{text:r.title})])]);
    }
    return el('a',{class:'research-card',href:r.kind==='books'?assetHref(r.id):itemHref(r.id)},[cover,el('div',{class:'research-caption'},[
      el('small',{text:r.institutionType||directories[r.kind]}),el('h3',{text:r.title}),r.summary?el('p',{text:r.summary}):null])]);
  }
  function grid(rows){return el('div',{class:'research-grid'},rows.map(card));}
  if(section==='curation'){
    const exhibition=curations.find(row=>row.id===id);
    const title=exhibition?.name||'专题不存在';
    crumb(['数字策展专题',home+'?page=curations'],title);heading(title);
    if(exhibition){
      page.classList.add('curation-gallery');
      const caption=el('div',{class:'curation-cover-caption'},[...page.children,el('p',{class:'curation-enter',text:'向下浏览展览 ↓'})]);
      const intro=el('section',{class:'curation-intro','aria-label':'展览封面'},[
        el('div',{class:'curation-cover'},[el('img',{src:exhibition.cover,alt:exhibition.name+'封面',fetchpriority:'high'}),caption])
      ]);
      const topic=topics.find(t=>t.id===exhibition.topic);
      const assets=createAssetItems(bootstrap.data);
      const itemsByRecord=new Map();
      for(const item of assets){
        if(item.record && (!itemsByRecord.has(item.record.id)||item.id===item.record.id))itemsByRecord.set(item.record.id,item);
      }
      const exhibits=exhibition.topic?records.filter(r=>r.topicId?r.topicId===exhibition.topic:topic?.collections?.includes(r.collection_id)):[];
      const cards=exhibits.map(record=>{
        const item=itemsByRecord.get(record.id);
        const src=item?.cover||record.media?.[0]?.path;
        return el('a',{class:'curation-exhibit',href:item?assetHref(item.id):'#/record/'+encodeURIComponent(record.id)},[
          src?el('img',{src,alt:'',decoding:'async'}):null,el('span',{text:record.title})
        ]);
      });
      const gallery=el('nav',{class:'curation-masonry','aria-label':'专题词条，横向浏览',tabindex:'0'},cards.length?cards:[el('p',{class:'curation-empty',text:'专题展品整理中。'})]);
      page.append(el('div',{class:'curation-viewport'},[gallery,intro]));
    }
  }else if(section==='edit'&&!readOnly&&(!id||entry)){
    crumb(entry?'编辑研究资料':'添加研究资料');heading(entry?'编辑研究资料':'添加研究资料');
    const focus=params.get('focus');
    const suite=ensembles.find(row=>assetHref(row.id)===focus);
    editor(entry||{institutionType:institutionCategories.find(row=>row.slug===params.get('category'))?.label,ensembleIds:suite?[suite.id]:[],nodeRefs:nodes.some(n=>n.href===focus)?[focus]:[],kind:editableKinds.includes(params.get('kind'))?params.get('kind'):'institutions'});
  }else if(section==='item'&&entry){
    const parent=entry.kind==='institutions'&&institutionCategories.find(row=>row.label===categoryOf(entry));
    page.classList.add('research-detail');
    crumb([directories[entry.kind],home+'/'+entry.kind],...(parent?[[parent.label,categoryHref(parent)]]:[]),entry.title);
    let image;
    if(entry.cover){
      const img=el('img',{class:'research-detail-cover',src:entry.cover,alt:entry.title});
      img.onerror=()=>img.remove();
      image=entry.id===chinaIchMuseum.id?el('div',{class:'research-museum-hero'},[img]):img;
    }
    if(entry.kind==='institutions'&&image)page.append(image);
    heading(entry.title);
    if(entry.kind!=='institutions'&&image)page.append(image);
    const dates=[entry.startDate&&('开始 '+entry.startDate),entry.endDate&&('结束 '+entry.endDate)].filter(Boolean).join(' · ');
    const region=knowledge.provinceMap.get(entry.regionId);
    let place=entry.place;
    if(region&&place?.includes(region.name)){
      const index=place.indexOf(region.name);
      inlineRegionRefs=['#/region/'+region.id,'#/atlas/region/'+region.id];
      place=el('span',{class:'research-place'},[
        place.slice(0,index),link(inlineRegionRefs[0],region.name),place.slice(index+region.name.length)
      ]);
    }
    const website=entry.url&&el('a',{href:entry.url,target:'_blank',rel:'noopener noreferrer',text:entry.url});
    const info=[['机构类型',entry.institutionType],['所在地',place],[entry.kind==='institutions'?'官网':'网址',website],['主办机构',entry.host],['展期',dates]].filter(([,v])=>v);
    if(info.length)page.append(el('dl',{class:'research-info','data-toc-title':'著录项'},info.flatMap(([k,v])=>[el('dt',{text:k}),typeof v==='string'?el('dd',{text:v}):el('dd',{},[v])])));
    if(entry.summary)page.append(el('p',{class:'research-summary',text:entry.summary}));
    for(const section of entry.sections||[])page.append(el('h2',{text:section.title}),el('p',{class:'research-summary',text:section.text}));
    if(entry.sources?.length)page.append(el('footer',{class:'research-sources'},[
      el('h2',{text:'资料来源'}),el('ul',{},entry.sources.map(source=>el('li',{},[el('a',{href:source.url,target:'_blank',rel:'noopener noreferrer',text:source.title})])))
    ]));
    const related=[...(entry.ensembleIds||[]).map(i=>link(assetHref(i),ensembles.find(r=>r.id===i)?.title||i)),...(entry.nodeRefs||[]).filter(h=>!inlineRegionRefs.includes(h)).map(h=>link(h,nodes.find(n=>n.href===h)?.label||h))];
    if(related.length)page.append(el('h2',{text:'关联服饰图鉴'}),nav(related,'关联服饰图鉴'));
  }else if(section==='institutions'){
    const parentHref=home+'/institutions';
    crumb(...(id?[[directories.institutions,parentHref],category?.label||'分类不存在']:[directories.institutions]));
    if(!id){
      heading(directories.institutions);
      page.append(el('div',{class:'research-grid research-grid-humanities'},humanitiesResources.map(card)));
      const institutions=resources.filter(row=>row.kind==='institutions');
      page.append(el('div',{class:'institution-categories'},institutionCategories.map(row=>
        el('a',{href:categoryHref(row)},[el('h2',{text:row.label}),el('span',{text:(institutions.filter(r=>categoryOf(r)===row.label).length+(row.slug==='specialist-libraries'?1:0))+' 条'})]))));
    }else if(category){
      heading(category.label);
      const preset=category.slug==='specialist-libraries'?humanitiesResources[1]:null;
      const rows=[...(preset?[preset]:[]),...resources.filter(row=>row.kind==='institutions'&&categoryOf(row)===category.label)];
      page.append(rows.length?grid(rows):el('p',{text:'暂未收录条目。'}));
    }else heading('分类不存在');
  }else if(!section||Object.hasOwn(directories,section)){
    if(section)crumb(directories[section]);
    heading(directories[section]||'研究资料');
    if(!section){
      page.classList.add('research-overview');
      page.tabIndex=0;page.setAttribute('aria-label','研究资料，栏目与专题');
      page.append(researchWall(el,{books,resources:resources.filter(r=>r.id!==chinaIchMuseum.id),institutions:humanitiesResources}));
    }

    const rows=section?resources.filter(r=>r.kind===section):resources;
    if(section==='books'&&books.length){
      const shelf=el('section',{class:'ap-section ap-book-section'},[el('header',{},[el('h2',{text:'图书画册'})])]);
      shelf.insertAdjacentHTML('beforeend',renderBookshelf(books));
      page.append(shelf);
    }
    if(section&&rows.length)page.append(section==='websites'?el('div',{class:'research-grid research-grid-websites'},rows.map(card)):grid(rows));
    else if(section && (section!=='books' || !books.length))page.append(el('p',{text:'暂未收录条目。'}));
    if(!section){
      const cards=curations.map(t=>{
        return el('a',{href:curationHref(t.id),class:'research-topic-card curation-'+t.id},[
          el('img',{src:t.cover,alt:'',loading:'lazy'}),el('span',{text:t.name})
        ]);
      });
      page.append(el('section',{class:'research-topic-sheet'},[el('h2',{text:'数字策展专题'}),el('nav',{class:'research-topic-cards','aria-label':'数字策展专题'},cards)]));
    }
  }else{const title=section==='edit'&&readOnly?'请在本地编辑研究资料':'条目不存在';crumb(title);heading(title);}
  const detail=section==='item'&&entry;
  const layout=detail?el('div',{class:'research-article-layout'},[page]):page;
  view.replaceChildren(layout);
  if(page.classList.contains('curation-gallery')){
    window.scrollTo(0,0);
    mountCurationCover(page);
  }
  if(!section&&params.get('page')==='curations')requestAnimationFrame(()=>{
    if(page.isConnected)page.querySelector('.research-topic-sheet')?.scrollIntoView();
  });
  if(detail){
    mountRelationEntry(page,itemHref(entry.id),{exclude:inlineRegionRefs});
    const toc=createArticleToc();
    toc.mount('research:'+entry.id,page);
    window.addEventListener('hashchange',()=>toc.cleanup(),{once:true});
  }

  function editor(r){
    const form=el('form',{class:'research-form'}),inputs={};
    function control(name,label,type='text',options=[]){
      const input=type==='select'?el('select',{},options.map(([v,l])=>el('option',{value:v,text:l}))):type==='textarea'?el('textarea',{rows:4}):el('input',{type});
      input.name=name;input.value=r[name]||(type==='select'?options[0][0]:'');
      inputs[name]=input;
      const field=el('label',{},[el('span',{text:label}),input]);form.append(field);return field;
    }
    control('kind','资料类别','select',editableKinds.map(k=>[k,directories[k]]));
    control('title','名称');inputs.title.required=true;
    control('summary','简介','textarea');control('url','外部网址','url');control('cover','封面图片路径');
    const upload=el('input',{type:'file',accept:'image/jpeg,image/png,image/webp'});
    form.append(el('label',{},['上传封面',upload]));
    const institution=control('institutionType','机构类型','select',institutionCategories.map(row=>[row.label,row.label]));
    const policy=el('small',{text:institutionPolicy});institution.append(policy);
    const place=control('place','所在地'),host=control('host','主办机构'),start=control('startDate','开始日期','date'),end=control('endDate','结束日期','date');
    function update(){const kind=inputs.kind.value;institution.hidden=place.hidden=kind!=='institutions';host.hidden=start.hidden=end.hidden=kind!=='exhibitions';}
    inputs.kind.onchange=update;update();
    function choices(title,name,options){
      const field=el('fieldset',{},[el('legend',{text:title})]);
      for(const [value,label] of options){const input=el('input',{type:'checkbox',name,value,checked:(r[name]||[]).includes(value)});field.append(el('label',{},[input,label]));}
      for(const value of r[name]||[])if(!options.some(([v])=>v===value))field.append(el('label',{},[el('input',{type:'checkbox',name,value,checked:true}),value]));
      form.append(field);
    }
    choices('关联套装','ensembleIds',ensembles.map(s=>[s.id,s.title]));
    choices('关联图鉴条目','nodeRefs',nodes.map(n=>[n.href,n.label]));
    const save=el('button',{type:'submit',class:'btn',text:'保存条目'}),status=el('p',{role:'status'});
    form.append(save,status);page.append(form);
    form.onsubmit=async event=>{
      event.preventDefault();save.disabled=true;
      const values=Object.fromEntries(Object.entries(inputs).map(([k,input])=>[k,input.closest('label').hidden?'':input.value.trim()]));
      const data=new FormData(form);for(const field of ['ensembleIds','nodeRefs'])values[field]=data.getAll(field);
      if(r.id)values.revision=r.revision;
      try{
        const file=upload.files[0];
        if(file){
          if(file.size>8*1024*1024)throw new Error('封面图片超过 8 MB');
          const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);});
          const media=await api('/api/media',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data_base64:url.split(',')[1],mime:file.type})});
          values.cover=inputs.cover.value=media.path;upload.value='';
        }
        const result=await api('/api/research'+(r.id?'/'+encodeURIComponent(r.id):''),{method:r.id?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});
        if(!isStale(token))location.hash=itemHref(result.resource.id);
      }catch(error){status.textContent=error.message;save.disabled=false;}
    };
  }
}
