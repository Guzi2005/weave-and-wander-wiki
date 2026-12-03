const $ = selector => document.querySelector(selector);
const make = (tag, content) => Object.assign(document.createElement(tag), {textContent:content});
const notice = message => { $('#notice').textContent = message; };
const selected = new Map();
let records = [], reviewRows = [];

async function api(path, input) {
  const response = await fetch(path, input ? {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(input)
  } : {cache:'no-store'});
  if ([401,403].includes(response.status)) {
    $('#compose').hidden = $('#review').hidden = true;
    $('#login').hidden = false;
    throw new Error('请使用管理员账号登录。');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '请求失败，请重试。');
  return result;
}

function checkbox(label, checked, change) {
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = checked;
  input.onchange = () => change(input.checked);
  const row = make('label','');
  row.append(input, ' ' + label);
  return row;
}

function renderTargets() {
  const query = $('#search').value.trim().toLowerCase();
  const matches = records.filter(row => [row.title,row.id].some(value => value.toLowerCase().includes(query)));
  $('#matches').replaceChildren(...matches.slice(0,30).map(row => checkbox(
    row.title + ' · ' + row.id, selected.has(row.id), checked => {
      if (!checked) selected.delete(row.id);
      else if (selected.size < 8) selected.set(row.id,{id:row.id,title:row.title});
      else notice('每次最多整理 8 个条目。');
      renderTargets();
    })));
  if (matches.length > 30) $('#matches').append(make('small','显示前 30 项，输入更完整的标题或编号可缩小范围。'));
  if (!matches.length) $('#matches').append(make('small','没有匹配的已有条目。'));
  $('#selection-count').textContent = '已选目标 ' + selected.size + ' / 8';
  $('#selected').replaceChildren(...Array.from(selected, ([key,row]) => checkbox(
    row.title + ' · ' + (row.id || '新建'), true, () => { selected.delete(key); renderTargets(); })));
}

function addTarget() {
  const title = $('#new-title').value.trim();
  if (!title) return notice('请填写新条目标题。');
  if (selected.size >= 8) return notice('每次最多整理 8 个条目。');
  if (Array.from(selected.values()).some(row => row.title === title)) return notice('此标题已加入目标。');
  selected.set('new:' + title, {title});
  $('#new-title').value = '';
  renderTargets();
  notice('');
}
$('#add-target').onclick = addTarget;
$('#new-title').onkeydown = event => {
  if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); addTarget(); }
};
$('#search').oninput = renderTargets;

function field(container, title, tag, name, maxLength) {
  const label = make('label',title);
  const input = document.createElement(tag);
  Object.assign(input,{name,maxLength});
  if (tag === 'textarea') input.rows = 4;
  label.append(input);
  container.append(label);
  return input;
}
function refreshSources() {
  const sources = [...$('#sources').children];
  sources.forEach((source,index) => {
    source.querySelector('legend').textContent = '资料 ' + (index + 1);
    source.querySelector('button').hidden = sources.length === 1;
  });
  $('#add-source').disabled = sources.length >= 6;
}
function addSource() {
  const group = make('fieldset','');
  group.append(make('legend',''));
  field(group,'出处名称（如书名、机构或笔记标题）','input','label',120);
  field(group,'来源网址','input','url',500).type = 'url';
  field(group,'资料原文（也可以只填网址）','textarea','text',12000);
  const remove = make('button','移除此资料');
  remove.type = 'button';
  remove.className = 'btn btn-quiet';
  remove.onclick = () => { group.remove(); refreshSources(); };
  group.append(remove);
  $('#sources').append(group);
  refreshSources();
}
$('#add-source').onclick = addSource;

function showDrafts(drafts) {
  $('#drafts').replaceChildren();
  reviewRows = drafts.map(draft => {
    const card = make('fieldset','');
    card.append(make('legend',draft.title + (draft.revision ? ' · 补充已有条目' : ' · 新建条目')));
    if (!draft.facts.length) card.append(make('p','未找到有原文支持的事实，可返回补充资料。'));
    const rows = draft.facts.map((fact,index) => {
      const section = make('div','');
      section.className = 'ai-fact';
      const choice = checkbox('采用事实 ' + (index + 1),true,() => {});
      section.append(choice);
      const edit = field(section,'草稿表述','textarea','fact',300);
      edit.value = fact.text;
      const source = make('small','出处 · ');
      if (/^https?:\/\//i.test(fact.source)) {
        const link = make('a',fact.source);
        Object.assign(link,{href:fact.source,target:'_blank',rel:'noopener noreferrer'});
        source.append(link);
      } else source.append(fact.source);
      section.append(source,make('blockquote',fact.quote));
      card.append(section);
      return {fact,choice:choice.querySelector('input'),edit};
    });
    $('#drafts').append(card);
    return {draft,card,rows};
  });
  $('#review').hidden = false;
  $('#compose').hidden = true;
  $('#confirm').disabled = !reviewRows.some(row => row.rows.length);
}
$('#compose').onsubmit = async event => {
  event.preventDefault();
  if (!selected.size) return notice('请勾选已有条目或加入一个新目标。');
  const sources = [...$('#sources').children].map(group => Object.fromEntries(
    [...group.querySelectorAll('input,textarea')].map(input => [input.name,input.value.trim()])));
  if (sources.some(row => !row.text && !row.url)) return notice('每份资料至少需要网址或原文。');
  $('#inputs').disabled = true;
  notice('正在读取资料并生成草稿…');
  try {
    const result = await api('/api/admin/ai/drafts',{targets:[...selected.values()],sources});
    showDrafts(result.drafts);
    notice('请核对草稿及出处。');
  } catch (error) { notice(error.message); }
  finally { $('#inputs').disabled = false; }
};
$('#back').onclick = () => {
  if (!window.confirm('返回修改目标或资料？再次生成会替换当前草稿。')) return;
  $('#review').hidden = true;
  $('#compose').hidden = false;
  notice('');
};

$('#review').onsubmit = async event => {
  event.preventDefault();
  const drafts = reviewRows.map(({draft,rows}) => ({...draft,facts:rows
    .filter(({choice}) => choice.checked)
    .map(({fact,edit}) => ({...fact,text:edit.value.trim()}))})).filter(draft => draft.facts.length);
  if (!drafts.length) return notice('请至少勾选一条事实。');
  if (drafts.some(draft => draft.facts.some(fact => !fact.text))) return notice('请补全勾选的草稿表述。');
  $('#review-inputs').disabled = true;
  notice('正在写入所选条目…');
  try {
    const result = await api('/api/admin/ai/confirm',{drafts});
    const ids = new Set(result.records.map(record => record.id));
    for (const record of result.records) {
      const link = make('a',record.title);
      link.href = '/#/record/' + encodeURIComponent(record.id);
      const line = make('p','已写入 Wiki · ');
      line.append(link);
      $('#saved').append(line);
      if (!records.some(row => row.id === record.id)) records.push(record);
    }
    for (const row of reviewRows) if (ids.has(row.draft.id)) row.card.remove();
    reviewRows = reviewRows.filter(row => !ids.has(row.draft.id));
    selected.clear();
    renderTargets();
    const remaining = reviewRows.some(row => row.rows.length);
    $('#review').hidden = !remaining;
    $('#compose').hidden = remaining;
    notice(remaining ? '所选条目已写入，其他草稿可继续审核。' : '所选条目已写入。');
  } catch (error) { notice(error.message); }
  finally { $('#review-inputs').disabled = false; }
};

try {
  await api('/api/admin');
  records = (await api('/api/records')).records;
  renderTargets();
  addSource();
  $('#compose').hidden = false;
  notice('');
} catch (error) { notice(error.message); }
