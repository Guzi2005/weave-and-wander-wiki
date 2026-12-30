import {createArticleToc} from '../article-toc.js';
import {heritageBySite} from '../heritage-by-site.js';
import {breadcrumb} from '../breadcrumb.js';
import {pageNavigation} from './page-navigation.js';
import {loadHeritageCatalog} from './catalog-loader.js';
import {mountRelationEntry} from '../relation-entry.js';
import {lineIcon} from '../line-icons.js';
import {titleTags} from '../title-tags.js';
import {mountPhotoGallery} from './photo-gallery.js';
import {locationPanel} from './national-map.js';
import {nationalRegion,nations,japanLists,areaName,groupName,loadNational,nationalHref,officialHref,nationalText,normalizeNational} from './national.js';

export async function renderNational({key,id,view,el,isStale,token,params}){
  const rows=await loadNational(key);
  const info=nations[key],jp=key==='japan',index=nationalHref(key);
  const row=id&&rows.find(r=>r.id===id);
  const world=row?.world&&(await loadHeritageCatalog()).entries.find(r=>r.id===row.world);
  if(isStale(token))return;
  const link=(href,text,cls)=>el('a',{href,text,...cls?{class:cls}:{}});
  const ext=(href,text)=>el('a',{href,text,target:'_blank',rel:'noopener noreferrer'});
  const page=el('article',{class:'research-page ich-page national-ich'});
  const title=id?row?.name||'未收录此项目':info.title;
  document.title=title+' · W&W Wiki';
  const trail=[['研究资料','#/research'],['技艺与目录','#/research/techniques']];
  if(id)trail.push([info.title,index]);
  const heading=el('h1',{class:'page-title',text:title});
  if(row){
    heading.lang=info.lang;
    heading.prepend(el('span',{class:'national-flag','aria-hidden':'true',text:jp?'🇯🇵':'🇧🇾'}));
  }
  page.append(breadcrumb(el,...trail,title),heading);
  const region=link('#/region/'+info.region,info.country,'ap-bookmark-tag');
  const tags=el('nav',{class:'mp-asset-links national-tags'},[region]);
  page.append(tags);
  let gallery,photos;
  if(row){
    const related=r=>link(nationalHref(key,r.id),r.name+(r.place?'　'+r.place.split(',').slice(0,2).join(', '):''));
    const facts=el('dl',{class:'ich-facts'});
    const field=(name,...args)=>{
      if(args.some(Boolean))facts.append(el('dt',{text:name}),el('dd',{},args.filter(Boolean)));
    };
    if(row.regions.length){
      tags.replaceChildren();
      for(const region of row.regions){
        const path=[[info.country,'#/region/'+info.region],[region.name,nationalRegion(key,region.code)]];
        for(const city of region.sites.filter(p=>p.code))path.push([city.label,nationalRegion(key,city.code)]);
        tags.insertAdjacentHTML('beforeend',titleTags(path));
      }
    }
    tags.append(link(index+'?group='+encodeURIComponent(row.group),groupName(row),'ap-bookmark-tag'));
    if(row.zh&&row.zh!==row.name)field('中文检索词',row.zh);
    if(jp){
      field('原名录',japanLists[row.group][1]);
      field('台账 ID',row.registry);
      field(row.source&&!row.page?'地方资料页编号':'管理对象 ID',row.code);
      if(row.supplement)field('收录范围',row.supplement);
      if(row.reference)field('相关资料',ext(...row.reference));
      if(row.page&&!row.date)field('年度记录',ext('https://www.bunka.go.jp/koho_hodo_oshirase/sonota_oshirase/94469001.html','2026-11-16 文化厅认定证书颁发记录'));
      const other=rows.find(r=>r.id===row.related||r.related===row.id);
      if(other)field(groupName(other),related(other));
      if(row.source&&row.group==='302')field('文化厅文件',ext('https://www.bunka.go.jp/koho_hodo_oshirase/hodohappyo/pdf/94317001_02.pdf#page=1','2026-01-23 审议名单，第 1 页'));
      field('类别',[row.kind,row.type].filter(Boolean).join('　'));
      field(({'302':'指定','303':'指定','304':'选定','312':'选取','313':'选取','322':'登录','323':'登录'})[row.group]+'日期',row.date);

    }else{
      field('国家名录编号',row.code);
      field('登记类别',row.category);
      field('所在地',row.place);
      const parent=rows.find(r=>r.id===row.parent);
      if(parent){
        const ancestors=[related(parent)];
        const grandparent=rows.find(r=>r.id===parent.parent);
        if(parent.parent&&grandparent)ancestors.unshift(related(grandparent));
        field('所属项目',...ancestors);
      }
      field('地方分项',...rows.filter(r=>r.parent===id).map(related));
      const decisions=row.decisions.map(t=>el('div',{text:t.authority+'　'+t.date+(t.number?'　№ '+t.number:'')}));
      field('决定文件',...decisions);
      for(const r of row.inventory||[]){
        field('非遗专题库',ext('https://livingheritage-by.com/nks/'+r.page+'/',r.name),r.code&&r.code!==row.code?'该页编号　'+r.code:'');
      }
    }
    if(!info.site)field('来源',ext(officialHref(row),(row.agency||info.agency)+(row.page?' 第 '+row.page+' 页':'')+' ↗'));
    if(world)field('世界非遗',link('#/research/techniques/element/'+world.id,world.titleZh||world.title));
    if(row.bunkaPhotos)field('官方图版',ext(officialHref(row)+'#:~:text='+encodeURIComponent('写真一覧'),'文化厅「写真一覧」　'+row.bunkaPhotos+' 张 ↗'));
    if(row.illustration&&!row.gallery)field(row.illustration.recordOnly?'馆藏记录':'相关图版',ext(row.illustration.url,row.illustration.label+' ↗'));
    const record=el('div',{class:'national-record'},[facts]);
    if(row.locality){
      const {role,notes,refs,accessed}=row.locality;
      const section=el('section',{class:'national-evidence','data-ai-section':'national-'+key+'-'+id+':places'},[
        el('h2',{text:role}),el('p',{},notes.flatMap((note,i)=>[note,el('sup',{},[ext(refs[i].url,'['+(i+1)+']')])])),
        el('ol',{},refs.map(r=>el('li',{},[ext(r.url,r.author+'　'+r.part)]))),
        el('small',{text:'查阅于 '+accessed})
      ]);
      record.append(section);
    }
    page.append(el('div',{class:'national-body'},[record]),locationPanel(el,key,row));
    const external=row.gallery||(row.plates&&{
      site:info.agency,url:officialHref(row),images:row.plates.map(src=>({src}))
    });
    photos=[...(row.examples||[])];
    if(external)photos.push(...external.images.map(p=>({
      ...p,site:external.site,url:external.url,caption:[p.role,p.caption||row.zh||row.name].filter(Boolean).join('　')
    })));
    if(world||photos.length){
      gallery=el('figure',{class:'ap-detail-media ich-photo-gallery'+(!world&&photos.length===1?'':' has-thumbnails'),'aria-label':'项目图版'});
      page.prepend(gallery);
    }
  }else if(id)page.append(link(index,'返回名录'));
  else{
    if(!info.site)tags.append(ext(info.source,info.agency+' ↗'));
    const form=el('form',{role:'search',class:'national-find'});
    const search=el('input',{type:'search',value:params.get('q')||'',placeholder:'名称、地点或编号','aria-label':'搜索名录'});
    function select(name,label,options){
      const node=el('select',{'aria-label':label},[['',label],...options].map(([value,text])=>el('option',{value,text})));
      if(options.some(([v])=>v===params.get(name)))node.value=params.get(name);
      return node;
    }
    const group=select('group',jp?'全部名录':'全部主题',[...new Map(rows.map(r=>[r.group,groupName(r)]))]);
    const areas=new Map(rows.flatMap(r=>r.regions.map(g=>[g.code,g.name])));
    const area=select('area','全部地区',[...areas].sort((a,b)=>a[0].localeCompare(b[0])));
    if(params.get('scope')==='special'&&jp&&!group.value)group.value='304';
    const submit=el('button',{type:'submit','aria-label':'搜索'});submit.innerHTML=lineIcon('search');
    form.append(el('div',{},[search,submit]),group,area,link(index,'重置'));
    const results=el('div');
    const entries=rows.map(r=>[r,normalizeNational(nationalText(key,r))]);
    const size=24;
    function render(number){
      const q=search.value.trim(),terms=q.split(/\s+/).map(normalizeNational);
      const found=entries.filter(([r,text])=>(!group.value||r.group===group.value)
        &&(!area.value||r.regions.some(g=>g.code===area.value))&&terms.every(t=>text.includes(t)));
      const total=Math.ceil(found.length/size),current=Math.max(1,Math.min(total,Number.parseInt(number,10)||1));
      const href=n=>{
        const opts=new URLSearchParams();
        for(const [k,v] of Object.entries({q,group:group.value,area:area.value,page:n>1?n:''}))if(v)opts.set(k,v);
        return index+(opts.size?'?'+opts:'');
      };
      const next=href(current);
      if(next!==location.hash)history.replaceState(history.state,'',next);
      results.replaceChildren(el('div',{class:'national-total',role:'status',text:found.length+' 条记录'}));
      const list=el('ol',{class:'national-list'});
      for(const [r] of found.slice((current-1)*size,current*size)){
        const details=[r.zh,r.type||r.kind,[r.locality?.role,r.regions.map(g=>g.name).join('、')||areaName(r)].filter(Boolean).join('　')].filter(t=>t&&t!==r.name&&t!==groupName(r)).join('　');
        const label=el('span',{},[el('strong',{lang:info.lang,text:r.name})]);
        if(details)label.append(el('small',{text:details}));
        list.append(el('li',{},[el('a',{href:nationalHref(key,r.id)},[
          el('span',{class:'national-group',text:r.supplement||groupName(r)}),label,el('code',{text:r.page?(r.date?'手册':'答申')+' p.'+r.page:r.source?r.code:jp?r.id:r.code})
        ])]));
      }
      results.append(list);
      if(total>1)results.append(pageNavigation(el,current,total,href,{label:info.country+'名录分页'}));
      if(!found.length)results.append(link(index,'清除筛选'));
    }
    search.oninput=()=>render(1);
    group.onchange=area.onchange=()=>render(1);
    form.onsubmit=e=>{e.preventDefault();render(1);};
    page.append(form,results);
    render(params.get('page'));
  }
  if(info.site){
    const card=el('template',{'data-source-site':''});
    card.content.append(el('div',{class:'rm-toc-site national-site'},[
      el('small',{text:'来源站点'}),
      el('a',{href:info.site},[
        el('img',{src:heritageBySite.logo,alt:'',width:'40',height:'40'}),el('strong',{text:info.agency})
      ]),
      ext(row?officialHref(row):info.source,row?'查看原始档案 ↗':'查看官方名录 ↗')
    ]));
    page.append(card);
  }
  if(row||info.site){
    view.replaceChildren(el('div',{class:'research-article-layout'},[page]));
    const toc=createArticleToc([]);
    toc.mount('national-'+key+'-'+(id||'catalog'),page);
    window.addEventListener('hashchange',()=>toc.cleanup(),{once:true});
  }else view.replaceChildren(page);
  if(gallery)void mountNationalGallery(gallery,photos,world,row,el,ext,params.get('photo'));
  if(row)mountRelationEntry(page,nationalHref(key,row.id));
  window.scrollTo({top:0,behavior:'instant'});
}

async function mountNationalGallery(gallery,photos,world,row,el,ext,photoId){
  if(world){
    try{
      const res=await fetch('/assets/ich-photos/galleries/'+world.id+'.json');
      if(!res.ok)throw Error('Gallery unavailable');
      const album=await res.json();
      photos.push(...album.photos.map(p=>({
        ...p,src:'/assets/ich-photos/images/'+p.id+'.webp',site:'UNESCO',
        caption:world.titleZh||world.title,
        url:'https://ich.unesco.org/en/photo-pop-up-00973?photoID='+encodeURIComponent(p.id)
      })));
    }catch{/* National sources remain available independently of the UNESCO feed. */}
  }
  if(!gallery.isConnected)return;
  if(!photos.length){gallery.remove();return;}
  const captions=photos.map(p=>el('span',{class:'ich-photo-credit'},[
    p.caption,'　',...(p.credit?[p.credit,'　']:[]),
    ...(p.site==='ColBase'?[ext('https://colbase.nich.go.jp/pages/term','使用条件'),'　']:[]),
    ...(/^https:/.test(p.src)?[ext(p.src,'原图 ↗'),'　']:[])
  ]));
  const sources=new Map(photos.map(p=>[p.url,ext(p.url,p.site+' ↗')]));
  function onUnavailable(){
    // Keep the catalogue source in the facts panel when the external image host is down.
    if(row.gallery){
      const facts=gallery.parentElement?.querySelector('.ich-facts');
      facts?.append(el('dt',{text:'相关图版'}),el('dd',{},[ext(row.gallery.url,row.gallery.site+' ↗')]));
    }
    gallery.remove();
  }
  await mountPhotoGallery(gallery,{url:officialHref(row)},el,photoId,{photos,captions,sources,national:true,onUnavailable});
}
