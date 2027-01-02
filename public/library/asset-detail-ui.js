import {previewModes} from './preview-actions.js';
import {skirtViews} from './lem-study.js';
import {icon,appNames} from '../experience/app-icons.js';
import {lineIcon} from './line-icons.js?v=download-types';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=id=>'#/asset/'+encodeURIComponent(id);

export function downloadMenu(choices){
  if(!choices)return '';
  return `<details class="ap-download-menu"><summary class="ap-download-icon" aria-label="下载" title="下载">${lineIcon('download')}</summary><div class="ap-download-options">${choices}</div></details>`;
}

export function mountActionMenu(root,signal){
  bindBeadRecipes(root,signal);
  for(const menu of root.querySelectorAll('.ap-download-menu')){
    document.addEventListener('click',event=>{
      if(!menu.contains(event.target)||event.target.closest('.ap-download-options a'))menu.open=false;
    },{signal});
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&menu.open){
        menu.open=false;
        menu.querySelector('summary').focus();
      }
    },{signal});
  }
}

// Single recipes open immediately. Variants share the same workshop icon.
export function editorButton(path,attrs='',variants=[]){
  const tool=path.split('?')[0];
  const label=escape('在'+appNames[tool]+'中打开');
  const name='class="ap-editor-icon" title="'+label+'" aria-label="'+label+'"';
  const image=icon(tool==='beads'?path:tool);
  const href='#/experience/'+escape(path);
  if(!variants.length)return '<a '+name+' href="'+href+'" '+attrs+'>'+image+'</a>';
  return '<details class="ap-download-menu ap-editor-options"><summary '+name+'>'+image+'</summary><div class="ap-download-options">'+
    variants.map(([preset,title])=>'<a href="#/experience/'+tool+'?preset='+encodeURIComponent(preset)+'">'+escape(title)+'</a>').join('')+'</div></details>';
}

export function nodeActions(editor,downloads){
  return '<div class="ap-node-actions">'+editor+downloads+'</div>';
}

export function nodeDownloads(attribute,blend='',drawing=false){
  const option=(format,label,icon)=>`<a href="#" ${attribute}="${format}">${lineIcon(icon)}<span>${label}</span></a>`;
  return downloadMenu(
    option('glb','模型 GLB','download-model')+
    option('json','配方 JSON','download-recipe')+
    (drawing?option('svg','图纸 SVG','drawings'):'')+
    (blend?`<a href="${escape(blend)}" download>${lineIcon('download')}<span>Blender 源文件</span></a>`:'')
  );
}

export function recipeMenu(){
  return downloadMenu(`<a href="#" data-node-recipe>${lineIcon('download-recipe')}<span>配方 JSON</span></a>`);
}

export function bindRecipe(root,signal,read){
  root.querySelector('[data-node-recipe]').addEventListener('click',event=>{
    event.preventDefault();
    const recipe={schema:'ww-node-recipe-v1',...read()};
    downloadJSON(recipe,recipe.id+'.json');
  },{signal});
}

function downloadJSON(recipe,filename){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(recipe,null,2)],{type:'application/json'}));
  link.download=filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}

export const syliankaVariants=[['sylianka','馆藏窄领'],['weave','当代宽领']];

export function bindBeadRecipes(root,signal){
  for(const link of root.querySelectorAll('[data-bead-recipe]')){
    link.addEventListener('click',async event=>{
      event.preventDefault();
      const id=link.dataset.beadRecipe;
      if(id==='ainu-necklace'){
        const {makePreset}=await import('../experience/beads/model.js');
        downloadJSON(makePreset(id),id+'.json');
        return;
      }
      const [{makeWeave,museumIndex,syliankaIndex},{packRecipe}]=await Promise.all([
        import('../experience/beads/weave-model.js'),import('../experience/recipe-node.js')
      ]);
      const name='西良卡 · '+syliankaVariants.find(([key])=>key===id)[1];
      downloadJSON(packRecipe({name,payload:makeWeave(id==='sylianka'?museumIndex:syliankaIndex)}),name+'.node.json');
    },{signal});
  }
}

export function downloadIcons(item){
  const link=(url,label,icon,caption)=>`<a href="${escape(url)}" download aria-label="${label}">${lineIcon(icon)}<span>${item.kind==='nodes'?caption:label}</span></a>`;
  const variants=item.id==='node-sylianka'?syliankaVariants:item.id==='node-ainu-necklace'?[['ainu-necklace','项链配方']]:null;
  const recipes=variants?variants.map(([id,label])=>`<a href="#" data-bead-recipe="${id}">${lineIcon('download-recipe')}<span>${label} JSON</span></a>`).join(''):
    item.entry?.recipe?link(item.entry.recipe,'下载配方','download-recipe','配方 '+item.entry.recipe.split('.').pop().toUpperCase()):'';
  const choices=(item.asset?.modelAvailable?link('/assets/models/'+item.asset.model+'.glb','下载模型','download-model','模型 GLB'):'')+recipes;
  const editor=item.id==='WW-LIMIS-SAM-EO-23-NECKLACE'?editorButton('beads?preset=sam-eo-23'):item.entry?.href?.startsWith('#/experience/')?editorButton(item.entry.href.slice('#/experience/'.length)):'';
  return editor+downloadMenu(choices);
}

export function relatedStickers(item,items){
  const parentId=item.record?.record_type==='ensemble'?item.id:item.record?.parent_id;
  if(!parentId)return null;
  const parent=items.find(row=>row.id===parentId&&row.kind==='models');
  if(!parent)return null;
  const parts=items.filter(row=>row.kind==='models'&&row.record?.parent_id===parentId);
  if(!parts.length)return null;
  const sticker=(row,position)=>`<a class="ap-related-sticker ap-related-${position}" href="${href(row.id)}"${row.id===item.id?' aria-current="page"':''}><img src="${escape(row.cover)}" alt="" loading="lazy"><span>${escape(row.title)}</span></a>`;
  return `<section class="ap-detail-section"><h2>${item.record.record_type==='ensemble'?'套装部件':'同组资产'}</h2><nav class="ap-related-stickers" aria-label="套装与同组部件">${sticker(parent,'center')}${parts.slice(0,4).map((row,i)=>sticker(row,'corner-'+i)).join('')}</nav>${parts.length>4?`<div class="ap-related-extra">${parts.slice(4).map(row=>sticker(row,'extra')).join('')}</div>`:''}</section>`;
}

import {formChoices} from './museum-fit.js';
export const localFitting=()=>['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname);
export function modelControls(item,fullscreen=false){
  if(item.asset?.model?.startsWith('eiv_15332_')&&!localFitting())return '';
  const views=skirtViews(item.asset?.model);
  const sam=item.asset?.model==='sam_eo_23_set';
  const belt=item.asset?.model==='sam_eo_23_belt';
  const ends=[['fringe','红白散穗'],['cross','横穿彩穗']];
  const polissia=item.asset?.model==='eiv_15332_set';
  const layers=formChoices(item.asset?.model)+(sam||belt||polissia||item.asset?.model==='lem_ad_7241_set'?
    '<div class="ap-lem-layers" role="group" aria-label="穿着图层">'+
    (polissia?[['Skirt','百褶裙'],['Vest','马甲']]:sam?[['Shirt','衬衣（试配）'],['Necklace','双圈项链'],['Vest','马甲'],['Skirt','半裙'],['Belt','腰带'],['Apron','围裙'],...ends]:
      belt?[['tape','织带'],...ends]:[['Shirt','衬衫'],['Skirt','竖纹裙'],['Apron','围裙'],['Vest','马甲']]).map(([key,label])=>
      '<label><input type="checkbox" data-lem-layer="'+key+'"'+(sam&&key==='Shirt'?'':' checked')+'>'+label+'</label>').join('')+'</div>':'');
  if(views)return layers+Object.entries(views)
    .map(([view,[title]])=>'<button type="button" data-skirt-view="'+view+'">'+title+'</button>').join('');
  if(item.asset?.staticPreview)return layers;
  const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><use href="/library/icons/motion/actions.svg#${id}"/></svg>`;
  const modes=previewModes;
  return `<div id="motion-mode" class="ap-motion-row" role="group" aria-label="模型动作">${modes.map(([id,label,glyph])=>`<button type="button" data-motion-choice="${id}" aria-label="${label}" title="${label}" aria-pressed="${id==='idle'}">${icon(glyph)}</button>`).join('')}<button type="button" data-motion-pause aria-label="暂停动作" title="暂停动作">${icon('pause')}${icon('play')}</button></div>`;
}
