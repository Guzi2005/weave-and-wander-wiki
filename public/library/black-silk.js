const escape = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const kamonCategories = ['自然纹','植物纹','动物纹','建筑纹','器物纹','几何纹','文字纹'];
export const kamonDirectoryHref = '#/asset/jp-kamon';
const familyHref = row => '#/asset/images-'+encodeURIComponent(row.id);
export const variantHref = (row,index) => familyHref(row)+'?no='+encodeURIComponent(row.blackSilk.variants[index][0])+'&slot='+(index+1);
const categoryHref = tag => kamonDirectoryHref+'?tag='+encodeURIComponent(tag);

export const kamonImageHref = path => path?.startsWith('/assets/research/black-silk/plates/') ? path+'?v=ink1' : path;

function familyLinks(rows) {
  return rows.map(row=>{
    const cover=row.id==='WW-PAT-JP-SAKURA-00'?'/assets/patterns/sakura/14.png':row.media?.[0]?.path;
    return `<a class="kamon-family" href="${familyHref(row)}"><img src="${escape(kamonImageHref(cover))}" alt="" loading="lazy"><span lang="ja">${escape(row.title)}</span></a>`;
  }).join('');
}
export function blackSilkDirectory() {
  const tag=new URLSearchParams(location.hash.split('?')[1]).get('tag');
  const options=kamonCategories.map(t=>`<option${t===tag?' selected':''}>${t}</option>`).join('');
  return `<div class="kamon-directory"><form role="search"><label>分类 <select><option value="">全部</option>${options}</select></label>
    <label>检索 <input type="search" placeholder="纹名或读音" autocomplete="off"></label></form>
    <div data-kamon-results></div></div>`;
}
export function mountBlackSilkDirectory(root,records) {
  const directory=root.querySelector('.kamon-directory');
  const list=directory.querySelector('[data-kamon-results]'),input=directory.querySelector('input'),select=directory.querySelector('select');
  const families=records.filter(row=>row.blackSilk);
  function render(){
    const term=input.value.trim().normalize('NFKC').toLowerCase();
    const contains=text=>text.normalize('NFKC').toLowerCase().includes(term);
    const rows=families.filter(row=>!select.value || row.blackSilk.tags.includes(select.value));
    if(!term){
      list.innerHTML=kamonCategories.filter(tag=>!select.value||tag===select.value).map(tag=>
        `<section><h3>${tag}</h3><div class="kamon-family-links">${familyLinks(rows.filter(row=>row.blackSilk.tags.includes(tag)))}</div></section>`).join('');
      return;
    }
    const found=[];
    for(const row of rows){
      if(contains(row.blackSilk.title)||contains(row.title))found.push(familyLinks([row]));
      row.blackSilk.variants.forEach(([number,name],i)=>{
        if(contains(number)||contains(name))found.push(`<a href="${variantHref(row,i)}"><span lang="ja">${escape(name)}</span></a>`);
      });
    }
    list.innerHTML=found.length?`<div class="kamon-family-links">${found.join('')}</div>`:'<p role="status">未找到相符的家纹。</p>';
  }
  directory.querySelector('form').onsubmit=e=>e.preventDefault();
  input.oninput=select.onchange=render;render();
}

export function kamonTags(tags) {
  return '<a class="ap-bookmark-tag" data-primary-tag href="#/region/world-392">日本</a>'+tags.map(tag=>
    `<a class="ap-bookmark-tag" data-primary-tag href="${categoryHref(tag)}">${escape(tag)}</a>`).join('');
}
function plate(group,index) {
  return `<svg viewBox="${index%group.cols} ${Math.floor(index/group.cols)} 1 1" aria-hidden="true"><image href="${escape(kamonImageHref(group.sheet))}" width="${group.cols}" height="${group.rows}"/></svg>`;
}
export function selectedKamonVariant(group,params) {
  const index=Number(params.get('slot'))-1;
  return group?.variants[index]?.[0]===params.get('no') ? group.variants[index] : null;
}

export function blackSilkPlate(row,params,aliases=[]) {
  const group=row.blackSilk;
  const selected=Number(params.get('slot'))-1;
  if(selectedKamonVariant(group,params)){
    return `<figure class="kamon-single">${plate(group,selected)}</figure>`;
  }
  // Merge the older illustrated index by an attested catalogue match and keep
  // separately sourced variants accessible when no match has been recorded.
  const matched=new Set();
  const cells=group.variants.map(([number,name],i)=>{
    const alias=aliases.find(other=>other.record.blackSilkNumber===number);
    if(alias)matched.add(alias.id);
    return `<li><a href="${variantHref(row,i)}">${plate(group,i)}<span lang="${alias?'zh':'ja'}">${escape(alias?.title||name)}</span></a></li>`;
  });
  for(const alias of aliases.filter(other=>!matched.has(other.id))){
    cells.push(`<li><a href="#/asset/${encodeURIComponent(alias.id)}"><img src="${escape(alias.cover)}" alt="" loading="lazy"><span>${escape(alias.title)}</span></a></li>`);
  }
  return `<ul class="kamon-plates" aria-label="${escape(group.title)}">${cells.join('')}</ul>`;
}
