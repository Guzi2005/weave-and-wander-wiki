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
  const parents=new Set(rows.map(i=>i.record?.parent_id).filter(Boolean));
  const groups=new Map();
  for(const item of rows){
    const family=item.record?.parent_id||(parents.has(item.id)?item.id:null);
    const heading=family?rows.find(r=>r.id===family)?.title:null;
    const key=family||item.record?.collection_id||'other';
    if(!groups.has(key))groups.set(key,{title:heading||(key==='ww_game_basics'?'游戏基础模型':'其他模型'),items:[]});
    groups.get(key).items.push(item);
  }
  return Array.from(groups.values(),group=>'<section class="ap-model-family"><h2>'+esc(group.title)+'</h2><div class="ap-catalog-grid">'+group.items.map(card).join('')+'</div></section>').join('');
}
