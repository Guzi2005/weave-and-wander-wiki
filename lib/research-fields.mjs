import {institutionTypes} from '../public/library/institution-categories.js';

const LIMITS = {
  title: 120,
  notes: 4000,
  short: 200,       // place / date_text / culture 等短字段
  url: 500,
  observation: 500,
  maxObservations: 50,
};

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

function assertString(value, field, max, { optional = true } = {}) {
  if (value === undefined || value === null) {
    if (optional) return null;
    throw new ValidationError(`字段 ${field} 不能为空`);
  }
  if (typeof value !== 'string') throw new ValidationError(`字段 ${field} 必须是字符串`);
  const trimmed = value.trim();
  if (!trimmed && !optional) throw new ValidationError(`字段 ${field} 不能为空`);
  if (trimmed.length > max) throw new ValidationError(`字段 ${field} 超过长度上限 ${max}`);
  return trimmed === '' ? null : trimmed;
}

function assertUrl(value) {
  const url = assertString(value, 'source_url', LIMITS.url);
  if (url === null) return null;
  try {
    if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error();
  } catch {
    throw new ValidationError('source_url 必须是有效的 http:// 或 https:// 网址；没有出处时请留空');
  }
  return url;
}

function assertChoice(value, field, choices, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (!choices.includes(value)) throw new ValidationError(`字段 ${field} 必须是：${choices.join(' / ')}`);
  return value;
}

function assertNames(names) {
  if (names == null) return [];
  if (!Array.isArray(names) || names.length > 50) throw new ValidationError('多语种名称须为不超过 50 项的列表');
  return names.map((name,index) => {
    const lang=assertString(name?.lang, `名称 ${index+1} 的语种`, 64, {optional:false});
    const text=assertString(name?.text, `名称 ${index+1}`, LIMITS.short, {optional:false});
    try {
      return {lang:Intl.getCanonicalLocales(lang)[0],text};
    } catch {
      throw new ValidationError(`第 ${index+1} 个名称的语种代码无效`);
    }
  });
}

export const researchCoverPath = /^\/(?:assets\/(?:[a-zA-Z0-9_-]+\/)*|media\/)[a-zA-Z0-9_-][a-zA-Z0-9._-]*\.(?:png|jpe?g|webp|gif|avif)$/i;

function researchFields(input, records) {
  const kind = assertChoice(input.kind, 'kind', ['institutions', 'exhibitions', 'websites'], null);
  if (!kind) throw new ValidationError('请选择研究资料类别');
  const field = (name, limit) => assertString(input[name], name, limit) || '';
  const cover = field('cover', 500);
  if (cover && !researchCoverPath.test(cover)) throw new ValidationError('请选择已上传的封面图片');
  function refs(name, valid) {
    const values = input[name] ?? [];
    if (!Array.isArray(values) || values.length > 500 || values.some(v => typeof v !== 'string' || v.length > 600 || !valid(v)))
      throw new ValidationError('资料关联无效：' + name);
    return [...new Set(values)];
  }
  function validNodeRef(value) {
    if(/^#\/region\/world-\d{3}\/adm1\/[a-z]{2}-[a-z0-9]+$/.test(value))return true;
    if(/^#\/region\/world-\d{3}(?:-[a-zA-Z0-9]+)*$/.test(value))return true;
    const match = /^#\/atlas\/(ethnic|region|category)\/([^/?#\s]+)$/.exec(value);
    if (!match) return false;
    try {
      return Boolean(decodeURIComponent(match[2]).trim());
    } catch {
      return false;
    }
  }
  function date(name) {
    const value = field(name, 10);
    if (!value || kind !== 'exhibitions') return '';
    const parsed = new Date(value + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(value))
      throw new ValidationError('展期日期无效');
    return value;
  }
  const startDate = date('startDate'), endDate = date('endDate');
  if (startDate && endDate && startDate > endDate) throw new ValidationError('结束日期早于开始日期');
  return {
    kind, title: assertString(input.title, 'title', LIMITS.title, {optional:false}),
    summary: field('summary', LIMITS.notes), cover, url: assertUrl(input.url) || '',
    institutionType: kind === 'institutions' ? assertChoice(input.institutionType, 'institutionType', institutionTypes, '博物馆') : '',
    place: field('place', LIMITS.short), host: kind === 'exhibitions' ? field('host', LIMITS.short) : '', startDate, endDate,
    ensembleIds: refs('ensembleIds', value => records.some(r => r.id === value && r.record_type === 'ensemble')),
    nodeRefs: refs('nodeRefs', validNodeRef),
  };
}

export {LIMITS,assertString,assertChoice,assertUrl,assertNames,researchFields};
