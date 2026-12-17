import {mediaIdentity} from './media-identity.js';
import {IMAGE_KINDS, PHOTO_TONES, classifyImage, loadMediaAnnotations, invalidateMediaAnnotationsCache} from './image-taxonomy.js';
import {recordImages, exhibitionImages, loadHeritageImages} from './image-library.js';
import {withResearchPresets} from './research-presets.js';
import {CALENDAR_ENTRIES, CALENDAR_BY_ID} from './calendar-data.js';

const PAGE_SIZE = 30;

const VIEW_FILTERS = [
  ['all', '全部'],
  ['photo', '照片'],
  ['photo-color', '彩色照片'],
  ['photo-mono', '单色照片'],
  ['pattern', '纹样'],
  ['drawing', '图纸'],
  ['annotated', '已人工核对'],
  ['unannotated', '待核对'],
];

const SOURCE_LABELS = {
  records: '馆藏与资料',
  exhibitions: '馆方展图',
  fourdculture: '4DCulture',
  unesco: 'UNESCO 非遗',
};

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'text') node.textContent = v;
    else if (k === 'class') node.className = v;
    else node.setAttribute(k, String(v));
  }
  for (const child of children) {
    if (child !== undefined && child !== null && child !== false) node.append(child);
  }
  return node;
}

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function serializeMediaCsv(rows) {
  const headers = ['path', 'title', 'imageKind', 'photoTone', 'festivalIds', 'source', 'recordId', 'note'];
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push([
      row.cover,
      row.title,
      row.imageKind,
      row.imageKind === 'photo' ? (row.photoTone || 'color') : '',
      (row.festivalIds || []).join(';'),
      row.source || '',
      row.recordId || '',
      row.note || '',
    ].map(csvCell).join(','));
  }
  return '\uFEFF' + lines.join('\r\n');
}

export function parseMediaCsv(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field); field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(cell => cell.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    if (row.some(cell => cell.trim() !== '')) rows.push(row);
  }
  if (rows.length < 2) return [];
  const header = rows[0].map(h => h.trim());
  const idx = name => header.indexOf(name);
  const iPath = idx('path'), iTitle = idx('title'), iKind = idx('imageKind'),
    iTone = idx('photoTone'), iFest = idx('festivalIds'), iNote = idx('note');
  if (iPath < 0) throw new Error('CSV 缺少必需的 path 列');
  const kindAlias = {'照片': 'photo', '纹样': 'pattern', '图纸': 'drawing'};
  const toneAlias = {'彩色照片': 'color', '彩色': 'color', '单色照片': 'monochrome', '单色': 'monochrome', '黑白': 'monochrome'};
  const out = [];
  for (const cols of rows.slice(1)) {
    const path = (cols[iPath] || '').trim();
    if (!path) continue;
    const rawKind = iKind >= 0 ? (cols[iKind] || '').trim() : '';
    const imageKind = kindAlias[rawKind] || (Object.hasOwn(IMAGE_KINDS, rawKind) ? rawKind : '');
    const rawTone = iTone >= 0 ? (cols[iTone] || '').trim() : '';
    const photoTone = imageKind === 'photo'
      ? (toneAlias[rawTone] || (Object.hasOwn(PHOTO_TONES, rawTone) ? rawTone : ''))
      : '';
    const rawFest = iFest >= 0 ? (cols[iFest] || '').trim() : '';
    const festivalIds = rawFest ? rawFest.split(/[;,，\s]+/).map(s => s.trim()).filter(Boolean) : [];
    out.push({
      path,
      title: iTitle >= 0 ? (cols[iTitle] || '').trim() : '',
      imageKind,
      photoTone,
      festivalIds,
      note: iNote >= 0 ? (cols[iNote] || '').trim() : '',
    });
  }
  return out;
}

export function mountAdminMediaTable({container, api, notice, onCount}) {
  let allRows = [];
  let annotations = {};
  let viewFilter = 'all';
  let sourceFilter = '';
  let query = '';
  let page = 0;
  let includeUnesco = false;
  let unescoLoaded = false;
  const selected = new Set();

  let lightbox = document.querySelector('#media-preview-dialog');
  if (!lightbox) {
    lightbox = el('dialog', {id: 'media-preview-dialog', class: 'media-preview-dialog'});
    document.body.append(lightbox);
    lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.close(); });
  }

  function mergeRows(baseRows) {
    const seen = new Set();
    const out = [];
    for (const row of baseRows) {
      if (!row.cover || seen.has(mediaIdentity(row.cover))) continue;
      seen.add(mediaIdentity(row.cover));
      const ann = annotations[mediaIdentity(row.cover)];
      const meta = classifyImage({
        source: row.source,
        path: row.cover,
        title: row.baseTitle || row.title,
        annotation: ann,
      });
      out.push({
        ...row,
        baseTitle: row.baseTitle || row.title,
        title: meta.titleOverride || row.baseTitle || row.title,
        imageKind: meta.imageKind,
        photoTone: meta.photoTone,
        festivalIds: meta.festivalIds,
        note: meta.note,
        annotated: meta.annotated,
      });
    }
    return out;
  }

  async function saveItems(items, successMessage) {
    const result = await api('/api/admin/media-annotations', 'PUT', {items});
    annotations = result.annotations || annotations;
    invalidateMediaAnnotationsCache();
    allRows = mergeRows(allRows);
    notice(successMessage || `已保存 ${result.saved} 项图像标注`);
    render();
  }

  function payloadFor(row, patch = {}) {
    const nextKind = patch.imageKind ?? row.imageKind;
    const nextTone = nextKind === 'photo' ? (patch.photoTone ?? (row.photoTone || 'color')) : '';
    const nextTitle = patch.title !== undefined ? patch.title : (annotations[mediaIdentity(row.cover)]?.title || '');
    const nextFestivals = patch.festivalIds !== undefined ? patch.festivalIds : (row.festivalIds || []);
    const nextNote = patch.note !== undefined ? patch.note : (row.note || '');
    return {
      path: mediaIdentity(row.cover),
      imageKind: nextKind,
      photoTone: nextTone,
      title: nextTitle,
      festivalIds: nextFestivals,
      note: nextNote,
    };
  }

  function filteredRows() {
    const q = query.trim().toLowerCase();
    return allRows.filter(row => {
      if (sourceFilter && row.source !== sourceFilter) return false;
      if (viewFilter === 'photo' && row.imageKind !== 'photo') return false;
      if (viewFilter === 'photo-color' && !(row.imageKind === 'photo' && row.photoTone !== 'monochrome')) return false;
      if (viewFilter === 'photo-mono' && !(row.imageKind === 'photo' && row.photoTone === 'monochrome')) return false;
      if (viewFilter === 'pattern' && row.imageKind !== 'pattern') return false;
      if (viewFilter === 'drawing' && row.imageKind !== 'drawing') return false;
      if (viewFilter === 'annotated' && !row.annotated) return false;
      if (viewFilter === 'unannotated' && row.annotated) return false;
      if (q) {
        const hay = [row.title, row.cover, row.recordId, row.note, SOURCE_LABELS[row.source] || row.source,
          ...(row.festivalIds || []).map(id => CALENDAR_BY_ID.get(id)?.title || id)].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function countFor(key) {
    if (key === 'all') return allRows.length;
    if (key === 'photo') return allRows.filter(r => r.imageKind === 'photo').length;
    if (key === 'photo-color') return allRows.filter(r => r.imageKind === 'photo' && r.photoTone !== 'monochrome').length;
    if (key === 'photo-mono') return allRows.filter(r => r.imageKind === 'photo' && r.photoTone === 'monochrome').length;
    if (key === 'pattern') return allRows.filter(r => r.imageKind === 'pattern').length;
    if (key === 'drawing') return allRows.filter(r => r.imageKind === 'drawing').length;
    if (key === 'annotated') return allRows.filter(r => r.annotated).length;
    if (key === 'unannotated') return allRows.filter(r => !r.annotated).length;
    return 0;
  }

  function openLightbox(row) {
    const closeBtn = el('button', {type: 'button', class: 'btn btn-quiet', text: '关闭'});
    closeBtn.onclick = () => lightbox.close();
    const path=el('p',{class:'media-preview-path',text:row.cover});
    const edit=el('button',{type:'button',class:'btn btn-quiet',text:'编辑图片并下载'});
    edit.onclick=async()=>{
      const {editImage}=await import('./image-tools.js');
      editImage(row.cover,file=>{
        const link=document.createElement('a');
        link.href=URL.createObjectURL(file);
        link.download=(row.title||'图片')+'-'+file.name;
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      },path);
    };
    lightbox.replaceChildren(
      el('div', {class: 'media-preview-head'}, [
        el('strong', {text: row.title}),
        edit,closeBtn,
      ]),
      el('img', {src: row.cover, alt: row.title}),
      path
    );
    lightbox.showModal();
  }

  function render() {
    onCount?.(allRows.length);
    const rows = filteredRows();
    const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    page = Math.min(page, pages - 1);
    const slice = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    // 1. View filter tabs (Bitable style)
    const viewsBar = el('div', {class: 'bt-views', role: 'tablist', 'aria-label': '图像视图筛选'},
      VIEW_FILTERS.map(([key, label]) => {
        const btn = el('button', {type: 'button', class: 'bt-view-pill', 'aria-pressed': String(viewFilter === key)}, [
          label,
          el('b', {text: String(countFor(key))}),
        ]);
        btn.onclick = () => { viewFilter = key; page = 0; render(); };
        return btn;
      })
    );

    // 2. Toolbar: search, source select, UNESCO toggle, CSV export/import
    const searchInput = el('input', {type: 'search', class: 'bt-search', placeholder: '搜索标题、路径、条目编号、节日或备注…', value: query, 'aria-label': '搜索图像'});
    searchInput.oninput = () => { query = searchInput.value; page = 0; render(); };

    const sources = [...new Set(allRows.map(r => r.source).filter(Boolean))];
    const sourceSel = el('select', {class: 'bt-select', 'aria-label': '按来源筛选'}, [
      el('option', {value: '', text: '全部来源'}),
      ...sources.map(s => el('option', {value: s, text: SOURCE_LABELS[s] || s, ...(s === sourceFilter ? {selected: 'selected'} : {})})),
    ]);
    sourceSel.onchange = () => { sourceFilter = sourceSel.value; page = 0; render(); };

    const unescoBtn = el('button', {type: 'button', class: 'btn btn-quiet', text: includeUnesco ? '已载入 UNESCO 非遗照' : '＋ 载入 UNESCO 非遗照'});
    unescoBtn.disabled = includeUnesco && unescoLoaded;
    unescoBtn.onclick = async () => {
      unescoBtn.disabled = true;
      unescoBtn.textContent = '正在载入…';
      try {
        const extra = await loadHeritageImages();
        includeUnesco = true;
        unescoLoaded = true;
        allRows = mergeRows([...allRows, ...extra]);
        render();
      } catch (err) {
        notice(err.message || '非遗照片目录载入失败');
        unescoBtn.disabled = false;
        unescoBtn.textContent = '＋ 载入 UNESCO 非遗照';
      }
    };

    const exportBtn = el('button', {type: 'button', class: 'btn btn-quiet', text: '导出 CSV（飞书兼容）'});
    exportBtn.onclick = () => {
      const csv = serializeMediaCsv(rows);
      const blob = new Blob([csv], {type: 'text/csv;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      const a = el('a', {href: url, download: `ww-wiki-media-${new Date().toISOString().slice(0, 10)}.csv`});
      document.body.append(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      notice(`已导出 ${rows.length} 条记录，可直接导入飞书多维表格`);
    };

    const fileInput = el('input', {type: 'file', accept: '.csv,text/csv', hidden: 'hidden'});
    fileInput.onchange = async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      try {
        const items = parseMediaCsv(await file.text());
        if (!items.length) throw new Error('CSV 中没有可导入的标注行');
        await saveItems(items, `已从 CSV 批量导入并更新 ${items.length} 项图像标注`);
      } catch (err) {
        notice(err.message || 'CSV 导入失败');
      } finally {
        fileInput.value = '';
      }
    };
    const importBtn = el('button', {type: 'button', class: 'btn btn-quiet', text: '导入 CSV'});
    importBtn.onclick = () => fileInput.click();

    const toolbar = el('div', {class: 'bt-toolbar'}, [
      searchInput, sourceSel, unescoBtn, exportBtn, importBtn, fileInput,
    ]);

    // 3. Bulk action bar when rows selected
    const bulkBar = el('div', {class: 'bt-bulk', ...(selected.size ? {} : {hidden: 'hidden'})});
    if (selected.size) {
      const chosenRows = () => allRows.filter(r => selected.has(r.cover));
      const bulkKind = el('select', {class: 'bt-select', 'aria-label': '批量设置图像类型'}, [
        el('option', {value: '', text: '批量设类型…'}),
        ...Object.entries(IMAGE_KINDS).map(([k, v]) => el('option', {value: k, text: v})),
      ]);
      bulkKind.onchange = async () => {
        if (!bulkKind.value) return;
        const kind = bulkKind.value;
        try {
          await saveItems(chosenRows().map(r => payloadFor(r, {imageKind: kind})), `已批量设为「${IMAGE_KINDS[kind]}」`);
        } catch (err) { notice(err.message); }
      };

      const bulkTone = el('select', {class: 'bt-select', 'aria-label': '批量设置照片色彩'}, [
        el('option', {value: '', text: '批量设照片色彩…'}),
        ...Object.entries(PHOTO_TONES).map(([k, v]) => el('option', {value: k, text: v})),
      ]);
      bulkTone.onchange = async () => {
        if (!bulkTone.value) return;
        const tone = bulkTone.value;
        try {
          await saveItems(chosenRows().map(r => payloadFor(r, {imageKind: 'photo', photoTone: tone})), `已批量设为「${PHOTO_TONES[tone]}」`);
        } catch (err) { notice(err.message); }
      };

      const bulkFest = el('select', {class: 'bt-select', 'aria-label': '批量关联节日'}, [
        el('option', {value: '', text: '批量追加节日…'}),
        ...CALENDAR_ENTRIES.map(c => el('option', {value: c.id, text: `${c.title}（${c.category}）`})),
      ]);
      bulkFest.onchange = async () => {
        if (!bulkFest.value) return;
        const fid = bulkFest.value;
        const fname = CALENDAR_BY_ID.get(fid)?.title || fid;
        try {
          await saveItems(chosenRows().map(r => payloadFor(r, {
            festivalIds: [...new Set([...(r.festivalIds || []), fid])],
          })), `已为选中项关联节日「${fname}」`);
        } catch (err) { notice(err.message); }
      };

      const clearSel = el('button', {type: 'button', class: 'btn btn-quiet', text: '取消选择'});
      clearSel.onclick = () => { selected.clear(); render(); };

      bulkBar.append(
        el('strong', {text: `已选 ${selected.size} 项`}),
        bulkKind, bulkTone, bulkFest, clearSel
      );
    }

    // 4. Smart Table Grid
    const allChecked = slice.length > 0 && slice.every(r => selected.has(r.cover));
    const headCheck = el('input', {type: 'checkbox', 'aria-label': '全选当前页', ...(allChecked ? {checked: 'checked'} : {})});
    headCheck.onchange = () => {
      for (const r of slice) {
        if (headCheck.checked) selected.add(r.cover);
        else selected.delete(r.cover);
      }
      render();
    };

    const thead = el('thead', {}, [
      el('tr', {}, [
        el('th', {class: 'bt-col-check'}, [headCheck]),
        el('th', {class: 'bt-col-thumb', text: '预览'}),
        el('th', {text: '标题与路径'}),
        el('th', {text: '图像类型'}),
        el('th', {text: '照片色彩'}),
        el('th', {text: '关联节日'}),
        el('th', {text: '来源'}),
        el('th', {text: '备注'}),
      ]),
    ]);

    const tbody = el('tbody');
    if (!slice.length) {
      tbody.append(el('tr', {}, [el('td', {colspan: '8', text: '当前筛选条件下暂无图像。'})]));
    } else {
      for (const row of slice) {
        const cb = el('input', {type: 'checkbox', 'aria-label': `选择 ${row.title}`, ...(selected.has(row.cover) ? {checked: 'checked'} : {})});
        cb.onchange = () => {
          if (cb.checked) selected.add(row.cover);
          else selected.delete(row.cover);
          render();
        };

        const thumbBtn = el('button', {type: 'button', class: 'bt-thumb-btn', title: '点击查看大图'}, [
          el('img', {src: row.cover, alt: '', loading: 'lazy', decoding: 'async'}),
        ]);
        thumbBtn.onclick = () => openLightbox(row);

        const titleInput = el('input', {type: 'text', class: 'bt-inline-input', value: row.title, 'aria-label': '图像标题'});
        titleInput.onchange = async () => {
          const val = titleInput.value.trim();
          if (val === row.title) return;
          try { await saveItems([payloadFor(row, {title: val})], '标题已更新'); }
          catch (err) { notice(err.message); titleInput.value = row.title; }
        };

        const titleCell = el('div', {class: 'bt-title-cell'}, [
          titleInput,
          el('div', {class: 'bt-path-row'}, [
            el('a', {href: '/' + row.href, target: '_blank', rel: 'noopener', text: row.recordId || '查看原页'}),
            el('small', {text: row.cover}),
          ]),
        ]);

        const kindSelect = el('select', {class: `bt-pill-select is-${row.imageKind}`, 'aria-label': '图像类型'},
          Object.entries(IMAGE_KINDS).map(([k, v]) => el('option', {value: k, text: v, ...(k === row.imageKind ? {selected: 'selected'} : {})}))
        );
        kindSelect.onchange = async () => {
          try { await saveItems([payloadFor(row, {imageKind: kindSelect.value})], `已将「${row.title}」标注为${IMAGE_KINDS[kindSelect.value]}`); }
          catch (err) { notice(err.message); render(); }
        };

        const toneSelect = el('select', {
          class: `bt-pill-select ${row.imageKind === 'photo' ? 'is-tone-' + (row.photoTone || 'color') : 'is-disabled'}`,
          'aria-label': '照片色彩',
          ...(row.imageKind !== 'photo' ? {disabled: 'disabled'} : {}),
        }, [
          ...(row.imageKind !== 'photo' ? [el('option', {value: '', text: '—'})] : []),
          ...Object.entries(PHOTO_TONES).map(([k, v]) => el('option', {value: k, text: v, ...(row.imageKind === 'photo' && k === (row.photoTone || 'color') ? {selected: 'selected'} : {})})),
        ]);
        toneSelect.onchange = async () => {
          try { await saveItems([payloadFor(row, {imageKind: 'photo', photoTone: toneSelect.value})], `已更新照片色彩为「${PHOTO_TONES[toneSelect.value]}」`); }
          catch (err) { notice(err.message); render(); }
        };

        const festChips = el('div', {class: 'bt-fest-cell'}, [
          ...(row.festivalIds || []).map(fid => {
            const name = CALENDAR_BY_ID.get(fid)?.title || fid;
            const rm = el('button', {type: 'button', class: 'bt-chip-rm', 'aria-label': `移除 ${name}`, text: '×'});
            rm.onclick = async () => {
              try {
                await saveItems([payloadFor(row, {festivalIds: row.festivalIds.filter(x => x !== fid)})], `已取消关联「${name}」`);
              } catch (err) { notice(err.message); }
            };
            return el('span', {class: 'bt-fest-chip'}, [name, rm]);
          }),
        ]);
        const addFest = el('select', {class: 'bt-fest-add', 'aria-label': '添加关联节日'}, [
          el('option', {value: '', text: '+ 节日'}),
          ...CALENDAR_ENTRIES.filter(c => !(row.festivalIds || []).includes(c.id))
            .map(c => el('option', {value: c.id, text: c.title})),
        ]);
        addFest.onchange = async () => {
          if (!addFest.value) return;
          const fid = addFest.value;
          try {
            await saveItems([payloadFor(row, {festivalIds: [...(row.festivalIds || []), fid]})], `已关联节日「${CALENDAR_BY_ID.get(fid)?.title || fid}」`);
          } catch (err) { notice(err.message); }
        };
        festChips.append(addFest);

        const noteInput = el('input', {type: 'text', class: 'bt-inline-input', value: row.note || '', placeholder: '填写备注…', 'aria-label': '备注'});
        noteInput.onchange = async () => {
          const val = noteInput.value.trim();
          if (val === (row.note || '')) return;
          try { await saveItems([payloadFor(row, {note: val})], '备注已保存'); }
          catch (err) { notice(err.message); noteInput.value = row.note || ''; }
        };

        tbody.append(el('tr', {class: selected.has(row.cover) ? 'is-selected' : ''}, [
          el('td', {class: 'bt-col-check'}, [cb]),
          el('td', {class: 'bt-col-thumb'}, [thumbBtn]),
          el('td', {}, [titleCell]),
          el('td', {}, [kindSelect]),
          el('td', {}, [toneSelect]),
          el('td', {}, [festChips]),
          el('td', {class: 'bt-col-source', text: SOURCE_LABELS[row.source] || row.source || '—'}),
          el('td', {}, [noteInput]),
        ]));
      }
    }

    const tableWrap = el('div', {class: 'scroll bt-grid-wrap'}, [
      el('table', {class: 'bt-table'}, [thead, tbody]),
    ]);

    const prevBtn = el('button', {type: 'button', class: 'btn btn-quiet', text: '上一页', ...(page <= 0 ? {disabled: 'disabled'} : {})});
    const nextBtn = el('button', {type: 'button', class: 'btn btn-quiet', text: '下一页', ...(page + 1 >= pages ? {disabled: 'disabled'} : {})});
    prevBtn.onclick = () => { page--; render(); };
    nextBtn.onclick = () => { page++; render(); };
    const foot = el('footer', {class: 'bt-footer'}, [
      el('span', {text: `共 ${rows.length} 张图像 · 第 ${page + 1} / ${pages} 页`}),
      prevBtn, nextBtn,
    ]);

    container.replaceChildren(viewsBar, toolbar, bulkBar, tableWrap, foot);
  }

  return {
    async load() {
      container.replaceChildren(el('p', {text: '正在载入全站图像清单与标注…'}));
      const [bootstrap, anns] = await Promise.all([
        api('/api/library/bootstrap'),
        loadMediaAnnotations({fresh: true}),
      ]);
      annotations = anns || {};
      const records = bootstrap?.data?.records || [];
      const resources = withResearchPresets(bootstrap?.data?.researchResources || []);
      allRows = mergeRows([...recordImages(records, annotations), ...exhibitionImages(resources, annotations)]);
      render();
    },
  };
}
