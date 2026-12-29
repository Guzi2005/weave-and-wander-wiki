import {analyzePicture,imageColors,pickPixel} from './website-palette.js';
import {backgroundEditor} from './website-card.js';

const roles={home:'首页截图',logo:'站点标志',picture:'站点配图'};

// Old records stored the image sequence, sometimes without a role.
export function collageSlots(entry,images){
  const used=new Set();
  return images.map(image=>{
    const slot=Object.hasOwn(roles,image.slot)?image.slot:
      image.logo||image.src===entry.logo?'logo':
      image.homepage||entry.siteImages?.some(p=>p.homepage&&p.src===image.src)?'home':'picture';
    const role=used.has(slot)?'picture':slot;
    used.add(role);
    return {...image,slot:role};
  });
}

export function assignSlot(images,index,slot){
  if(!Object.hasOwn(roles,slot))return;
  if(slot!=='picture'){
    const old=images.find(item=>item.slot===slot);
    if(old)old.slot='picture';
  }
  images[index].slot=slot;
}

export function slotStrip(el,images,index,select,add,limit){
  const strip=el('div',{class:'mosaic-slots',role:'group','aria-label':'图片槽位'});
  function slotButton(slot,i,label){
    const picture=images[i];
    const node=el('button',{type:'button','data-slot':slot,'data-index':i,'aria-label':label,
      'aria-pressed':String(i===index)},[
      picture?el('img',{src:picture.src,alt:'',draggable:'false'}):el('span',{text:'＋'}),
      el('span',{text:label})
    ]);
    if(!picture){
      node.disabled=images.length>=limit;
      node.onclick=()=>add(slot);
    }else node.onclick=()=>select(i);
    strip.append(node);
  }
  for(const key of ['home','logo'])slotButton(key,images.findIndex(item=>item.slot===key),roles[key]);
  let count=0;
  images.forEach((item,i)=>{if(item.slot==='picture')slotButton('picture',i,'配图 '+(++count))});
  if(images.length<limit)slotButton('picture',-1,'添加配图');
  return strip;
}

export function imageControls({el,button,item,tile,changeSlot,refresh,status}){
  const image=tile.firstElementChild;
  const panel=el('div',{class:'mosaic-controls'});
  const selector=el('select',{'aria-label':'图片用途'},Object.entries(roles).map(([value,text])=>el('option',{value,text})));
  selector.value=item.slot;
  selector.onchange=()=>changeSlot(selector.value);

  const range=el('input',{type:'range',min:25,max:800,step:1,'aria-label':'画面缩放'});
  const percent=el('output');
  function readScale(){
    range.value=String(Math.round((item.view?.scale||1)*100));
    percent.textContent=range.value+'%';
  }
  function update(){refresh();readScale();}
  readScale();
  tile.onScaleChange=readScale;
  range.oninput=()=>{
    item.view={...item.view,scale:range.valueAsNumber/100};
    update();
  };
  const reset=button('还原所选图片取景','还原取景',()=>{
    delete item.view;
    delete item.crop;
    update();
  });
  const paint=el('span');
  const palette=el('div',{class:'site-card-palette',role:'group','aria-label':'图片主色'});
  function setColor(color,rebuild=true){
    item.background=color;
    tile.style.backgroundColor=color;
    if(rebuild)renderPaint();
    syncColor();
  }
  function renderPaint(){
    paint.replaceChildren(backgroundEditor(el,item.background,color=>setColor(color,false)));
  }
  function syncColor(){
    for(const swatch of palette.children)swatch.setAttribute('aria-pressed',String(swatch.dataset.color===item.background?.toLowerCase()));
  }
  renderPaint();
  let analysis;
  const edge=button('应用边缘色','边缘色',()=>setColor(analysis.edge));
  function picking(on){
    tile.classList.toggle('mosaic-picking',on);
    dropper.setAttribute('aria-pressed',String(on));
    status.textContent=on?'点击所选图片取色，Esc 退出':'';
    if(on){tile.focus({preventScroll:true});tile.scrollIntoView({block:'nearest'});}
  }
  const dropper=button('吸管取色','吸管',()=>picking(!tile.classList.contains('mosaic-picking')));
  tile.onkeydown=e=>{
    if(e.key==='Escape'&&tile.classList.contains('mosaic-picking')){e.preventDefault();picking(false);}
  };
  tile.onpointerdown=e=>{
    if(!tile.classList.contains('mosaic-picking'))return;
    e.preventDefault();e.stopImmediatePropagation();
    let color;
    try{color=e.target===image&&pickPixel(image,e);}
    catch{picking(false);status.textContent='取色失败，请手动选择背景色';return;}
    if(!color){status.textContent='请在图片范围内取色';return;}
    picking(false);
    setColor(color);
  };
  function trim(scale){
    if(!analysis?.bounds){status.textContent='未找到可裁切的主体';return;}
    item.crop=analysis.bounds;
    item.view={scale,x:0,y:0};
    update();
  }
  const smart=button('智能留白','智能留白',()=>trim(.84));
  const crop=button('裁去白边或透明边','裁边',()=>trim(1));
  const pixelTools=[smart,crop,edge,dropper];
  for(const node of pixelTools)node.disabled=true;
  function analyze(){
    if(!panel.isConnected)return;
    if(!image.naturalWidth){status.textContent='图片加载失败，请换图';return;}
    try{
      analysis=analyzePicture(image);
      for(const node of pixelTools)node.disabled=false;
      edge.style.setProperty('--edge',analysis.edge);
      for(const color of imageColors(image)){
        const swatch=button('背景色 '+color,'',()=>setColor(color));
        swatch.className='site-card-swatch';
        swatch.dataset.color=color;
        swatch.style.backgroundColor=color;
        swatch.style.color=parseInt(color.slice(3,5),16)>155?'#111':'#fff';
        palette.append(swatch);
      }
      syncColor();
    }catch{status.textContent='无法读取图片像素，可手动调色和缩放';}
  }
  if(image.complete)queueMicrotask(analyze);
  else{
    image.addEventListener('load',analyze,{once:true});
    image.addEventListener('error',analyze,{once:true});
  }
  panel.append(el('label',{},['用途 ',selector]),el('label',{class:'site-zoom'},['缩放 ',range,percent]),
    smart,crop,reset,el('div',{class:'mosaic-paint'},[paint,palette,edge,dropper]));
  return panel;
}
