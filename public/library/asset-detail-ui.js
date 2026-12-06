import {lineIcon} from './line-icons.js?v=download-types';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=id=>'#/asset/'+encodeURIComponent(id);

export function downloadIcons(item){
  const link=(url,label,icon)=>`<a href="${escape(url)}" download aria-label="${label}">${lineIcon(icon)}<span>${label}</span></a>`;
  const choices=(item.asset?.modelAvailable?link('/assets/models/'+item.asset.model+'.glb','下载模型','download-model'):'')+(item.entry?.recipe?link(item.entry.recipe,'下载配方','download-recipe'):'');
  const editor=item.entry?.href?`<a class="ap-open-editor" href="${escape(item.entry.href)}">打开编辑器</a>`:'';
  return editor+(choices?`<details class="ap-download-menu"><summary class="ap-download-icon" aria-label="下载" title="下载">${lineIcon('download')}</summary><div class="ap-download-options">${choices}</div></details>`:'');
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

export function modelControls(item,fullscreen=false){
  if(item.asset?.staticPreview)return '';
  const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true"><use href="/library/icons/motion/actions.svg#${id}"/></svg>`;
  const modes=[['idle','待机','person-standing'],['walk','行走','footprints'],['spin','转圈','rotate-cw'],['turn','往返转身','repeat-2'],['dance','踏步旋舞','music-2'],['sewing','缝制','scissors'],['handwork','手持鞋垫','hand'],['sit','坐下','armchair'],['lie','躺卧','bed']];
  return `<div id="motion-mode" class="ap-motion-row" role="group" aria-label="模型动作">${modes.map(([id,label,glyph])=>`<button type="button" data-motion-choice="${id}" aria-label="${label}" title="${label}" aria-pressed="${id==='idle'}">${icon(glyph)}</button>`).join('')}<button type="button" data-motion-pause aria-label="暂停动作" title="暂停动作">${icon('pause')}${icon('play')}</button></div>`;
}
