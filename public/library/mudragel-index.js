import {plates} from './mudragel-plates.js';
import {issues,sourceIndex,restart,dollBookId,series} from './knk.js';
import {dollsHref} from './image-navigation.js';
import {esc} from './region-entry-cards.js';

export {dollBookId};
const indexHref=dollsHref+'&amp;catalog=mudragel';
const seriesHref=dollsHref+'&amp;catalog=knk';
export const plateLink='<a href="'+indexHref+'">《俄罗斯服饰图解大百科》人偶图索引 · '+plates.length+' 条</a>';
const styles='<link rel="stylesheet" href="/library/mudragel-index.css">';
function external(url,label){
  return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';
}
function sources(item,withPhoto=false){
  return [withPhoto&&external(item.url,'分期资料'),item.print&&external(item.print,item.issue==='50'?'原刊预告图':'原刊图'),
    withPhoto&&external(item.photo,'人偶照片'),
    item.reprint&&external(restart,'再刊 '+item.reprint+' 期')].filter(Boolean).join('　');
}
function edition({issue,reason},linked){
  const item=issues.get(issue);
  const title=item.label+' · '+item.name;
  return '<div class="knk-pair">'+(linked?'<a href="#/asset/'+item.id+'"><img loading="lazy" src="'+item.path+'" alt="">'+esc(title)+'</a>':'')+
    '<p>'+esc(reason)+'</p>'+(linked?'<small>'+sources(item,true)+'</small>':'')+'</div>';
}
function card({page,position,name,credit,url,issue,matches,pending}){
  const candidate=pending?'<small>待核 · '+issues.get(issue).label+'　'+sources(issues.get(issue),true)+'</small><p>'+esc(pending)+'</p>':'';
  return '<li>'+external(url,'印页 '+page+' · '+position)+'<h3>'+esc(name)+'</h3>'+
    (credit?'<span>'+esc(credit)+'</span>':'')+matches.map(m=>edition(m,true)).join('')+candidate+'</li>';
}
const byId=new Map([...issues.values()].map(item=>[item.id,item]));
export function issueReferences(record){
  const item=byId.get(record?.id);
  if(!item)return '';
  const refs=plates.flatMap(p=>p.matches.filter(m=>m.issue===item.issue).map(m=>
    '<li>'+external(p.url,'印页 '+p.page+' · '+p.position)+'　'+esc(p.name)+edition(m,false)+'</li>'));
  return styles+'<section class="ap-detail-section knk-detail" data-ai-section="'+item.id+':issue">'+
    '<h2>原刊与图版</h2><p><a href="#/asset/'+item.bookId+'" lang="ru">'+series+' · '+item.label+'</a> · '+item.year+'</p>'+
    '<p>'+sources(item)+'</p>'+(refs.length?'<h3>'+plateLink+'</h3><ul>'+refs.join('')+'</ul>':'')+'</section>';
}
export function plateIndex(crumb){
  return {
    html:styles+'<section class="mud-index">'+crumb+
      '<h1>俄罗斯服饰人偶图索引</h1><a href="#/asset/'+dollBookId+'">Лидия Мудрагель《俄罗斯服饰图解大百科》 · 2020</a>'+
      '<section data-ai-section="'+dollBookId+':plates"><h2>按印页查图</h2>'+
      '<p>页码通往原书图版，缩略图通往同款人偶。对照依据为书中图注、原刊图与收藏者照片。同款只指同一发行款式。'+
      '　<a href="'+seriesHref+'">查看全系列 '+issues.size+' 款</a>　'+external(sourceIndex,'分期目录')+'</p>'+
      '<p>正刊 1–100 期，特刊 1–6 期。'+external('https://www.toybytoy.com/doll/Dolls-in-national-costumes-special-issue-No-7','特刊 7 预告')+' 未核实发行。再刊期号列在同款下。</p>'+
      '<div><input type="search" aria-label="搜索图注" placeholder="地区、服饰、姓名或页码">'+
      '<select aria-label="核对状态"><option value="all">全部图注</option><option value="matched">已核同款</option>'+
      '<option value="pending">待核</option><option value="initial">原有 37 条线索</option></select>'+
      '<output aria-live="polite">'+plates.length+' 条</output></div><ul>'+plates.map(card).join('')+'</ul></section></section>',
    mount(root,signal){
      const panel=root.querySelector('.mud-index');
      const search=panel.querySelector('input'),state=panel.querySelector('select');
      const rows=[...panel.querySelectorAll('li')];
      function filter(){
        const query=search.value.trim().toLowerCase();
        let count=0;
        rows.forEach((row,i)=>{
          const match=/^\d+$/.test(query)?String(plates[i].page)===query:row.textContent.toLowerCase().includes(query);
          const p=plates[i];
          row.hidden=!match||!({all:true,matched:p.matches.length,pending:p.pending,initial:p.issue})[state.value];
          if(!row.hidden)count++;
        });
        panel.querySelector('output').textContent=count+' 条';
      }
      panel.addEventListener('input',filter,{signal});
    }
  };
}
