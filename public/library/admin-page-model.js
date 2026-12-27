import {atlasRecords} from '../atlas.js';
import {buildRelations} from './relations.js';
import {connectCatalog} from './catalog-links.js';
import {withResearchPresets} from './research-presets.js';
import {researchEntryHref} from './research-routes.js';
import {techniques} from './technique-catalog.js';
import {CALENDAR_ENTRIES, calendarEntryHref} from './calendar-data.js';
import {LIBRARY_TAGS} from './tag-vocabulary.js';
import {PAGE_TYPES, PAGE_CATEGORIES, PAGE_STATUSES, TAG_COLORS, tagColor} from './admin-page-fields.js';

export {PAGE_TYPES, PAGE_CATEGORIES, PAGE_STATUSES, TAG_COLORS, tagColor};

const typeNames = {
  websites: '网站', exhibitions: '展览', institutions: '机构',
  book: '图书', record: '展品', ensemble: '展品', component: '展品', pattern: '展品',
  ichElement: '技艺', technique: '技艺',
};
const categoryNames = {topic: '专题', ethnic: '民族', region: '地域', category: '服饰类别', calendar: '节日'};
const managedFields = ['category', 'status', 'tags', 'sourceUrl', 'excerpt', 'notes', 'uncertainties', 'attachments', 'links', 'revision', 'updatedAt', 'collectedAt', 'imageUrls', 'ai', 'intake'];

function imagePath(value) {
  return typeof value === 'string' && /^\/(?:assets|media|experience)\/(?:[\w-]+\/)*[\w.-]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(value) ? value : '';
}

export function buildPageCatalog(bootstrap, resources = [], relations = [], edits = []) {
  const research = withResearchPresets(resources);
  const records = atlasRecords(bootstrap);
  const recordByHref = new Map(records.map(row => ['#/asset/' + encodeURIComponent(row.id), row]));
  const resourceByHref = new Map(research.map(row => ['#/research/item/' + encodeURIComponent(row.id), row]));
  const calendarByHref = new Map(CALENDAR_ENTRIES.map(row => [calendarEntryHref(row.id), row]));
  const tagNames = new Map((bootstrap.state?.trees || LIBRARY_TAGS).map(tag => [tag.id, tag.label]));
  const canonical = href => resourceByHref.has(href) ? researchEntryHref(resourceByHref.get(href)) : href;
  const graph = buildRelations(bootstrap, research, undefined, relations);
  connectCatalog(graph,edits);
  const rows = new Map();
  for (const node of graph.values()) {
    const record = recordByHref.get(node.href);
    const resource = resourceByHref.get(node.href);
    const calendar = calendarByHref.get(node.href);
    const type = typeNames[node.kind] || '页面';
    const proposedCategory = categoryNames[node.kind] || resource?.institutionType || record?.category || '';
    const asset = bootstrap.data.assets?.[record?.id];
    const cover = [resource?.cover, record?.cover, asset?.cover, ...(record?.media || []).map(item => item.path)].map(imagePath).find(Boolean) || '';
    const id = canonical(node.href);
    rows.set(id, {
      id, href: id, title: node.label, type,
      category: PAGE_CATEGORIES[type].includes(proposedCategory) ? proposedCategory : '',
      status: '已录入', published: true, revision: 0,
      tags: [...new Set([...(record?._tagIds || []).map(tag => tagNames.get(tag)).filter(Boolean), ...(calendar?.tags || [])])],
      sourceUrl: resource?.url || record?.source?.url || '', cover,
      excerpt: resource?.summary || '', notes: '', uncertainties: '', attachments: [],
      links: node.edges.filter(edge => !edge.reverse).map(edge => ({target: canonical(edge.href), label: edge.label})),
      updatedAt: record?.updated_at || resource?.updated_at || '',
    });
  }
  for (const technique of techniques) {
    const links = [...(technique.regions || []).map(id => ({target: '#/region/' + encodeURIComponent(id), label: '相关地域'})),
      ...(technique.ethnicities || []).map(id => ({target: '#/ethnic/' + encodeURIComponent(id), label: '相关民族'}))];
    rows.set(technique.href, {
      id: technique.href, href: technique.href, title: technique.title, type: '技艺', category: '',
      status: '已录入', tags: [], sourceUrl: '', excerpt: '', notes: '', uncertainties: '',
      attachments: [], links, cover: imagePath(technique.cover), published: true, revision: 0, updatedAt: '',
    });
  }
  return [...rows.values()];
}

export function mergePageRows(catalog, items) {
  const overlays = new Map(items.map(item => [item.id, item]));
  const merged = catalog.map(base => {
    const saved = overlays.get(base.id);
    overlays.delete(base.id);
    if (!saved) return {...base, catalogLinks: base.links};
    const row = {...base, catalogLinks: base.links};
    for (const field of managedFields) if (Object.hasOwn(saved, field)) row[field] = saved[field];
    return row;
  });
  for (const item of overlays.values()) {
    const published = !item.id.startsWith('draft:');
    merged.push({
      title: '', type: '页面', category: '', status: '待整理', tags: [], sourceUrl: '',
      excerpt: '', notes: '', uncertainties: '', attachments: [], links: [], cover: '', revision: 0,
      ...item, published, href: published ? item.id : '', catalogLinks: [],
    });
  }
  return merged.map(row => ({...row, cover: row.cover || row.attachments.find(file => /^image\/(?:png|jpeg|gif|webp)$/.test(file.mime) && /^\/api\/admin\/page-workspace\/files\/[\w-]+$/.test(file.url))?.url || ''}));
}

export function filterPageRows(rows, {query = '', type = '', status = '', tag = '', scope = '', category = ''} = {}) {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter(row => {
    if (type && row.type !== type || status && row.status !== status || tag && !row.tags.includes(tag) || category && row.category !== category) return false;
    if (scope === 'draft' && row.published || scope === 'published' && !row.published) return false;
    const haystack = [row.id, row.title, row.type, row.category, row.sourceUrl, row.excerpt, row.notes, row.uncertainties, ...row.tags].join(' ').toLocaleLowerCase();
    return terms.every(term => haystack.includes(term));
  });
}

export function pageEdges(rows) {
  const ids = new Set(rows.map(row => row.id));
  const seen = new Set();
  const edges = [];
  for (const row of rows) for (const link of [...(row.catalogLinks || []), ...(row.links || [])]) {
    if (link.target === row.id || !ids.has(link.target)) continue;
    const pair = [row.id, link.target].sort().join('\n');
    if (seen.has(pair)) continue;
    seen.add(pair);
    edges.push({from: row.id, to: link.target, label: link.label});
  }
  return edges;
}
