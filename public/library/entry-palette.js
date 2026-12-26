import {divisionTint,tint,setPalette,readPalette,currentStyle,paletteKey} from './atlas-colors.js';
import {loadDefault} from './atlas-style.js';

// The map can finish painting after the entry or its right rail is mounted.
export function mountEntryPalette(shell,signal){
  const paint=()=>{
    if(signal.aborted)return;
    const {division,visible}=currentStyle.lines;
    shell.style.setProperty('--entry-divider',visible?division:'transparent');
    for(const map of shell.querySelectorAll('.parent-location,.rm-map-slot,.division-cover')){
      map.querySelectorAll('a[href^="#/region/"] path,path[data-map-region]').forEach((path,i)=>{
        const id=path.dataset.mapRegion||path.closest('a').getAttribute('href').slice(9);
        path.style.setProperty('--entry-ink',tint(...divisionTint(id,i)));
      });
    }
  };
  const update=()=>{if(!signal.aborted){setPalette(readPalette());paint()}};
  const refresh=()=>loadDefault().then(update).catch(()=>{});
  const observer=new MutationObserver(paint);
  observer.observe(shell,{subtree:true,childList:true});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  window.addEventListener('storage',e=>{
    if(e.key===paletteKey+'.site')refresh();
    else if(e.key===paletteKey||e.key===null)update();
  },{signal});
  update();
  refresh();
}
