import {SDGS,SDG_SOURCE} from '../ich/sdg.js';
import {lineIcon} from '../line-icons.js';

const goals=['E5243B','DDA83A','4C9F38','C5192D','FF3A21','26BDE2','FCC30B','A21942','FD6925','DD1367','FD9D24','BF8B2E','3F7E44','0A97D9','56C02B','00689D','19486A'];
const groups=[['非遗领域','A85A32'],['非遗词表','247D72'],['UNESCO 通用叙词表','3E5F9E'],['自然相关概念','4F7A35'],['可持续发展目标','8A6110'],['生存威胁','A5423F'],['生物群系','2F6F7E']];
export const digitalCards=[
  {id:'unesco',model:'SDG',title:'可持续发展目标',aliases:'联合国 联合国教科文组织 UNESCO 叙词表 17色 SDGs',source:SDG_SOURCE,sourceLabel:'联合国视觉资料',
    colors:SDGS.map(({number,name},i)=>({name,code:String(number),hex:'#'+goals[i]}))},
  {id:'unesco-groups',model:'W&W',title:'非遗叙词表分组色（本站）',aliases:'UNESCO 联合国教科文组织 分类 7色',source:'#/research/techniques/catalog/thesaurus',sourceLabel:'本站叙词表',
    colors:groups.map(([name,hex])=>({name,code:'',hex:'#'+hex}))}
].map(card=>({...card,brand:'UNESCO',digital:true}));

export function digitalPage(card,hits){
  const colors=hits.length?hits:card.colors;
  return `<section class="digital-chart" data-ai-section="ethnic-colors:paint-${card.id}">
    <h2>${card.title}<small>${card.colors.length} 色</small></h2>
    <div class="digital-actions">
      <a href="${card.source}" ${card.source.startsWith('https:')?'target="_blank" rel="noopener noreferrer"':''}>${card.sourceLabel} ${lineIcon('info-circle')}</a>
      <output aria-live="polite"></output>
      <button type="button" data-store-chart>存入抽屉</button>
    </div>
    <div class="digital-swatches">${colors.map(({hex,name,code})=>{
      const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
      const lum=rgb.reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*(v<11?v/3294.6:((v/255+.055)/1.055)**2.4),0);
      return `<button type="button" data-copy-hex="${hex}" style="background:${hex};color:${lum>.179?'#070808':'#fff'}" title="复制 ${hex} · RGB ${rgb.join(', ')}">
        <b>${code?code.padStart(2,'0'):''}</b><span>${name}</span><code>${hex}</code></button>`;
    }).join('')}</div>
  </section>`;
}
export async function digitalAction(button,card){
  const output=button.closest('.digital-chart').querySelector('output');
  const hex=button.dataset.copyHex;
  try{
    if(hex){
      await navigator.clipboard.writeText(hex);
      output.textContent='已复制 '+hex;
    }else{
      const {createShelf}=await import('../../experience/shelf-store.js');
      const shelf=createShelf();
      shelf.put({kind:'palette',name:card.model+' · '+card.title,payload:{schema:'ww-color-set',version:1,colors:card.colors.map(c=>c.hex)}});
      output.innerHTML='已保存　<a href="#/experience/shelf">查看抽屉</a>';
      button.disabled=true;
    }
  }catch(e){output.textContent=hex||e.message;}
}
