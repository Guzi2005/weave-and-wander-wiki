const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=item=>'#/asset/'+encodeURIComponent(item.id);

function swatch(item){
  const colors=Object.values(item.lhasaOutfit.colors).filter(c=>/^#[\da-f]{6}$/i.test(c));
  return '<svg aria-hidden="true" viewBox="0 0 '+colors.length+' 1" preserveAspectRatio="none">'+colors.map((c,i)=>'<rect x="'+i+'" width="1" height="1" fill="'+c+'"/>').join('')+'</svg>';
}
export function recipePalette(items,current){
  return '<nav class="ap-recipe-swatches" aria-label="配方色卡">'+items.map(item=>
    '<a href="'+href(item)+'" title="'+esc(item.title)+'" aria-label="'+esc(item.title)+'"'+(item.id===current?' aria-current="page"':'')+'>'+swatch(item)+'</a>').join('')+'</nav>';
}
function face(item,worn,drawing,title){
  return '<a class="ap-card ap-recipe-face" href="'+href(item)+'"><div class="ap-card-image"><img src="'+esc(worn)+'" alt="'+esc(item.title)+'穿着效果"><img class="ap-recipe-drawing" src="'+esc(drawing)+'" alt="'+esc(item.title)+'图纸"></div><div class="ap-card-caption">'+esc(title)+'</div></a>';
}
export function recipeGallery(rows,card){
  const variants=rows.filter(i=>i.lhasaOutfit);
  const options=variants.map((item,i)=>'<button type="button" data-recipe-index="'+i+'" aria-pressed="'+(i===0)+'" aria-label="'+esc(item.title)+'" title="'+esc(item.title)+'">'+swatch(item)+'</button>').join('');
  const faces=variants.map((item,i)=>'<div data-recipe-face="'+i+'"'+(i?' hidden':'')+'>'+face(item,item.cover,'/assets/models/'+item.asset.model+'-drawing.webp','拉萨服（博拉）')+'</div>').join('');
  const family=variants.length?'<article class="ap-recipe-family">'+faces+'<div class="ap-recipe-swatches" role="group" aria-label="配方色卡">'+options+'</div></article>':'';
  const others=rows.filter(i=>!i.lhasaOutfit&&(!variants.length||i.id!=='recipe-lhasa-bola')).map(item=>{
    const id=item.entry?.id;
    if(!['stripe-overskirt','tassel-sash'].includes(id))return card(item);
    return face(item,'/assets/motifs/'+id+'-worn.webp','/assets/motifs/'+id+'-drawing.webp',item.title);
  });
  return '<div class="ap-catalog-grid ap-recipe-gallery">'+family+others.join('')+'</div>';
}
export function mountRecipeGallery(root,signal){
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-recipe-index]');
    if(!button)return;
    const group=button.closest('.ap-recipe-family');
    group.querySelectorAll('[data-recipe-index]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    group.querySelectorAll('[data-recipe-face]').forEach(el=>el.hidden=el.dataset.recipeFace!==button.dataset.recipeIndex);
  },{signal});
}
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
    const sourceImg=lead.record?.media?.find(m=>m.role==='source')?.path;
    const heroHtml=`<a class="ap-model-hero${sourceImg?' has-ref-photo':''}" href="${href(lead)}">
      <div class="ap-model-hero-frame">
        <div class="ap-model-hero-stage"><img src="${esc(lead.cover)}" alt="${esc(lead.title)}" loading="lazy"><span class="ap-format">三维复刻</span></div>
        ${sourceImg?`<div class="ap-model-hero-ref"><img src="${esc(sourceImg)}" alt="${esc(lead.title)} · 参考原照" loading="lazy"><span class="ap-format">参考原图</span></div>`:''}
      </div>
      <div class="ap-card-caption"><span>${esc(lead.title)}</span><small>${parts.length} 件部件</small></div>
    </a>`;
    showcases.push(`<section class="ap-model-showcase">
      <header class="ap-model-showcase-head"><h2>${esc(lead.title)}</h2><a class="ap-model-showcase-link" href="${href(lead)}">检视整套与原照对照 →</a></header>
      <div class="ap-model-showcase-body">${heroHtml}<div class="ap-model-parts-grid">${parts.map(card).join('')}</div></div>
    </section>`);
  }

  const basics=rows.filter(r=>!used.has(r.id)&&(r.record?.collection_id==='ww_game_basics'||r.id==='WW-GEN-001'));
  for(const b of basics)used.add(b.id);
  const others=rows.filter(r=>!used.has(r.id));

  const basicsHtml=basics.length?`<section class="ap-model-basics">
    <header class="ap-model-showcase-head"><h2>游戏基础模型</h2><span class="ap-model-basics-sub">通用基底服饰、鞋履与动画骨干（${basics.length} 件）</span></header>
    <div class="ap-catalog-grid ap-model-basics-grid">${basics.map(card).join('')}</div>
  </section>`:'';
  const othersHtml=others.length?`<section class="ap-model-family"><h2>其他模型</h2><div class="ap-catalog-grid">${others.map(card).join('')}</div></section>`:'';

  return `<div class="ap-models-directory">${showcases.join('')}${basicsHtml}${othersHtml}</div>`;
}
