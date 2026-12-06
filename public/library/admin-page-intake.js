export const AI_STATE_LABELS = {pending: '待处理', processing: '处理中', failed: '处理失败', needs_review: '待人工核对'};

export function mountPageIntake({container, api, reload}) {
  const make = (tag, content = '') => Object.assign(document.createElement(tag), {textContent: content});
  const panel = make('details'); panel.className = 'pw-intake';
  panel.append(make('summary', '飞书采集表 · 按采集日期安排 AI 整理'));
  const body = make('div'); body.className = 'pw-intake-body';
  body.append(make('p', '同步或导入只新增、更新私有资料；同日新记录不会遗漏。点击处理后按采集日期从早到晚执行，失败项可重试，结果需人工核对，不自动发布。'));
  const form = make('div'); form.className = 'pw-form-grid';
  function input(label, type = 'text', value = '') {
    const node = make('input'); Object.assign(node, {type, value, className: 'pw-input'});
    const wrap = make('label', label); wrap.className = 'pw-field'; wrap.append(node); form.append(wrap); return node;
  }
  const sourceName = input('CSV 采集表标识（再次导入时保持一致）', 'text', '飞书采集表');
  const since = input('采集日期起（包含当天，留空处理全部）', 'date');
  const tableUrl = input('飞书多维表格链接（含 /base/ 和 table 参数）', 'url');
  const file = input('或者选择飞书导出的 UTF-8 CSV / TSV', 'file'); file.accept = '.csv,.tsv,text/csv,text/tab-separated-values';
  const buttons = make('div'); buttons.className = 'pw-actions';
  function action(label, fn) {
    const btn = make('button', label); btn.type = 'button'; btn.className = 'pw-button'; btn.addEventListener('click', fn); buttons.append(btn); return btn;
  }
  const message = make('p'); message.className = 'pw-message'; message.setAttribute('role', 'status');
  const error = make('p'); error.className = 'pw-error'; error.setAttribute('role', 'alert'); error.hidden = true;
  let timer, running = false, loading = false;
  const importButton = action('导入 CSV', () => importData(false));
  const syncButton = action('读取飞书新数据', () => importData(true));
  body.append(form, buttons, make('p', '必需列：标题（或名称）、采集日期。可选：记录ID、类型、分类、标签、网址、原文摘录、调研笔记、待核实事项、图片网址。建议保留记录ID；没有时按网址＋标题去重。飞书附件请另行上传或提供图片网址。'));
  const settings = make('div'); settings.className = 'pw-intake-settings';
  const limit = make('input'); Object.assign(limit, {type: 'number', min: '1', max: '10', value: '5', className: 'pw-input'});
  const limitLabel = make('label', '本批处理条数（1–10）'); limitLabel.className = 'pw-field'; limitLabel.append(limit);
  function check(text) { const label = make('label', text); const box = make('input'); box.type = 'checkbox'; label.prepend(box); settings.append(label); return box; }
  const images = check('识别已上传图片及图片网址（需视觉模型，最多 4 张 / 条）');
  const retry = check('包含失败项，重新尝试');
  settings.prepend(limitLabel);
  body.append(settings, make('p', '处理时，采集原文、读取的网页文字及勾选的图片会发送给服务端配置的 AI 模型。原始资料与识别、整理结果分开保存；PDF 请先补充原文或上传页面图片。'));
  const runButtons = make('div'); runButtons.className = 'pw-actions';
  const runButton = make('button', '按采集日期处理新数据'); runButton.type = 'button'; runButton.className = 'pw-button pw-button-primary';
  const stopButton = make('button', '本条完成后停止'); stopButton.type = 'button'; stopButton.className = 'pw-button'; stopButton.hidden = true;
  const statusButton = make('button', '刷新任务状态'); statusButton.type = 'button'; statusButton.className = 'pw-button';
  const state = make('p'); state.className = 'pw-message'; state.setAttribute('role', 'status');
  runButtons.append(runButton, stopButton, statusButton);
  body.append(runButtons, state, message, error); panel.append(body); container.append(panel);

  function showError(reason) { error.hidden = false; error.textContent = reason.message || '操作失败'; }
  function lock(value) { loading = value; importButton.disabled = syncButton.disabled = value || running; runButton.disabled = value || running; }
  async function importData(remote) {
    if (loading || running) return;
    error.hidden = true; lock(true);
    try {
      if (!remote && !file.files.length) throw new Error('请先选择 CSV 或 TSV 文件');
      if (!remote && file.files[0].size > 4 * 1024 * 1024) throw new Error('CSV 文件最大 4 MiB');
      const result = remote
        ? await api('/api/admin/page-workspace/sync', 'POST', {tableUrl: tableUrl.value, since: since.value})
        : await api('/api/admin/page-workspace/import', 'POST', {csv: await file.files[0].text(), sourceName: sourceName.value, since: since.value});
      message.textContent = `新增 ${result.created} 条，更新 ${result.updated} 条，未变化 ${result.unchanged} 条，早于指定日期 ${result.skipped} 条。` + (result.conflicts.length ? ` ${result.conflicts.length} 个手工修改字段已保留，请核对采集表更新。` : '') + (result.attachmentNotice || '');
      await reload(); await refresh();
    } catch (reason) { showError(reason); }
    finally { lock(false); }
  }
  function renderStatus(value) {
    const wasRunning = running; running = value.running;
    state.textContent = `${running ? '正在处理' : '当前未运行'} · 本批完成 ${value.completed} / ${value.total}，失败 ${value.failed}，待处理 ${value.pending}。` + (value.current ? ` 当前：${value.current}` : '') + (value.error || '') + (!value.configured ? ' 服务端尚未配置 AI 模型。' : '');
    stopButton.hidden = !running; lock(loading);
    clearTimeout(timer);
    if (running) timer = setTimeout(() => { void refresh(); }, 2500);
    if (wasRunning && !running) void reload();
  }
  async function refresh() {
    try { renderStatus(await api('/api/admin/page-workspace/intake')); }
    catch (reason) { clearTimeout(timer); showError(reason); }
  }
  runButton.addEventListener('click', async () => {
    if (loading || running) return;
    error.hidden = true; lock(true);
    try {
      renderStatus(await api('/api/admin/page-workspace/process', 'POST', {since: since.value, limit: Number(limit.value), readImages: images.checked, retryFailures: retry.checked}));
      await reload();
    } catch (reason) { showError(reason); }
    finally { lock(false); }
  });
  stopButton.addEventListener('click', async () => {
    try { await api('/api/admin/page-workspace/stop', 'POST', {}); message.textContent = '已请求停止；当前条目完成后不再启动下一条。'; }
    catch (reason) { showError(reason); }
  });
  statusButton.addEventListener('click', refresh);
  panel.addEventListener('toggle', () => { if (panel.open) void refresh(); });
  return {refresh};
}
