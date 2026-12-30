import {plates} from './mudragel-plates.js';
import {issues,restart,dollBookId,series} from './knk.js';
import {dollsHref} from './image-navigation.js';
import {esc} from './region-entry-cards.js';

export {dollBookId};
const indexHref=dollsHref+'&amp;catalog=mudragel';
const seriesHref=dollsHref+'&amp;catalog=knk';
export const plateLink='<a href="'+indexHref+'">《俄罗斯服饰图解大百科》人偶专题</a>';
const styles='<link rel="stylesheet" href="/library/mudragel-index.css">';
function external(url,label){
  return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';
}
function sources(item){
  return [item.print&&external(item.print,item.coverKind==='预告所示封面'?'原刊预告图':'原刊图'),
    item.reprint&&external(restart,'再刊 '+item.reprint+' 期')].filter(Boolean).join('　');
}
const byId=new Map([...issues.values()].map(item=>[item.id,item]));
export function issueReferences(record){
  const item=byId.get(record?.id);
  if(!item)return '';
  const refs=plates.flatMap(p=>p.matches.filter(m=>m.issue===item.issue).map(m=>
    '<li>'+external(p.url,'印页 '+p.page+' · '+p.position)+'　'+esc(p.name)+'<div class="knk-pair"><p>'+esc(m.reason)+'</p></div></li>'));
  return styles+'<section class="ap-detail-section knk-detail" data-ai-section="'+item.id+':issue">'+
    '<h2>原刊与图版</h2><p><a href="#/asset/'+item.bookId+'" lang="ru">'+series+' · '+item.label+'</a> · '+item.year+'</p>'+
    '<p>'+sources(item)+'</p>'+(refs.length?'<h3>'+plateLink+'</h3><ul>'+refs.join('')+'</ul>':'')+'</section>';
}
const figures=new Map();
const spreads=new Map();
for(const plate of plates){
  for(const {issue,reason} of plate.matches){
    if(!figures.has(issue))figures.set(issue,{...issues.get(issue),refs:[]});
    figures.get(issue).refs.push({plate,reason});
    if(!spreads.has(plate.page))spreads.set(plate.page,[]);
    spreads.get(plate.page).push(figures.get(issue));
  }
}
const pageGroups=[...spreads].filter(([,items])=>items.length>1);
const pending=plates.filter(p=>p.pending);
const folio=p=>`第 ${p.page} 页 · ${esc(p.position)}`;
const portrait=item=>`<a href="#/asset/${item.id}"><img loading="lazy" decoding="async" src="${item.path}" alt=""><span>${esc(item.name)}</span></a>`;
function spread(index){
  const [page,items]=pageGroups[index];
  return `<div class="mud-group">${items.map(portrait).join('')}</div>
    <span>第 ${page} 页 · 同页人偶实拍</span>`;
}
function figureCard(item){
  const pages=[...new Set(item.refs.map(ref=>ref.plate.page))];
  return `<li data-figure="${item.issue}">
    ${portrait(item)}
    <a class="mud-issue" href="#/asset/${item.bookId}">${item.label} · ${item.year}</a>
    <details><summary>第 ${pages.join('、')} 页</summary>
      ${item.refs.map(({plate,reason})=>`<div><strong>${folio(plate)}</strong>
        <p>${esc(plate.name)}</p><p>${esc(reason)}</p>
        ${plate.credit?`<small>${esc(plate.credit)}</small>`:''}</div>`).join('')}
    </details></li>`;
}
function captionRow(plate){
  return `<li><span>${folio(plate)}</span>
    <div>${esc(plate.name)}${plate.credit?`<small>${esc(plate.credit)}</small>`:''}
    ${plate.pending?`<p>待核 · ${issues.get(plate.issue).label}　${esc(plate.pending)}</p>`:''}</div>
    <div>${plate.matches.map(({issue})=>{
      const item=issues.get(issue);
      return `<a href="#/asset/${item.id}">${esc(item.name)}</a>`;
    }).join('、')}</div></li>`;
}
export function plateIndex(crumb){
  const start=Math.max(0,pageGroups.findIndex(([page])=>page===172));
  const dolls=[...figures.values()];
  return {
    html:styles+`<section class="ap-image-library mud-index">${crumb}
      <header class="mud-intro">
        <a class="mud-book" href="#/asset/${dollBookId}"><img src="/library/book-covers/rk-mud-2020.webp" alt="俄罗斯服饰图解大百科"></a>
        <div class="mud-lead"><span lang="ru">Русский костюм</span>
          <h1>俄罗斯服饰人偶</h1>
          <a href="#/asset/${dollBookId}">《俄罗斯服饰图解大百科》</a>
          <p><span lang="ru">Лидия Мудрагель</span> · 2020</p>
          <nav aria-label="专题关联"><a href="${seriesHref}">全系列 ${issues.size} 款</a><a href="#/research/books?magazine=KNK">原刊目录</a></nav>
        </div>
        <div class="mud-feature">
          <div aria-live="polite">${spread(start)}</div>
          <button type="button" data-step="-1" aria-label="上一组同页人偶">‹</button>
          <button type="button" data-step="1" aria-label="下一组同页人偶">›</button>
        </div>
      </header>
      <section data-ai-section="${dollBookId}:plates">
        <h2>图版与实拍对照</h2>
        <div class="mud-controls">
          <div role="group" aria-label="浏览方式">
            <button type="button" data-mode="dolls" aria-pressed="true">同款人偶 <small>${dolls.length}</small></button>
            <button type="button" data-mode="plates" aria-pressed="false">人偶图注 <small>${plates.length}</small></button>
            <button type="button" data-mode="pending" aria-pressed="false">待核 <small>${pending.length}</small></button>
          </div>
          <input type="search" placeholder="搜地区、服饰、署名或页码" aria-label="搜索人偶与图注">
        </div>
        <div class="mud-info"><span>点击人偶查看条目，展开页码查看对照依据。</span><label hidden><input type="checkbox"> 仅看最初核对的 ${plates.filter(p=>p.issue).length} 条</label><output aria-live="polite"></output></div>
        <ul class="mud-gallery">${dolls.map(figureCard).join('')}</ul>
        <ul class="mud-rows" hidden>${plates.map(captionRow).join('')}</ul>
        <p class="mud-empty" hidden>没有符合条件的记录。<button type="button">清空搜索</button></p>
      </section></section>`,
    mount(root,signal){
      const panel=root.querySelector('.mud-index');
      const search=panel.querySelector('input[type=search]');
      const gallery=panel.querySelector('.mud-gallery'),rows=panel.querySelector('.mud-rows');
      const initial=panel.querySelector('.mud-info label');
      const checkbox=initial.querySelector('input');
      const buttons=panel.querySelectorAll('[data-mode]');
      let mode='dolls',index=start;
      const text=p=>[p.name,p.position,p.credit,p.pending,...p.matches.flatMap(m=>[m.reason,issues.get(m.issue).name])].join(' ');
      const entries=plates.map(p=>({pages:[p.page],text:text(p).toLowerCase(),pending:p.pending}));
      const cards=dolls.map(d=>({pages:d.refs.map(r=>r.plate.page),text:[d.name,d.label,...d.refs.map(r=>text(r.plate))].join(' ').toLowerCase()}));
      function filter(){
        const query=search.value.trim().toLowerCase();
        const page=query.match(/^(?:第\s*)?(\d+)\s*页?$/);
        const showDolls=mode==='dolls';
        gallery.hidden=!showDolls;
        rows.hidden=showDolls;
        const list=showDolls?gallery:rows;
        let count=0;
        (showDolls?cards:entries).forEach((entry,i)=>{
          const match=page?entry.pages.includes(Number(page[1])):entry.text.includes(query);
          const visible=match&&!(mode==='plates'&&checkbox.checked&&!plates[i].issue)&&(mode!=='pending'||entry.pending);
          list.children[i].hidden=!visible;
          if(visible)count++;
        });
        panel.querySelector('output').textContent=query?count+(showDolls?' 款':' 条'):'';
        panel.querySelector('.mud-empty').hidden=!!count;
      }
      checkbox.addEventListener('change',filter,{signal});
      search.addEventListener('input',filter,{signal});
      panel.querySelector('.mud-empty button').addEventListener('click',()=>{
        search.value='';checkbox.checked=false;filter();search.focus();
      },{signal});
      for(const button of buttons)button.addEventListener('click',()=>{
        mode=button.dataset.mode;
        initial.hidden=mode!=='plates';
        for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
        panel.querySelector('.mud-info span').textContent={
          dolls:'点击人偶查看条目，展开页码查看对照依据。',
          plates:'按原书印页排列，已核对的款式可进入人偶条目。',
          pending:'以下图注尚未确认同款。'
        }[mode];
        filter();
      },{signal});
      for(const button of panel.querySelectorAll('[data-step]'))button.addEventListener('click',()=>{
        index=(index+Number(button.dataset.step)+pageGroups.length)%pageGroups.length;
        panel.querySelector('.mud-feature [aria-live]').innerHTML=spread(index);
      },{signal});
    }
  };
}
