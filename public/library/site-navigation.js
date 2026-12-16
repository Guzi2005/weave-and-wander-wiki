import {lineIcon} from './line-icons.js';
import {researchSections,tabSections} from './navigation-sections.js?v=guide-fullscreen-1';

const navigation=document.querySelector('.site-nav');
const strip=document.getElementById('section-nav');
let opened=null;
function fitMenu(){
  if(!opened || opened.group.dataset.tab==='guide')return;
  const {list,group}=opened;
  const space=document.documentElement.clientWidth-group.getBoundingClientRect().left;
  list.style.setProperty('--menu-offset',Math.min(0,Math.floor(space-list.offsetWidth))+'px');
}
const menuResize=new ResizeObserver(fitMenu);
window.addEventListener('resize',fitMenu);
function sectionLink(section){
  const link=document.createElement('a');
  link.href=section.href;
  link.dataset.icon=section.icon;
  link.innerHTML=lineIcon(section.icon);
  link.append(document.createTextNode(section.label));
  return link;
}
function close(){
  if(!opened)return;
  menuResize.disconnect();
  opened.list.hidden=true;
  opened.tab.setAttribute('aria-expanded','false');
  opened.toggle.setAttribute('aria-expanded','false');
  opened=null;
}

for(const tab of navigation.querySelectorAll('[data-nav]')){
  const key=tab.dataset.nav,sections=tabSections[key];
  if(!sections)continue;
  const group=document.createElement('div');
  group.className='wiki-nav-group';
  group.dataset.tab=key;
  tab.replaceWith(group);
  const list=document.createElement('div');
  list.className='wiki-nav-list';
  list.id='submenu-'+key;
  list.hidden=true;
  sections.forEach((section,index)=>{
    const link=sectionLink(section);
    const face=document.createElement('span');
    face.className='wiki-flap-face';
    face.append(...link.childNodes);
    link.append(face);
    link.style.setProperty('--flap-delay',(key==='guide'?Math.floor(index/4):index)*32+'ms');
    if(key==='guide')link.style.setProperty('--portrait-flap-delay',Math.floor(index/2)*32+'ms');
    list.append(link);
  });
  tab.setAttribute('aria-controls',list.id);
  tab.setAttribute('aria-expanded','false');
  group.append(tab,list);
  function open(){
    if(opened?.group===group)return;
    close();list.hidden=false;
    tab.setAttribute('aria-expanded','true');
    toggle.setAttribute('aria-expanded','true');opened={tab,list,group,toggle};
    if(key!=='guide'){fitMenu();menuResize.observe(list);menuResize.observe(group);}
  }
  tab.addEventListener('pointerenter',event=>{
    if(event.pointerType==='mouse' && matchMedia('(any-hover:hover)').matches)open();
  });
  group.addEventListener('pointerleave',event=>{
    if(event.pointerType==='mouse' && opened?.group===group && !list.contains(document.activeElement))close();
  });
  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.className='wiki-touch-menu';
  toggle.setAttribute('aria-label',tab.textContent+'子菜单');
  toggle.setAttribute('aria-controls',list.id);
  toggle.setAttribute('aria-expanded','false');
  toggle.textContent='⌄';
  tab.after(toggle);
  toggle.onclick=()=>{if(list.hidden)open();else close();};
  tab.addEventListener('click',close);
  list.onclick=()=>close();
  group.onkeydown=event=>{
    if(event.key==='Escape'&&!list.hidden){
      event.preventDefault();close();tab.focus();return;
    }
    if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
    if(list.hidden&&!['ArrowDown','ArrowUp'].includes(event.key))return;
    event.preventDefault();
    if(list.hidden)open();
    const links=[...list.children],i=links.indexOf(document.activeElement);
    const end=event.key==='End'||(event.key==='ArrowUp'&&i===-1);
    const index=end?links.length-1:event.key==='Home'?0:(i+(event.key==='ArrowDown'?1:-1)+links.length)%links.length;
    links[index].focus();
  };
}
document.addEventListener('pointerdown',event=>{if(opened&&!opened.group.contains(event.target))close();});
document.addEventListener('focusin',event=>{if(opened&&!opened.group.contains(event.target))close();});
const header=navigation.closest('.site-header');
document.addEventListener('pointermove',event=>{
  if(strip.hidden||event.pointerType!=='mouse')return;
  const bottom=header.getBoundingClientRect().bottom;
  const near=event.clientY>=bottom-10 && event.clientY<=bottom+8;
  const inside=strip.contains(event.target);
  const reveal=!opened && (near||inside);
  if(reveal&&!strip.classList.contains('is-revealed'))strip.style.setProperty('--strip-height',(strip.scrollHeight+1)+'px');
  strip.classList.toggle('is-revealed',reveal);
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>strip.classList.remove('is-revealed'));
let articleContext;
function sync(){
  close();
  strip.classList.remove('is-revealed');
  const hash=location.hash||'#/',path=hash.split('?')[0];
  const sectionHref=articleContext?.hash===hash?articleContext.section:null;
  const selected=path==='#/relations'?path:sectionHref||hash;
  const research=sectionHref?.startsWith('#/research/')||path==='#/research'||path.startsWith('#/research/');
  const atlas=path==='#/relations'||sectionHref?.startsWith('#/assets')||path==='#/assets'||path==='#/atlas'||path.startsWith('#/atlas/');
  const sections=research?researchSections:atlas?tabSections.atlas:[];
  const type=new URLSearchParams(hash.split('?')[1]).get('type');
  const overview=path==='#/research'||((path==='#/assets'||path==='#/archive')&&(!type||type==='all'));
  strip.hidden=overview||!sections.length;
  strip.setAttribute('aria-label',research?'研究资料目录':'资料形式');
  strip.replaceChildren(...sections.map(section=>{
    const link=sectionLink(section);
    if(section.href===(atlas?selected:sectionHref||path)||atlas&&section.key==='atlas'&&path==='#/atlas'||(section.key!=='all'&&(path.startsWith(section.href+'/')||section.key==='techniques'&&path.startsWith('#/research/craft/'))))link.setAttribute('aria-current','page');
    return link;
  }));
  for(const link of navigation.querySelectorAll('.wiki-nav-list a')){
    if(selected===link.hash||(link.hash==='#/research/techniques'&&path.startsWith('#/research/craft/')||link.closest('#submenu-research')&&link.hash!=='#/research'&&path.startsWith(link.hash+'/')))link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('wiki-library-navigation',event=>{articleContext=event.detail;if(!document.querySelector('#view[aria-busy=true]'))sync();});
window.addEventListener('hashchange',close);
window.addEventListener('wiki-route-ready',sync);
sync();
