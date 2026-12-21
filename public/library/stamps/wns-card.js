import records from './wns-records.json' with {type:'json'};
import {codeColor} from '../archive-badge.js';

const fields=[
  ['WNS Member','登记成员'],['Issuing authority','发行机构'],['Issuing date','发行日期'],
  ['Denomination','面值'],['Set of','全套枚数'],['Theme','主题'],['Format','版式'],
  ['Perforations','齿孔'],['Printing Technique','印刷工艺'],['Printer','印刷厂'],['Quantity','发行量']
];
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function wnsTrigger(code){
  const id='wns-'+code.replace('.','-');
  return `<button class="wns-trigger" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="${id}" aria-label="WNS 著录 ${code}"><code class="archive-badge ${codeColor(code,'WNS')}">${code}</code></button>`;
}
export function wnsCard(code){
  const row=records[code];
  const id='wns-'+code.replace('.','-');
  const facts=fields.map(([key,label])=>row[key]?'<dt>'+label+'</dt><dd>'+escape(row[key])+'</dd>':'').join('');
  const size=row.Width&&row.Height?'<dt>宽 × 高</dt><dd>'+escape(row.Width)+' × '+escape(row.Height)+'</dd>':'';
  return `<div class="wns-card" role="dialog" aria-label="WNS 登记信息 ${code}" id="${id}" popover="auto">
      <span class="wns-heading"><b>WNS · ${code}</b><button type="button" aria-label="关闭著录信息">×</button></span>
      <strong lang="en">${escape(row.Subject)}</strong>
      <dl>${facts}${size}</dl>
      <span class="wns-links"><a class="wiki-link" href="#/research/standards/wns?code=${code}">编号说明</a>
      <a class="wiki-link" href="https://www.wnsstamps.post/Home/GetStamp?wnsNumber=${code}&amp;lang=en" target="_blank" rel="noopener">WNS 原始记录 ↗</a></span>
    </div>`;
}

export function mountWnsCards(root,signal){
  for(const button of root.querySelectorAll('.wns-trigger')){
    const panel=root.querySelector('#'+button.getAttribute('aria-controls'));
    let timer,pinned=false,suppressFocus=false;
    const visible=()=>panel.matches(':popover-open');
    function place(){
      if(!visible())return;
      const box=button.getBoundingClientRect(),gap=8;
      const right=box.right+gap+panel.offsetWidth+gap<=innerWidth;
      const x=right?box.right+gap:Math.min(innerWidth-panel.offsetWidth-gap,box.left);
      const below=innerHeight-box.bottom-gap,above=box.top-gap;
      const y=right?box.top-panel.offsetHeight/2:below>=panel.offsetHeight||below>=above?box.bottom+4:box.top-panel.offsetHeight-4;
      panel.style.left=Math.max(gap,x)+'px';
      panel.style.top=Math.max(gap,Math.min(innerHeight-panel.offsetHeight-gap,y))+'px';
    }
    function open(){
      clearTimeout(timer);
      if(visible()||suppressFocus)return;
      panel.showPopover({source:button});
      button.setAttribute('aria-expanded','true');
      place();
    }
    function leave(){
      clearTimeout(timer);
      timer=setTimeout(()=>{
        if(!pinned&&!button.matches(':hover,:focus-visible')&&!panel.matches(':hover,:focus-within')&&visible())panel.hidePopover();
      },180);
    }
    button.onpointerenter=e=>{if(e.pointerType==='mouse')open();};
    panel.onpointerenter=()=>clearTimeout(timer);
    button.onpointerleave=panel.onpointerleave=leave;
    button.onblur=panel.onfocusout=leave;
    button.onfocus=()=>{if(button.matches(':focus-visible'))open();};
    button.onclick=e=>{
      if(pinned&&visible()){panel.hidePopover();return;}
      open();
      pinned=true;
      if(!e.detail)panel.querySelector('button').focus();
    };
    panel.querySelector('button').onclick=()=>{
      suppressFocus=true;
      panel.hidePopover();
      button.focus({preventScroll:true});
      suppressFocus=false;
    };
    panel.onbeforetoggle=e=>{
      if(e.newState==='closed'){
        pinned=false;
        button.setAttribute('aria-expanded','false');
      }
    };
    window.addEventListener('resize',place,{signal});
    window.addEventListener('scroll',place,{capture:true,signal});
    signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  }
}
