import {localBranches} from './liangshan-regions.js';

export const schemes=[
  {name:'地方志 · 服饰三式',source:'四川省情网 · 第八节，PDF 第 76 页',url:'https://www.scsqw.cn/upload/main/contentmanage/article/file/201701162210080130.pdf#page=76',
    rows:[
      {name:'以诺 · 大裤脚',places:['美姑','雷波','甘洛','马边','峨边'],partial:['昭觉','金阳']},
      {name:'圣乍 · 中裤脚',places:['喜德','越西','冕宁'],partial:['西昌','盐源','木里']},
      {name:'所地 · 小裤脚',places:['布拖','普格'],partial:['金阳','会理','会东']}
    ]},
  {name:'地方支系 · 七支',source:'曲木铁西、叶康杰，2026 年，第 78 页',url:'https://xbsk.xcc.edu.cn/xcxyxbsk/article/pdf/20251028002',
    rows:localBranches.map(row=>row.name==='田坝'?{...row,places:[],partial:['甘洛']}:row)}
];
const colors=['#a44432','#266f69','#73508a','#ae7420','#385b98','#883757','#658138'];
export function schemePanel(mapHref){
  const places=names=>names.map(name=>mapHref(name)?`<a href="${mapHref(name)}">${name}</a>`:name).join('、');
  return `<section class="sc-schemes" data-ai-section="513400:ethnography"><h2>凉山彝族民族志分区</h2>
    <select aria-label="分区方案"><option value="">行政区划</option>${schemes.map((s,i)=>`<option value="${i}">${s.name}</option>`).join('')}</select>
    <p class="sc-division-note">切换分区可对照下图。圆点表示文献提及的地方，空心表示仅涉及部分地区。同地可有多个标记，州外地名列在图例中。行政界线不代表文化边界。</p>
    ${schemes.map(({rows,url,source},index)=>`<div data-scheme="${index}" hidden>${rows.map(({id,name,places:main,partial},i)=>
      `<div class="sc-scheme-row"><strong><i style="background:${colors[i]}"></i>${id?`<a href="#/ethnic/${id}">${name}</a>`:name}</strong><span>${places(main)}${partial?(main.length?'，另见':'')+places(partial)+(name==='田坝'?'县田坝一带':'部分地区'):''}</span></div>`).join('')}
      <small><a href="${url}" target="_blank" rel="noreferrer">${source}</a></small></div>`).join('')}</section>`;
}
export function mountSchemes(panel,markers){
  const select=panel.querySelector('select');
  function draw(){
    panel.querySelectorAll('[data-scheme]').forEach(el=>el.hidden=el.dataset.scheme!==select.value);
    for(const {name,anchor,x,y,title} of markers){
      anchor.querySelectorAll('circle').forEach(c=>c.remove());
      const rows=schemes[select.value]?.rows||[];
      const hits=rows.filter(r=>r.places.includes(name)||r.partial?.includes(name));
      title.textContent=[name,...hits.map(r=>r.name+(r.partial?.includes(name)?'（部分）':''))].join(' · ');
      hits.forEach((r,i)=>{
        const dot=document.createElementNS(anchor.namespaceURI,'circle');
        const color=colors[rows.indexOf(r)];
        const attrs={cx:x+9*(i-(hits.length-1)/2),cy:y+10,r:3,fill:r.partial?.includes(name)?'white':color,stroke:color,'stroke-width':1.4};
        for(const [key,val] of Object.entries(attrs))dot.setAttribute(key,val);
        anchor.append(dot);
      });
    }
  }
  select.onchange=draw;
  draw();
}
