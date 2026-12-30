import emblems from './regional-emblems.json' with {type:'json'};
import {openImageReader} from './image-reader.js';

export function regionalHeading(id,heading){
  const title='<h1>'+heading+'</h1>';
  if(!Object.hasOwn(emblems,id))return title;
  const {label='地方徽章',small,smallLabel=label.replace('大徽','小徽'),reference,shieldLayer}=emblems[id];
  const path='/assets/research/regional-emblems/'+id;
  const paired=small||shieldLayer;
  const preview=paired||reference?`<img class="emblem-greater" src="${path}.webp" alt="${label}" aria-hidden="true">`:'';
  return `<div class="regional-heading">${title}<button type="button" class="regional-emblem" data-emblem="${id}" aria-label="放大查看${label}"><img src="${path}${paired?'-small':''}.webp" alt="${paired?smallLabel:label}" decoding="async">${preview}</button></div>`;
}

function creditLink(caption,text,href){
  const link=document.createElement('a');
  link.href=href;
  link.target='_blank';
  link.rel='noopener noreferrer';
  link.textContent=text;
  caption.append(link);
}

function original(file){
  return file.startsWith('https://')?file:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file);
}

export function mountRegionalEmblem(article){
  const button=article.querySelector('button[data-emblem]');
  if(!button)return;
  const {file,author,license,label,small,smallLabel='小徽',reference}=emblems[button.dataset.emblem];
  const [image,greater]=button.querySelectorAll('img');
  const full=greater||image;
  if(greater){
    image.onerror=()=>{image.onerror=null;image.src=full.src;image.alt=label;};
    if(image.complete&&!image.naturalWidth)image.onerror();
  }
  full.onerror=()=>button.remove();
  if(full.complete&&!full.naturalWidth){button.remove();return;}
  if(greater){
    let lastClick;
    button.onpointerdown=e=>{lastClick={x:e.clientX,y:e.clientY};};
    button.onpointerenter=e=>{
      if(e.pointerType!=='mouse'||!full.naturalWidth)return;
      // Closing the reader can dispatch pointerenter under an unmoved mouse.
      const stationary=lastClick&&Math.abs(lastClick.x-e.clientX)<2&&Math.abs(lastClick.y-e.clientY)<2;
      lastClick=null;
      if(stationary)return;
      const rect=button.getBoundingClientRect();
      button.classList.toggle('opens-up',innerHeight-rect.top<full.offsetHeight+16&&rect.bottom>full.offsetHeight+16);
      button.classList.add('is-previewing');
    };
    button.onpointerleave=()=>button.classList.remove('is-previewing');
    button.onkeydown=e=>{if(e.key==='Escape')button.classList.remove('is-previewing');};
  }
  button.onclick=()=>{
    const caption=document.createElement('small');
    caption.className='emblem-credit';
    if(label&&(!small||label.includes('设计稿')))caption.append(label+' · ');
    if(author)caption.append(author+' · ');
    if(license){
      creditLink(caption,license,'https://creativecommons.org/licenses/'+license.toLowerCase().replace('cc ','').replace(' ','/')+'/');
      caption.append(' · ');
    }
    if(reference){
      creditLink(caption,'EKGT',reference);
      caption.append(' · ');
    }
    if(small){
      creditLink(caption,smallLabel,original(small));
      caption.append(' · ');
    }
    creditLink(caption,small?label.replace('设计稿',''):'原图',original(file));
    const zoomFrom=button.classList.contains('is-previewing')?full:image;
    button.classList.remove('is-previewing');
    openImageReader({thumbs:[full],trigger:button,caption,zoomFrom});
  };
}
