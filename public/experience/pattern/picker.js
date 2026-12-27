import {catalog,placed,stampSvg} from './catalog.js';

export function setupPicker(root,insert){
  const dialog=document.createElement('dialog');
  dialog.className='mu-picker';
  dialog.ariaLabel='从纹样库贴入';
  const groups=['全部','纹样字母表','民间符号','图版 1953'];
  dialog.innerHTML=`<header><strong>纹样库</strong><button type="button" aria-label="关闭纹样库">×</button></header>
    <input type="search" aria-label="搜索纹样" placeholder="搜索名称、图版号">
    <nav>${groups.map(name=>'<button type="button">'+name+'</button>').join('')}</nav>
    <div class="mu-results"></div>`;
  root.append(dialog);
  const search=dialog.querySelector('input'),results=dialog.querySelector('.mu-results');
  const tabs=[...dialog.querySelectorAll('nav button')];
  let active=0;
  const normalize=s=>s.toLowerCase().replace(/\s/g,'').replace(/图版0/,'图版');
  function show(){
    tabs.forEach((b,i)=>b.ariaPressed=String(i===active));
    const q=normalize(search.value);
    const list=catalog.filter(row=>(!active||row.group===groups[active])&&normalize(row.name+row.key).includes(q));
    results.innerHTML=list.map(({key,name,paper})=>{
      const m=placed({w:100,h:100},key,92);
      return `<button type="button" data-stamp="${key}" title="贴入${name}">
        <div><svg aria-hidden="true" viewBox="0 0 100 100"><rect width="100" height="100" fill="${paper??'#f4f3ee'}"/>${stampSvg(m)}</svg></div>
        <span>${name}</span></button>`;
    }).join('')||'<p>没有匹配的纹样</p>';
    results.scrollTop=0;
  }
  tabs.forEach((b,i)=>b.onclick=()=>{active=i;show()});
  search.oninput=show;
  dialog.querySelector('header button').onclick=()=>dialog.close();
  results.onclick=e=>{
    const key=e.target.closest('[data-stamp]')?.dataset.stamp;
    if(key){dialog.close();insert(key)}
  };
  dialog.onclose=()=>results.replaceChildren();
  return ()=>{show();dialog.showModal();search.focus();search.select()};
}
