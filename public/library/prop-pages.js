import {props,propsHref,propFilter} from './prop-catalog.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {accessionHTML} from './catalog-type.js';
import {languageText} from './web-reference.js';
import {esc} from './region-entry-cards.js';
import {limisDetails} from './limis.js';
import {researchEntryHref} from './research-routes.js';
import {mountImageView} from './image-view.js';
import {openDialog,closeDialog,bindDialogMotion} from './lightbox-motion.js';
import table from '../assets/guide/props/lem-b-1799.json' with {type:'json'};
import stool from '../assets/guide/props/lem-b-968.json' with {type:'json'};

const guide=['游戏指南','#/guide'];
const tagLink=(label,current)=>'<a href="'+esc(propFilter(label))+'"'+(label===current?' aria-current="page"':'')+'>'+esc(label)+'</a>';
const external=(url,title)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' ↗</a>';

export function propDirectory(tag){
  const rows=props.filter(p=>!tag||p.tags.includes(tag));
  return breadcrumbHTML(guide,'模型资产')+'<h1 class="page-title">模型资产</h1>'+
    '<nav class="prop-tags" aria-label="按标签筛选"><a href="'+propsHref+'"'+(!tag?' aria-current="page"':'')+'>全部</a>'+
    [...new Set(props.flatMap(p=>p.tags))].map(label=>tagLink(label,tag)).join('')+'</nav>'+
    '<div class="prop-grid">'+rows.map(p=>'<a class="prop-card" href="'+p.href+'">'+
      '<img src="'+p.cover+'" alt="'+esc(p.title)+'三维模型">'+
      '<strong>'+accessionHTML(p.accession)+esc(p.title)+'</strong>'+
      '<small>'+languageText(p.original,p.lang)+' · '+p.date+'</small></a>').join('')+
    (rows.length?'':'<p>暂无符合此标签的模型。</p>')+'</div>';
}

const records={
  'WW-LIMIS-LEM-B-1799':{
    data:table,searchId:84677936,
    facts:(p,cite)=>[
      ['类别','家具 · 桌子'],['制作年代',p.date],
      ['制作与使用','<a href="'+p.countryHref+'">立陶宛</a> · <a href="'+p.areaHref+'">考纳斯县</a> · '+tagLink('考纳斯')+'（Kaunas）'],
      ['尺寸','长 58 × 宽 37.7 × 高 76 厘米'],['材料','木材'],['工艺','锯切、刨削、成型'],
      ['保存状况','良好。略有磨损，局部有划痕。'+cite],
    ],
    translation:'这张上过光的木制小桌用来放置收音机。前腿带有曲线造型，中部另设一层搁板，用来放东西，上方有一个小抽屉。铁路职工、画家约纳斯·阿列克谢尤纳斯（Jonas Aleksejūnas）曾在考纳斯使用这张小桌。',
    reconstruction:photoURL=>
      '<p>模型按馆录长、宽、高以米为单位制作。正面照用于确定抽屉、搁板和桌腿的比例，左前方照用于估算前腿两侧的曲线、桌面出沿及搁板下的侧撑。模型中，前腿在搁板上方向前弯出，在搁板处收回，近地面又逐渐前伸。搁板按一整块连续的板面建模，四角为桌腿留出位置。'+external(photoURL(0),'图 1')+' · '+external(photoURL(1),'图 2')+'</p>'+
      '<p>板厚、拉手尺寸和磨损程度为估算值。背面按可见框架简化，两张馆图中的抽屉均已合上，模型中的抽屉内部、木滑道和 16.4 厘米的拉出行程均为估算。木纹由程序生成，模型未嵌入馆图。</p>'
  },
  'WW-LIMIS-LEM-B-968':{
    data:stool,searchId:96229436,
    facts:(p,cite)=>[
      ['类别','家具 · 无靠背椅'],['制作年代',p.date],
      ['制作地','<a href="'+p.countryHref+'">立陶宛</a>'],
      ['尺寸','高 44.5 厘米，座面直径 34 厘米'],['材料','木材'],['工艺','锯切、刨削、雕切、车削'],
      ['保存状况','尚可。凳身涂有地板漆，已有磨损和蛀虫损伤。'+cite]
    ],
    translation:'凳子的圆形座面略向下凹。三条雕切成形的凳腿嵌接在中央一根车削而成的立柱上。这类无靠背椅配合钢琴和簧风琴使用，有时也见于手艺人的作坊。',
    reconstruction:photoURL=>
      '<p>总高和座面直径采用馆方尺寸。对照'+external(photoURL(0),'全貌照')+'，沿中柱车出的环线定位三条弧腿的上端，三根横撑从下部的圆柱段分别接到凳腿内侧。对照'+external(photoURL(1),'座面俯照')+'，做出圆边、浅凹和座心斜置的方形接缝轮廓。</p>'+
      '<p>腿厚、三足间距、座面凹深和底面轮廓按照片估算。照片未显示内部接合方式。漆面、划痕和虫孔用程序模拟，未将馆图用作贴图。</p>'
  }
};

function propDetails(p){
  const {data:v,searchId,facts,translation,reconstruction}=records[p.id],info=v.inventoryInfo;
  const url='https://www.limis.lt/valuables/e/'+v.museum.id+'/'+v.id;
  const photoURL=i=>url+'?searchId='+searchId+'&menuIndex=0&digitalObjectId='+v.digitalObjectDataList[i].id;
  const source={url:photoURL(p.initial),date:info.publicationDateTime.slice(0,10),modified:info.updateDateTime.slice(0,10)};
  const record={id:p.id,source,museumObject:{limis:v,metadataPath:p.model.replace(/\.glb$/,'.json')}};
  const cite='<sup><a href="'+source.url+'" target="_blank" rel="noopener" title="LIMIS · '+esc(v.title)+' · Aprašymas">[1]</a></sup>';
  const side='<dl class="lem-fields">'+[
    ...facts(p,cite),
    ['馆藏','<a href="'+researchEntryHref({kind:'institutions',id:p.museum})+'">立陶宛民族志博物馆</a>'],
    ['初始登记号',accessionHTML(v.primaryAccountingNo)],
    ['数字目录','<a href="'+researchEntryHref({kind:'websites',id:p.site})+'">LIMIS</a> · '+external(source.url,v.id)]
  ].map(([label,value])=>'<dt>'+label+'</dt><dd>'+value+'</dd>').join('')+'</dl>';
  const credits=v.digitalObjectDataList.map((f,i)=>{
    const meta=f.descriptionMetadata.descriptionInfo;
    const author=meta.authors?.map(a=>a.title).join('、');
    return external(photoURL(i),'馆图 '+(i+1))+' · '+(author?esc(author)+'，'+esc(meta.creationDateStr):'馆方未列摄影者及日期');
  });
  const body='<section data-ai-section="'+p.id+':description" data-content-origin="translation" data-origin-url="'+source.url+'">'+
    '<h2>描述</h2><blockquote lang="lt">'+esc(v.publicityInformation.replace(/<\/?p>/g,'').replaceAll('&nbsp;',' ').trim())+cite+'</blockquote>'+
    '<p>'+esc(translation)+cite+'</p></section>'+
    '<section data-ai-section="'+p.id+':reconstruction"><h2>复刻依据</h2>'+
    reconstruction(photoURL)+'</section>'+
    limisDetails(record,esc)+
    '<footer><p>[1] '+esc(info.author.title)+' 编目，'+esc(v.museum.title)+'，'+external(source.url,v.title)+'，LIMIS，'+esc(v.inventoryNo)+'。见描述、制作、尺寸及保存状况各栏。发布与更新于 '+source.date+'，访问于 2026-12-30。</p>'+
    '<p>馆图由 '+esc(v.museum.title)+' 提供，按 '+external(v.digitalObjectDataList[0].licence.link,'CC BY-NC-ND 4.0')+' 原样展示。图像许可仅适用于馆图。</p></footer>';
  return {side,body,credits};
}

export function propPage(p,{side,body}=propDetails(p)){
  return breadcrumbHTML(guide,['模型资产',propsHref],p.title)+
    '<header><h1 class="page-title">'+accessionHTML(p.accession)+esc(p.title)+'</h1>'+
    languageText(p.original,p.lang)+' · '+esc(p.english)+'</header>'+
    '<div class="prop-layout"><div class="prop-pair">'+
    '<figure><div class="prop-stage"><div class="prop-canvas"></div><img src="'+p.cover+'" alt="模型预览"></div>'+
    '<figcaption>三维复刻 <button type="button" data-drawer hidden>拉开抽屉</button><button type="button" data-reset>复位</button><a href="'+p.model+'" download>下载 GLB ↓</a></figcaption></figure>'+
    '<figure><button type="button" class="prop-stage prop-photo" aria-label="放大馆图"><img alt=""></button>'+
    '<figcaption>参考馆图 '+p.views.map((v,i)=>'<button type="button" data-view="'+i+'">'+esc(v.label)+'</button>').join('')+'</figcaption></figure>'+
    '<div class="prop-credit"><span data-hint>拖动旋转 · 滚轮缩放</span><span data-credit></span></div></div>'+
    '<aside aria-label="藏品信息" data-ai-section="'+p.id+':facts"><h2>藏品信息</h2>'+side+
    '<nav class="prop-tags" aria-label="标签">'+p.tags.map(t=>tagLink(t)).join('')+'</nav></aside>'+
    '<div class="prop-body">'+body+'</div></div>'+
    '<dialog class="prop-lightbox" aria-label="馆图放大"><div tabindex="0"><img alt="" draggable="false"></div>'+
    '<nav><button data-image-zoom="out" aria-label="缩小">−</button><button data-image-zoom="reset">原位</button>'+
    '<button data-image-zoom="in" aria-label="放大">＋</button><button data-close>关闭</button></nav></dialog>';
}

export function renderProps(view,path,params){
  const p=props.find(row=>row.href==='#'+path);
  document.title=(p?p.title+' · ':'')+'模型资产 · W&W Wiki';
  const page=document.createElement('article');
  page.className='prop-page';
  view.replaceChildren(page);
  if(!p){
    page.innerHTML='#'+path===propsHref?propDirectory(params.get('tag')):'<p>模型资产不存在。<a href="'+propsHref+'">返回目录</a></p>';
    return;
  }
  const content=propDetails(p);
  page.innerHTML=propPage(p,content);
  const get=s=>page.querySelector(s);
  const photo=get('.prop-photo img'),host=get('.prop-canvas');
  const dialog=get('dialog'),stage=get('dialog div'),image=get('dialog img');
  const {credits}=content;
  let viewer,stopImage,index=p.initial,disposed=false;
  const buttons=[...page.querySelectorAll('[data-view]')];
  function choose(i){
    index=i;
    const v=p.views[i];
    buttons.forEach((button,j)=>button.setAttribute('aria-pressed',i===j));
    photo.src=v.photo;
    photo.alt=p.title+' · '+v.label;
    get('[data-credit]').innerHTML=credits[i];
    viewer?.view(i);
  }
  buttons.forEach((button,i)=>button.onclick=()=>choose(i));
  get('[data-reset]').onclick=()=>viewer?.reset();
  choose(index);
  bindDialogMotion(dialog);
  get('.prop-photo').onclick=()=>{
    image.src=photo.src;
    image.alt=photo.alt;
    openDialog(dialog);
    stopImage=mountImageView(stage,image,get('dialog nav'));
    stage.focus();
  };
  get('[data-close]').onclick=()=>closeDialog(dialog);
  dialog.onclose=()=>stopImage?.();
  function fallback(){
    get('[data-hint]').textContent='三维视图不可用，可下载 GLB';
    get('[data-reset]').hidden=true;
    get('[data-drawer]').hidden=true;
  }
  import('./prop-viewer.js').then(({mountPropViewer})=>{
    if(disposed)return;
    viewer=mountPropViewer(host,p,fallback);
    viewer.view(index);
  }).catch(error=>{console.error(error);fallback();});
  return ()=>{disposed=true;viewer?.dispose();stopImage?.();dialog.close();};
}
