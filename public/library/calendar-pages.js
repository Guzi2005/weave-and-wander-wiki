import {createArticleToc} from './article-toc.js';
import {appendCalendarRail,worldReferences} from './calendar-rail.js';
import {calendarMotif} from './calendar-motifs.js';
import {breadcrumb} from './breadcrumb.js';
import {CALENDAR_ENTRIES, calendarEntryHref, findCalendarEntry} from './calendar-data.js';
import {resolveFestivalDates, formatRuleSummary, toIsoDate, almanac2027} from './calendar-rules.js';
import {festivalArtSvg, monthBannerHtml, monthBannerMeta, MONTHS_INFO, calendarSpot,coverNotes} from './calendar-art.js';
import {holidayList,holidaySchedule,paintedDay,scopePicker} from './calendar-almanac.js';
import {holidayScopes} from './calendar-holidays.js';
import {festivalCatalog,placeEvidence} from './ich/festival-catalogs.js';
import {languageText} from './web-reference.js';
import {loadMediaAnnotations} from './image-taxonomy.js';
import {recordImages, exhibitionImages} from './image-library.js';
import {withResearchPresets} from './research-presets.js';

const WEEKDAYS = [
  ['SUN', '日'],
  ['MON', '一'],
  ['TUE', '二'],
  ['WED', '三'],
  ['THU', '四'],
  ['FRI', '五'],
  ['SAT', '六'],
];

const FILTERS = [
  ['all', '全部'],
  ['世界节庆', '世界节庆'],
  ['世界非遗', '世界非遗'],
  ['国家非遗', '国家非遗'],
  ['服饰与手工艺','服饰与手工艺'],
  ['传统节日', '中国传统节日'],
  ['二十四节气', '二十四节气'],
  ['公共假期', '公共假期'],
];

const YEAR_RANGE = [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031];

// Per-sentence source numbers when a description combines different records.
const sentenceNotes={
  'festival-watt-town':[[1,3],[3]],
  'festival-chichibu':[[1,2],[1]],
  'festival-gloeckler':[[1],[2]],
  'festival-granville':[[2],[2],[3]],
  'festival-fasnet':[[1],[2]],
  'festival-seollal':[[1],[2]],
  'festival-logrono':[[1],[2]],
  'festival-paucartambo':[[1],[2]],
  'festival-songkran':[[1],[1],[2]],
  'festival-muertos':[[1],[2]],
  'festival-spring':[[1,2],[2],[2]]
};

function ensureCalendarCss() {
  if (document.querySelector('link[href*="/library/calendar.css"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/library/calendar.css';
  document.head.append(link);
}

export function buildYearSchedule(year, filter = 'all') {
  const byDate = new Map();
  const entries = [];
  for (const entry of CALENDAR_ENTRIES) {
    if (filter !== 'all' && !(entry.tags || [entry.category]).includes(filter)) continue;
    const first = resolveFestivalDates(entry, year);
    if (!first) continue;
    const spans=[first];
    if(entry.decemberStart)spans.push(resolveFestivalDates({dateRule:{
      type:'gregorian',month:12,day:entry.decemberStart,durationDays:32-entry.decemberStart
    }},year));
    for(const span of spans){
      entries.push({entry, span});
      span.dates.forEach((iso, idx) => {
        if (!byDate.has(iso)) byDate.set(iso, []);
        const decemberDays=entry.decemberStart?32-entry.decemberStart:0;
        byDate.get(iso).push({
          entry,span,
          dayIndex: idx+(span===first?decemberDays:0),
          totalDays: first.durationDays+decemberDays,
        });
      });
    }
  }
  for (const list of byDate.values()) {
    list.sort((a, b) => {
      const catScore = item => item.entry.category === '世界节庆' ? 24 : item.entry.category === '传统节日' ? 20 : 10;
      const score = item => catScore(item) + (item.dayIndex === 0 ? 6 : 0) + (item.totalDays > 1 ? 2 : 0);
      return score(b) - score(a);
    });
  }
  entries.sort((a, b) => a.span.start.localeCompare(b.span.start));
  return {byDate, entries};
}

function formatShortDate(iso) {
  const [, m, d] = iso.split('-').map(Number);
  return `${m}月${d}日`;
}

function formatRangeText(span) {
  if (span.durationDays <= 1) return span.start;
  return `${span.start} 至 ${span.end}（共 ${span.durationDays} 日）`;
}

function createYearPicker(el, year, onChange) {
  const wrap = el('div', {class: 'wc-year-picker'});
  const dec = el('button', {type: 'button', class: 'wc-year-step', 'aria-label': '上一年', text: '‹'});
  const inc = el('button', {type: 'button', class: 'wc-year-step', 'aria-label': '下一年', text: '›'});
  const trigger = el('button', {type: 'button', class: 'wc-year-trigger', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', text: `${year} 年`});
  const menu = el('div', {class: 'wc-year-menu', role: 'listbox', 'aria-label': '选择年份', hidden: 'hidden'});

  for (const y of YEAR_RANGE) {
    const opt = el('button', {type: 'button', role: 'option', class: 'wc-year-opt', 'aria-selected': String(y === year), text: String(y)});
    opt.onclick = () => {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (y !== year) onChange(y);
    };
    menu.append(opt);
  }

  dec.onclick = () => onChange(Math.max(2020, year - 1));
  inc.onclick = () => onChange(Math.min(2035, year + 1));
  trigger.onclick = e => {
    e.stopPropagation();
    const open = menu.hidden;
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
  };
  const closeOnOutside = e => {
    if (!wrap.isConnected) { document.removeEventListener('click', closeOnOutside); return; }
    if (!wrap.contains(e.target)) {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    }
  };
  document.addEventListener('click', closeOnOutside);

  wrap.append(dec, trigger, inc, menu);
  return wrap;
}

function renderEntryDetail({view, el, api, isStale, token, entry, year,params}) {
  const page = el('article', {class: 'research-page research-detail wc-page'});
  const back=new URLSearchParams(params);
  back.set('year',String(year));
  back.delete('month');
  page.append(breadcrumb(el, ['研究资料', '#/research'], ['世界日历', '#/research/calendar?'+back], entry.title));
  document.title = `${entry.title} · 世界日历 · W&W Wiki`;

  const span = resolveFestivalDates(entry, year);
  const hero = el('header', {class: 'wc-entry-hero'});
  hero.style.setProperty('--wc-bg', year===2027?'#f7edcf':entry.bg || '#f8efe0');

  const artBox = el('div', {class: 'wc-entry-art-box'});
  const motif=calendarMotif(entry);
  if(year===2027||motif)artBox.append(el('img',{alt:motif?.[1]||'',src:calendarSpot(entry)}));
  else artBox.innerHTML = festivalArtSvg(entry.artKey);

  const head = el('div', {class: 'wc-entry-head'}, [
    el('h1', {text: entry.title}),
    el('div', {class: 'wc-entry-tags'}, (entry.tags || [entry.category]).map(t => el('span', {class: 'wc-entry-tag', text: t}))),
  ]);
  if(entry.names?.[0]?.text){
    const original=el('p',{class:'wc-entry-en'});
    original.innerHTML=languageText(entry.names[0].text,entry.names[0].lang);
    head.querySelector('h1').after(original);
  }
  hero.append(artBox, head);

  const facts = el('dl', {class: 'wc-entry-facts'});
  const addFact = (label, content) => {
    facts.append(el('dt', {text: label}));
    facts.append(typeof content === 'string' ? el('dd', {text: content}) : el('dd', {}, [content]));
  };
  const rule=el('span',{class:'wc-date-rule',text:formatRuleSummary(entry.dateRule)});
  const monthLink=(month,text)=>{
    const q=new URLSearchParams(back);
    q.set('month',String(month));
    rule.append('　',el('a',{href:'#/research/calendar?'+q,text,title:'在世界月历中查看'}));
  };
  if(span){
    monthLink(Number(span.start.slice(5,7)),formatRangeText(span));
    if(entry.decemberStart)monthLink(12,year+'-12-'+entry.decemberStart+' 至 '+year+'-12-31');
  }else rule.append('　'+year+' 年暂无核实日期');
  addFact('日期计算规则',rule);
  if(year===2027&&['lunar','lunar-eve','solar-term'].includes(entry.dateRule.type)){
    addFact('历表',el('a',{href:almanac2027,target:'_blank',rel:'noopener',text:'香港天文台 · 2027 年公历与农历日期对照表，第 1 页'}));
  }
  if(year===2027&&entry.source2027)addFact('当年公告',el('a',{text:entry.source2027[0],href:entry.source2027[1],target:'_blank',rel:'noopener'}));
  if(entry.places.length>1&&!entry.places[0].locator){
    addFact('关联国家 / 地区',el('span',{},entry.places.flatMap(({label,href},i)=>[
      ...(i?['、']:[]),el('a',{href,text:label})
    ])));
  }else if (entry.country && entry.regionId) {
    addFact('关联国家 / 地区', el('a', {href: '#/region/' + encodeURIComponent(entry.regionId), text: entry.country}));
  } else if (entry.country) {
    addFact('关联国家 / 地区', entry.country);
  }

  const inventory=festivalCatalog(entry);
  if(inventory)addFact('国家非遗',el('a',{href:inventory.href,text:inventory.title}));
  const world=worldReferences(entry);
  const summarySec = el('section', {class: 'wc-entry-section', 'data-ai-section': `${entry.id}:summary`}, [
    el('h2', {text: '节俗概要'}),
    el('p', {text: entry.summary}),
  ]);
  const citations=[...(entry.sources||[])];
  for(const {id,href} of world.local)citations.push(['UNESCO '+id+' · 项目介绍',href]);
  if(motif){
    const [,label,source,credit]=motif;
    const note=world.local.length?citations.at(-world.local.length):citations[0];
    const href=source||note?.[1];
    artBox.append(el('small',{class:'wc-motif'},['AI 插画 · ',href?
      el('a',{href,title:credit||note[0],text:label,...(href.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{})}):label]));
  }
  if(citations.length){
    const p=summarySec.querySelector('p');
    const refs=el('ol',{class:'wc-sources'});
    citations.forEach(([label,url],i)=>{
      const attrs=url.startsWith('https:')?{target:'_blank',rel:'noopener noreferrer'}:{};
      refs.append(el('li',{},[el('a',{href:url,text:label,...attrs})]));
    });
    if(entry.edition||entry.sentenceNotes||['festival-spring','festival-laba'].includes(entry.id)){
      const notes=entry.sentenceNotes||sentenceNotes[entry.id];
      const sentences=notes?entry.summary.split(/(?<=。)/u):[entry.summary];
      p.replaceChildren();
      sentences.forEach((sentence,index)=>{
        p.append(sentence);
        for(const n of notes?.[index]||citations.map((_,i)=>i+1)){
          const link=refs.children[n-1].firstElementChild.cloneNode(false);
          link.title=citations[n-1][0];
          link.textContent='['+n+']';
          p.append(el('sup',{},[link]));
        }
      });
    }
    summarySec.append(el('small',{text:'名录与节期来源'}),refs);
  }
  const costumeSec = el('section', {class: 'wc-entry-section', 'data-ai-section': `${entry.id}:costume`}, [
    el('h2', {text: '服饰与器物风尚'}),
    el('p', {text: entry.costumeNote || '相关节令服饰与器物材料持续增补中。'}),
  ]);
  const refsSec = el('section', {class: 'wc-entry-section'}, [
    el('h2', {text: '关联图像与引用词条'}),
  ]);
  // A project can cover multiple ceremonies. Link its gallery as a whole, independently of local media.
  if(world.local.length)for(const {id,href} of world.local)refsSec.append(el('a',{class:'wc-ich-link',href,
    text:'世界非遗名录 · '+id+' 项目图像与介绍 →'}));
  else refsSec.hidden=true;

  summarySec.append(...placeEvidence(el,entry));
  page.append(hero, facts, summarySec);
  if(entry.costumeNote)page.append(costumeSec);
  page.append(refsSec);
  if(entry.places.length||inventory||world.local.length||world.other.length){
    appendCalendarRail(el,page,entry,inventory,world);
    view.replaceChildren(el('div',{class:'research-article-layout'},[page]));
    const toc=createArticleToc([]);
    toc.mount('calendar:'+entry.id,page);
    view.querySelectorAll('.wc-rail img').forEach(img=>{
      img.addEventListener('error',()=>{
        const strip=img.closest('.wc-samples');
        img.remove();
        if(strip&&!strip.childElementCount)strip.remove();
      },{once:true});
    });
    window.addEventListener('hashchange',()=>toc.cleanup(),{once:true});
  }else view.replaceChildren(page);

  Promise.all([
    loadMediaAnnotations().catch(() => ({})),
    api('/api/library/bootstrap').catch(() => null),
  ]).then(([annotations, bootstrap]) => {
    if (isStale(token) || !refsSec.isConnected) return;
    const records = bootstrap?.data?.records || [];
    const resources = withResearchPresets(bootstrap?.data?.researchResources || []);
    const allImages = [...recordImages(records, annotations), ...exhibitionImages(resources, annotations)];
    const matchedImages = allImages.filter(img => img.festivalIds?.includes(entry.id));

    const matchedRecords = records.filter(r => (r.festivalIds || r.festival_ids || []).includes(entry.id));

    const body = [];
    if (matchedImages.length) {
      body.push(el('div', {class: 'wc-ref-grid'}, matchedImages.map(img => {
        const cover=el('img',{src:img.cover,alt:'',loading:'lazy',decoding:'async'});
        cover.onerror=()=>cover.remove();
        return el('a',{class:'wc-ref-card',href:img.href},[cover,el('span',{text:img.title})]);
      })));
    }
    if (matchedRecords.length) {
      body.push(el('ul', {class: 'wc-footer-list'}, matchedRecords.map(r =>
        el('li', {}, [el('a', {href: '#/asset/' + encodeURIComponent(r.id), text: r.title})])
      )));
    }
    if (body.length) {
      refsSec.hidden=false;
      refsSec.append(...body);
    }
  });
}

export async function renderCalendar({view, el, api, setNavCurrent, params, pathPart, isStale, token}) {
  setNavCurrent('research');
  ensureCalendarCss();

  const parts = pathPart.split('/');
  const today = new Date();
  const defaultYear = 2027;
  const reqYear = parseInt(params.get('year'), 10);
  let year = reqYear >= 2020 && reqYear <= 2035 ? reqYear : defaultYear;

  if (parts[3] === 'entries' && parts[4]) {
    const id = decodeURIComponent(parts[4]);
    const entry = findCalendarEntry(id);
    if (!entry) {
      view.replaceChildren(el('article', {class: 'research-page wc-page'}, [
        breadcrumb(el, ['研究资料', '#/research'], ['世界日历', '#/research/calendar'], '词条不存在'),
        el('h1', {text: '节日词条不存在'}),
      ]));
      return;
    }
    renderEntryDetail({view, el, api, isStale, token, entry, year:entry.edition||year,params});
    return;
  }

  const reqMonth = parseInt(params.get('month'), 10);
  // Entering from Research Tab (#/research/calendar with no month) opens the 12-header Year View!
  let month = reqMonth >= 1 && reqMonth <= 12 ? reqMonth : 0;
  let filter = FILTERS.some(([k]) => k === params.get('filter')) ? params.get('filter') : 'all';

  let scope=holidayScopes.find(row=>row.key===params.get('scope'))?.key||'';
  const selectedHolidays=()=>holidaySchedule(year,filter,scope);
  function entryHref(entry){
    const q=new URLSearchParams({year,month});
    if(filter!=='all')q.set('filter',filter);
    if(scope)q.set('scope',scope);
    return calendarEntryHref(entry.id)+'?'+q;
  }
  function addScope(toolbar){
    if(year===2027&&['all','公共假期'].includes(filter)){
      toolbar.append(scopePicker(el,scope,next=>{scope=next;draw();shell.querySelector('.wc-scope')?.focus({preventScroll:true})}));
    }
  }
  const page = el('article', {class: 'research-page wc-page'});
  const shell = el('div');
  page.append(breadcrumb(el, ['研究资料', '#/research'], '世界日历'), shell);
  view.replaceChildren(page);

  function syncUrl() {
    const q = new URLSearchParams();
    q.set('year', String(year));
    if(year===2027&&scope)q.set('scope',scope);
    if (month >= 1 && month <= 12) q.set('month', String(month));
    if (filter !== 'all') q.set('filter', filter);
    const qs = q.toString();
    const nextHash = '#/research/calendar' + (qs ? '?' + qs : '');
    if (location.hash !== nextHash) history.replaceState(history.state, '', nextHash);
  }

  function makeFilterGroup() {
    return el('div', {class: 'wc-filters', role: 'group', 'aria-label': '筛选节令类型'},
      FILTERS.filter(([key])=>year===2027||key!=='公共假期').map(([key, label]) => {
        const btn = el('button', {type: 'button', class: 'wc-filter-btn', 'aria-pressed': String(filter === key), text: label});
        btn.onclick = () => { filter = key; draw(); shell.querySelector('.wc-filter-btn[aria-pressed=true]')?.focus({preventScroll:true}); };
        return btn;
      })
    );
  }

  function drawYearView() {
    document.title = `世界日历 · ${year} 年 · W&W Wiki`;
    syncUrl();
    const {entries} = buildYearSchedule(year, filter);
    const yearPicker = createYearPicker(el, year, nextYear => { year = nextYear; draw(); });
    const jumpToday = el('button', {type: 'button', class: 'wc-nav-btn', text: '进入本月月历'});
    jumpToday.onclick = () => {
      year = today.getFullYear();
      month = today.getMonth() + 1;
      draw();
    };

    const head = el('header', {class: 'wc-year-head'}, [
      el('div', {}, [
        el('h1', {text: `${year} 世界日历`}),
        el('p', {class: 'wc-year-sub', text: year===2027?'节庆按当地传统节期列日，公共假期仅选录与岁时、民俗和传统文化相关的安排。月画与小图为原创插画。':'按月翻阅世界节庆、中国传统节日与二十四节气。'}),
      ]),
    ]);

    const toolbar = el('div', {class: 'wc-toolbar'}, [
      el('div', {class: 'wc-nav-group'}, [yearPicker, jumpToday]),
      makeFilterGroup(),
    ]);

    addScope(toolbar);
    const holidays=selectedHolidays();
    const cards = MONTHS_INFO.map(meta => {
      const info=monthBannerMeta(meta.month,year);
      const prefix = `${year}-${String(info.month).padStart(2, '0')}-`;
      const monthItems = entries.filter(({span}) => span.dates.some(d => d.startsWith(prefix)));
      const off=holidays.filter(h=>h.start.startsWith(prefix));
      const art = el('div', {class: 'wc-month-card-art'});
      art.style.setProperty('--wc-bg', info.bg);
      art.append(el('img', {src: info.img, alt: `${year} 年 ${info.zh} · ${info.theme}`, loading: info.month <= 6 ? 'eager' : 'lazy', decoding: 'async'}));

      const highlights=monthItems.length?monthItems.map(({entry})=>entry.title):off.map(h=>h.title);
      const chips=[...new Set(highlights)].slice(0,4).map(title=>el('span',{class:'wc-month-card-chip',text:title}));
      const counts=[monthItems.length?monthItems.length+' 项节令':'',off.length?off.length+' 条安排':''].filter(Boolean);
      const card = el('a', {
        class: 'wc-month-card',
        href: `#/research/calendar?year=${year}&month=${info.month}${filter !== 'all' ? '&filter=' + encodeURIComponent(filter) : ''}${scope?'&scope='+scope:''}`,
      }, [
        art,
        el('div', {class: 'wc-month-card-body'}, [
          el('div', {class: 'wc-month-card-top'}, [
            el('strong', {text: `${info.zh} · ${info.en}`}),
            el('span', {text: counts.join(' · ')||'暂无记录'}),
          ]),
          el('div', {class: 'wc-month-card-chips'}, chips),
        ]),
      ]);
      card.onclick = e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        month = info.month;
        draw();
        window.scrollTo({top: 0, behavior: 'smooth'});
      };
      return card;
    });

    shell.replaceChildren(head, toolbar, el('section', {class: 'wc-year-grid', 'aria-label': `${year} 年十二个月历总览`}, cards));
  }

  function drawMonthView() {
    document.title = `世界日历 · ${year}年${month}月 · W&W Wiki`;
    syncUrl();
    const {byDate, entries} = buildYearSchedule(year, filter);
    const todayIso = toIsoDate(today.getFullYear(), today.getMonth() + 1, today.getDate());
    const bannerMeta = monthBannerMeta(month,year);
    const prefix = `${year}-${String(month).padStart(2, '0')}-`;
    const off=selectedHolidays().filter(h=>h.start.startsWith(prefix));

    const backYearBtn = el('button', {type: 'button', class: 'wc-nav-btn is-ghost', text: '← 全年总览'});
    const prevBtn = el('button', {type: 'button', class: 'wc-nav-btn', 'aria-label': '上一个月', text: '‹ 上月'});
    const nextBtn = el('button', {type: 'button', class: 'wc-nav-btn', 'aria-label': '下一个月', text: '下月 ›'});
    const todayBtn = el('button', {type: 'button', class: 'wc-nav-btn', text: '本月'});
    const yearPicker = createYearPicker(el, year, nextYear => { year = nextYear; draw(); });

    backYearBtn.onclick = () => { month = 0; draw(); };
    prevBtn.onclick = () => {
      month -= 1;
      if (month < 1) { month = 12; year -= 1; }
      draw();
    };
    nextBtn.onclick = () => {
      month += 1;
      if (month > 12) { month = 1; year += 1; }
      draw();
    };
    todayBtn.onclick = () => {
      year = today.getFullYear();
      month = today.getMonth() + 1;
      draw();
    };

    const toolbar = el('div', {class: 'wc-toolbar'}, [
      el('div', {class: 'wc-nav-group'}, [backYearBtn, prevBtn, yearPicker, nextBtn, todayBtn]),
      makeFilterGroup(),
    ]);

    addScope(toolbar);
    const monthStrip = el('nav', {class: 'wc-month-strip', 'aria-label': '月份快速切换'},
      Array.from({length: 12}, (_, idx) => {
        const m = idx + 1;
        const btn = el('button', {type: 'button', class: 'wc-month-tab', 'aria-current': String(m === month), text: `${m}月`});
        btn.onclick = () => { month = m; draw(); shell.querySelector('.wc-month-tab[aria-current=true]')?.focus({preventScroll:true}); };
        return btn;
      })
    );

    const banner = el('div', {class: 'wc-banner'});
    banner.style.setProperty('--wc-bg', bannerMeta.bg);
    banner.innerHTML = monthBannerHtml(month, year);
    const note=year===2027&&coverNotes[month];
    const credits=note?el('details',{class:'wc-credits'},[
      el('summary',{text:'月画取材 · '+note.theme}),
      el('a',{href:calendarEntryHref(note.id)+'?year=2027&month='+month,text:findCalendarEntry(note.id).title}),
      ...note.sources.map(([text,href])=>el('a',{href,text,target:'_blank',rel:'noopener noreferrer'})),
      el('small',{text:'依据文字记载绘制。配色、构图与细部为插画设计。'})
    ]):null;

    const weekdaysRow = el('div', {class: 'wc-weekdays'}, WEEKDAYS.map(([en, zh]) =>
      el('div', {class: 'wc-weekday'}, [en, el('small', {text: zh})])
    ));

    const firstDayDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const totalCells = Math.ceil((firstDayDow + daysInMonth) / 7) * 7;

    const cells = [];
    for (let slot = 0; slot < totalCells; slot++) {
      const dayNum = slot - firstDayDow + 1;
      if (dayNum < 1 || dayNum > daysInMonth) {
        cells.push(el('div', {class: 'wc-cell is-empty', 'aria-hidden': 'true'}));
        continue;
      }
      const iso = toIsoDate(year, month, dayNum);
      const dayEvents = byDate.get(iso) || [];
      const cell = el('div', {class: 'wc-cell' + (iso === todayIso ? ' is-today' : '') + (dayEvents.length ? ' has-event' : ''), 'data-date': iso});
      cell.append(el('span', {class: 'wc-day-num', text: String(dayNum)}));

      if(year===2027){
        paintedDay(el,cell,iso,dayEvents,off,entryHref);
      }else if (dayEvents.length) {
        const primary = dayEvents[0];
        cell.style.setProperty('--wc-bg', primary.entry.bg || '#f7e5b7');
        if (primary.totalDays > 1 && primary.dayIndex > 0 && slot % 7 !== 0) {
          cell.classList.add('is-span-mid');
        }
        const artWrap = el('div', {class: 'wc-event-art'});
        if(calendarMotif(primary.entry))artWrap.append(el('img',{src:calendarSpot(primary.entry),alt:''}));
        else artWrap.innerHTML = festivalArtSvg(primary.entry.artKey);

        const labelNodes = [primary.entry.title];
        if (primary.totalDays > 1) {
          labelNodes.push(el('span', {class: 'wc-span-tag', text: `${primary.dayIndex + 1}/${primary.totalDays}`}));
        }
        const card = el('a', {
          class: 'wc-event-card',
          href: entryHref(primary.entry),
          title: `${primary.entry.title}（${primary.entry.country || ''}）· ${formatRuleSummary(primary.entry.dateRule)}`,
        }, [
          artWrap,
          el('span', {class: 'wc-event-label'}, labelNodes),
        ]);
        cell.append(card);

        if (dayEvents.length > 1) {
          const extras = el('div', {class: 'wc-secondary-badges'}, dayEvents.slice(1).map(item =>
            el('a', {
              class: 'wc-secondary-pill',
              href: entryHref(item.entry),
              text: item.entry.title,
              title: `${item.entry.title} · ${formatRuleSummary(item.entry.dateRule)}`,
            })
          ));
          cell.append(extras);
        }
      }
      cells.push(cell);
    }

    const calendarScroll = el('div', {class: 'wc-calendar-scroll'}, [
      weekdaysRow,
      el('div', {class: 'wc-grid', role: 'grid', 'aria-label': `${year} 年 ${month} 月日历`}, cells),
    ]);


    const monthItems = entries.filter(({span}) => span.dates.some(d => d.startsWith(prefix)));
    const worldThisMonth = monthItems.filter(({entry}) => entry.category === '世界节庆');
    const festivalsThisMonth = monthItems.filter(({entry}) => (entry.tags || [entry.category]).includes('传统节日'));
    const termsThisMonth = monthItems.filter(({entry}) => (entry.tags || [entry.category]).includes('二十四节气'));

    const renderSummaryList = items => items.length
      ? el('ul', {class: 'wc-footer-list'}, items.map(({entry, span}) => el('li', {}, [
          el('div', {}, [
            el('a', {href: entryHref(entry), text: entry.title}),
            ...(entry.country ? [el('span', {class: 'wc-footer-country', text: entry.country})] : []),
            el('div', {class: 'wc-footer-rule', text: formatRuleSummary(entry.dateRule)}),
          ]),
          el('span', {
            class: 'wc-footer-date',
            text: span.durationDays > 1 ? `${formatShortDate(span.start)}–${formatShortDate(span.end)}` : formatShortDate(span.start),
          }),
        ])))
      : el('p', {class: 'wc-footer-rule', text: '本月暂无此类记录。'});

    const footerSheet=el('section',{class:'wc-footer-sheet','aria-label':'本月节令一览'});
    for(const [name,items] of [['世界节庆',worldThisMonth],['中国传统节日',festivalsThisMonth],['二十四节气',termsThisMonth]]){
      if(items.length)footerSheet.append(el('div',{class:'wc-footer-col'},[
        el('h2',{text:name}),renderSummaryList(items)
      ]));
    }
    if(off.length)footerSheet.append(el('div',{class:'wc-footer-col wc-holiday-section'},[
      el('h2',{text:'公共假期与调休选录 · '+off.length+' 条'}),
      el('p',{class:'wc-footer-rule',text:'休为当地节假日，班为调休上班日。部分日期由法定规则换算，适用人群与实际休息日以当地规定为准。'}),
      holidayList(el,off)
    ]));
    if(!footerSheet.childElementCount)footerSheet.append(el('p',{text:'本月没有符合筛选条件的记录。'}));
    shell.replaceChildren(el('h1',{class:'wc-month-heading',text:year+' 年 '+bannerMeta.zh+' · '+(year===2027?bannerMeta.theme:bannerMeta.en)}),
      toolbar, monthStrip, banner, ...(credits?[credits]:[]), calendarScroll, footerSheet);
  }

  function draw() {
    if(year!==2027&&filter==='公共假期')filter='all';
    page.classList.toggle('wc-storybook',year===2027);
    if (month >= 1 && month <= 12) drawMonthView();
    else drawYearView();
  }

  draw();
}
