const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modelAsset=model=>({model,cover:'/assets/models/'+model+'.webp',modelAvailable:true});
const references=(recipe,ids)=>recipe.references.filter(ref=>!ids||ids.includes(ref.id)).map(ref=>({path:ref.image,role:'source',label:ref.label}));

export function createLhasaItems(recipe){
  const items=['bola','shirt','skirt','sash'].map((part,index)=>{
    const id='lhasa-'+part,model=index?'lhasa_'+part:recipe.outfits[0].model;
    const title=['拉萨服（博拉）','藏式衬衣与外翻领','博拉无袖长裙','博拉腰带'][index];
    const asset=modelAsset(model);
    return {id,title,kind:'models',cover:asset.cover,asset,record:{id,title,category:'服饰',record_type:index?'component':'ensemble',parent_id:index?'lhasa-bola':null,collection_id:'lhasa_bola',media:index?[]:references(recipe),source:{author:'用户提供的参考图片 P1–P6'}}};
  });
  // 整套配方并入博拉模型页：图纸、全部参考照片、配方 JSON 与穿着顺序都挂在这里，不再单独成页。
  const bola=items.find(item=>item.id==='lhasa-bola');
  bola.asset.drawing='/assets/models/'+bola.asset.model+'-drawing.webp';
  bola.entry={recipe:'/assets/models/lhasa-recipe.json',parameters:recipe.parameters};
  // 五套搭配作为预设：每套有自己的模型、参考照片与独立配方 JSON。
  bola.presets=recipe.outfits.map(outfit=>{
    const asset=modelAsset(outfit.model);
    asset.drawing='/assets/models/'+outfit.model+'-drawing.webp';
    const id='recipe-lhasa-'+outfit.id;
    return {id,title:outfit.title,cover:asset.cover,asset,lhasaOutfit:outfit,
      entry:{recipe:'/assets/models/lhasa-recipe-'+outfit.id+'.json',parameters:recipe.parameters},
      record:{id,title:outfit.title,category:'穿搭配方',media:references(recipe,outfit.references),source:{author:'用户提供的参考图 '+outfit.references.map(ref=>ref.toUpperCase()).join('、')}}};
  });
  return items;
}

export function lhasaDetails(item,recipe,items,card){
  if(item.id!=='lhasa-bola'&&!item.lhasaOutfit)return null;
  const list=values=>'<ul>'+values.map(value=>'<li>'+escape(value)+'</li>').join('')+'</ul>';
  const steps='<h2>穿着顺序</h2><ol>'+recipe.steps.map(step=>'<li>'+escape(step)+'</li>').join('')+'</ol>';
  if(item.id==='lhasa-bola'){
    const parts=items.filter(row=>row.kind==='models'&&row.record?.parent_id===item.id);
    return '<section class="ap-detail-section"><h2>套装部件</h2><div class="ap-card-grid">'+parts.map(card).join('')+'</div>'+steps+'</section>';
  }
  const outfit=item.lhasaOutfit;
  return '<section class="ap-detail-section"><h2>搭配组成</h2>'+list(outfit.parts)+'<h2>搭配要点</h2>'+list(outfit.notes)+steps+'<p><a href="#/asset/lhasa-bola">查看博拉套装 →</a></p></section>';
}
