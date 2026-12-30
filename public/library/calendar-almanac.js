import {calendarSpot} from './calendar-art.js';
import {holidayScopes,holidays2027} from './calendar-holidays.js';

export function holidaySchedule(year,filter,scope){
  if(year!==2027||!['all','公共假期'].includes(filter))return [];
  return holidays2027.filter(row=>!scope||row.key===scope);
}

export function scopePicker(el,scope,onSelect){
  const select=el('select',{'aria-label':'公共假期适用范围',class:'wc-scope'},[
    el('option',{value:'',text:'全部地区'}),
    ...holidayScopes.map(row=>el('option',{value:row.key,text:row.place}))
  ]);
  select.value=scope;
  select.onchange=()=>onSelect(select.value);
  return el('label',{class:'wc-scope-label'},['假期范围',select]);
}

export function holidayList(el,rows){
  return el('ul',{class:'wc-holidays'},rows.map(row=>el('li',{},[
    el('span',{class:'wc-off-dates'},[
      el('time',{datetime:row.start,text:row.start}),
      ...(row.end===row.start?[]:['至',el('time',{datetime:row.end,text:row.end})])
    ]),
    el('span',{class:row.mark==='班'?'wc-duty':'wc-rest',text:row.mark}),
    el('span',{},[row.title,el('small',{text:row.place})]),
    el('a',{href:row.url,target:'_blank',rel:'noopener noreferrer',text:'来源 ↗',
      title:row.source,'aria-label':row.place+' '+row.title+' · '+row.source})
  ])));
}

function showDay(el,iso,events,holidays,href){
  const close=el('button',{type:'button',class:'wc-nav-btn',text:'关闭'});
  const modal=el('dialog',{class:'wc-agenda','aria-label':iso+' 日程'},[
    el('header',{},[el('h2',{text:iso}),close])
  ]);
  for(const {entry,dayIndex,totalDays} of events){
    modal.append(el('a',{class:'wc-agenda-link',href:href(entry)},[
      el('img',{src:calendarSpot(entry),alt:''}),
      el('span',{},[entry.title,el('small',{text:[entry.country,totalDays>1?'第 '+(dayIndex+1)+' 天':'',entry.tags.join(' · ')].filter(Boolean).join('　')})]),
      el('span',{'aria-hidden':'true',text:'›'})
    ]));
  }
  if(holidays.length)modal.append(el('h3',{text:'公共假期与调休'}),holidayList(el,holidays));
  close.onclick=()=>modal.close();
  modal.onclick=e=>{if(e.target.closest('a.wc-agenda-link'))modal.close()};
  modal.onclose=()=>modal.remove();
  document.querySelector('.wc-page').append(modal);
  modal.showModal();
}

// Short captions are only used in the grid. The dialog and accessible name retain full titles.
const tileNames={
  fasnet:'假面狂欢',granville:'格朗维尔',barranquilla:'巴兰基亚',podence:'波登塞',
  seollal:'韩服拜年',fetzenzug:'碎布衣',kurtuvenai:'谢肉节','binche-carnival':'班什',
  gloeckler:'灯帽夜跑',virpominen:'饰枝祝福',verba:'干花圣枝',kurpie:'纸花圣枝',
  'port-popular':'服饰日','ie-day':'绣衫日','inti-raymi':'太阳祭',yeondeunghoe:'燃灯会',
  ganggangsullae:'秋夕圆舞',barriletes:'巨型风筝',muertos:'亡灵节'
};

// One day can have several festivals, different holidays and even a make-up working day.
export function paintedDay(el,cell,iso,events,rows,href){
  const holidays=rows.filter(row=>row.start<=iso&&iso<=row.end);
  if(!events.length&&!holidays.length)return;
  const primary=events[0];
  const duty=holidays.some(h=>h.mark==='班'),rest=holidays.some(h=>h.mark==='休');
  const label=[iso,...events.map(e=>e.entry.title),...holidays.map(h=>h.place+' '+h.title)].join(' · ');
  const direct=events.length===1&&!holidays.length;
  const node=el(direct?'a':'button',{class:'wc-painted-day',title:label,'aria-label':label,
    ...(direct?{href:href(primary.entry)}:{type:'button','aria-haspopup':'dialog'})});
  if(!direct)node.onclick=()=>showDay(el,iso,events,holidays,href);
  if(holidays.length){
    node.append(el('span',{class:'wc-day-mark'+(duty?' is-duty':''),text:(duty?(rest?'班休':'班'):'休')+(holidays.length>1?' '+holidays.length:'')}));
  }
  // Combine identical holidays only in the preview. The dialog keeps each jurisdiction.
  const groups=new Map();
  for(const h of holidays){
    if(!groups.has(h.title))groups.set(h.title,[]);
    groups.get(h.title).push(h.place);
  }
  const tiles=events.map(({entry})=>({title:entry.title,short:tileNames[entry.id.replace(/^festival-/,'')],img:calendarSpot(entry)}));
  for(const [title,places] of groups){
    if(!events.some(e=>e.entry.title===title))tiles.push({title,place:places.length>1?places.length+' 地':places[0]});
  }
  if(tiles.length>1){
    const shown=tiles.length<=4?tiles:tiles.slice(0,3);
    const grid=el('span',{class:'wc-tiles wc-tiles-'+Math.min(4,tiles.length)});
    for(const {title,short,img,place} of shown){
      grid.append(el('span',{class:'wc-tile'+(img?'':' is-holiday')},[
        ...(img?[el('img',{src:img,alt:''})]:[]),
        el('span',{class:short?'wc-full-name':'',text:title}),
        ...(short?[el('span',{class:'wc-short-name',text:short})]:[]),
        ...(place?[el('small',{text:place})]:[])
      ]));
    }
    if(tiles.length>4)grid.append(el('span',{class:'wc-tile wc-rest-count',text:'+'+(tiles.length-3)}));
    node.classList.add('is-multiple');
    node.append(grid);
  }else if(primary){
    node.append(el('img',{src:calendarSpot(primary.entry),alt:''}),
      el('span',{class:'wc-painted-label',text:primary.entry.title+(primary.totalDays>1?' '+(primary.dayIndex+1)+'/'+primary.totalDays:'')}));
  }else{
    node.append(el('span',{class:'wc-holiday-label',text:holidays[0].title}),
      el('small',{text:holidays[0].place+(holidays.length>1?' 等':'')}));
  }
  cell.classList.add('has-event');
  cell.append(node);
}
