import {primaryCode,routeCode} from './archive-identity.js';
import {authority} from './authority.js';

const hues={GBT3304:167,GBT2260:192,M49:214,WD:265,ISO6393:322,GLOT:288,AAT:32,OCM:46,DPLACE:9,
  ISBN10:48,ISBN13:48,DNS:195,LOCAL:145,ORG:186,EXH:350,IMG:331,BIB:49,PAT:130,OBJ:22,POST:355,CAL:255,NODE:180};
export function codeColor(code,standard){
  const kind=standard||code.split('-').find(s=>/^(GBT\d+|M49|WD|ISO6393|GLOT|AAT|OCM|DPLACE|ISBN1[03]|DNS)$/.test(s))||code.split('-')[1];
  let seed=0;
  for(const c of code)seed=(seed*31+c.charCodeAt(0))>>>0;
  const hue=(hues[kind]??152)+seed%17-8;
  return 'background-color:hsl('+hue+' '+(39+seed%15)+'% '+(88+seed%6)+'%);color:hsl('+hue+' 59% 21%)';
}
export function badgeHTML(code){
  if(!/^WW-[A-Z0-9]+(-[A-Z0-9]+)*$/.test(code))return '';
  return '<bdi class="archive-badge" style="'+codeColor(code)+'">'+code+'</bdi>';
}
export function decorateArchive(view,href){
  const row=authority(href.split('?')[0]);
  const terms=[...view.querySelectorAll('dt')].filter(dt=>dt.textContent.trim()==='档案编号');
  if(!terms.length){
    const code=primaryCode(routeCode(href));
    const heading=view.querySelector('h1,.ap-detail-heading');
    if(!heading||!code||row)return;
    let facts=view.querySelector('.stamp-detail dl,.rm-world-facts,.research-info,dl.ich-facts');
    if(!facts){
      facts=document.createElement('dl');
      facts.className='ich-facts archive-only';
      (heading.closest('.region-cover,.ap-detail-heading')||heading).after(facts);
    }
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent='档案编号';dd.textContent=code;facts.append(dt,dd);terms.push(dt);
  }
  for(const term of terms){
    const dd=term.nextElementSibling;
    if(!dd||dd.querySelector('.archive-badge'))continue;
    const raw=dd.textContent.trim(),code=primaryCode(raw),html=badgeHTML(code);
    if(!html)continue;
    const link=document.createElement('a');
    link.href='#/id/'+code;
    link.className='archive-permalink';
    link.innerHTML=html;
    if(raw!==code)link.title='原编号 '+raw;
    dd.replaceChildren(link);
  }
  if(row)for(const a of view.querySelectorAll('[data-authority] dd a:not(.archive-permalink)')){
    const ref=row.refs.find(r=>r.url===a.getAttribute('href')&&(a.textContent===r.value||a.textContent===r.label+' '+r.value));
    if(!ref)continue;
    const standard=({GB:'GBT3304',GBalpha:'GBT3304',Wikidata:'WD',ISO:'ISO6393',Glottolog:'GLOT'})[ref.system]||ref.system;
    a.classList.add('archive-badge');
    a.style.cssText=codeColor(ref.value,standard);
  }
}
