// One inventory for all fitting rooms. Paper-only items are added by the editor.
export const wardrobe=[
 ['上衣','top','ukrainian','乌克兰长衬衫','/experience/flat-cut/long.webp'],
 ['上衣','top','seediq-shirt','赛德克族女子短上衣'],
 ['上衣','top','atayal-coat','泰雅族女子长衣'],
 ['上衣','top','estonian','刺绣短上衣 · Käised','kaised'],
 ['上衣','top','alussark','无袖内衫 · Alussärk'],
 ['下装','bottom','ua-tucked-skirt','横折抽褶裙'],
 ['下装','bottom','bark-skirt','树皮裙'],
 ['下装','bottom','pleated','百褶裙','meigu-skirt'],
 ['下装','bottom','estonian','织纹裙','estonian-skirt'],
 ['下装','bottom','kiutkuub','Kiutkuub'],
 ['围裙','plainApron','plain-apron','纯色围裙'],
 ['腰饰','kraika','woven-belt','织纹腰带'],
 ['腰饰','kraika','kraika','乌克兰腰带系法'],
 ['腰饰','barkBelt','bark-belt','树皮腰带'],
 ['头饰','hat','yi-adu-hat','圆盘八方帽'],
 ['头饰','hat','beret','贝雷帽'],
 ['头饰','hat','fez','菲兹帽'],
 ['头饰','hat','povoynik','波沃伊尼克'],
 ['头饰','hat','manchu-warm','红绒结顶暖帽'],
 ['头饰','hat','mongol-warm','蒙古四瓣暖帽'],
 ['头饰','hat','jobawi','조바위 暖帽'],
 ['鞋履','shoes','pastlad','系带皮鞋']
];
export function fillCloset(host,entries,pick){
  host.replaceChildren();
  for(const title of new Set(entries.map(row=>row[0]))){
    const h=document.createElement('h3');h.textContent=title;host.append(h);
    for(const row of entries){
      const [group,slot,key,name,image=key]=row;
      if(group!==title)continue;
      const b=document.createElement('button'),img=new Image();
      b.type='button';img.alt='';img.src=image.startsWith('/')?image:'/assets/node-styles/'+image+'.webp';
      b.dataset.garment=key;b.dataset.slot=slot;
      b.append(img,document.createTextNode(name));host.append(b);
      b.onclick=()=>pick(row);
    }
  }
}
export function openWardrobe(host,pick,entries=wardrobe){
  const panel=document.createElement('section');
  panel.className='wear-closet';
  panel.innerHTML='<header><strong>衣橱</strong><button type="button">返回</button></header><div class="fc-stock"></div>';
  const close=()=>panel.remove();
  panel.querySelector('button').onclick=close;
  panel.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};
  fillCloset(panel.lastElementChild,entries,([,slot,key,name])=>{close();pick(slot,key,name)});
  host.querySelector('.wear-closet')?.remove();
  host.append(panel);panel.querySelector('button').focus();
}
