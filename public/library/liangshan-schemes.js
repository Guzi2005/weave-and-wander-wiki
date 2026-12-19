import {regionCardGrid} from './region-entry-cards.js';
import {localBranches} from './liangshan-regions.js';

export const schemes=[
  {name:'服饰三式（四川省志）',key:'dress',book:'WW-BIB-SCMZ-2000',source:'四川省情网 · 正文第 162 页（PDF 第 76 页）',url:'https://www.scsqw.cn/upload/main/contentmanage/article/file/201701162210080130.pdf#page=76',
    rows:[
      {name:'以诺 · 大裤脚',places:['美姑','雷波','甘洛','马边','峨边'],partial:['昭觉','金阳']},
      {name:'圣乍 · 中裤脚',places:['喜德','越西','冕宁'],partial:['西昌','盐源','木里']},
      {name:'所地 · 小裤脚',places:['布拖','普格'],partial:['金阳','会理','会东']}
    ]},
  {name:'地方七支（曲木铁西、叶康杰）',key:'branches',book:'WW-BIB-MSW-2026',source:'曲木铁西、叶康杰，2026 年，第 78 页',url:'https://xbsk.xcc.edu.cn/xcxyxbsk/article/pdf/20251028002',
    rows:localBranches.map(row=>row.name==='田坝'?{...row,places:[],partial:['甘洛']}:row)}
];
const colors=['#a44432','#266f69','#73508a','#ae7420','#385b98','#883757','#658138'];
export function schemePanel(mapHref,figure){
  return `<section class="sc-schemes" data-ai-section="513400:ethnography"><h2 hidden>行政区划与民族志分区</h2>
    <div class="region-cover sc-cover">
      <div class="region-cover-legend" aria-label="图例">
        ${schemes.map(({rows},index)=>`<div class="av-region-legend" data-scheme="${index}" hidden>${rows.map(({name},i)=>
          `<button type="button" data-key="${i}" aria-pressed="false" style="--lt-fill:${colors[i]}">${name}</button>`).join('')}</div>`).join('')}
      </div>
      ${figure.replace('</figcaption>',schemes.map(({source,url,book},i)=>`<span data-scheme="${i}" hidden><br><a href="#/asset/${book}">查看文献</a> · <a href="${url}" target="_blank" rel="noreferrer">${source}</a></span>`).join('')+'</figcaption>')}
      <div class="region-cover-switch"><div class="av-scope" role="group" aria-label="分区方案">
        ${['行政区划（DataV）',...schemes.map(s=>s.name)].map((label,i)=>`<button type="button" data-view="${i?i-1:''}" aria-pressed="${i===0}">${label}</button>`).join('')}
      </div></div>
    </div>
    ${schemes.map(({rows},i)=>`<div data-scheme="${i}" hidden>
      <p class="sc-division-note">空心方块表示仅涉及部分地区，方块并列表示分布重叠。</p>
      ${rows.map(({id,name,places,partial=[]},index)=>{
        const cards=[...(id?[{title:name,category:'地方支系',href:'#/ethnic/'+id}]:[]),
          ...[...places,...partial].map(title=>({title,href:mapHref(title),category:partial.includes(title)?(name==='田坝'?'田坝一带':'部分地区'):''}))];
        const outside=cards.filter(c=>!c.href).map(c=>c.title);
        return `<div data-places="${index}" hidden>${regionCardGrid(cards)}${outside.length?'<small>另见 '+outside.join('、')+'</small>':''}</div>`;
      }).join('')}</div>`).join('')}</section>`;
}

export function mountSchemes(panel,markers){
  const buttons=panel.querySelectorAll('button[data-view]');
  const keys=panel.querySelectorAll('button[data-key]');
  let current='',filter='';
  function draw(value,selected=''){
    current=value;filter=selected;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.view===value));
    for(const button of keys)button.setAttribute('aria-pressed',String(button.dataset.key===filter&&button.parentElement.dataset.scheme===value));
    panel.querySelectorAll('[data-scheme]').forEach(el=>el.hidden=el.dataset.scheme!==value);
    panel.querySelectorAll('[data-places]').forEach(el=>el.hidden=el.dataset.places!==filter||el.parentElement.dataset.scheme!==value);
    const rows=schemes[value]?.rows||[];
    for(const {name,anchor,x,y,title} of markers){
      anchor.querySelectorAll('rect').forEach(c=>c.remove());
      const hits=rows.filter((r,i)=>(!filter||String(i)===filter)&&(r.places.includes(name)||r.partial?.includes(name)));
      const path=anchor.querySelector('path');
      path.style.fill=hits.length&&!hits[0].partial?.includes(name)&&filter?colors[filter]+'55':'';
      title.textContent=[name,...hits.map(r=>r.name+(r.partial?.includes(name)?'（部分）':''))].join(' · ');
      hits.forEach((r,i)=>{
        const dot=document.createElementNS(anchor.namespaceURI,'rect');
        const color=colors[rows.indexOf(r)];
        const attrs={x:x+10*(i-(hits.length-1)/2)-3.5,y:y+7,width:7,height:7,fill:r.partial?.includes(name)?'white':color,stroke:color,'stroke-width':1.4};
        for(const [key,val] of Object.entries(attrs))dot.setAttribute(key,val);
        anchor.append(dot);
      });
    }
  }
  for(const button of buttons)button.onclick=()=>draw(button.dataset.view);
  for(const button of keys)button.onclick=()=>draw(current,filter===button.dataset.key?'':button.dataset.key);
  const layer=new URLSearchParams(location.hash.split('?')[1]).get('layer');
  const initial=schemes.findIndex(s=>s.key===layer);
  draw(initial<0?'':String(initial));
}
