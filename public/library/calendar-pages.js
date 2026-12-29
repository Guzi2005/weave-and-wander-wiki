import {createArticleToc,heritageReference} from './article-toc.js';
import {breadcrumb} from './breadcrumb.js';
import {CALENDAR_ENTRIES, calendarEntryHref, findCalendarEntry} from './calendar-data.js';
import {resolveFestivalDates, formatRuleSummary, toIsoDate} from './calendar-rules.js';
import {festivalArtSvg, monthBannerHtml, monthBannerMeta, MONTHS_INFO} from './calendar-art.js';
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
  ['传统节日', '中国传统节日'],
  ['二十四节气', '二十四节气'],
];

const YEAR_RANGE = [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031];

function ensureCalendarCss() {
  if (document.querySelector('link[href*="/library/calendar.css"]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/library/calendar.css';
  document.head.append(link);
}

function buildYearSchedule(year, filter = 'all') {
  const byDate = new Map();
  const entries = [];
  for (const entry of CALENDAR_ENTRIES) {
    if (filter !== 'all' && !(entry.tags || [entry.category]).includes(filter)) continue;
    const span = resolveFestivalDates(entry, year);
    if (!span) continue;
    entries.push({entry, span});
    span.dates.forEach((iso, idx) => {
      if (!byDate.has(iso)) byDate.set(iso, []);
      byDate.get(iso).push({
        entry,
        span,
        dayIndex: idx,
        totalDays: span.durationDays,
      });
    });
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

function renderEntryDetail({view, el, api, isStale, token, entry, year}) {
  const page = el('article', {class: 'research-page research-detail wc-page'});
  page.append(breadcrumb(el, ['研究资料', '#/research'], ['世界日历', '#/research/calendar'], entry.title));
  document.title = `${entry.title} · 世界日历 · W&W Wiki`;

  const span = resolveFestivalDates(entry, year);
  const hero = el('header', {class: 'wc-entry-hero'});
  hero.style.setProperty('--wc-bg', entry.bg || '#f8efe0');

  const artBox = el('div', {class: 'wc-entry-art-box'});
  artBox.innerHTML = festivalArtSvg(entry.artKey);

  const head = el('div', {class: 'wc-entry-head'}, [
    el('h1', {text: entry.title}),
    ...(entry.names?.[0]?.text ? [el('p', {class: 'wc-entry-en', text: entry.names[0].text})] : []),
    el('div', {class: 'wc-entry-tags'}, (entry.tags || [entry.category]).map(t => el('span', {class: 'wc-entry-tag', text: t}))),
  ]);
  hero.append(artBox, head);

  const facts = el('dl', {class: 'wc-entry-facts'});
  const addFact = (label, content) => {
    facts.append(el('dt', {text: label}));
    facts.append(typeof content === 'string' ? el('dd', {text: content}) : el('dd', {}, [content]));
  };
  addFact('日期计算规则', formatRuleSummary(entry.dateRule));
  if (span) addFact(`${year} 年公历日期`, formatRangeText(span));
  if (entry.country && entry.regionId) {
    addFact('关联国家 / 地区', el('a', {href: '#/region/' + encodeURIComponent(entry.regionId), text: entry.country}));
  } else if (entry.country) {
    addFact('关联国家 / 地区', entry.country);
  }

  if (span) {
    const month = Number(span.start.split('-')[1]);
    addFact('在月历中查看', el('a', {href: `#/research/calendar?year=${year}&month=${month}`, text: `${year} 年 ${month} 月月历 →`}));
  }

  const summarySec = el('section', {class: 'wc-entry-section', 'data-ai-section': `${entry.id}:summary`}, [
    el('h2', {text: '节俗概要'}),
    el('p', {text: entry.summary}),
  ]);
  const costumeSec = el('section', {class: 'wc-entry-section', 'data-ai-section': `${entry.id}:costume`}, [
    el('h2', {text: '服饰与器物风尚'}),
    el('p', {text: entry.costumeNote || '相关节令服饰与器物材料持续增补中。'}),
  ]);
  const refsSec = el('section', {class: 'wc-entry-section'}, [
    el('h2', {text: '关联图像与引用词条'}),
    el('p', {class: 'wc-footer-rule', text: '正在检索引用本节日的图像与档案…'}),
  ]);

  page.append(hero, facts, summarySec, costumeSec, refsSec);
  if(entry.ichId){
    page.insertAdjacentHTML('beforeend',heritageReference([{id:entry.ichId,title:entry.title}]));
    view.replaceChildren(el('div',{class:'research-article-layout'},[page]));
    const toc=createArticleToc([]);
    toc.mount('calendar:'+entry.id,page);
    window.addEventListener('hashchange',()=>toc.cleanup(),{once:true});
  }else view.replaceChildren(page);

  Promise.all([
    loadMediaAnnotations().catch(() => ({})),
    api('/api/library/bootstrap').catch(() => null),
    entry.ichId ? fetch('/assets/ich-photos/photos.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})) : Promise.resolve({}),
  ]).then(([annotations, bootstrap, ichPhotos]) => {
    if (isStale(token) || !refsSec.isConnected) return;
    const records = bootstrap?.data?.records || [];
    const resources = withResearchPresets(bootstrap?.data?.researchResources || []);
    const allImages = [...recordImages(records, annotations), ...exhibitionImages(resources, annotations)];
    const matchedImages = allImages.filter(img => img.festivalIds?.includes(entry.id));

    // Also include archival UNESCO photos for this ICH festival entry!
    const ichImgList = entry.ichId && Array.isArray(ichPhotos?.[entry.ichId])
      ? ichPhotos[entry.ichId].slice(0, 6).map((p, idx) => ({
          cover: `/assets/ich-photos/images/${p.id}.webp`,
          title: `${entry.title} · 非遗图档 ${idx + 1}`,
          href: `#/research/techniques/element/${encodeURIComponent(entry.ichId)}?photo=${encodeURIComponent(p.id)}`,
        }))
      : [];

    const combinedImages = [...matchedImages, ...ichImgList];
    const matchedRecords = records.filter(r => (r.festivalIds || r.festival_ids || []).includes(entry.id));

    const body = [];
    if (combinedImages.length) {
      body.push(el('div', {class: 'wc-ref-grid'}, combinedImages.map(img =>
        el('a', {class: 'wc-ref-card', href: img.href}, [
          el('img', {src: img.cover, alt: '', loading: 'lazy', decoding: 'async'}),
          el('span', {text: img.title}),
        ])
      )));
    }
    if (matchedRecords.length) {
      body.push(el('ul', {class: 'wc-footer-list'}, matchedRecords.map(r =>
        el('li', {}, [el('a', {href: '#/asset/' + encodeURIComponent(r.id), text: r.title})])
      )));
    }
    if (!body.length) {
      body.push(el('p', {class: 'wc-footer-rule', text: '暂未关联具体图像或词条，管理员可在后台「图像管理」智能表格中为照片勾选此节日。'}));
    }
    refsSec.replaceChildren(el('h2', {text: '关联图像与引用词条'}), ...body);
  });
}

export async function renderCalendar({view, el, api, setNavCurrent, params, pathPart, isStale, token}) {
  setNavCurrent('research');
  ensureCalendarCss();

  const parts = pathPart.split('/');
  const today = new Date();
  const defaultYear = 2026;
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
    renderEntryDetail({view, el, api, isStale, token, entry, year});
    return;
  }

  const reqMonth = parseInt(params.get('month'), 10);
  // Entering from Research Tab (#/research/calendar with no month) opens the 12-header Year View!
  let month = reqMonth >= 1 && reqMonth <= 12 ? reqMonth : 0;
  let filter = FILTERS.some(([k]) => k === params.get('filter')) ? params.get('filter') : 'all';

  const page = el('article', {class: 'research-page wc-page'});
  const shell = el('div');
  page.append(breadcrumb(el, ['研究资料', '#/research'], '世界日历'), shell);
  view.replaceChildren(page);

  function syncUrl() {
    const q = new URLSearchParams();
    if (year !== defaultYear) q.set('year', String(year));
    if (month >= 1 && month <= 12) q.set('month', String(month));
    if (filter !== 'all') q.set('filter', filter);
    const qs = q.toString();
    const nextHash = '#/research/calendar' + (qs ? '?' + qs : '');
    if (location.hash !== nextHash) history.replaceState(history.state, '', nextHash);
  }

  function makeFilterGroup() {
    return el('div', {class: 'wc-filters', role: 'group', 'aria-label': '筛选节令类型'},
      FILTERS.map(([key, label]) => {
        const btn = el('button', {type: 'button', class: 'wc-filter-btn', 'aria-pressed': String(filter === key), text: label});
        btn.onclick = () => { filter = key; draw(); };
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
        el('p', {class: 'wc-year-sub', text: '按月翻阅世界各地的传统节庆、非遗游行与二十四节气，点击任意月份卡头展开月历。'}),
      ]),
    ]);

    const toolbar = el('div', {class: 'wc-toolbar'}, [
      el('div', {class: 'wc-nav-group'}, [yearPicker, jumpToday]),
      makeFilterGroup(),
    ]);

    const cards = MONTHS_INFO.map(info => {
      const prefix = `${year}-${String(info.month).padStart(2, '0')}-`;
      const monthItems = entries.filter(({span}) => span.dates.some(d => d.startsWith(prefix)));
      const art = el('div', {class: 'wc-month-card-art'});
      art.style.setProperty('--wc-bg', info.bg);
      art.append(el('img', {src: info.img, alt: `${year} 年 ${info.zh} · ${info.en}`, loading: info.month <= 6 ? 'eager' : 'lazy', decoding: 'async'}));

      const chips = monthItems.slice(0, 5).map(({entry}) => el('span', {class: 'wc-month-card-chip', text: entry.title}));
      if (monthItems.length > 5) chips.push(el('span', {class: 'wc-month-card-chip', text: `等 ${monthItems.length} 项`}));

      const card = el('a', {
        class: 'wc-month-card',
        href: `#/research/calendar?year=${year}&month=${info.month}${filter !== 'all' ? '&filter=' + encodeURIComponent(filter) : ''}`,
      }, [
        art,
        el('div', {class: 'wc-month-card-body'}, [
          el('div', {class: 'wc-month-card-top'}, [
            el('strong', {text: `${info.zh} · ${info.en}`}),
            el('span', {text: `${monthItems.length} 项节令`}),
          ]),
          el('div', {class: 'wc-month-card-chips'}, chips.length ? chips : [el('span', {class: 'wc-month-card-chip', text: info.theme})]),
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
    const bannerMeta = monthBannerMeta(month);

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

    const monthStrip = el('nav', {class: 'wc-month-strip', 'aria-label': '月份快速切换'},
      Array.from({length: 12}, (_, idx) => {
        const m = idx + 1;
        const btn = el('button', {type: 'button', class: 'wc-month-tab', 'aria-current': String(m === month), text: `${m}月`});
        btn.onclick = () => { month = m; draw(); };
        return btn;
      })
    );

    const banner = el('div', {class: 'wc-banner'});
    banner.style.setProperty('--wc-bg', bannerMeta.bg);
    banner.innerHTML = monthBannerHtml(month, year);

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

      if (dayEvents.length) {
        const primary = dayEvents[0];
        cell.style.setProperty('--wc-bg', primary.entry.bg || '#f7e5b7');
        if (primary.totalDays > 1 && primary.dayIndex > 0 && slot % 7 !== 0) {
          cell.classList.add('is-span-mid');
        }
        const artWrap = el('div', {class: 'wc-event-art'});
        artWrap.innerHTML = festivalArtSvg(primary.entry.artKey);

        const labelNodes = [primary.entry.title];
        if (primary.totalDays > 1) {
          labelNodes.push(el('span', {class: 'wc-span-tag', text: `${primary.dayIndex + 1}/${primary.totalDays}`}));
        }
        const card = el('a', {
          class: 'wc-event-card',
          href: calendarEntryHref(primary.entry.id),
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
              href: calendarEntryHref(item.entry.id),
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

    const prefix = `${year}-${String(month).padStart(2, '0')}-`;
    const monthItems = entries.filter(({span}) => span.dates.some(d => d.startsWith(prefix)));
    const worldThisMonth = monthItems.filter(({entry}) => entry.category === '世界节庆');
    const festivalsThisMonth = monthItems.filter(({entry}) => (entry.tags || [entry.category]).includes('传统节日'));
    const termsThisMonth = monthItems.filter(({entry}) => (entry.tags || [entry.category]).includes('二十四节气'));

    const renderSummaryList = items => items.length
      ? el('ul', {class: 'wc-footer-list'}, items.map(({entry, span}) => el('li', {}, [
          el('div', {}, [
            el('a', {href: calendarEntryHref(entry.id), text: entry.title}),
            ...(entry.country && entry.category === '世界节庆' ? [el('span', {class: 'wc-footer-country', text: entry.country})] : []),
            el('div', {class: 'wc-footer-rule', text: formatRuleSummary(entry.dateRule)}),
          ]),
          el('span', {
            class: 'wc-footer-date',
            text: span.durationDays > 1 ? `${formatShortDate(span.start)}–${formatShortDate(span.end)}` : formatShortDate(span.start),
          }),
        ])))
      : el('p', {class: 'wc-footer-rule', text: '本月暂无此类记录。'});

    const footerCols = [];
    if (worldThisMonth.length || filter === '世界节庆') {
      footerCols.push(el('div', {class: 'wc-footer-col'}, [
        el('h2', {text: '世界节庆（馆藏非遗）'}),el('div',{class:'mp-card-tags'},[el('span',{class:'ap-bookmark-tag',text:`${month} 月`})]),
        renderSummaryList(worldThisMonth),
      ]));
    }
    footerCols.push(
      el('div', {class: 'wc-footer-col'}, [
        el('h2', {text: '中国传统节日'}),el('div',{class:'mp-card-tags'},[el('span',{class:'ap-bookmark-tag',text:`${month} 月`})]),
        renderSummaryList(festivalsThisMonth),
      ]),
      el('div', {class: 'wc-footer-col'}, [
        el('h2', {text: '二十四节气'}),el('div',{class:'mp-card-tags'},[el('span',{class:'ap-bookmark-tag',text:`${month} 月`})]),
        renderSummaryList(termsThisMonth),
      ])
    );

    const footerSheet = el('section', {class: 'wc-footer-sheet', 'aria-label': '本月节令一览'}, footerCols);

    shell.replaceChildren(toolbar, monthStrip, banner, calendarScroll, footerSheet);
  }

  function draw() {
    if (month >= 1 && month <= 12) drawMonthView();
    else drawYearView();
  }

  draw();
}
