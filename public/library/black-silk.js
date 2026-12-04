const escape = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const categories = ['自然纹','植物纹','动物纹','建筑纹','器物纹','几何纹','文字纹'];
const directoryHref = '#/research/websites/entries/black-silk';
const familyHref = row => '#/asset/images-'+encodeURIComponent(row.id);
const variantHref = (row,index) => familyHref(row)+'?no='+encodeURIComponent(row.blackSilk.variants[index][0])+'&slot='+(index+1);
const categoryHref = tag => directoryHref+'?tag='+encodeURIComponent(tag);

function familyLinks(rows) {
  return rows.map(row=>`<a href="${familyHref(row)}" lang="ja">${escape(row.blackSilk.title)} <small>${row.blackSilk.variants.length}</small></a>`).join('');
}
export function blackSilkDirectory() {
  const tag=new URLSearchParams(location.hash.split('?')[1]).get('tag');
  const options=categories.map(t=>`<option${t===tag?' selected':''}>${t}</option>`).join('');
  return `<div class="kamon-directory"><form role="search"><label>分类 <select><option value="">全部</option>${options}</select></label>
    <label>检索 <input type="search" placeholder="编号、纹名或读音" autocomplete="off"></label></form>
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
      list.innerHTML=categories.filter(tag=>!select.value||tag===select.value).map(tag=>
        `<section><h3>${tag}</h3><div class="kamon-family-links">${familyLinks(rows.filter(row=>row.blackSilk.tags.includes(tag)))}</div></section>`).join('');
      return;
    }
    const found=[];
    for(const row of rows){
      if(contains(row.blackSilk.title)||contains(row.title))found.push(familyLinks([row]));
      row.blackSilk.variants.forEach(([number,name],i)=>{
        if(contains(number)||contains(name))found.push(`<a href="${variantHref(row,i)}"><small>${escape(number)}</small> <span lang="ja">${escape(name)}</span></a>`);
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
  return `<svg viewBox="${index%group.cols} ${Math.floor(index/group.cols)} 1 1" aria-hidden="true"><image href="${escape(group.sheet)}" width="${group.cols}" height="${group.rows}"/></svg>`;
}
export function blackSilkPlate(row,params) {
  const group=row.blackSilk;
  const selected=Number(params.get('slot'))-1;
  const entry=group.variants[selected];
  if(entry && entry[0]===params.get('no')){
    const [number,name,image]=entry;
    return `<figure class="kamon-single">${plate(group,selected)}<figcaption><small>${escape(number)}</small> <span lang="ja">${escape(name)}</span></figcaption></figure>
      <p class="kamon-actions"><a href="${familyHref(row)}">返回整组图版</a> <a href="${escape(image||'https://www.black-silk.com/kamon/'+number+'.jpg')}" target="_blank" rel="noopener noreferrer">原站图像 ↗</a></p>`;
  }
  return `<ul class="kamon-plates" aria-label="${escape(group.title)}">${group.variants.map(([number,name],i)=>
    `<li><a href="${variantHref(row,i)}">${plate(group,i)}<small>${escape(number)}</small><span lang="ja">${escape(name)}</span></a></li>`).join('')}</ul>`;
}
