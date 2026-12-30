// World Calendar date rule resolver: supports Gregorian, nth-weekday, Chinese Lunar,
// Lunar Eve, astronomical 24 Solar Terms (CST UTC+8), Gregorian Easter-offset movable feasts,
// and multi-year lookup tables for non-Gregorian calendars (e.g. Hindu lunisolar Deepavali).

const pad2 = n => String(n).padStart(2, '0');
export const toIsoDate = (y, m, d) => `${y}-${pad2(m)}-${pad2(d)}`;

export function addDaysIso(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

// Anonymous Gregorian algorithm for Western Easter Sunday (valid for all Gregorian years).
export function resolveEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return toIsoDate(year, month, day);
}

function sunApparentLongitude(jd) {
  const T = (jd - 2451545.0) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + 0.0003032 * T)) % 360;
  const M = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * Math.PI / 180;
  const C = (1.914602 - T * (0.004817 + 0.000014 * T)) * Math.sin(M)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * M)
    + (0.000289 * Math.sin(3 * M));
  const omega = (125.04 - 1934.136 * T) * Math.PI / 180;
  return (((L0 + C - 0.00569 - 0.00478 * Math.sin(omega)) % 360) + 360) % 360;
}

// termIndex 0..23: 小寒(285°) .. 冬至(270°) within Gregorian calendar year (CST UTC+8).
export function resolveSolarTermDate(year, termIndex, longitude) {
  const target = Number.isFinite(longitude) ? ((longitude % 360) + 360) % 360 : (285 + termIndex * 15) % 360;
  const jan1Jd = Date.UTC(year, 0, 1, 0, 0, 0) / 86400000 + 2440587.5;
  let jd = jan1Jd + termIndex * 15.22 + 4.5;
  for (let i = 0; i < 14; i++) {
    let diff = sunApparentLongitude(jd) - target;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    jd -= diff / 0.985647;
  }
  const cstMs = (jd - 2440587.5) * 86400000 + 8 * 3600000;
  const dt = new Date(cstMs);
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

const LUNAR_MONTH_MAP = {
  '正月': 1, '一月': 1, '二月': 2, '三月': 3, '四月': 4, '五月': 5, '六月': 6,
  '七月': 7, '八月': 8, '九月': 9, '十月': 10, '十一月': 11, '冬月': 11, '十二月': 12, '腊月': 12,
};

const lunarYearCache = new Map();
// Hong Kong Observatory, 2027 Gregorian–Lunar Calendar Conversion Table, p.1.
// ICU releases disagree on the new moon near midnight in February.
export const almanac2027='https://www.hko.gov.hk/tc/gts/time/calendar/pdf/files/2027.pdf';
const firstDays2027=['01-08','02-06','03-08','04-07','05-06','06-05','07-04',
  '08-02','09-01','09-30','10-29','11-28','12-28'].map(md=>'2027-'+md);

function buildLunarYearIndex(year) {
  if (lunarYearCache.has(year)) return lunarYearCache.get(year);
  const fmt = new Intl.DateTimeFormat('zh-u-ca-chinese', {month: 'numeric', day: 'numeric', timeZone: 'Asia/Shanghai'});
  const byKey = new Map();
  let eveIso = null;
  let prevIso = null;
  for (let dt = new Date(Date.UTC(year, 0, 1, 4)); dt.getUTCFullYear() === year; dt.setUTCDate(dt.getUTCDate() + 1)) {
    const parts = Object.fromEntries(fmt.formatToParts(dt).map(p => [p.type, p.value]));
    const rawMonth = String(parts.month || '');
    const isLeap = rawMonth.includes('闰') || rawMonth.toLowerCase().includes('bis');
    const cleaned = rawMonth.replace(/^闰/, '');
    const monthNum = LUNAR_MONTH_MAP[cleaned] || parseInt(cleaned, 10);
    const dayNum = parseInt(String(parts.day || ''), 10);
    const iso = toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
    if (!isLeap && Number.isFinite(monthNum) && Number.isFinite(dayNum)) {
      const key = `${monthNum}-${dayNum}`;
      if (!byKey.has(key)) byKey.set(key, iso);
      if (monthNum === 1 && dayNum === 1 && prevIso) eveIso = prevIso;
    }
    prevIso = iso;
  }
  const index = {byKey, eveIso};
  lunarYearCache.set(year, index);
  return index;
}

export function resolveLunarDate(year, month, day) {
  if(year===2027){
    const i=month===12?0:month;
    if(!Number.isInteger(i)||month<1||month>12||!Number.isInteger(day)||day<1)return null;
    const iso=addDaysIso(firstDays2027[i],day-1);
    return iso<firstDays2027[i+1]?iso:null;
  }
  return buildLunarYearIndex(year).byKey.get(`${month}-${day}`) || null;
}

export function resolveLunarEveDate(year) {
  if(year===2027)return addDaysIso(firstDays2027[1],-1);
  return buildLunarYearIndex(year).eveIso || null;
}

export function resolveNthWeekday(year, month, weekday, nth) {
  if (nth > 0) {
    const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const offset = (weekday - firstDow + 7) % 7;
    const day = 1 + offset + (nth - 1) * 7;
    const check = new Date(Date.UTC(year, month - 1, day));
    if (check.getUTCMonth() !== month - 1) return null;
    return toIsoDate(year, month, day);
  }
  if (nth < 0) {
    const lastDate = new Date(Date.UTC(year, month, 0));
    const lastDay = lastDate.getUTCDate();
    const lastDow = lastDate.getUTCDay();
    const back = (lastDow - weekday + 7) % 7;
    const day = lastDay - back + (nth + 1) * 7;
    if (day < 1) return null;
    return toIsoDate(year, month, day);
  }
  return null;
}

export function resolveFestivalDates(entry, year = 2026) {
  if(entry?.edition && entry.edition!==year)return null;
  const rule = entry?.dateRule;
  if (!rule || typeof rule !== 'object') return null;
  let start = null;
  if (rule.type === 'gregorian') {
    start = toIsoDate(year, rule.month, rule.day);
  } else if (rule.type === 'nth-weekday') {
    start = resolveNthWeekday(year, rule.month, rule.weekday, rule.nth);
  } else if (rule.type === 'lunar') {
    start = resolveLunarDate(year, rule.month, rule.day);
  } else if (rule.type === 'lunar-eve') {
    start = resolveLunarEveDate(year);
  } else if (rule.type === 'solar-term') {
    start = resolveSolarTermDate(year, rule.termIndex, rule.longitude);
  } else if (rule.type === 'easter-offset') {
    start = addDaysIso(resolveEasterSunday(year), rule.easterDelta || 0);
  } else if (rule.type === 'yearly-table') {
    start = rule.datesByYear?.[String(year)] || null;
  }
  if (!start) return null;
  if (Number.isInteger(rule.offsetDays) && rule.offsetDays !== 0) {
    start = addDaysIso(start, rule.offsetDays);
  }
  const durationDays = Math.max(1, Math.min(15, Number.isInteger(rule.durationDays) ? rule.durationDays : 1));
  const dates = [];
  for (let i = 0; i < durationDays; i++) {
    dates.push(addDaysIso(start, i));
  }
  return {
    start,
    end: dates[dates.length - 1],
    dates,
    durationDays,
  };
}

const WEEKDAY_NAMES = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
const LUNAR_MONTH_LABELS = ['', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
const LUNAR_DAY_LABELS = [
  '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

export function formatRuleSummary(rule) {
  if (!rule) return '';
  if (rule.label) return rule.label;
  const span = rule.durationDays > 1 ? `（跨 ${rule.durationDays} 日）` : '';
  if (rule.type === 'gregorian') return `公历 ${rule.month} 月 ${rule.day} 日${span}`;
  if (rule.type === 'nth-weekday') {
    const ord = rule.nth === -1 ? '最后一个' : `第 ${rule.nth} 个`;
    return `公历 ${rule.month} 月${ord}${WEEKDAY_NAMES[rule.weekday] || ''}${span}`;
  }
  if (rule.type === 'lunar-eve') return `农历腊月最后一日（除夕）${span}`;
  if (rule.type === 'lunar') {
    return `农历${LUNAR_MONTH_LABELS[rule.month] || rule.month + '月'}${LUNAR_DAY_LABELS[rule.day] || rule.day + '日'}${span}`;
  }
  if (rule.type === 'solar-term') {
    const base = `太阳黄经 ${rule.longitude ?? (285 + rule.termIndex * 15) % 360}°`;
    if (rule.offsetDays === -1) return `清明前一日（${base} 减 1 日）`;
    return `${base}${span}`;
  }
  if (rule.type === 'easter-offset') {
    const d = rule.easterDelta || 0;
    return (d < 0 ? `复活节前第 ${Math.abs(d)} 日` : d > 0 ? `复活节后第 ${d} 日` : '公历复活节主日') + span;
  }
  return '';
}
