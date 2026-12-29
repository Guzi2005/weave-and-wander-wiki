import {loadTagRegistry} from './tag-registry.js';

const PAGE_SIZE = 8;
const collator = new Intl.Collator('zh-CN', {numeric: true, sensitivity: 'base'});
let mountSequence = 0;

function el(tag, className = '', content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = String(content);
  return node;
}

function button(label, onClick, className = 'at-button') {
  const node = el('button', className, label);
  node.type = 'button';
  if (onClick) node.addEventListener('click', onClick);
  return node;
}

function safeHref(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const value = raw.trim();
    const url = new URL(value.startsWith('#/') ? `/${value}` : value, document.baseURI);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function errorMessage(error, fallback = '操作失败，请重试。') {
  const message = error && typeof error.message === 'string' ? error.message.trim() : '';
  return message || fallback;
}

export function mountAdminTags({container, api, notice, onCount} = {}) {
  if (!container) throw new Error('缺少标签管理容器。');
  const uid = ++mountSequence;
  const reportNotice = typeof notice === 'function' ? notice : () => {};

  let tags = [];
  let entries = [];
  let save = null;
  const tagMap = new Map();
  const selected = new Set();
  let mode = 'all';
  let tagTerm = '';
  let entryTerm = '';
  let page = 0;
  let busy = false;
  let loadVersion = 0;
  let loadedOnce = false;
  let tagDialogState = null;
  let mergeState = null;
  let deleteState = null;
  let chipButtons = new Map();
  let focusTagId = null;

  const tagName = tag => (tag.label && tag.label.trim()) || '未命名标签';
  const categoryName = tag => (tag.category && tag.category.trim()) || '未分类';
  const entryTitle = entry => (entry.title && entry.title.trim()) || entry.id || '（无标题）';
  const compareTags = (a, b) =>
    collator.compare(categoryName(a), categoryName(b))
    || collator.compare(tagName(a), tagName(b))
    || collator.compare(a.id, b.id);

  const root = el('section', 'at-workspace');
  root.setAttribute('aria-label', '标签管理');

  const header = el('header', 'at-heading');
  const headingCopy = el('div', 'at-heading-copy');
  const title = el('h2', 'at-title', '标签管理');
  const summary = el('p', 'at-summary');
  headingCopy.append(title, summary);

  const headerActions = el('div', 'at-heading-actions');
  const refreshButton = button('刷新', () => { void load(); });
  refreshButton.dataset.atBusy = '';
  const newTagButton = button('新建标签', () => openTagDialog('create'), 'at-button at-button-primary');
  newTagButton.dataset.atBusy = '';
  headerActions.append(refreshButton, newTagButton);
  header.append(headingCopy, headerActions);

  const statusLine = el('p', 'at-message');
  statusLine.setAttribute('role', 'status');
  statusLine.hidden = true;
  const errorLine = el('p', 'at-error');
  errorLine.setAttribute('role', 'alert');
  errorLine.hidden = true;

  const layout = el('div', 'at-layout');

  const tagsPane = el('aside', 'at-tags-pane');
  tagsPane.setAttribute('aria-label', '标签目录');
  const tagsHead = el('div', 'at-pane-head');
  const tagsHeadCopy = el('div', 'at-pane-head-copy');
  tagsHeadCopy.append(
    el('h3', 'at-pane-title', '标签目录'),
    el('span', 'at-pane-note', '点击标签筛选条目'),
  );
  const clearSelectionButton = button('清除选择', () => {
    if (!selected.size) return;
    selected.clear();
    page = 0;
    renderAll();
  }, 'at-link-button');
  tagsHead.append(tagsHeadCopy, clearSelectionButton);

  const tagSearchLabel = el('label', 'at-field');
  tagSearchLabel.append(el('span', 'at-field-label', '搜索标签'));
  const tagSearch = el('input', 'at-input');
  tagSearch.type = 'search';
  tagSearch.placeholder = '搜索标签名称或分类';
  tagSearch.autocomplete = 'off';
  tagSearch.addEventListener('input', () => {
    tagTerm = tagSearch.value;
    renderTags();
  });
  tagSearchLabel.append(tagSearch);

  const tagGroups = el('div', 'at-tag-groups');
  const filters=el('div','at-filters');
  const categoryFilter=el('select','at-select');
  categoryFilter.setAttribute('aria-label','标签类别');
  const usageFilter=el('select','at-select');
  usageFilter.setAttribute('aria-label','标签使用情况');
  usageFilter.append(new Option('全部状态',''),new Option('使用中','used'),new Option('未使用','empty'),new Option('同名待核','duplicates'));
  categoryFilter.onchange=usageFilter.onchange=()=>renderTags();
  filters.append(categoryFilter,usageFilter);
  tagsPane.append(tagsHead, tagSearchLabel, filters, tagGroups);

  const entriesPane = el('section', 'at-entries-pane');
  entriesPane.setAttribute('aria-label', '匹配条目');
  const entriesHead = el('div', 'at-entries-head');
  const entriesHeadCopy = el('div', 'at-entries-head-copy');
  const entriesTitle = el('h3', 'at-pane-title', '匹配条目');
  const entryCountBadge = el('span', 'at-count', '0');
  entryCountBadge.setAttribute('aria-live', 'polite');
  entriesTitle.append(' ', entryCountBadge);
  const activeFilters = el('div', 'at-active-filters');
  entriesHeadCopy.append(entriesTitle, activeFilters);

  const modeWrap = el('div', 'at-mode-wrap');
  const modeGroup = el('div', 'at-mode');
  modeGroup.setAttribute('role', 'group');
  modeGroup.setAttribute('aria-label', '标签匹配方式');
  const allModeButton = button('交集', () => setMode('all'), 'at-mode-button');
  allModeButton.title = '条目须同时包含所有已选标签';
  const anyModeButton = button('并集', () => setMode('any'), 'at-mode-button');
  anyModeButton.title = '条目包含任一已选标签';
  modeGroup.append(allModeButton, anyModeButton);
  const modeHint = el('span', 'at-mode-hint');
  modeWrap.append(modeGroup, modeHint);
  entriesHead.append(entriesHeadCopy, modeWrap);

  const entriesToolbar = el('div', 'at-entries-toolbar');
  const entrySearchLabel = el('label', 'at-field at-grow');
  entrySearchLabel.append(el('span', 'at-field-label', '搜索条目'));
  const entrySearch = el('input', 'at-input');
  entrySearch.type = 'search';
  entrySearch.placeholder = '搜索标题、编号或标签';
  entrySearch.autocomplete = 'off';
  entrySearch.addEventListener('input', () => {
    entryTerm = entrySearch.value;
    page = 0;
    renderEntries();
  });
  entrySearchLabel.append(entrySearch);
  entriesToolbar.append(entrySearchLabel);

  const entryList = el('ul', 'at-entry-list');
  const pager = el('div', 'at-pager');
  const pagerInfo = el('span', 'at-muted');
  const prevButton = button('上一页', () => {
    if (page <= 0) return;
    page--;
    renderEntries();
  }, 'at-button at-button-quiet');
  const nextButton = button('下一页', () => {
    page++;
    renderEntries();
  }, 'at-button at-button-quiet');
  pager.append(pagerInfo, prevButton, nextButton);
  entriesPane.append(entriesHead, entriesToolbar, entryList, pager);
  layout.append(tagsPane, entriesPane);

  const choices = document.createElement('datalist');
  choices.id = `at-options-${uid}`;
  const choiceMap = new Map();
  function tagInput(){
    const input = el('input','at-select');
    input.setAttribute('list',choices.id);
    input.placeholder='输入标签名或类别';
    return input;
  }
  function resolveChoice(input){
    const tag = choiceMap.get(input.value);
    if(tag)return tag;
    const exact=tags.filter(t=>tagName(t)===input.value.trim());
    return exact.length===1?exact[0]:null;
  }
  const categoryList = document.createElement('datalist');
  categoryList.id = `at-category-options-${uid}`;

  const tagDialog = el('dialog', 'at-dialog');
  const tagDialogTitleId = `at-tag-title-${uid}`;
  tagDialog.setAttribute('aria-labelledby', tagDialogTitleId);
  const tagForm = el('form', 'at-dialog-form');
  tagForm.noValidate = true;
  const tagDialogTitle = el('h2', 'at-dialog-title');
  tagDialogTitle.id = tagDialogTitleId;
  const tagField = el('label', 'at-field');
  tagField.append(el('span', 'at-field-label', '标签名称'));
  const tagLabelInput = el('input', 'at-input');
  tagLabelInput.type = 'text';
  tagLabelInput.required = true;
  tagLabelInput.autocomplete = 'off';
  tagField.append(tagLabelInput);
  const categoryField = el('label', 'at-field');
  categoryField.append(el('span', 'at-field-label', '所属分类'));
  const categoryInput = el('input', 'at-input');
  categoryInput.type = 'text';
  categoryInput.required = true;
  categoryInput.autocomplete = 'off';
  categoryInput.setAttribute('list', categoryList.id);
  categoryField.append(categoryInput);
  const categoryHint = el('p', 'at-field-hint', '可选择已有分类，或直接输入新的分类名称。');
  const tagFormError = el('p', 'at-dialog-error');
  tagFormError.setAttribute('role', 'alert');
  tagFormError.hidden = true;
  const tagFooter = el('div', 'at-dialog-footer');
  const tagCancel = button('取消', () => tagDialog.close(), 'at-button at-button-quiet');
  const tagSubmit = el('button', 'at-button at-button-primary', '保存标签');
  tagSubmit.type = 'submit';
  tagSubmit.dataset.atBusy = '';
  tagFooter.append(tagCancel, tagSubmit);
  tagForm.append(tagDialogTitle, tagField, categoryField, categoryHint, tagFormError, tagFooter);
  tagDialog.append(tagForm);

  const mergeDialog = el('dialog', 'at-dialog');
  const mergeTitleId = `at-merge-title-${uid}`;
  mergeDialog.setAttribute('aria-labelledby', mergeTitleId);
  const mergeForm = el('form', 'at-dialog-form');
  mergeForm.noValidate = true;
  const mergeTitle = el('h2', 'at-dialog-title', '合并标签');
  mergeTitle.id = mergeTitleId;
  const mergeIntro = el('p', 'at-dialog-note');
  const mergeTargetField = el('label', 'at-field');
  mergeTargetField.append(el('span', 'at-field-label', '合并到'));
  const mergeTarget = tagInput();
  mergeTargetField.append(mergeTarget);
  const mergeImpact = el('p', 'at-impact');
  mergeImpact.setAttribute('aria-live', 'polite');
  const mergeError = el('p', 'at-dialog-error');
  mergeError.setAttribute('role', 'alert');
  mergeError.hidden = true;
  const mergeFooter = el('div', 'at-dialog-footer');
  const mergeCancel = button('取消', () => mergeDialog.close(), 'at-button at-button-quiet');
  const mergeSubmit = el('button', 'at-button at-button-primary', '合并并转移');
  mergeSubmit.type = 'submit';
  mergeSubmit.dataset.atBusy = '';
  mergeSubmit.dataset.atDisabled = 'true';
  mergeFooter.append(mergeCancel, mergeSubmit);
  mergeForm.append(
    mergeTitle,
    mergeIntro,
    mergeTargetField,
    mergeImpact,
    mergeError,
    mergeFooter,
  );
  mergeDialog.append(mergeForm);
  mergeTarget.addEventListener('input', updateMergeImpact);

  const deleteDialog = el('dialog', 'at-dialog');
  const deleteTitleId = `at-delete-title-${uid}`;
  deleteDialog.setAttribute('aria-labelledby', deleteTitleId);
  const deleteForm = el('form', 'at-dialog-form');
  deleteForm.noValidate = true;
  const deleteTitle = el('h2', 'at-dialog-title', '删除标签');
  deleteTitle.id = deleteTitleId;
  const deleteSummary = el('p', 'at-dialog-note');
  const deleteImpact = el('p', 'at-impact');
  const deleteError = el('p', 'at-dialog-error');
  deleteError.setAttribute('role', 'alert');
  deleteError.hidden = true;
  const deleteFooter = el('div', 'at-dialog-footer');
  const deleteCancel = button('取消', () => deleteDialog.close(), 'at-button at-button-quiet');
  const deleteSubmit = el('button', 'at-button at-button-danger', '确认删除');
  deleteSubmit.type = 'submit';
  deleteSubmit.dataset.atBusy = '';
  deleteFooter.append(deleteCancel, deleteSubmit);
  deleteForm.append(deleteTitle, deleteSummary, deleteImpact, deleteError, deleteFooter);
  deleteDialog.append(deleteForm);

  root.append(
    header,
    statusLine,
    errorLine,
    layout,
    tagDialog,
    mergeDialog,
    deleteDialog,
    categoryList, choices,
  );
  container.replaceChildren(root);

  function setStatus(message) {
    statusLine.textContent = message || '';
    statusLine.hidden = !message;
  }

  function setError(message) {
    errorLine.textContent = message || '';
    errorLine.hidden = !message;
  }

  function clearError() {
    setError('');
  }

  function setDialogError(node, message) {
    node.textContent = message || '';
    node.hidden = !message;
  }

  function markBusy(node, disabled = false) {
    node.dataset.atBusy = '';
    if (disabled) node.dataset.atDisabled = 'true';
    return node;
  }

  function syncBusy() {
    root.setAttribute('aria-busy', busy ? 'true' : 'false');
    for (const node of root.querySelectorAll('button[data-at-busy]')) {
      node.disabled = busy || node.dataset.atDisabled === 'true';
    }
  }

  function applyRegistry(registry) {
    const seenTags = new Set();
    const nextTags = [];
    for (const item of Array.isArray(registry?.tags) ? registry.tags : []) {
      if (!item || item.id === undefined || item.id === null) continue;
      const id = String(item.id);
      if (seenTags.has(id)) continue;
      seenTags.add(id);
      nextTags.push({
        id,
        label: String(item.label ?? ''),
        category: String(item.category ?? ''),
        scope: String(item.scope ?? ''),
      });
    }
    tags = nextTags;
    tagMap.clear();
    for (const tag of tags) tagMap.set(tag.id, tag);

    const seenEntries = new Set();
    const nextEntries = [];
    for (const item of Array.isArray(registry?.entries) ? registry.entries : []) {
      if (!item || item.id === undefined || item.id === null) continue;
      const id = String(item.id);
      if (seenEntries.has(id)) continue;
      seenEntries.add(id);
      const rawIds = Array.isArray(item.tagIds) ? item.tagIds : [];
      const tagIds = [...new Set(
        rawIds
          .filter(value => value !== undefined && value !== null)
          .map(value => String(value)),
      )];
      nextEntries.push({
        id,
        title: String(item.title ?? ''),
        href: typeof item.href === 'string' ? item.href : '',
        tagIds,
      });
    }
    entries = nextEntries;

    for (const id of [...selected]) {
      if (!tagMap.has(id)) selected.delete(id);
    }
    save = registry && typeof registry.save === 'function'
      ? action => registry.save(action)
      : null;
  }

  function renderCategoryOptions() {
    const categories = [...new Set(
      tags.map(tag => tag.category.trim()).filter(Boolean),
    )].sort(collator.compare);
    const previous=categoryFilter.value;
    categoryFilter.replaceChildren(new Option('全部类别',''),...categories.map(c=>new Option(c,c)));
    if(categories.includes(previous))categoryFilter.value=previous;
    choiceMap.clear();
    choices.replaceChildren(...[...tags].sort(compareTags).map(t=>{
      let key=[tagName(t),categoryName(t),t.scope].filter(Boolean).join(' · ');
      if(choiceMap.has(key))key+=' · '+t.id;
      choiceMap.set(key,t);
      return new Option(key,key);
    }));
    categoryList.replaceChildren(
      ...categories.map(value => new Option(value, value)),
    );
  }

  function usageMap() {
    const counts = new Map(tags.map(tag => [tag.id, 0]));
    for (const entry of entries) {
      for (const id of new Set(entry.tagIds)) {
        if (counts.has(id)) counts.set(id, counts.get(id) + 1);
      }
    }
    return counts;
  }

  function countEntriesWithTag(tagId) {
    let count = 0;
    for (const entry of entries) {
      if (entry.tagIds.includes(tagId)) count++;
    }
    return count;
  }

  function activeTagIds() {
    return tags.filter(tag => selected.has(tag.id)).map(tag => tag.id);
  }

  function filteredEntries(activeIds) {
    const term = entryTerm.trim().toLowerCase();
    return entries.filter(entry => {
      if (activeIds.length) {
        const present = activeIds.every(id => entry.tagIds.includes(id));
        const anyPresent = activeIds.some(id => entry.tagIds.includes(id));
        if (mode === 'all' ? !present : !anyPresent) return false;
      }
      if (!term) return true;
      const labels = entry.tagIds
        .map(id => tagMap.get(id)?.label || '')
        .join(' ');
      return `${entry.title}\n${entry.id}\n${labels}`.toLowerCase().includes(term);
    });
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    page = 0;
    renderAll();
  }

  function toggleTag(tagId) {
    if (!tagMap.has(tagId)) return;
    if (selected.has(tagId)) selected.delete(tagId);
    else selected.add(tagId);
    page = 0;
    focusTagId = tagId;
    renderAll();
  }

  function renderTags(usage = usageMap()) {
    const term = tagTerm.trim().toLowerCase();
    const duplicateCounts=new Map();
    const fold=t=>tagName(t).normalize('NFKC').toLowerCase().replace(/\s/g,'');
    if(usageFilter.value==='duplicates')for(const t of tags)duplicateCounts.set(fold(t),(duplicateCounts.get(fold(t))||0)+1);
    const visible = tags.filter(tag => {
      if(categoryFilter.value&&categoryName(tag)!==categoryFilter.value)return false;
      if(usageFilter.value==='used'&&!usage.get(tag.id))return false;
      if(usageFilter.value==='empty'&&usage.get(tag.id))return false;
      if(usageFilter.value==='duplicates'&&duplicateCounts.get(fold(tag))<2)return false;
      if (!term) return true;
      return `${tagName(tag)} ${categoryName(tag)} ${tag.scope}`.toLowerCase().includes(term);
    });
    const grouped = new Map();
    for (const tag of visible) {
      const key = categoryName(tag);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(tag);
    }
    const categories = [...grouped.keys()].sort(collator.compare);
    chipButtons = new Map();
    tagGroups.replaceChildren();

    if (!tags.length) {
      tagGroups.append(el('p', 'at-empty', '暂无标签，点击“新建标签”创建第一个标签。'));
      focusTagId = null;
      syncBusy();
      return;
    }
    if (!visible.length) {
      tagGroups.append(el('p', 'at-empty', '没有匹配的标签。'));
      focusTagId = null;
      syncBusy();
      return;
    }

    for (const category of categories) {
      const groupTags = grouped.get(category)
        .slice()
        .sort((a, b) => collator.compare(tagName(a), tagName(b)) || collator.compare(a.id, b.id));
      const group = el('section', 'at-tag-group');
      const headingId = `at-cat-${uid}-${categories.indexOf(category)}`;
      const heading = el('h4', 'at-tag-category');
      heading.id = headingId;
      heading.append(
        el('span', 'at-tag-category-name', category),
        el('span', 'at-tag-category-count', String(groupTags.length)),
      );
      group.setAttribute('aria-labelledby', headingId);
      const list = el('ul', 'at-tag-list');
      for (const tag of groupTags) {
        const display = tagName(tag);
        const count = usage.get(tag.id) || 0;
        const selectedNow = selected.has(tag.id);
        const item = el('li', 'at-tag-item');
        const chip = button('', () => toggleTag(tag.id), 'at-tag-chip');
        chip.setAttribute('aria-pressed', String(selectedNow));
        chip.setAttribute(
          'aria-label',
          `${display}，${count} 个条目${selectedNow ? '，已选作筛选' : ''}`,
        );
        chip.append(
          el('span', 'at-tag-label', display),
          el('span', 'at-tag-count', String(count)),
        );
        chipButtons.set(tag.id, chip);

        const actions = el('div', 'at-tag-actions');
        const editButton = markBusy(button('编辑', () => openTagDialog('edit', tag), 'at-mini-btn'));
        editButton.setAttribute('aria-label', `编辑标签“${display}”`);
        editButton.title = `编辑标签“${display}”`;
        const mergeButton = markBusy(
          button('合并', () => openMergeDialog(tag), 'at-mini-btn'),
          tags.length < 2,
        );
        mergeButton.setAttribute('aria-label', `合并标签“${display}”`);
        mergeButton.title = tags.length < 2 ? '至少需要两个标签才能合并' : `合并标签“${display}”`;
        const deleteButton = markBusy(
          button('删除', () => openDeleteDialog(tag), 'at-mini-btn at-mini-danger'),
        );
        deleteButton.setAttribute('aria-label', `删除标签“${display}”`);
        deleteButton.title = `删除标签“${display}”`;
        actions.append(editButton, mergeButton, deleteButton);

        item.append(chip, actions);
        if(tag.scope)item.append(el('small','at-scope',tag.scope));
        list.append(item);
      }
      group.append(heading, list);
      tagGroups.append(group);
    }

    if (focusTagId) {
      chipButtons.get(focusTagId)?.focus();
      focusTagId = null;
    }
    syncBusy();
  }

  function renderEntry(entry) {
    const item = el('li', 'at-entry-item');
    const head = el('div', 'at-entry-head');
    const titleWrap = el('div', 'at-entry-title');
    const titleText = entryTitle(entry);
    const href = safeHref(entry.href);
    if (href) {
      const link = el('a', 'at-entry-link', titleText);
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      titleWrap.append(link);
    } else {
      titleWrap.append(el('span', 'at-entry-link at-entry-link-text', titleText));
    }
    titleWrap.title = entry.id;
    head.append(titleWrap);

    const present = new Set(entry.tagIds);
    const addWrap = el('div', 'at-entry-add');
    if (tags.some(t=>!present.has(t.id))) {
      const select = tagInput();
      select.setAttribute('aria-label', `为“${titleText}”添加标签`);
      select.oninput=()=>select.setCustomValidity('');
      const addButton = markBusy(button('添加', () => {
        const tag = resolveChoice(select);
        if (!tag || present.has(tag.id)) {
          select.setCustomValidity(tag?'该条目已有此标签':'请选择唯一的标签及类别');
          select.reportValidity();
          select.focus();
          return;
        }
        assignTag(tag, entry);
      }, 'at-mini-btn at-add-button'));
      addButton.setAttribute('aria-label', `为“${titleText}”添加所选标签`);
      addButton.title = `为“${titleText}”添加所选标签`;
      addWrap.append(select, addButton);
    } else if (!tags.length) {
      addWrap.append(el('span', 'at-muted', '暂无可添加标签'));
    } else {
      addWrap.append(el('span', 'at-muted', '已包含全部标签'));
    }
    head.append(addWrap);

    const tagRow = el('div', 'at-entry-tags');
    const knownIds = entry.tagIds.filter(id => tagMap.has(id));
    if (!knownIds.length) {
      tagRow.append(el('span', 'at-muted', '暂无标签'));
    } else {
      for (const id of knownIds) {
        const tag = tagMap.get(id);
        const chip = el('span', 'at-entry-tag');
        chip.append(el('span', 'at-entry-tag-label', tagName(tag)));
        const removeButton = markBusy(
          button('×', () => removeTagFromEntry(tag, entry), 'at-chip-remove'),
        );
        removeButton.setAttribute(
          'aria-label',
          `从“${titleText}”移除标签“${tagName(tag)}”`,
        );
        removeButton.title = '移除标签';
        chip.append(removeButton);
        tagRow.append(chip);
      }
    }
    item.append(head, tagRow);
    return item;
  }

  function renderEntries() {
    const active = activeTagIds();
    const matching = filteredEntries(active);
    const pages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
    page = Math.min(Math.max(0, page), pages - 1);

    entryCountBadge.textContent = String(matching.length);
    allModeButton.setAttribute('aria-pressed', String(mode === 'all'));
    anyModeButton.setAttribute('aria-pressed', String(mode === 'any'));
    modeHint.textContent = !active.length
      ? '未选择标签，显示全部条目'
      : mode === 'all'
        ? '条目须同时包含所有已选标签'
        : '条目包含任一已选标签';

    activeFilters.replaceChildren();
    if (!active.length) {
      activeFilters.append(el('span', 'at-muted', '未选择标签'));
    } else {
      activeFilters.append(el('span', 'at-muted', '已选标签'));
      const activeList = el('div', 'at-active-list');
      for (const id of active) {
        const tag = tagMap.get(id);
        if (!tag) continue;
        const display = tagName(tag);
        const chip = el('button', 'at-filter-chip');
        chip.type = 'button';
        chip.title = '点击取消筛选';
        chip.setAttribute('aria-label', `取消筛选标签“${display}”`);
        chip.append(el('span', '', display), el('span', 'at-filter-x', '×'));
        chip.addEventListener('click', () => {
          selected.delete(id);
          page = 0;
          renderAll();
        });
        activeList.append(chip);
      }
      activeFilters.append(activeList);
    }

    entryList.replaceChildren();
    if (!entries.length) {
      entryList.append(el('li', 'at-empty', '暂无可管理条目。'));
    } else if (!matching.length) {
      const empty = el('li', 'at-empty');
      empty.append(el('p', '', '没有符合条件的条目。'));
      const clearButton = button('清除筛选', () => {
        selected.clear();
        entryTerm = '';
        entrySearch.value = '';
        page = 0;
        renderAll();
      }, 'at-button at-button-quiet');
      empty.append(clearButton);
      entryList.append(empty);
    } else {
      const start = page * PAGE_SIZE;
      for (const entry of matching.slice(start, start + PAGE_SIZE)) {
        entryList.append(renderEntry(entry));
      }
    }

    pagerInfo.textContent = `共 ${matching.length} 条 · 第 ${page + 1} / ${pages} 页`;
    prevButton.disabled = page <= 0;
    nextButton.disabled = page + 1 >= pages;
    summary.textContent = `${tags.length} 个标签 · ${entries.length} 个条目 · 已选 ${active.length} 个标签 · 匹配 ${matching.length} 条`;
    syncBusy();
  }

  function renderAll() {
    clearSelectionButton.hidden = selected.size === 0;
    renderTags();
    renderEntries();
    syncBusy();
  }

  function assignTag(tag, entry) {
    void runAction(
      {type: 'assign', id: tag.id, entryId: entry.id},
      {success: `已为“${entryTitle(entry)}”添加标签“${tagName(tag)}”`},
    );
  }

  function removeTagFromEntry(tag, entry) {
    void runAction(
      {type: 'remove', id: tag.id, entryId: entry.id},
      {success: `已从“${entryTitle(entry)}”移除标签“${tagName(tag)}”`},
    );
  }

  function openTagDialog(dialogMode, tag) {
    if (busy) return;
    tagDialogState = {mode: dialogMode, id: tag?.id ?? null};
    tagDialogTitle.textContent = dialogMode === 'create' ? '新建标签' : '编辑标签';
    tagLabelInput.value = tag ? tag.label : '';
    categoryInput.value = tag ? tag.category : '';
    tagSubmit.textContent = dialogMode === 'create' ? '创建标签' : '保存修改';
    setDialogError(tagFormError, '');
    renderCategoryOptions();
    tagDialog.showModal();
    tagLabelInput.focus();
  }

  function openMergeDialog(tag) {
    if (busy) return;
    const targets = tags.filter(item => item.id !== tag.id).sort(compareTags);
    if (!targets.length) {
      setError('至少需要两个标签才能合并。');
      return;
    }
    mergeState = {source: tag};
    mergeIntro.textContent = `将标签“${tagName(tag)}”（${categoryName(tag)}）合并到另一个标签：`;
    mergeTarget.value = '';
    setDialogError(mergeError, '');
    updateMergeImpact();
    mergeDialog.showModal();
    mergeTarget.focus();
  }

  function updateMergeImpact() {
    if (!mergeState) {
      mergeImpact.textContent = '';
      return;
    }
    const source = mergeState.source;
    const sourceCount = countEntriesWithTag(source.id);
    const target = resolveChoice(mergeTarget);
    if (target) {
      const targetCount = countEntriesWithTag(target.id);
      mergeImpact.textContent = `“${tagName(source)}”当前用于 ${sourceCount} 个条目。合并后，这些条目将改用“${tagName(target)}”（当前 ${targetCount} 条），原标签“${tagName(source)}”将被删除。此操作不可撤销。`;
    } else {
      mergeImpact.textContent = `“${tagName(source)}”当前用于 ${sourceCount} 个条目。请选择目标标签以查看合并影响。`;
    }
    mergeSubmit.dataset.atDisabled = target ? 'false' : 'true';
    syncBusy();
  }

  function openDeleteDialog(tag) {
    if (busy) return;
    deleteState = {tag};
    const count = countEntriesWithTag(tag.id);
    deleteSummary.textContent = `确定删除标签“${tagName(tag)}”（${categoryName(tag)}）？`;
    deleteImpact.textContent = count
      ? `该标签当前用于 ${count} 个条目。删除后将从这 ${count} 个条目中移除该标签，且不可恢复。`
      : '该标签当前未用于任何条目。删除后不可恢复。';
    setDialogError(deleteError, '');
    deleteDialog.showModal();
    deleteCancel.focus();
  }

  async function runAction(action, {success = '', errorTarget = null, afterSave = null} = {}) {
    if (busy) return false;
    if (!save) {
      const message = '标签服务未就绪，无法保存更改。';
      if (errorTarget) setDialogError(errorTarget, message);
      else {
        setError(message);
        reportNotice(message);
      }
      return false;
    }
    clearError();
    setStatus('');
    if (errorTarget) setDialogError(errorTarget, '');
    busy = true;
    syncBusy();
    try {
      try {
        await save(action);
      } catch (error) {
        const message = errorMessage(error);
        if (errorTarget) setDialogError(errorTarget, message);
        else {
          setError(message);
          reportNotice(message);
        }
        return false;
      }
      if (typeof afterSave === 'function') afterSave();
      const reloaded = await load({silent: true});
      if (!reloaded) {
        if (errorTarget) {
          setDialogError(errorTarget, '更改已保存，但列表刷新失败，请点击“刷新”重试。');
        }
        return true;
      }
      const message = success || '已保存';
      clearError();
      setStatus(message);
      reportNotice(message);
      return true;
    } finally {
      busy = false;
      syncBusy();
    }
  }

  async function load({silent = false} = {}) {
    const version = ++loadVersion;
    if (!loadedOnce && !silent) setStatus('正在读取标签…');
    if (!silent) clearError();
    try {
      const registry = await loadTagRegistry(api);
      if (version !== loadVersion) return false;
      applyRegistry(registry);
      renderCategoryOptions();
      loadedOnce = true;
      clearError();
      renderAll();
      if (typeof onCount === 'function') onCount(tags.length);
      if (!silent) setStatus('');
      return true;
    } catch (error) {
      if (version !== loadVersion) return false;
      const message = `读取标签失败：${errorMessage(error, '请稍后重试。')}`;
      setStatus('');
      setError(message);
      reportNotice(message);
      return false;
    }
  }

  tagForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !tagDialogState) return;
    const label = tagLabelInput.value.trim();
    const category = categoryInput.value.trim();
    if (!label) {
      setDialogError(tagFormError, '请填写标签名称。');
      tagLabelInput.focus();
      return;
    }
    if (!category) {
      setDialogError(tagFormError, '请填写所属分类。');
      categoryInput.focus();
      return;
    }
    const state = tagDialogState;
    const action = state.mode === 'create'
      ? {type: 'create', label, category}
      : {type: 'edit', id: state.id, label, category};
    const message = state.mode === 'create'
      ? `已新建标签“${label}”`
      : `已更新标签“${label}”`;
    const ok = await runAction(action, {success: message, errorTarget: tagFormError});
    if (ok && tagDialog.open) tagDialog.close();
  });

  mergeForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !mergeState) return;
    const source = mergeState.source;
    const target = resolveChoice(mergeTarget);
    if (!target) {
      setDialogError(mergeError, '请选择要合并到的目标标签。');
      mergeTarget.focus();
      return;
    }
    if (target.id === source.id) {
      setDialogError(mergeError, '不能合并到标签自身。');
      return;
    }
    const ok = await runAction(
      {type: 'merge', id: source.id, target: target.id},
      {
        success: `已将标签“${tagName(source)}”合并到“${tagName(target)}”`,
        errorTarget: mergeError,
        afterSave: () => {
          if (selected.has(source.id)) {
            selected.delete(source.id);
            selected.add(target.id);
          }
        },
      },
    );
    if (ok && mergeDialog.open) mergeDialog.close();
  });

  deleteForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !deleteState) return;
    const tag = deleteState.tag;
    const ok = await runAction(
      {type: 'delete', id: tag.id},
      {
        success: `已删除标签“${tagName(tag)}”`,
        errorTarget: deleteError,
        afterSave: () => {
          selected.delete(tag.id);
        },
      },
    );
    if (ok && deleteDialog.open) deleteDialog.close();
  });

  renderAll();
  return {load};
}
