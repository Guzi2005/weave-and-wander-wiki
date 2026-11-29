const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const recipeHref=id=>'#/asset/recipe-lhasa-'+id;
const modelAsset=model=>({model,cover:'/assets/models/'+model+'.webp',modelAvailable:true});
const references=(recipe,ids)=>recipe.references.filter(ref=>!ids||ids.includes(ref.id)).map(ref=>({path:ref.image,role:'source',label:ref.label}));

export function createLhasaItems(recipe){
  const items=['bola','shirt','skirt','sash'].map((part,index)=>{
    const id='lhasa-'+part,model=index?'lhasa_'+part:recipe.outfits[0].model;
    const title=['拉萨服（博拉）','藏式衬衣与外翻领','博拉无袖长裙','博拉腰带'][index];
    const asset=modelAsset(model);
    return {id,title,kind:'models',cover:asset.cover,asset,record:{id,title,category:'服饰',record_type:index?'component':'ensemble',parent_id:index?'lhasa-bola':null,collection_id:'lhasa_bola',media:index?[]:references(recipe),source:{author:'用户提供的参考图片 P1–P6'}}};
  });
  const asset=modelAsset(recipe.outfits[0].model);
  items.push({id:'recipe-lhasa-bola',kind:'recipes',title:recipe.title,cover:asset.cover,asset,entry:{recipe:'/assets/models/lhasa-recipe.json',parameters:recipe.parameters},record:{id:'recipe-lhasa-bola',category:'穿搭配方',media:references(recipe)}});
  for(const outfit of recipe.outfits){
    const id='recipe-lhasa-'+outfit.id,asset=modelAsset(outfit.model);
    items.push({id,kind:'recipes',title:outfit.title,cover:asset.cover,asset,lhasaOutfit:outfit,
      entry:{recipe:'/assets/models/lhasa-recipe-'+outfit.id+'.json',parameters:recipe.parameters},
      record:{id,title:outfit.title,category:'穿搭配方',media:references(recipe,outfit.references),source:{author:'用户提供的参考图 '+outfit.references.map(id=>id.toUpperCase()).join('、')}}});
  }
  return items;
}

export function lhasaDetails(item,recipe,items,card){
  if(item.id!=='lhasa-bola'&&item.id!=='recipe-lhasa-bola'&&!item.lhasaOutfit)return null;
  const list=values=>'<ul>'+values.map(value=>'<li>'+escape(value)+'</li>').join('')+'</ul>';
  const steps='<h2>穿着顺序</h2><ol>'+recipe.steps.map(step=>'<li>'+escape(step)+'</li>').join('')+'</ol>';
  const choices=items.filter(row=>row.lhasaOutfit&&row.id!==item.id);
  if(item.id==='lhasa-bola'){
    const parts=items.filter(row=>row.kind==='models'&&row.record?.parent_id===item.id);
    return '<section class="ap-detail-section"><h2>套装部件</h2><div class="ap-card-grid">'+parts.map(card).join('')+'</div><h2>参考图搭配配方</h2><div class="ap-card-grid">'+choices.map(card).join('')+'</div></section>';
  }
  if(item.lhasaOutfit){
    const outfit=item.lhasaOutfit;
    return '<section class="ap-detail-section"><h2>搭配组成</h2>'+list(outfit.parts)+'<h2>搭配要点</h2>'+list(outfit.notes)+steps+'<p><a href="#/asset/lhasa-bola">查看博拉套装 →</a> · <a href="'+recipeHref('bola')+'">全部博拉搭配 →</a></p><h2>其他搭配</h2><div class="ap-card-grid">'+choices.map(card).join('')+'</div></section>';
  }
  return '<section class="ap-detail-section">'+steps+'<h2>五套参考搭配</h2><div class="ap-card-grid">'+choices.map(card).join('')+'</div><a href="#/asset/lhasa-bola">查看博拉套装 →</a></section>';
}
