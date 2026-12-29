import {plates} from './mudragel-plates.js';
import {dollsHref} from './image-navigation.js';
import {esc} from './region-entry-cards.js';

export const dollBookId='WW-BIB-RK-MUD-2020';
export const plateLink='<a href="'+dollsHref+'&amp;catalog=mudragel">《俄罗斯服饰图解大百科》人偶图索引 · '+plates.length+' 条</a>';
const issues='https://www.toybytoy.com/doll/dolls_in_national_costumes';
const restart='https://www.toybytoy.com/doll/Dolls-in-folk-costumes-restart';
function external(url,label){
  return '<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>';
}
function card({page,position,name,credit,url,issue,reprint}){
  const candidate=issue?'<small>候选 · '+external(issues,'原刊 '+issue+' 期')+
    (reprint?' / '+external(restart,'再版 '+reprint+' 期'):'')+'</small>':'';
  return '<li>'+external(url,'印页 '+page+' · '+esc(position))+'<h3>'+esc(name)+'</h3>'+
    (credit?'<span>'+esc(credit)+'</span>':'')+candidate+'</li>';
}
export function plateIndex(crumb){
  return {
    html:'<link rel="stylesheet" href="/library/mudragel-index.css"><section class="mud-index">'+crumb+
      '<h1>俄罗斯服饰人偶图索引</h1><a href="#/asset/'+dollBookId+'">Лидия Мудрагель《俄罗斯服饰图解大百科》 · 2020</a>'+
      '<section data-ai-section="'+dollBookId+':plates"><h2>按印页查图</h2>'+
      '<p>点页码查看原站图版。合照按图注分组，同一件的不同页分别列出。署名与收藏据原书。候选期号按地区和服饰与 '+
      external(issues,'《Куклы в народных костюмах》目录')+' 比对，尚未确认同款。</p>'+
      '<div><input type="search" aria-label="搜索图注" placeholder="地区、服饰、姓名或页码"><label><input type="checkbox"> 只看有候选期号的图注</label>'+
      '<output aria-live="polite">'+plates.length+' 条</output></div><ul>'+plates.map(card).join('')+'</ul></section></section>',
    mount(root,signal){
      const panel=root.querySelector('.mud-index');
      const [search,only]=panel.querySelectorAll('input');
      const rows=[...panel.querySelectorAll('li')];
      function filter(){
        const query=search.value.trim().toLowerCase();
        let count=0;
        rows.forEach((row,i)=>{
          const match=/^\d+$/.test(query)?String(plates[i].page)===query:row.textContent.toLowerCase().includes(query);
          row.hidden=!match||(only.checked&&!plates[i].issue);
          if(!row.hidden)count++;
        });
        panel.querySelector('output').textContent=count+' 条';
      }
      panel.addEventListener('input',filter,{signal});
    }
  };
}
