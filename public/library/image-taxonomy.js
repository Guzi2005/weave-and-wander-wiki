import {mediaIdentity} from './media-identity.js';
export const IMAGE_KINDS = {
  photo: '照片',
  pattern: '纹样',
  drawing: '图纸',
};

export const PHOTO_TONES = {
  color: '彩色照片',
  monochrome: '单色照片',
};

const PATTERN_COLLECTIONS = new Set([
  'pattern_book_hqs_2021',
  'jp_sakura',
  'black-silk',
  'kamon',
]);

const DRAWING_RE = /裁剪|结构图|样图|线图|图纸|制图|示意|展开图|平面图|尺寸图|制作工序|折叠式|模型预览|blueprint|diagram|pattern-sheet/i;
const PATTERN_RE = /纹样|纹饰|家纹|家紋|图案|印花|刺绣纹|樱纹|crest|kamon|motif/i;
const MONO_RE = /黑白|单色|旧照|历史照片|老照片|影印|素描|monochrome|black[- ]?and[- ]?white|b&w|grayscale|archival/i;
const LSYI_MONO_PHOTO_PAGES = new Set([14, 27, 37, 41, 45, 58, 62, 68]);

export function normalizeAnnotation(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const path = typeof raw.path === 'string' ? mediaIdentity(raw.path.trim()) : '';
  if (!path || path.length > 512) return null;
  const imageKind = Object.hasOwn(IMAGE_KINDS, raw.imageKind) ? raw.imageKind : '';
  const photoTone = imageKind === 'photo' && Object.hasOwn(PHOTO_TONES, raw.photoTone) ? raw.photoTone : '';
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 160) : '';
  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 400) : '';
  const rawFestivals = Array.isArray(raw.festivalIds) ? raw.festivalIds : [];
  const festivalIds = [...new Set(
    rawFestivals
      .filter(id => typeof id === 'string' && /^[a-z0-9-]{2,80}$/.test(id.trim()))
      .map(id => id.trim())
  )].slice(0, 24);
  return {path, imageKind, photoTone, title, festivalIds, note};
}

export function inferImageKind({record, entry, source, path = '', title = '', label = ''} = {}) {
  const col = record?.collection_id || '';
  const role = entry?.role || '';
  const text = [title, label, record?.title, record?.category, path].filter(Boolean).join(' ');

  if (record?.blackSilk || PATTERN_COLLECTIONS.has(col) || record?.category === '纹样' || /\/assets\/patterns\//i.test(path)) {
    return {imageKind: 'pattern', photoTone: ''};
  }
  if (role === 'generated_concept' || role === 'drawing' || role === 'diagram' || role === 'blueprint' || DRAWING_RE.test(text)) {
    return {imageKind: 'drawing', photoTone: ''};
  }
  if (col === 'liangshan_yi_1985') {
    if (PATTERN_RE.test([title, label, record?.title].filter(Boolean).join(' '))) {
      return {imageKind: 'pattern', photoTone: ''};
    }
    const pageMatch = /P(\d+)/i.exec(record?.id || '') || /lsyi-p(\d+)/i.exec(path);
    const pageNum = pageMatch ? Number(pageMatch[1]) : 0;
    if (pageNum >= 9 && pageNum <= 12) return {imageKind: 'photo', photoTone: 'color'};
    if (LSYI_MONO_PHOTO_PAGES.has(pageNum) && !/制作工序|帽子（/.test(title || record?.title || '')) {
      return {imageKind: 'photo', photoTone: 'monochrome'};
    }
    return {imageKind: 'drawing', photoTone: ''};
  }
  if (source === 'exhibitions' || source === 'unesco') {
    // UNESCO 影像的标题恒为「项目名 · 序号」，项目名里的「黑白」等词说的是节庆或题材而不是画面色彩，
    // 例如「哥伦比亚帕斯托黑白狂欢节」的全部照片会被误判成单色照，所以这里只看文件路径与图注。
    const toneText = source === 'unesco' ? [path, label].filter(Boolean).join(' ') : text;
    return {imageKind: 'photo', photoTone: MONO_RE.test(toneText) ? 'monochrome' : 'color'};
  }
  if (col === 'mosuo_photo_001' || col === 'mosuo_video_002' || col === 'ukrainian_photo_001' || col === 'limis' || col === 'digitaltmuseum' || col === 'fourdculture') {
    return {imageKind: 'photo', photoTone: MONO_RE.test(text) ? 'monochrome' : 'color'};
  }
  if (PATTERN_RE.test([entry?.label, title].filter(Boolean).join(' ')) && !/照片|摄影|实拍|合影|穿戴/.test(text)) {
    return {imageKind: 'pattern', photoTone: ''};
  }
  return {imageKind: 'photo', photoTone: MONO_RE.test(text) ? 'monochrome' : 'color'};
}

export function classifyImage(ctx = {}) {
  const inferred = inferImageKind(ctx);
  const ann = ctx.annotation || null;
  const imageKind = ann?.imageKind && Object.hasOwn(IMAGE_KINDS, ann.imageKind) ? ann.imageKind : inferred.imageKind;
  const photoTone = imageKind === 'photo'
    ? (ann?.photoTone && Object.hasOwn(PHOTO_TONES, ann.photoTone) ? ann.photoTone : (inferred.photoTone || 'color'))
    : '';
  return {
    imageKind,
    photoTone,
    festivalIds: Array.isArray(ann?.festivalIds) ? ann.festivalIds : [],
    note: ann?.note || '',
    titleOverride: ann?.title || '',
    annotated: Boolean(ann && (ann.imageKind || ann.photoTone || ann.title || ann.note || ann.festivalIds?.length)),
  };
}

export function imageKindLabel(imageKind, photoTone = '') {
  if (imageKind === 'photo') return PHOTO_TONES[photoTone] || IMAGE_KINDS.photo;
  return IMAGE_KINDS[imageKind] || '图像';
}

export function imageKindBadge(imageKind, photoTone = '') {
  if (imageKind === 'photo') return photoTone === 'monochrome' ? '单色照' : '彩照';
  if (imageKind === 'pattern') return '纹样';
  if (imageKind === 'drawing') return '图纸';
  return '';
}

let cachedAnnotationsPromise = null;

export function invalidateMediaAnnotationsCache() {
  cachedAnnotationsPromise = null;
}

export function loadMediaAnnotations({fresh = false} = {}) {
  if (fresh) cachedAnnotationsPromise = null;
  return cachedAnnotationsPromise ??= fetch('/api/media-annotations', {cache: 'no-store'})
    .then(r => (r.ok ? r.json() : {annotations: {}}))
    .then(data => data?.annotations || {})
    .catch(() => ({}));
}
