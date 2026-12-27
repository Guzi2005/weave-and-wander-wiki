import {archiveDate} from './archive-date.js';
import {
  PAGE_TYPES, PAGE_CATEGORIES, PAGE_STATUSES, TAG_COLORS, tagColor,
  buildPageCatalog, mergePageRows, filterPageRows, pageEdges,
} from './admin-page-model.js';
import {mountPageIntake, AI_STATE_LABELS} from './admin-page-intake.js';

const PAGE_SIZE = 36;
const GRAPH_PAGE_SIZE = 12;
const MAX_FILE_SIZE = 8 * 1024 * 1024;
const FILE_TYPES = new Map([
  ['png', 'image/png'], ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'],
  ['webp', 'image/webp'], ['gif', 'image/gif'], ['pdf', 'application/pdf'], ['txt', 'text/plain'],
]);
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const EDIT_FIELDS = ['title', 'type', 'category', 'status', 'tags', 'sourceUrl', 'excerpt', 'notes', 'uncertainties', 'attachments', 'links', 'collectedAt', 'imageUrls'];
let workspaceSequence = 0;

function el(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function button(label, action, className = 'pw-button') {
  const node = el('button', className, label);
  node.type = 'button';
  if (action) node.addEventListener('click', action);
  return node;
}

function field(label, control, hint) {
  const wrapper = el('label', 'pw-field');
  wrapper.append(el('span', 'pw-field-label', label), control);
  if (hint) wrapper.append(el('small', 'pw-muted', hint));
  return wrapper;
}

function select(options, value = '', prompt) {
  const node = el('select', 'pw-select');
  setOptions(node, options, value, prompt);
  return node;
}

function setOptions(node, options, value, prompt) {
  const entries = [...new Set(options.filter(item => item !== ''))];
  // Retain legacy metadata visibly rather than silently replacing it on save.
  if (value && !entries.includes(value)) entries.push(value);
  node.replaceChildren();
  if (prompt !== undefined) node.append(new Option(prompt, ''));
  entries.forEach(item => node.append(new Option(item, item)));
  node.value = value;
}

function safeUrl(value) {
  if (!value || typeof value !== 'string') return '';
  try {
    // Catalog routes are hash routes for the Wiki root, not admin.html.
    const url = new URL(value.startsWith('#/') ? `/${value}` : value, document.baseURI);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

function link(label, href, className = 'pw-link') {
  const url = safeUrl(href);
  if (!url) return el('span', 'pw-muted', label);
  const node = el('a', className, label);
  node.href = url;
  node.target = '_blank';
  node.rel = 'noopener noreferrer';
  return node;
}

function tagClass(label) {
  const color = tagColor(label);
  return `pw-tag pw-tag-${TAG_COLORS.includes(color) ? color : 'slate'}`;
}

function tagChip(label) { return el('span', tagClass(label), label); }
function unique(values) { return [...new Set(values.filter(Boolean))]; }
function categories(type) { return PAGE_CATEGORIES[type] || []; }
function errorText(error) { return error?.message || '操作失败，请重试。'; }
function copy(value) { return JSON.parse(JSON.stringify(value)); }
function shortText(value, limit) {
  const letters = Array.from(String(value || ''));
  return letters.length > limit ? `${letters.slice(0, limit).join('')}…` : letters.join('');
}
function sizeLabel(size) {
  return Number(size) >= 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil((Number(size) || 0) / 1024)} KB`;
}
function dateLabel(value) {
  if (!value) return '—';
  return archiveDate(value);
}
function rowPayload(row) {
  return Object.fromEntries(EDIT_FIELDS.map(key => [key,
    ['tags', 'attachments', 'links', 'imageUrls'].includes(key) ? copy(row[key] || []) : String(row[key] ?? ''),
  ]));
}
function fileBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error(`无法读取文件「${file.name}」。`));
    reader.onabort = () => reject(new Error('文件读取已取消。'));
    reader.readAsDataURL(file);
  });
}
function svgNode(tag, attrs = {}, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = String(text);
  return node;
}

export function mountAdminPageWorkspace({container, api, notice, onCount, production=false}) {
  const prefix = `pw-${++workspaceSequence}`;
  let catalog = [], items = [], rows = [], edges = [];
  let rowById = new Map(), catalogById = new Map();
  let loaded = false, loading = false, busy = false, loadVersion = 0, deferredLoad = false;
  let view = 'table', page = 0, graphPage = 0, graphFocus = '';
  let editor = null;
  const filters = {query: '', type: '', category: '', status: '', tag: '', scope: ''};
  const selected = new Set();
  const root = el('section', 'pw-workspace');
  root.setAttribute('aria-label', '页面与资料工作区');
  const dialog = el('dialog', 'pw-dialog');
  const heading = el('div', 'pw-heading');
  const headingCopy = el('div');
  headingCopy.append(el('h2', 'pw-title', '页面与资料'), el('p', 'pw-muted', '同一份资料，三种查阅方式。采集、分类与 AI 辅助整理留在工作区，核对后再录入 Wiki。'));
  const actions = el('div', 'pw-actions');
  const refreshButton = button('刷新', () => { void load(); });
  const exportButton = button('导出资料', exportRows);
  exportButton.title = '导出当前筛选的 JSON 与附件清单；附件本体需单独下载';
  const newButton = button('新建资料', () => openEditor(), 'pw-button pw-button-primary');
  newButton.dataset.pwWrite = '';
  const resumeButton = button('继续未保存编辑', resumeEditor);
  resumeButton.hidden = true;
  actions.append(resumeButton, refreshButton, exportButton, newButton);
  heading.append(headingCopy, actions);

  const scopeBar = el('div', 'pw-scope');
  scopeBar.setAttribute('role', 'group');
  scopeBar.setAttribute('aria-label', '资料范围');
  const scopeButtons = new Map();
  for (const [value, label] of [['', '全部'], ['published', '站内页面'], ['draft', '待录入资料']]) {
    const node = button('', () => changeFilter('scope', value), 'pw-scope-button');
    const count = el('span', 'pw-scope-count', '0');
    node.append(el('span', '', label), count);
    scopeButtons.set(value, {node, count});
    scopeBar.append(node);
  }

  // This toolbar is mounted once. Result rendering never replaces a typing input.
  const toolbar = el('div', 'pw-toolbar');
  const search = el('input', 'pw-input');
  search.type = 'search';
  search.placeholder = '搜索标题、原文、笔记或标签';
  search.addEventListener('input', () => changeFilter('query', search.value));
  const typeFilter = select(PAGE_TYPES, '', '全部类型');
  const categoryFilter = select([], '', '全部分类');
  const statusFilter = select(PAGE_STATUSES, '', '全部状态');
  const tagFilter = select([], '', '全部标签');
  for (const [key, node] of [['type', typeFilter], ['category', categoryFilter], ['status', statusFilter], ['tag', tagFilter]]) {
    node.addEventListener('change', () => changeFilter(key, node.value));
  }
  const clearFilters = button('清除筛选', () => {
    Object.keys(filters).forEach(key => { filters[key] = ''; });
    search.value = ''; typeFilter.value = ''; statusFilter.value = ''; tagFilter.value = '';
    updateFilterOptions();
    resetResults();
  }, 'pw-button pw-button-quiet');
  toolbar.append(field('查找资料', search), field('类型', typeFilter), field('工作区分类', categoryFilter), field('状态', statusFilter), field('标签', tagFilter), clearFilters);

  const viewBar = el('div', 'pw-viewbar');
  const viewButtons = new Map();
  const viewGroup = el('div', 'pw-view-switch');
  viewGroup.setAttribute('role', 'group');
  viewGroup.setAttribute('aria-label', '查阅方式');
  for (const [value, label] of [['table', '表格'], ['gallery', '画册'], ['graph', '页面关系知识图谱']]) {
    const node = button(label, () => { view = value; renderResults(); }, 'pw-view-button');
    viewButtons.set(value, node);
    viewGroup.append(node);
  }
  const summary = el('p', 'pw-summary');
  summary.setAttribute('aria-live', 'polite');
  viewBar.append(viewGroup, summary);
  const message = el('p', 'pw-message');
  message.setAttribute('role', 'status');
  message.hidden = true;
  const error = el('p', 'pw-error');
  error.setAttribute('role', 'alert');
  error.hidden = true;

  const bulkBar = el('div', 'pw-bulk');
  bulkBar.hidden = true;
  const selectedCount = el('strong');
  const bulkStatus = select(PAGE_STATUSES, '', '不更改状态');
  const bulkTags = el('input', 'pw-input');
  bulkTags.type = 'text';
  bulkTags.placeholder = '新增标签，多个用逗号分隔';
  const tagSuggestions = el('datalist');
  tagSuggestions.id = `${prefix}-tags`;
  bulkTags.setAttribute('list', tagSuggestions.id);
  const bulkApply = button('应用到所选', () => { void applyBulk(); }, 'pw-button pw-button-primary');
  bulkApply.dataset.pwWrite = '';
  const clearSelection = button('取消选择', () => { selected.clear(); renderResults(); }, 'pw-button pw-button-quiet');
  bulkBar.append(selectedCount, field('批量状态', bulkStatus), field('添加标签', bulkTags), bulkApply, clearSelection,
    el('small', 'pw-muted', '选择跨分页保留；更改筛选会清空选择。'));
  const results = el('div', 'pw-results');
  const pager = el('div', 'pw-pager');
  const pageSummary = el('span', 'pw-muted');
  const previous = button('上一页', () => stepPage(-1));
  const next = button('下一页', () => stepPage(1));
  pager.append(pageSummary, previous, next);
  const intakeContainer = el('div');
  root.append(heading, intakeContainer, scopeBar, toolbar, viewBar, message, error, bulkBar, tagSuggestions, results, pager, dialog);
  container.append(root);
  if (production) {
    headingCopy.replaceChildren(el('h2','pw-title','站内页面'),el('p','pw-muted','打开条目即可在原页编辑，保存后列表自动更新。'));
    scopeBar.remove(); newButton.remove(); statusFilter.closest('label')?.remove();
    search.placeholder='搜索标题、编号、简介或标签';
    categoryFilter.closest('label')?.querySelector('.pw-field-label')?.replaceChildren('分类');
  } else mountPageIntake({container: intakeContainer, api, reload: load});

  function hiddenByHost() {
    for (let node = container; node; node = node.parentElement) {
      if (node.hidden || node.getAttribute('aria-hidden') === 'true') return true;
    }
    return false;
  }

  // A top-layer dialog must not survive logout or an outer admin tab switch.
  const visibilityObserver = new MutationObserver(() => {
    if (dialog.open && hiddenByHost()) dialog.close();
  });
  for (let node = container; node; node = node.parentElement) {
    visibilityObserver.observe(node, {attributes: true, attributeFilter: ['hidden', 'aria-hidden']});
  }
  dialog.addEventListener('cancel', event => { event.preventDefault(); requestClose(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) requestClose();
  });
  dialog.addEventListener('close', () => {
    // api() can close dialogs on 401. Keep unsaved form nodes for reauthentication.
    resumeButton.hidden = !editor;
  });
  window.addEventListener('beforeunload', event => {
    if (!editor?.dirty && !busy && !editor?.uploading) return;
    event.preventDefault();
    event.returnValue = '';
  });

  function report(text, isError = false) {
    const target = isError ? error : message;
    target.textContent = text;
    target.hidden = !text;
    if (isError) { message.hidden = true; notice?.(text); }
  }

  function updateFilterOptions() {
    const available = filters.type ? categories(filters.type) : Object.values(PAGE_CATEGORIES).flat();
    const observed = rows.filter(row => !filters.type || row.type === filters.type).map(row => row.category);
    setOptions(categoryFilter, unique([...available, ...observed]), filters.category, '全部分类');
    const tags = unique(rows.flatMap(row => row.tags || [])).sort((a, b) => a.localeCompare(b, 'zh-CN'));
    setOptions(tagFilter, tags, filters.tag, '全部标签');
    tagSuggestions.replaceChildren(...tags.map(label => new Option(label, label)));
  }

  function rebuildRows() {
    rows = mergePageRows(catalog, items);
    rowById = new Map(rows.map(row => [row.id, row]));
    catalogById = new Map(catalog.map(row => [row.id, row]));
    edges = pageEdges(rows);
    for (const id of selected) if (!rowById.has(id)) selected.delete(id);
    updateFilterOptions();
    onCount?.(rows.length);
  }

  function mergeSaved(saved) {
    const byId = new Map(items.map(item => [item.id, item]));
    for (const item of saved) byId.set(item.id, {...byId.get(item.id), ...item});
    items = [...byId.values()];
    rebuildRows();
  }

  function filteredRows() {
    const matching = filterPageRows(rows, filters);
    return filters.category ? matching.filter(row => row.category === filters.category) : matching;
  }

  function changeFilter(key, value) {
    filters[key] = value;
    if (key === 'type') { filters.category = ''; updateFilterOptions(); }
    resetResults();
  }

  function resetResults() {
    page = 0; graphPage = 0; graphFocus = ''; selected.clear();
    renderResults();
  }

  function syncControls() {
    const locked = busy || loading || Boolean(editor?.uploading);
    root.setAttribute('aria-busy', String(busy || loading));
    root.querySelectorAll('[data-pw-write]').forEach(node => { node.disabled = locked || !loaded; });
    refreshButton.disabled = locked;
    exportButton.disabled = !loaded || loading;
    resumeButton.disabled = busy || loading || Boolean(editor?.uploading);
    bulkApply.disabled = locked || selected.size === 0;
    bulkStatus.disabled = locked;
    bulkTags.disabled = locked;
    clearSelection.disabled = locked;
    if (editor) {
      editor.fields.disabled = busy || editor.uploading;
      editor.save.disabled = busy || loading || editor.uploading;
      editor.cancel.disabled = busy || editor.uploading;
      editor.save.textContent = busy ? '正在保存…' : editor.isNew ? '保存为待录入资料' : '保存工作区信息';
    }
  }

  // 浏览器内的保存通知立即刷新。其他设备只轮询版本，避免重复下载全库。
  let lastRevision, checking=false;
  async function refreshIfVisible(event) {
    if (hiddenByHost() || document.hidden || busy || editor || checking) return;
    if (event?.type==='storage' && event.key!=='ww-catalog-change') return;
    if (event) return load();
    if (loading) return;
    checking=true;
    try {
      const {revision}=await api('/api/research/version');
      if (revision!==lastRevision && !loading && !hiddenByHost()) await load();
    } catch (reason) { report('自动刷新失败，'+errorText(reason),true); }
    finally { checking=false; }
  }
  window.addEventListener('storage',refreshIfVisible);
  window.addEventListener('focus',refreshIfVisible);
  document.addEventListener('visibilitychange',refreshIfVisible);
  if (production) window.setInterval(refreshIfVisible,15000);

  async function load() {
    if (busy || editor?.uploading) { deferredLoad = true; return; }
    const version = ++loadVersion;
    loading = true;
    error.hidden = true;
    report(loaded ? '正在刷新，现有资料会保留至读取成功。' : '正在读取站内页面与待录入资料…');
    syncControls();
    if (!loaded) renderResults();
    try {
      const [bootstrap, relations, workspace, edits] = await Promise.all([
        api('/api/library/bootstrap'), api('/api/relations'), production ? {items:[]} : api('/api/admin/page-workspace'),
        api('/api/section-edits',{cache:'no-store'}),
      ]);
      if (version !== loadVersion) return;
      const resources=bootstrap.data?.researchResources;
      if (!Array.isArray(workspace.items) || !Array.isArray(resources) || !Array.isArray(relations.relations)) {
        throw new Error('资料接口返回格式不完整，未替换现有列表。');
      }
      const nextCatalog = buildPageCatalog(bootstrap, resources, relations.relations, edits);
      // Validate the model result before replacing the visible cache.
      mergePageRows(nextCatalog, workspace.items);
      catalog = nextCatalog; items = workspace.items;
      rebuildRows();
      loaded = true;
      lastRevision=resources.reduce((sum,row)=>sum+(Number(row.revision)||0),0);
      report(production?'':`已读取 ${rows.length} 项。站内正文与工作区管理信息分开保存。`);
    } catch (reason) {
      if (version !== loadVersion) return;
      report(`读取失败：${errorText(reason)}${loaded ? ' 仍显示上次成功读取的资料。' : ' 可点击「刷新」重试。'}`, true);
      if (hiddenByHost() && dialog.open) dialog.close();
    } finally {
      if (version === loadVersion) { loading = false; renderResults(); }
    }
  }

  function beginSave() {
    busy = true;
    ++loadVersion;
    loading = false;
    error.hidden = true;
    syncControls();
  }

  function finishSave() {
    busy = false;
    syncControls();
    if (deferredLoad) { deferredLoad = false; void load(); }
  }

  async function patchItems(changes) {
    if (changes.length > 100) throw new Error('每次最多批量修改 100 项，请缩小选择范围。');
    changes = changes.map(change => {
      const row = rowById.get(change.id);
      return change.revision === 0 && row ? {...rowPayload(row), links: [], ...change} : change;
    });
    const response = await api('/api/admin/page-workspace', 'PATCH', {items: changes});
    if (!Array.isArray(response.items)) throw new Error('服务器未返回保存结果；请刷新核对，勿视为已保存。');
    mergeSaved(response.items);
    const savedIds = new Set(response.items.map(item => item.id));
    if (changes.some(item => !savedIds.has(item.id))) throw new Error('服务器只返回部分修改项；请刷新核对，未确认全部保存。');
    return response.items;
  }

  async function applyBulk() {
    if (busy || loading || editor?.uploading || !selected.size) return;
    const addTags = unique(bulkTags.value.split(/[,，;；\n]/).map(value => value.trim()));
    if (!bulkStatus.value && !addTags.length) { report('请先选择批量状态，或填写要添加的标签。'); return; }
    const changes = [...selected].map(id => {
      const row = rowById.get(id);
      if (!row) return null;
      const patch = {id, revision: row.revision || 0};
      if (bulkStatus.value && bulkStatus.value !== row.status) patch.status = bulkStatus.value;
      if (addTags.some(tag => !(row.tags || []).includes(tag))) patch.tags = unique([...(row.tags || []), ...addTags]);
      return Object.keys(patch).length > 2 ? patch : null;
    }).filter(Boolean);
    if (!changes.length) { report('所选资料已具备这些状态与标签，无需修改。'); return; }
    beginSave();
    try {
      await patchItems(changes);
      bulkStatus.value = ''; bulkTags.value = '';
      report(`已保存 ${changes.length} 项工作区信息；未修改公开正文。`);
      notice?.(`已保存 ${changes.length} 项工作区信息。`);
      renderResults();
    } catch (reason) {
      report(`批量保存未完成：${errorText(reason)} 输入和选择已保留。`, true);
    } finally { finishSave(); }
  }

  function graphScope(matching) {
    const ids = new Set(matching.map(row => row.id));
    if (!ids.has(graphFocus)) graphFocus = '';
    const filteredEdges = edges.filter(edge => ids.has(edge.from) && ids.has(edge.to));
    if (!graphFocus) return {rows: matching, edges: filteredEdges, incident: [], excluded: 0};
    const allIncident = edges.filter(edge => edge.from === graphFocus || edge.to === graphFocus);
    const incident = filteredEdges.filter(edge => edge.from === graphFocus || edge.to === graphFocus);
    const neighbors = new Set(incident.flatMap(edge => [edge.from, edge.to]));
    neighbors.delete(graphFocus);
    return {
      rows: [rowById.get(graphFocus), ...matching.filter(row => neighbors.has(row.id))],
      edges: filteredEdges, incident, excluded: allIncident.length - incident.length,
    };
  }

  function renderResults() {
    const matching = filteredRows();
    const ids = new Set(matching.map(row => row.id));
    for (const id of selected) if (!ids.has(id)) selected.delete(id);
    for (const [scope, controls] of scopeButtons) {
      controls.node.setAttribute('aria-pressed', String(filters.scope === scope));
      controls.count.textContent = String(scope ? rows.filter(row => scope === 'published' ? row.published : !row.published).length : rows.length);
    }
    for (const [key, node] of viewButtons) node.setAttribute('aria-pressed', String(view === key));
    summary.textContent = `筛选 ${matching.length} 项 / 全部 ${rows.length} 项`;
    selectedCount.textContent = `已选 ${selected.size} 项`;
    bulkBar.hidden = selected.size === 0;
    results.replaceChildren();
    let total = matching.length;
    let pages, slice, current;
    if (view === 'graph') {
      const scope = graphScope(matching);
      total = scope.rows.length;
      const neighbors = graphFocus ? scope.rows.slice(1) : scope.rows;
      const size = graphFocus ? GRAPH_PAGE_SIZE - 1 : GRAPH_PAGE_SIZE;
      pages = Math.max(1, Math.ceil(neighbors.length / size));
      graphPage = Math.min(graphPage, pages - 1);
      current = graphPage;
      slice = neighbors.slice(current * size, (current + 1) * size);
      if (graphFocus) slice.unshift(scope.rows[0]);
      if (slice.length) renderGraph(slice, scope, matching.length);
    } else {
      pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      page = Math.min(page, pages - 1); current = page;
      slice = matching.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
      if (slice.length) view === 'gallery' ? renderGallery(slice) : renderTable(slice);
    }
    if (!slice.length) {
      const empty = el('div', 'pw-empty');
      empty.append(el('h3', '', loading && !loaded ? '正在归拢资料…' : !loaded ? '资料尚未读取' : rows.length ? '没有符合筛选的资料' : '从一份资料开始'),
        el('p', 'pw-muted', !loaded ? '读取成功后将在这里显示；失败时可刷新重试。' : rows.length ? '试着缩短关键词，或清除部分筛选条件。' : '可以新建待录入资料，保存来源、摘录、笔记和附件。'));
      results.append(empty);
    }
    pageSummary.textContent = view === 'graph'
      ? `第 ${current + 1} / ${pages} 页 · 本页 ${slice.length} 个节点 / ${graphFocus ? '聚焦范围' : '筛选范围'} ${total} 个${graphFocus ? '（中心节点每页保留）' : ''}`
      : `第 ${current + 1} / ${pages} 页 · ${total ? current * PAGE_SIZE + 1 : 0}–${Math.min((current + 1) * PAGE_SIZE, total)} / ${total} 项 · 每页 ${PAGE_SIZE} 项`;
    previous.disabled = current === 0;
    next.disabled = current >= pages - 1;
    syncControls();
  }

  function stepPage(direction) {
    if (view === 'graph') graphPage += direction;
    else page += direction;
    renderResults();
  }

  function checkbox(row, onChange) {
    const input = el('input', 'pw-checkbox');
    input.type = 'checkbox';
    input.checked = selected.has(row.id);
    input.setAttribute('aria-label', `选择「${row.title}」`);
    input.dataset.pwWrite = '';
    input.addEventListener('change', () => {
      input.checked ? selected.add(row.id) : selected.delete(row.id);
      selectedCount.textContent = `已选 ${selected.size} 项`;
      bulkBar.hidden = selected.size === 0;
      onChange?.(input.checked);
      syncControls();
    });
    return input;
  }

  function editSelect(row, key, options, prompt) {
    const input = select(options, row[key] || '', prompt);
    input.classList.add('pw-cell-select', ...tagClass(row[key] || '未分类').split(' '));
    input.setAttribute('aria-label', `${row.title}：${key === 'type' ? '类型' : key === 'category' ? '工作区分类' : '状态'}，选择后在详情中确认保存`);
    input.title = '选择后在详情中确认保存';
    input.dataset.pwWrite = '';
    input.addEventListener('change', () => {
      const value = input.value;
      input.value = row[key] || '';
      const patch = {[key]: value};
      if (key === 'type' && !categories(value).includes(row.category)) patch.category = '';
      openEditor(row, patch);
    });
    return input;
  }

  function renderTable(slice) {
    if (production) {
      const wrap=el('div','pw-table-wrap'),table=el('table','pw-table pw-live-table');
      const header=table.createTHead().insertRow();
      for (const title of ['站内页面','类型','分类','简介','来源']) header.append(el('th','',title));
      const body=table.createTBody();
      for (const row of slice) {
        const tr=body.insertRow();
        tr.insertCell().append(link(row.title,row.href));
        tr.insertCell().append(tagChip(row.type));
        tr.insertCell().textContent=row.category||'—';
        tr.insertCell().textContent=shortText(row.excerpt,90)||'—';
        if (row.sourceUrl) tr.insertCell().append(link('原文',row.sourceUrl));
        else tr.insertCell().textContent='—';
      }
      wrap.append(table);results.append(wrap);return;
    }
    const wrap = el('div', 'pw-table-wrap');
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', '页面资料表，可横向滚动；下拉修改在详情中确认保存');
    const table = el('table', 'pw-table');
    table.append(el('caption', 'pw-sr', '页面与资料；标题列与表头固定。分类、标签、状态均为工作区管理信息。'));
    const head = el('thead');
    const headRow = el('tr');
    const all = el('input', 'pw-checkbox');
    all.type = 'checkbox'; all.dataset.pwWrite = '';
    all.setAttribute('aria-label', `选择本页 ${slice.length} 项`);
    const updateAll = () => {
      const count = slice.filter(row => selected.has(row.id)).length;
      all.checked = count === slice.length;
      all.indeterminate = count > 0 && count < slice.length;
    };
    const checkHead = el('th', 'pw-col-check');
    checkHead.scope = 'col'; checkHead.append(all); headRow.append(checkHead);
    for (const [label, className] of [['页面 / 资料标题', 'pw-col-title'], ['类型', 'pw-col-type'], ['工作区分类', ''], ['整理状态', ''], ['标签', 'pw-col-tags'], ['来源', ''], ['我的调研笔记', 'pw-col-notes'], ['附件', ''], ['采集日期', ''], ['AI 处理', ''], ['更新', '']]) {
      const cell = el('th', className, label); cell.scope = 'col'; headRow.append(cell);
    }
    head.append(headRow); table.append(head);
    const body = el('tbody');
    slice.forEach(row => {
      const tr = el('tr');
      tr.classList.toggle('is-selected', selected.has(row.id));
      const checkCell = el('td', 'pw-col-check');
      checkCell.append(checkbox(row, checked => { tr.classList.toggle('is-selected', checked); updateAll(); }));
      const titleCell = el('th', 'pw-col-title');
      titleCell.scope = 'row';
      const titleButton = button(row.title || '未命名资料', () => openEditor(row), 'pw-title-button');
      titleButton.dataset.pwWrite = '';
      const titleMeta = el('div', 'pw-row-meta');
      titleMeta.append(el('span', row.published ? 'pw-origin' : 'pw-origin pw-origin-draft', row.published ? '站内页面' : '待录入资料'));
      if (row.published && row.href) titleMeta.append(link('打开页面', row.href));
      titleCell.append(titleButton, titleMeta);
      const typeCell = el('td');
      typeCell.append(row.published ? tagChip(row.type || '—') : editSelect(row, 'type', PAGE_TYPES));
      const categoryCell = el('td'); categoryCell.append(editSelect(row, 'category', categories(row.type), '未分类'));
      const statusCell = el('td'); statusCell.append(editSelect(row, 'status', PAGE_STATUSES));
      const tagCell = el('td', 'pw-col-tags');
      const tags = button('', () => openEditor(row, {}, 'tags'), 'pw-tag-editor');
      tags.dataset.pwWrite = '';
      tags.setAttribute('aria-label', `编辑「${row.title}」的标签`);
      for (const tag of (row.tags || []).slice(0, 4)) tags.append(tagChip(tag));
      if ((row.tags || []).length > 4) tags.append(el('span', 'pw-muted', `另 ${row.tags.length - 4} 个`));
      if (!row.tags?.length) tags.append(el('span', 'pw-muted', '＋ 添加标签'));
      tagCell.append(tags);
      const sourceCell = el('td'); sourceCell.append(row.sourceUrl ? link('来源网址', row.sourceUrl) : el('span', 'pw-muted', '—'));
      const notesCell = el('td', 'pw-col-notes');
      notesCell.append(el('span', 'pw-cell-excerpt', shortText(row.notes, 100) || '—'));
      const filesCell = el('td', '', String(row.attachments?.length || 0));
      const dateCell = el('td', 'pw-date', dateLabel(row.updatedAt));
      const collectedCell = el('td', 'pw-date', row.collectedAt || '—');
      const aiCell = el('td'); aiCell.append(row.ai ? tagChip(AI_STATE_LABELS[row.ai.state] || '待处理') : el('span', 'pw-muted', '—'));
      tr.append(checkCell, titleCell, typeCell, categoryCell, statusCell, tagCell, sourceCell, notesCell, filesCell, collectedCell, aiCell, dateCell);
      body.append(tr);
    });
    all.addEventListener('change', () => {
      slice.forEach(row => all.checked ? selected.add(row.id) : selected.delete(row.id));
      renderResults();
    });
    updateAll(); table.append(body); wrap.append(table); results.append(wrap);
  }

  function cover(row, className) {
    const wrapper = el('span', className);
    const attachment = (row.attachments || []).find(file => IMAGE_TYPES.has(file.mime) && safeUrl(file.url));
    const url = safeUrl(attachment?.url || row.cover);
    const placeholder = () => {
      wrapper.classList.add('is-placeholder');
      wrapper.replaceChildren(el('span', 'pw-cover-type', row.type || '资料'), el('span', 'pw-muted', '暂无图像'));
    };
    if (!url) { placeholder(); return wrapper; }
    const image = el('img'); image.src = url; image.alt = ''; image.loading = 'lazy'; image.decoding = 'async';
    image.addEventListener('error', placeholder, {once: true}); wrapper.append(image);
    return wrapper;
  }

  function renderGallery(slice) {
    const gallery = el('div', 'pw-gallery');
    slice.forEach(row => {
      const card = el('article', 'pw-card');
      card.classList.toggle('is-selected', selected.has(row.id));
      const open = production ? link('',row.href,'pw-card-open') : button('', () => openEditor(row), 'pw-card-open');
      open.dataset.pwWrite = '';
      const content = el('span', 'pw-card-body');
      content.append(el('span', 'pw-card-kicker', `${row.type || '资料'} · ${row.category || '未分类'}`),
        el('span', 'pw-card-title', row.title || '未命名资料'),
        el('span', 'pw-card-excerpt', shortText(row.excerpt || row.notes, 130) || '尚无摘录或笔记。'));
      const tags = el('span', 'pw-tag-list');
      (row.tags || []).slice(0, 4).forEach(tag => tags.append(tagChip(tag)));
      if (row.tags?.length > 4) tags.append(el('span', 'pw-muted', `＋${row.tags.length - 4}`));
      content.append(tags); open.append(cover(row, 'pw-card-cover'), content);
      const footer = el('div', 'pw-card-footer');
      const choose = el('label', 'pw-card-choose');
      choose.append(checkbox(row, checked => card.classList.toggle('is-selected', checked)), el('span', '', row.status || '待整理'));
      if(!production)footer.append(choose);
      footer.append(row.published ? link('打开页面', row.href) : el('span', 'pw-origin pw-origin-draft', '待录入资料'));
      card.append(open, footer); gallery.append(card);
    });
    results.append(gallery);
  }

  function renderGraph(slice, scope, filteredCount) {
    const graph = el('section', 'pw-graph');
    const controls = el('div', 'pw-graph-controls');
    const visible = new Set(slice.map(row => row.id));
    const visibleEdges = scope.edges.filter(edge => visible.has(edge.from) && visible.has(edge.to));
    const scopeIds = new Set(scope.rows.map(row => row.id));
    const scopeEdges = scope.edges.filter(edge => scopeIds.has(edge.from) && scopeIds.has(edge.to));
    const description = el('p', 'pw-muted', `筛选 ${filteredCount} 个页面；${graphFocus ? `聚焦范围 ${scope.rows.length} 个节点；` : ''}本页显示 ${slice.length} 个节点、${visibleEdges.length} 条真实关系 / 范围内共 ${scopeEdges.length} 条关系。跨页连线不显示；聚焦节点可查阅邻居。`);
    const zoomLabel = el('span', 'pw-zoom-label', '100%');
    const columns = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(slice.length))));
    const width = columns * 190;
    const height = Math.max(440, Math.ceil(slice.length / columns) * 114 + 80);
    const canvas = svgNode('svg', {class: 'pw-graph-svg', viewBox: `0 0 ${width} ${height}`, tabindex: '0', role: 'group', 'aria-label': '页面关系图。Tab 选择节点，回车聚焦，E 编辑；方向键平移，加减号缩放，0 复位。'});
    const definitions = svgNode('defs');
    const marker = svgNode('marker', {id: `${prefix}-arrow`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'});
    marker.append(svgNode('path', {d: 'M 0 0 L 10 5 L 0 10 z', class: 'pw-graph-arrow'})); definitions.append(marker); canvas.append(definitions);
    const positions = new Map(slice.map((row, index) => [row.id, {
      x: (index % columns + 0.5) * width / columns,
      y: 70 + Math.floor(index / columns) * 114 + (height > 500 ? 0 : 45),
    }]));
    const lines = svgNode('g', {class: 'pw-graph-lines', 'aria-hidden': 'true'});
    visibleEdges.forEach(edge => {
      const from = positions.get(edge.from), to = positions.get(edge.to);
      let d;
      if (edge.from === edge.to) d = `M ${from.x + 40} ${from.y - 27} C ${from.x + 100} ${from.y - 90}, ${from.x - 100} ${from.y - 90}, ${from.x - 40} ${from.y - 27}`;
      else {
        const dx = to.x - from.x, dy = to.y - from.y;
        const factor = Math.min(76 / Math.max(Math.abs(dx), 1), 29 / Math.max(Math.abs(dy), 1));
        const startX = from.x + dx * factor, startY = from.y + dy * factor;
        const endX = to.x - dx * factor, endY = to.y - dy * factor;
        d = `M ${startX} ${startY} Q ${(startX + endX) / 2 - dy * 0.09} ${(startY + endY) / 2 + dx * 0.09} ${endX} ${endY}`;
      }
      const path = svgNode('path', {d, 'marker-end': `url(#${prefix}-arrow)`, class: graphFocus && (edge.from === graphFocus || edge.to === graphFocus) ? 'is-focused' : ''});
      path.append(svgNode('title', {}, `${rowById.get(edge.from)?.title || edge.from} → ${rowById.get(edge.to)?.title || edge.to}：${edge.label || '关联'}`));
      lines.append(path);
    });
    canvas.append(lines);
    slice.forEach(row => {
      const point = positions.get(row.id);
      const node = svgNode('g', {class: `pw-graph-node${row.id === graphFocus ? ' is-focused' : ''}${row.published ? '' : ' is-draft'}`, transform: `translate(${point.x} ${point.y})`, tabindex: '0', role: 'button', 'aria-label': `${row.title}，${row.type}。回车查看邻居，E 编辑。`, 'aria-pressed': String(row.id === graphFocus)});
      node.append(svgNode('title', {}, row.title), svgNode('rect', {x: -74, y: -27, width: 148, height: 54, rx: 3}),
        svgNode('text', {x: 0, y: -3, 'text-anchor': 'middle', class: 'pw-graph-node-title'}, shortText(row.title, 11)),
        svgNode('text', {x: 0, y: 16, 'text-anchor': 'middle', class: 'pw-graph-node-meta'}, `${row.type || '资料'} · ${row.published ? '站内' : '待录入'}`));
      const focus = () => focusGraphNode(row.id);
      node.dataset.pageId = row.id;
      node.addEventListener('click', focus);
      node.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); focus(); }
        else if (event.key.toLowerCase() === 'e') { event.preventDefault(); event.stopPropagation(); openEditor(row); }
      });
      canvas.append(node);
    });
    let zoom = 1, x = 0, y = 0;
    const updateCamera = () => {
      canvas.setAttribute('viewBox', `${x} ${y} ${width / zoom} ${height / zoom}`);
      zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
    };
    const scale = multiplier => {
      const previousZoom = zoom;
      zoom = Math.min(4, Math.max(0.6, zoom * multiplier));
      x += (width / previousZoom - width / zoom) / 2;
      y += (height / previousZoom - height / zoom) / 2;
      updateCamera();
    };
    const reset = () => { zoom = 1; x = 0; y = 0; updateCamera(); };
    controls.append(button('缩小', () => scale(1 / 1.2)), zoomLabel, button('放大', () => scale(1.2)), button('复位', reset));
    if (graphFocus) controls.append(button('返回全部筛选节点', () => { graphFocus = ''; graphPage = 0; renderResults(); }));
    canvas.addEventListener('keydown', event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const moves = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
      if (moves[event.key]) { event.preventDefault(); x += moves[event.key][0] * 60 / zoom; y += moves[event.key][1] * 60 / zoom; updateCamera(); }
      else if (['+', '='].includes(event.key)) { event.preventDefault(); scale(1.2); }
      else if (event.key === '-') { event.preventDefault(); scale(1 / 1.2); }
      else if (event.key === '0' || event.key === 'Home') { event.preventDefault(); reset(); }
    });
    const layout = el('div', 'pw-graph-layout');
    const stage = el('div', 'pw-graph-stage'); stage.append(canvas); layout.append(stage);
    const inspector = el('aside', 'pw-graph-inspector');
    if (graphFocus) {
      const row = rowById.get(graphFocus);
      inspector.append(el('span', 'pw-eyebrow', '当前聚焦'), el('h3', '', row.title), el('p', 'pw-muted', `${scope.rows.length - 1} 个筛选内邻居 · ${scope.incident.length} 条关系${scope.excluded ? `；另有 ${scope.excluded} 条关系被筛选排除` : ''}`));
      if(!production)inspector.append(button('编辑工作区信息', () => openEditor(row)));
      if (row.published) inspector.append(link('打开页面', row.href));
      const list = el('ul', 'pw-neighbors');
      for (const edge of scope.incident) {
        const id = edge.from === graphFocus ? edge.to : edge.from;
        const target = rowById.get(id);
        const item = el('li');
        item.append(el('span', 'pw-muted', `${edge.from === graphFocus ? '指向' : '来自'} · ${edge.label || '关联'}`),
          button(target?.title || id, () => focusGraphNode(id), 'pw-title-button'));
        list.append(item);
      }
      inspector.append(list);
      if (!scope.incident.length) inspector.append(el('p', 'pw-muted', '当前筛选内没有已记录的页面关系，可在详情中添加。'));
    } else {
      inspector.append(el('h3', '', '沿页面关系查阅'), el('p', 'pw-muted', '选择一个节点，查看与它直接相连的页面。连线来自已记录的页面关系，不按标签推测。'),
        el('p', 'pw-muted', '箭头表示关系方向。连线名称可悬停查看，聚焦后也会以文字列出。'));
    }
    layout.append(inspector);
    graph.append(description, controls, layout, el('p', 'pw-graph-help', '键盘：Tab 选择节点，Enter 聚焦，E 编辑；方向键移动，＋ / － 缩放，0 复位。'));
    results.append(graph);
  }

  function focusGraphNode(id) {
    graphFocus = id; graphPage = 0; renderResults();
    const target = [...results.querySelectorAll('.pw-graph-node')].find(node => node.dataset.pageId === id);
    target?.focus({preventScroll: true});
  }

  function openEditor(row = null, patch = {}, focusSection = '') {
    if (production) { if(row?.href)link('',row.href).click(); return; }
    if (busy || loading || !loaded || editor?.uploading) return;
    if (editor && editor.dirty && !window.confirm('有一份未保存的编辑。放弃它并打开另一份资料？')) { resumeEditor(); return; }
    const initial = rowPayload(row || {type: PAGE_TYPES[0] || '', status: PAGE_STATUSES[0] || '待整理'});
    // Inherited relations remain read-only so removing a private link cannot hide a public edge.
    const inheritedLinks = row?.catalogLinks || [];
    const savedItem = row && items.find(item => item.id === row.id);
    if (inheritedLinks.length && !Object.hasOwn(savedItem || {}, 'links')) initial.links = [];
    const draft = {...copy(initial), ...patch};
    const ctx = {
      row, initial, isNew: !row, dirty: Object.keys(patch).length > 0, uploading: false,
      tags: [...draft.tags], attachments: copy(draft.attachments), links: copy(draft.links),
      controls: {},
    };
    editor = ctx;
    const form = el('form', 'pw-editor');
    const header = el('div', 'pw-dialog-heading');
    const title = el('h2', '', row ? '整理页面与资料' : '新建待录入资料');
    title.id = `${prefix}-dialog-title`;
    dialog.setAttribute('aria-labelledby', title.id);
    ctx.dirtyLabel = el('span', 'pw-dirty', ctx.dirty ? '有未保存修改' : '尚未修改');
    header.append(title, ctx.dirtyLabel);
    const intro = el('p', 'pw-editor-intro', row?.published
      ? '标题、类型和公开页原分类为只读基础信息；正文请通过「打开页面」前往编辑。下方工作区分类、标签、状态与笔记只保存管理元数据，不改公开页。'
      : '保存后仅成为待录入资料。原文摘录与个人笔记分开保留，不生成正式 Wiki 正文，也不自动发布。');
    const fields = el('fieldset', 'pw-editor-fields'); ctx.fields = fields;
    const basic = editorSection('基本信息');
    if (row?.published) basic.append(link('打开页面', row.href));
    const titleInput = el('input', 'pw-input'); titleInput.type = 'text'; titleInput.value = draft.title; titleInput.required = !row?.published; titleInput.readOnly = Boolean(row?.published);
    const typeInput = select(PAGE_TYPES, draft.type); typeInput.disabled = Boolean(row?.published);
    ctx.controls.title = titleInput; ctx.controls.type = typeInput;
    const basicsGrid = el('div', 'pw-form-grid');
    basicsGrid.append(field('标题', titleInput), field(row?.published ? '页面类型（只读）' : '资料类型', typeInput));
    if (row?.published) basicsGrid.append(el('p', 'pw-readonly-note', `公开页原分类（只读）：${catalogById.get(row.id)?.category || '未分类'}`));
    basic.append(basicsGrid);
    const metadata = editorSection('工作区管理');
    const categoryInput = select(categories(draft.type), draft.category, '未分类');
    const statusInput = select(PAGE_STATUSES, draft.status);
    ctx.controls.category = categoryInput; ctx.controls.status = statusInput;
    const metaGrid = el('div', 'pw-form-grid');
    metaGrid.append(field('工作区分类', categoryInput, '仅可选择当前类型下的分类。'), field('整理状态', statusInput, '「已录入」是管理标记，不会触发发布。'));
    typeInput.addEventListener('change', () => {
      const allowed = categories(typeInput.value);
      setOptions(categoryInput, allowed, allowed.includes(categoryInput.value) ? categoryInput.value : '', '未分类');
      markDirty(ctx);
    });
    const collectedInput = el('input', 'pw-input'); collectedInput.type = 'date';
    collectedInput.value = draft.collectedAt || (!row ? new Date().toLocaleDateString('sv-SE') : '');
    ctx.controls.collectedAt = collectedInput;
    metaGrid.append(field('采集日期', collectedInput, 'AI 待处理队列按此日期从早到晚安排。'));
    metadata.append(metaGrid);
    const tagArea = el('div', 'pw-editor-tags');
    tagArea.append(el('h4', '', '标签（可多选）'));
    ctx.tagList = el('div', 'pw-tag-list');
    ctx.tagOptions = el('div', 'pw-tag-options');
    ctx.tagOptions.setAttribute('role', 'group'); ctx.tagOptions.setAttribute('aria-label', '已有标签，多选');
    ctx.tagInput = el('input', 'pw-input'); ctx.tagInput.type = 'text'; ctx.tagInput.placeholder = '自定义标签，逗号分隔'; ctx.tagInput.setAttribute('list', tagSuggestions.id);
    const addTag = button('添加标签', () => addEditorTags(ctx));
    const tagControls = el('div', 'pw-inline-fields');
    tagControls.append(field('新增标签', ctx.tagInput), addTag);
    ctx.tagInput.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); addEditorTags(ctx); }
    });
    tagArea.append(ctx.tagList, ctx.tagOptions, tagControls); metadata.append(tagArea);
    const sources = editorSection('来源与调研');
    for (const [key, label, hint] of [
      ['sourceUrl', '来源网址', '保留资料的原始出处；仅支持 http / https。'],
      ['excerpt', '原文摘录', '原样保存引用内容；在此注明作者、页码等来源信息。'],
      ['notes', '我的调研笔记', '你的分析、理解与整理，与原文摘录分开。'],
      ['uncertainties', '待核实事项', '记录尚待确认的问题，不把推测当作事实。'],
    ]) {
      const input = el(key === 'sourceUrl' ? 'input' : 'textarea', 'pw-input');
      if (key === 'sourceUrl') { input.type = 'url'; input.placeholder = 'https://'; }
      else input.rows = key === 'uncertainties' ? 3 : 5;
      input.value = draft[key]; ctx.controls[key] = input;
      sources.append(field(label, input, hint));
    }
    const imageUrls = el('textarea', 'pw-input'); imageUrls.rows = 3; imageUrls.value = draft.imageUrls.join('\n');
    ctx.controls.imageUrls = imageUrls;
    sources.append(field('图片网址', imageUrls, '每行一个公开图片地址，最多 4 张；勾选图片识别后才读取。'));
    const attachments = editorSection('图片与文件');
    attachments.append(el('p', 'pw-muted', 'PNG / JPEG / WebP / GIF / PDF / TXT，单个文件最大 8 MB。第一张图片可作画册封面。上传后仍需保存资料；移除只解除附件关联，不删除文件。'));
    ctx.fileList = el('ul', 'pw-files');
    ctx.fileInput = el('input', 'pw-file-input');
    ctx.fileInput.type = 'file'; ctx.fileInput.multiple = true;
    ctx.fileInput.accept = '.png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain';
    ctx.uploadStatus = el('p', 'pw-muted'); ctx.uploadStatus.setAttribute('role', 'status');
    ctx.fileInput.addEventListener('change', () => { void uploadFiles(ctx, [...ctx.fileInput.files]); });
    attachments.append(ctx.fileList, field('添加图片或文件', ctx.fileInput), ctx.uploadStatus);
    const relations = editorSection('页面关系');
    relations.append(el('p', 'pw-muted', '从已有页面或资料中选目标，填写明确的关系名称。此处关系用于工作区图谱，不按标签自动生成。'));
    if (inheritedLinks.length) {
      const inherited = el('details', 'pw-inherited-relations');
      inherited.append(el('summary', '', `站内已有关系 ${inheritedLinks.length} 条（只读，请在原页面维护）`));
      const list = el('ul', 'pw-link-list');
      inheritedLinks.forEach(relation => {
        const item = el('li');
        item.append(relationCaption(relation));
        list.append(item);
      });
      inherited.append(list); relations.append(inherited);
    }
    ctx.linkList = el('ul', 'pw-link-list');
    ctx.linkTarget = select([], '', '选择目标页面或资料');
    for (const target of rows) {
      if (target.id === row?.id) continue;
      ctx.linkTarget.append(new Option(`${target.title} · ${target.type} · ${target.published ? '站内' : '待录入'}`, target.id));
    }
    ctx.linkLabel = el('input', 'pw-input'); ctx.linkLabel.type = 'text'; ctx.linkLabel.placeholder = '例如：参考、属于、相关技法';
    const linkControls = el('div', 'pw-relation-fields');
    linkControls.append(field('目标', ctx.linkTarget), field('关系名称', ctx.linkLabel), button('添加关系', () => addEditorLink(ctx)));
    ctx.linkLabel.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); addEditorLink(ctx); }
    });
    relations.append(ctx.linkList, linkControls);
    fields.append(basic, metadata, sources, attachments, relations);
    if (row?.intake) {
      const snapshot = el('details', 'pw-inherited-relations');
      snapshot.append(el('summary', '', '采集表原始快照 · ' + row.intake.sourceName), el('pre', 'pw-evidence', JSON.stringify(row.intake.original, null, 2)));
      fields.append(snapshot);
    }
    if (row?.ai) {
      const ai = editorSection('AI 整理结果 · ' + (AI_STATE_LABELS[row.ai.state] || '待处理'));
      ai.append(el('p', 'pw-muted', '以下是独立保存的 AI 草稿。图片转写须对照原图核验，不会替换你的原文、笔记或发布到 Wiki。'));
      if (row.ai.error) ai.append(el('p', 'pw-error', row.ai.error));
      if (row.ai.state !== 'needs_review' && row.ai.facts?.length) ai.append(el('p', 'pw-error', '下方为上次整理结果，仅供对照；当前来源尚未重新处理完成。'));
      for (const warning of row.ai.warnings || []) ai.append(el('p', 'pw-muted', warning));
      for (const fact of row.ai.facts || []) {
        const section = el('div', 'pw-ai-fact');
        section.append(el('p', '', fact.text), el('blockquote', '', fact.quote));
        section.append(/^(?:https?:\/\/|\/api\/)/.test(fact.source) ? link('核对来源', fact.source) : el('small', 'pw-muted', fact.source));
        if (fact.kind === 'ocr') section.append(tagChip('基于图片转写 · 待核实'));
        ai.append(section);
      }
      for (const evidence of row.ai.evidence || []) {
        const details = el('details', 'pw-inherited-relations');
        details.append(el('summary', '', `${evidence.kind === 'ocr' ? '图片转写' : '读取原文'} · ${evidence.source}`), el('pre', 'pw-evidence', evidence.text));
        if (evidence.file) details.append(link('查看采集原图', evidence.file.url));
        ai.append(details);
      }
      fields.append(ai);
    }
    ctx.error = el('p', 'pw-error'); ctx.error.setAttribute('role', 'alert'); ctx.error.hidden = true;
    const footer = el('div', 'pw-dialog-footer');
    ctx.cancel = button('取消', requestClose);
    ctx.save = el('button', 'pw-button pw-button-primary', ctx.isNew ? '保存为待录入资料' : '保存工作区信息'); ctx.save.type = 'submit';
    footer.append(el('span', 'pw-muted', '仅保存资料与管理信息'), ctx.cancel, ctx.save);
    form.append(header, intro, fields, ctx.error, footer);
    form.addEventListener('input', () => markDirty(ctx));
    form.addEventListener('change', () => markDirty(ctx));
    form.addEventListener('submit', event => { event.preventDefault(); void saveEditor(ctx); });
    ctx.form = form;
    dialog.replaceChildren(form);
    renderEditorTags(ctx); renderEditorFiles(ctx); renderEditorLinks(ctx);
    resumeButton.hidden = true;
    syncControls();
    if (!hiddenByHost()) {
      if (!dialog.open) dialog.showModal();
      if (focusSection === 'tags') ctx.tagInput.focus();
      else if (!row?.published) titleInput.focus();
      else categoryInput.focus();
    }
  }

  function editorSection(title) {
    const section = el('section', 'pw-editor-section');
    section.append(el('h3', '', title));
    return section;
  }

  function markDirty(ctx) {
    ctx.dirty = true;
    ctx.dirtyLabel.textContent = '有未保存修改';
  }

  function editorError(ctx, text) {
    ctx.error.textContent = text;
    ctx.error.hidden = !text;
    if (text && dialog.open) ctx.error.scrollIntoView({block: 'nearest'});
  }

  function renderEditorTags(ctx) {
    ctx.tagList.replaceChildren();
    if (!ctx.tags.length) ctx.tagList.append(el('span', 'pw-muted', '尚未添加标签'));
    ctx.tags.forEach(tag => {
      const chip = tagChip(tag);
      const remove = button('×', () => { ctx.tags = ctx.tags.filter(item => item !== tag); markDirty(ctx); renderEditorTags(ctx); ctx.tagInput.focus(); }, 'pw-tag-remove');
      remove.setAttribute('aria-label', `移除标签「${tag}」`); chip.append(remove); ctx.tagList.append(chip);
    });
    const available = unique([...rows.flatMap(row => row.tags || []), ...ctx.tags]).sort((a, b) => a.localeCompare(b, 'zh-CN'));
    ctx.tagOptions.replaceChildren();
    available.forEach(tag => {
      const option = button(tag, () => {
        ctx.tags = ctx.tags.includes(tag) ? ctx.tags.filter(item => item !== tag) : [...ctx.tags, tag];
        markDirty(ctx); renderEditorTags(ctx);
        [...ctx.tagOptions.children].find(child => child.textContent === tag)?.focus();
      }, tagClass(tag));
      option.setAttribute('aria-pressed', String(ctx.tags.includes(tag)));
      ctx.tagOptions.append(option);
    });
  }

  function addEditorTags(ctx) {
    const values = unique(ctx.tagInput.value.split(/[,，;；\n]/).map(value => value.trim()));
    if (!values.length) return;
    ctx.tags = unique([...ctx.tags, ...values]); ctx.tagInput.value = '';
    markDirty(ctx); renderEditorTags(ctx); ctx.tagInput.focus();
  }

  function renderEditorFiles(ctx) {
    ctx.fileList.replaceChildren();
    ctx.attachments.forEach((file, index) => {
      const item = el('li', 'pw-file');
      if (IMAGE_TYPES.has(file.mime) && safeUrl(file.url)) {
        const image = el('img', 'pw-file-thumb'); image.src = safeUrl(file.url); image.alt = ''; image.loading = 'lazy';
        image.addEventListener('error', () => { image.hidden = true; }, {once: true}); item.append(image);
      } else item.append(el('span', 'pw-file-kind', file.mime === 'application/pdf' ? 'PDF' : 'TXT'));
      const detail = el('div', 'pw-file-detail');
      detail.append(link(file.name || '附件', file.url), el('small', 'pw-muted', `${sizeLabel(file.size)} · ${file.mime || '文件'}`));
      const remove = button('移除', () => { ctx.attachments.splice(index, 1); markDirty(ctx); renderEditorFiles(ctx); }, 'pw-button pw-button-quiet');
      remove.setAttribute('aria-label', `移除附件「${file.name}」`);
      item.append(detail, remove); ctx.fileList.append(item);
    });
  }

  async function uploadFiles(ctx, files) {
    if (!files.length || busy || ctx.uploading || editor !== ctx) return;
    ctx.uploading = true; syncControls(); editorError(ctx, '');
    const failures = []; let uploaded = 0;
    try {
      for (let index = 0; index < files.length; index++) {
        const file = files[index];
        ctx.uploadStatus.textContent = `上传 ${index + 1} / ${files.length}：${file.name}`;
        try {
          const extension = file.name.split('.').pop().toLowerCase();
          const expected = FILE_TYPES.get(extension);
          if (!expected || (file.type && file.type !== expected)) throw new Error('仅支持安全图片 PNG / JPEG / WebP / GIF 和 PDF / TXT。');
          if (file.size > MAX_FILE_SIZE) throw new Error('文件超过 8 MB。');
          if (!file.size) throw new Error('不能上传空文件。');
          const base64 = await fileBase64(file);
          if (hiddenByHost()) throw new Error('工作区已隐藏，已停止上传；重新进入后可重试。');
          const result = await api('/api/admin/page-workspace/files', 'POST', {name: file.name, mime: expected, base64});
          if (!result.file?.id || !safeUrl(result.file.url)) throw new Error('服务器未返回有效附件信息。');
          if (!ctx.attachments.some(item => item.id === result.file.id)) ctx.attachments.push(result.file);
          uploaded++; markDirty(ctx); renderEditorFiles(ctx);
        } catch (reason) {
          failures.push(`${file.name}：${errorText(reason)}`);
          if (hiddenByHost()) { failures.push('剩余文件未上传。'); break; }
        }
      }
    } finally {
      ctx.uploading = false; ctx.fileInput.value = '';
      ctx.uploadStatus.textContent = `本次已上传 ${uploaded} 个附件；${uploaded ? '仍需点击保存，才会关联到资料。' : '未新增附件。'}`;
      if (failures.length) editorError(ctx, failures.join('\n'));
      syncControls();
      if (deferredLoad) { deferredLoad = false; void load(); }
    }
  }

  function relationCaption(relation) {
    const target = rowById.get(relation.target);
    const caption = el('span', 'pw-relation');
    caption.append(el('span', 'pw-relation-label', relation.label || '关联'));
    if (target?.type) caption.append(el('span', 'pw-relation-type', target.type));
    caption.append(el('span', 'pw-relation-name', target?.title || relation.target));
    return caption;
  }

  function renderEditorLinks(ctx) {
    ctx.linkList.replaceChildren();
    ctx.links.forEach((relation, index) => {
      const item = el('li');
      item.append(relationCaption(relation),
        button('移除', () => { ctx.links.splice(index, 1); markDirty(ctx); renderEditorLinks(ctx); }, 'pw-button pw-button-quiet'));
      ctx.linkList.append(item);
    });
  }

  function addEditorLink(ctx) {
    const target = ctx.linkTarget.value, label = ctx.linkLabel.value.trim();
    if (!target || !label) { editorError(ctx, '添加关系需要同时选择目标与填写关系名称。'); return false; }
    if (!rowById.has(target) || target === ctx.row?.id) { editorError(ctx, '请选择有效且不同于当前资料的关系目标。'); return false; }
    if (!ctx.links.some(relation => relation.target === target && relation.label === label)) ctx.links.push({target, label});
    ctx.linkTarget.value = ''; ctx.linkLabel.value = '';
    markDirty(ctx); renderEditorLinks(ctx); editorError(ctx, '');
    return true;
  }

  async function saveEditor(ctx) {
    if (busy || loading || ctx.uploading || editor !== ctx) return;
    editorError(ctx, '');
    addEditorTags(ctx);
    if ((ctx.linkTarget.value || ctx.linkLabel.value.trim()) && !addEditorLink(ctx)) return;
    if (!ctx.form.reportValidity()) return;
    const payload = Object.fromEntries(Object.entries(ctx.controls).map(([key, control]) => [key, control.value]));
    // Preserve all original prose; normalization is only for identity/URL fields.
    payload.title = payload.title.trim(); payload.sourceUrl = payload.sourceUrl.trim();
    payload.imageUrls = payload.imageUrls.split(/\n/).map(value => value.trim()).filter(Boolean);
    if (!ctx.row?.published && !payload.title) { editorError(ctx, '请填写资料标题。'); ctx.controls.title.focus(); return; }
    if (payload.sourceUrl && !/^https?:\/\//i.test(payload.sourceUrl)) { editorError(ctx, '来源网址仅支持 http / https。'); ctx.controls.sourceUrl.focus(); return; }
    Object.assign(payload, {tags: [...ctx.tags], attachments: copy(ctx.attachments), links: copy(ctx.links)});
    const changes = Object.fromEntries(EDIT_FIELDS.filter(key =>
      !(ctx.row?.published && ['title', 'type'].includes(key)) && JSON.stringify(payload[key]) !== JSON.stringify(ctx.initial[key]),
    ).map(key => [key, payload[key]]));
    if (!ctx.isNew && !Object.keys(changes).length) { discardEditor(); report('没有需要保存的修改。'); return; }
    beginSave();
    try {
      if (ctx.isNew) {
        const response = await api('/api/admin/page-workspace', 'POST', payload);
        if (!response.item?.id) throw new Error('服务器未返回新资料；请先刷新核对，避免重复新建。');
        mergeSaved([response.item]);
      } else {
        await patchItems([{id: ctx.row.id, revision: ctx.row.revision || 0, ...changes}]);
      }
      discardEditor();
      report(ctx.isNew ? '已保存为待录入资料，未发布。若当前筛选未显示，可切换到「待录入资料」。' : '工作区信息已保存；公开页正文与基础信息未修改。');
      notice?.(ctx.isNew ? '待录入资料已保存，未发布。' : '工作区信息已保存。');
      renderResults();
    } catch (reason) {
      editorError(ctx, `保存未完成：${errorText(reason)}\n输入已保留。若为版本冲突，请先复制未保存内容，再取消并刷新后核对。`);
      if (!dialog.open) resumeButton.hidden = false;
      notice?.(`保存未完成：${errorText(reason)}`);
    } finally { finishSave(); }
  }

  function requestClose() {
    if (busy || editor?.uploading) return;
    if (editor?.dirty && !window.confirm('有未保存的修改，确定放弃并关闭吗？已上传的文件不会自动关联到资料。')) return;
    discardEditor();
  }

  function discardEditor() {
    editor = null;
    if (dialog.open) dialog.close();
    resumeButton.hidden = true;
  }

  function resumeEditor() {
    if (!editor || hiddenByHost() || busy || loading) return;
    if (!dialog.open) dialog.showModal();
    resumeButton.hidden = true;
  }

  function exportRows() {
    if (!loaded || loading) return;
    const matching = filteredRows();
    const payload = {
      format: 'ww-page-workspace', exportedAt: new Date().toISOString(), filters: {...filters},
      attachmentNotice: '仅包含附件清单与鉴权下载地址，不含附件本体。附件需登录管理员账户后单独下载；本文件不是附件打包。',
      count: matching.length, rows: copy(matching),
    };
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json;charset=utf-8'}));
      const anchor = el('a'); anchor.href = url; anchor.download = `W-W-资料-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.hidden = true; root.append(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      report(`已生成当前筛选的 ${matching.length} 项 JSON 资料（含完整原文字段和附件清单）；附件本体需单独下载。`);
    } catch (reason) { report(`导出失败：${errorText(reason)}`, true); }
  }

  updateFilterOptions();
  renderResults();
  return {load};
}
