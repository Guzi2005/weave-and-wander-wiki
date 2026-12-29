import emblems from './regional-emblems.json' with {type:'json'};
import {openImageReader} from './image-reader.js';

export function regionalHeading(id,heading){
  const title='<h1>'+heading+'</h1>';
  if(!Object.hasOwn(emblems,id))return title;
  const label=emblems[id].label||'地方徽章';
  return `<div class="regional-heading">${title}<button type="button" class="regional-emblem" data-emblem="${id}" aria-label="放大查看${label}"><img src="/assets/research/regional-emblems/${id}.webp" alt="${label}" decoding="async"></button></div>`;
}

export function mountRegionalEmblem(article){
  const button=article.querySelector('button[data-emblem]');
  if(!button)return;
  const image=button.querySelector('img');
  image.onerror=()=>button.remove();
  if(image.complete&&!image.naturalWidth){button.remove();return;}
  button.onclick=()=>{
    const {file,author,license,label}=emblems[button.dataset.emblem];
    const caption=document.createElement('small');
    caption.className='emblem-credit';
    if(label)caption.append(label+' · ');
    if(author)caption.append(author+' · ');
    if(license){
      const link=document.createElement('a');
      link.href='https://creativecommons.org/licenses/'+license.toLowerCase().replace('cc ','').replace(' ','/')+'/';
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.textContent=license;
      caption.append(link,' · ');
    }
    const source=document.createElement('a');
    source.href='https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file);
    source.target='_blank';
    source.rel='noopener noreferrer';
    source.textContent='原图';
    caption.append(source);
    openImageReader({thumbs:[image],trigger:button,caption});
  };
}
