import {researchSections} from './navigation-sections.js';
import {yanchuan} from './ich/yanchuan.js';

function sample(rows,limit){
  const choices=[...rows];
  for(let i=choices.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [choices[i],choices[j]]=[choices[j],choices[i]];
  }
  return choices.slice(0,limit);
}

export function researchWall(el,{books,resources}){
  const local=r=>({...r,href:'#/research/item/'+encodeURIComponent(r.id)});
  const groups={
    books:books.map(r=>({...r,href:'#/asset/'+encodeURIComponent(r.id)})),
    institutions:resources.filter(r=>r.kind==='institutions').map(local),
    exhibitions:resources.filter(r=>r.kind==='exhibitions').map(local),
    websites:resources.filter(r=>r.kind==='websites').map(r=>r.external?{...r,href:r.url}:local(r)),
    techniques:[{...yanchuan,cover:'/experience/icons/cut-print.webp'},
      {title:'联合国教科文组织非物质文化遗产名录',href:'#/research/techniques/catalog/unesco',cover:'/assets/ich-photos/images/10331.webp'}]
  };
  const wall=el('div',{class:'research-wall','aria-label':'研究资料分区'});
  if(Math.random()<.5)wall.classList.add('wall-reverse');
  for(const {key,label,href} of researchSections.filter(row=>row.key!=='all')){
    const items=sample(groups[key].filter(r=>r.cover),key==='books'||key==='institutions'?3:2);
    const group=el('section',{class:'wall-group wall-'+key,'data-count':String(items.length),'aria-label':label});
    group.append(el('a',{class:'wall-label',href,text:label}));
    for(const item of items){
      const img=el('img',{src:item.cover,alt:key==='institutions'&&!item.buildingSticker?item.title:'',decoding:'async',class:item.coverFit==='contain'?'wall-image-contain':''});
      if(key!=='institutions')img.onerror=()=>img.remove();
      const external=/^https?:/.test(item.href);
      group.append(el('a',{class:key==='institutions'?'wall-item institution-mark'+(item.buildingSticker?' building-sticker':''):'wall-item',href:item.href,...(external?{target:'_blank',rel:'noopener noreferrer'}:{})},key==='institutions'&&!item.buildingSticker?[img]:[img,el('span',{text:item.title})]));
    }
    wall.append(group);
  }
  requestAnimationFrame(()=>{
    if(!wall.isConnected)return;
    function fit(){
      const top=wall.parentElement.getBoundingClientRect().top+window.scrollY;
      wall.parentElement.style.setProperty('--wall-top',top+'px');
    }
    fit();
    const observer=new ResizeObserver(fit);
    for(const bar of document.querySelectorAll('.site-header,#section-nav'))observer.observe(bar);
    window.addEventListener('hashchange',()=>observer.disconnect(),{once:true});
  });
  return wall;
}
