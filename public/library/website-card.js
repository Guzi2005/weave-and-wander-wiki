import {lineIcon} from './line-icons.js';

export const websiteCardKey=id=>'site-card:'+id;
export const validBackground=color=>typeof color==='string' && /^(transparent|#[a-f\d]{6})$/i.test(color);
export function backgroundEditor(el,current,change){
  const color=el('input',{type:'color','aria-label':'自定义背景色',title:'自定义背景色'});
  color.value=validBackground(current)&&current!=='transparent'?current:'#ffffff';
  const clear=el('button',{type:'button',text:'透明',title:'透明背景','aria-pressed':String(current==='transparent')});
  color.oninput=()=>{clear.setAttribute('aria-pressed','false');change(color.value);};
  clear.onclick=()=>{
    const transparent=clear.getAttribute('aria-pressed')!=='true';
    clear.setAttribute('aria-pressed',String(transparent));
    change(transparent?'transparent':color.value);
  };
  return el('span',{class:'site-background'},[color,clear]);
}

export const isCardMedia=src=>typeof src==='string'&&/^\/media\/[\w.-]+\.(?:png|jpe?g|webp)$/i.test(src);
const knownSource=(entry,src)=>src===entry.cover||src===entry.logo||src===entry.wallCover||
  entry.siteImages?.some(image=>image.src===src)||isCardMedia(src);

export function cardView(config){
  const {fit,background,position,caption,zoom,offset,crop}=config;
  if(!validBackground(background)||!['contain','cover'].includes(fit))return null;
  const result={fit,background};
  const tuple=(a,n,min,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&x>=min&&x<=max);
  if(typeof caption==='boolean')result.caption=caption;
  if(tuple(position,2,0,100))result.position=position;
  if(Number.isFinite(zoom)&&zoom>=.1&&zoom<=5)result.zoom=zoom;
  if(tuple(offset,2,-3,3))result.offset=offset;
  if(tuple(crop,4,0,1)&&crop[2]>crop[0]&&crop[3]>crop[1])result.crop=crop;
  return result;
}

export function websiteCardConfig(entry,row){
  const initial={src:entry.wallCover||entry.cover,fit:entry.coverFit||'cover',background:entry.coverBackground};
  try{
    const config=JSON.parse(JSON.parse(row.changes)[0][2]);
    const {src,homepage,logo,slots}=config;
    const view=cardView(config);
    if(typeof src!=='string'||!src||!knownSource(entry,src)||!view)return initial;
    const result={src,...view};
    for(const key of ['home','logo']){
      const slot=slots?.[key]&&cardView(slots[key]);
      if(slot)(result.slots??={})[key]=slot;
    }
    if(typeof homepage==='string'&&homepage&&knownSource(entry,homepage)&&homepage!==entry.logo)result.homepage=homepage;
    if(isCardMedia(logo))result.logo=logo;
    return result;
  }catch{return initial;}
}

// A homepage is an explicit editorial choice. Artwork featured on the homepage,
// object records and photos of the venue must stay separate from screenshots.
export function websiteCardSources(entry,saved,extra=[]){
  const pictures=entry.siteImages||[];
  const homepage=saved.homepage||pictures.find(item=>item.homepage)?.src;
  const logo=saved.logo||entry.logo;
  const items=[{src:homepage,kind:'home',label:'首页截图'},
    {src:logo,kind:'logo',label:'站点标志',fit:'contain',background:pictures.find(item=>item.src===logo)?.background}];
  function add(src,kind,label,alt){
    if(!src||items.some(item=>item.src===src))return;
    const photo=pictures.find(item=>item.src===src);
    const fit=src===entry.logo?'contain':src===entry.cover?entry.coverFit:'cover';
    items.push({src,kind,label,fit,alt:alt||photo?.alt,background:photo?.background});
  }
  add(entry.logo,'picture','原站点标志');
  add(entry.wallCover||entry.cover,'picture','原封面');
  for(const image of pictures)add(image.src,'picture',image.homepage?'原首页截图':'站点配图');
  add(saved.src,'picture','已存封面');
  for(const image of extra){
    if(isCardMedia(image.src)||/^data:image\/(?:webp|png|jpeg);base64,/i.test(image.src))
      add(image.src,'picture','拼图配图',image.alt);
  }
  return items;
}

export const cardPosition=config=>config.fit==='cover'&&config.position?config.position.join('% ')+'%':'';
export const cardCaption=config=>config.caption??true;

// A crop is a source rectangle, never a replacement for the original file.
export function frameImage(image,config){
  const style=image.style;
  style.objectPosition=cardPosition(config);
  if(!config.crop&&image._frameObserver){
    image._frameObserver.disconnect();
    image.removeEventListener('load',image._frameLoad);
    image._frameObserver=image._frameLoad=null;
  }
  style.clipPath=style.transform='';
  if(image.dataset?.trimmed){
    delete image.dataset.trimmed;
    style.padding=style.objectFit='';
  }
  const [x,y]=config.offset||[0,0],zoom=config.zoom||1;
  if(!config.crop){
    if(x||y||zoom!==1)style.transform='translate('+100*x+'%,'+100*y+'%) scale('+zoom+')';
    return;
  }
  image.dataset.trimmed='true';
  style.padding='0';
  style.objectFit='contain';
  style.objectPosition='50% 50%';
  const [l,t,r,b]=config.crop;
  const draw=()=>{
    const w=image.clientWidth,h=image.clientHeight;
    if(!w||!h||!image.naturalWidth)return;
    const fit=Math.min(w/image.naturalWidth,h/image.naturalHeight);
    const iw=image.naturalWidth*fit,ih=image.naturalHeight*fit;
    const scale=zoom*(config.fit==='cover'?Math.max:Math.min)(w/(iw*(r-l)),h/(ih*(b-t)));
    const dx=x*w+(.5-(l+r)/2)*iw*scale,dy=y*h+(.5-(t+b)/2)*ih*scale;
    // Keep interpolation from bleeding the white margin into an enlarged mark.
    const inset=Math.min(.5*fit,iw*(r-l)*.04,ih*(b-t)*.04);
    const edges=[(h-ih)/2+t*ih,(w-iw)/2+(1-r)*iw,(h-ih)/2+(1-b)*ih,(w-iw)/2+l*iw];
    style.clipPath='inset('+edges.map((v,i)=>v+([t,1-r,1-b,l][i]?inset:0)).join('px ')+'px)';
    style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
  };
  image._frameDraw=draw;
  if(!image._frameObserver){
    image._frameLoad=()=>image._frameDraw();
    image.addEventListener('load',image._frameLoad);
    image._frameObserver=new ResizeObserver(image._frameLoad);
    image._frameObserver.observe(image);
  }
  draw();
}

// Use exactly the same image, cropping and title treatment in the editor and grid.
export function websiteCardFace(el,entry,card,preview=false){
  const image=el('img',{alt:'',loading:preview?'eager':'lazy',draggable:'false'});
  const cover=el('div',{class:'research-cover'},[image]);
  card.classList.add('research-card','research-card-website');
  card.append(cover,el('div',{class:'research-caption'},[el('h3',{text:entry.title})]));
  return config=>{
    const custom=validBackground(config.background);
    card.classList.toggle('research-card-site-logo',config.fit==='contain');
    card.classList.toggle('site-custom-cover',custom);
    card.classList.toggle('site-title-cover',cardCaption(config));
    card.style.backgroundColor=cover.style.backgroundColor=custom?config.background:'';
    frameImage(image,config);
    if(!config.src)image.removeAttribute('src');
    else if(image.getAttribute('src')!==config.src)image.src=config.src;
  };
}

export function websiteCard(el,entry,href,row,editWebsiteCard,api){
  const card=el('a',{href,'aria-label':entry.title});
  const show=websiteCardFace(el,entry,card);
  let saved=websiteCardConfig(entry,row);
  show(saved);
  if(!editWebsiteCard)return card;
  const edit=el('button',{type:'button',class:'research-action site-card-edit',title:'编辑站点封面','aria-label':'编辑封面 · '+entry.title,'aria-haspopup':'dialog'});
  edit.innerHTML=lineIcon('pencil');
  edit.onclick=()=>{
    if(!edit.isConnected||edit.parentElement.querySelector('dialog'))return;
    editWebsiteCard(el,edit,entry,saved,api,async config=>{
      const changes=[[0,'cover',JSON.stringify(config)]];
      row=await api('/api/admin/section-edits',{method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:websiteCardKey(entry.id),revision:row?.revision||0,changes})});
      saved=config;
      show(saved);
    });
  };
  return el('div',{class:'site-card-wrap'},[card,edit]);
}
