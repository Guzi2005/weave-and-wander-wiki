import {comparison} from './model-comparison.js';
export {mountComparisons} from './model-comparison.js';
// 模型页的目录版式：复刻套装（含原照对照）、游戏基础模型与其他模型三个分区。
// 带参考照片的配方已并入模型详情页当预设，配方列表页不再存在。
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=item=>'#/asset/'+encodeURIComponent(item.id);

export const isBasicModel=item=>item.record?.collection_id==='ww_game_basics'||item.id==='WW-GEN-001';
export function modelGallery(rows,card){
  const byId=new Map(rows.map(i=>[i.id,i]));
  const ensembles=rows.filter(i=>i.record?.record_type==='ensemble');
  const familyIds=new Set(ensembles.map(e=>e.id));
  for(const i of rows){if(i.record?.parent_id)familyIds.add(i.record.parent_id);}

  const showcases=[];
  const used=new Set();
  for(const famId of familyIds){
    const lead=byId.get(famId)||rows.find(r=>r.record?.parent_id===famId);
    if(!lead)continue;
    const parts=rows.filter(r=>r.id!==lead.id&&r.record?.parent_id===famId);
    used.add(lead.id);
    for(const p of parts)used.add(p.id);
    const sourceImg=lead.record?.media?.find(m=>lead.id==='lhasa-bola'?m.path?.endsWith('lhasa-reference-p2.png'):m.role==='source')?.path;
    const heroHtml=`<a class="ap-model-hero${sourceImg?' has-ref-photo':''}" href="${href(lead)}">
      <div class="ap-model-hero-frame">
        <div class="ap-model-hero-stage"><img src="${esc(lead.cover)}" alt="${esc(lead.title)}" loading="lazy"><span class="ap-format">三维复刻</span>${comparison(lead)}</div>
        ${sourceImg?`<div class="ap-model-hero-ref"><img src="${esc(sourceImg)}" alt="${esc(lead.title)} · 参考原照" loading="lazy"><span class="ap-format">参考原图</span></div>`:''}
      </div>
      <div class="ap-card-caption"><span>${esc(lead.title)}</span><small>${parts.length} 件部件</small></div>
    </a>`;
    showcases.push(`<section class="ap-model-showcase">
      <header class="ap-model-showcase-head"><h2>${esc(lead.title)}</h2><a class="ap-model-showcase-link" href="${href(lead)}">${lead.kind==='nodes'?'试穿与调整套装':sourceImg?'检视整套与原照对照':'检视整套与分层'} →</a></header>
      <div class="ap-model-showcase-body">${heroHtml}<div class="ap-model-parts-grid">${parts.map(part=>card({...part,comparison:comparison(part,lead.record)})).join('')}</div></div>
    </section>`);
  }

  const basics=rows.filter(r=>!used.has(r.id)&&isBasicModel(r));
  for(const b of basics)used.add(b.id);
  const others=rows.filter(r=>!used.has(r.id));

  const basicsHtml=basics.length?`<section class="ap-model-basics">
    <header class="ap-model-showcase-head"><h2>游戏基础模型</h2><span class="ap-model-basics-sub">通用基底服饰、鞋履与动画骨干（${basics.length} 件）</span></header>
    <div class="ap-catalog-grid ap-model-basics-grid">${basics.map(card).join('')}</div>
  </section>`:'';
  const othersHtml=others.length?`<section class="ap-model-family ap-model-basics"><header class="ap-model-showcase-head"><h2>其他模型</h2></header><div class="ap-catalog-grid">${others.map(part=>card({...part,comparison:comparison(part)})).join('')}</div></section>`:'';

  return `<div class="ap-models-directory"><p class="mc-hint">悬停查看对应局部，左右滑动或按 ← → 调节叠合比例。穿着照与造型模型仅作近似对位。</p>${showcases.join('')}${basicsHtml}${othersHtml}</div>`;
}
