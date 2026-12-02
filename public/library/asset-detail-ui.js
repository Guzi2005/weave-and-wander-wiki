import {lineIcon} from './line-icons.js?v=download-types';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=id=>'#/asset/'+encodeURIComponent(id);

export function downloadIcons(item){
  const link=(url,label,icon)=>`<a href="${escape(url)}" download aria-label="${label}">${lineIcon(icon)}<span>${label}</span></a>`;
  const choices=(item.asset?.modelAvailable?link('/assets/models/'+item.asset.model+'.glb','下载模型','download-model'):'')+(item.entry?.recipe?link(item.entry.recipe,'下载配方','download-recipe'):'');
  return choices?`<details class="ap-download-menu"><summary class="ap-download-icon" aria-label="下载" title="下载">${lineIcon('download')}</summary><div class="ap-download-options">${choices}</div></details>`:'';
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
  if(item.asset?.staticPreview)return '<span>拖动旋转 · 滚轮或双指缩放</span>';
  return `<label>动作<select id="motion-mode"><option value="idle">待机</option><option value="walk">行走</option><option value="spin">转圈</option></select></label><button id="pause-motion">暂停动作</button><span id="motion-status" role="status"></span>${fullscreen?'<p>拖动旋转 · 滚轮或双指缩放 · 转动与动作会驱动物理效果</p>':''}`;
}
