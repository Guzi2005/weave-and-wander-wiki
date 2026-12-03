import './library/control-hint.js';
const $ = selector => document.querySelector(selector);
const text = (tag, content) => Object.assign(document.createElement(tag), {textContent:content});
const notice = message => { $('#notice').textContent = message; };
const labels = {records:'档案条目',users:'用户管理',invites:'邀请码'};
const columns = {records:['条目','类别','状态','操作'],users:['邮箱','权限','操作'],invites:['编号','到期时间','使用状态','操作']};
const placeholders = {records:'搜索标题或条目编号',users:'搜索用户邮箱',invites:'搜索邀请编号或状态'};
const accountsOnly = document.querySelector('meta[name="ww-public"]')?.content === 'true';
$('[data-tab="records"]').hidden = accountsOnly;
let data, self, tab = accountsOnly ? 'users' : 'records', page = 0, editing;
const pageSize = 20;
async function api(path,method='GET',body) {
  const response = await fetch(path,{method,cache:'no-store',headers:body && {'Content-Type':'application/json'},body:JSON.stringify(body)});
  if (response.status===401 || response.status===403) {
    $('#workspace').hidden = true;
    $('dialog').close();
    $('#login').hidden = false;
    throw new Error('请使用管理员账号登录后进入工作台。');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '操作失败，请重试');
  return result;
}
async function load() {
  const admin = await api('/api/admin');
  const archive = accountsOnly ? {records:[]} : await api('/api/records');
  data = {records:archive.records,users:admin.users,invites:admin.invites};
  self = admin.self;
  $('#workspace').hidden = false;
  render();
}
function action(label,fn) {
  const button = text('button',label);
  button.className = 'btn btn-quiet';
  button.onclick = async () => {
    button.disabled = true;
    try { await fn(); } catch(error) { notice(error.message); }
    finally { button.disabled = false; }
  };
  return button;
}
const inviteState = invite => invite.usedBy ? '已使用' : invite.revoked ? '已撤销' : Number(invite.expires)<=Date.now() ? '已过期' : '可使用';
function cells(row) {
  if (tab==='records') {
    const name = text('strong',row.title);
    const group = document.createElement('div');
    group.append(name,text('small',row.id));
    return [group,row.category,row.status,action('编辑',()=>openEditor(row))];
  }
  if (tab==='users') {
    const admin = row.role==='admin';
    return [row.email,admin?'管理员':'用户',row.id===self?'当前账户':action(admin?'调整为用户':'设为管理员',async()=>{
      if (!confirm('将 '+row.email+' 的权限调整为'+(admin?'用户':'管理员')+'？')) return;
      await api('/api/admin/role','POST',{id:row.id,role:admin?'reader':'admin'});
      await load(); notice('用户权限已更新');
    })];
  }
  const state = inviteState(row);
  return [row.id,new Date(row.expires).toLocaleString('zh-CN'),state,state==='可使用'?action('撤销',async()=>{
    if (!confirm('撤销此邀请码？')) return;
    await api('/api/admin/revoke','POST',{id:row.id});
    $('#issued').hidden = true;
    await load(); notice('邀请码已撤销');
  }):'—'];
}
function render() {
  for (const button of document.querySelectorAll('[data-tab]')) {
    const key=button.dataset.tab;
    button.setAttribute('aria-current',key===tab?'page':'false');
    button.querySelector('b').textContent=data[key].length;
  }
  $('#caption').textContent=labels[tab];
  $('#query').placeholder=placeholders[tab];
  $('#action').hidden=tab==='users';
  $('#ai-action').hidden=tab!=='records';
  $('#action').textContent=tab==='records'?'＋ 新建条目':'＋ 生成邀请码';
  const term=$('#query').value.trim().toLowerCase();
  const rows=data[tab].filter(row=>{
    const fields=tab==='records'?[row.title,row.id]:tab==='users'?[row.email]:[row.id,inviteState(row)];
    return fields.join(' ').toLowerCase().includes(term);
  });
  const pages=Math.max(1,Math.ceil(rows.length/pageSize));
  page=Math.min(page,pages-1);
  const head=document.createElement('tr');
  for(const col of columns[tab]) head.append(text('th',col));
  $('thead').replaceChildren(head);
  const body=$('tbody');
  body.replaceChildren();
  for(const row of rows.slice(page*pageSize,(page+1)*pageSize)){
    const tr=document.createElement('tr');
    for(const value of cells(row)){const td=document.createElement('td');td.append(value ?? '—');tr.append(td);}
    body.append(tr);
  }
  if(!rows.length){const tr=document.createElement('tr'),td=text('td',term?'未找到匹配项':'暂无记录');td.colSpan=columns[tab].length;tr.append(td);body.append(tr);}
  $('#count').textContent='共 '+rows.length+' 项 · 第 '+(page+1)+' / '+pages+' 页';
  $('#prev').disabled=!page;
  $('#next').disabled=page+1>=pages;
}
for(const button of document.querySelectorAll('[data-tab]')) button.onclick=()=>{
  tab=button.dataset.tab;page=0;$('#query').value='';$('#issued').hidden=true;notice('');render();
};
$('#query').oninput=()=>{page=0;render();};
$('#prev').onclick=()=>{page--;render();};
$('#next').onclick=()=>{page++;render();};
const form=$('dialog form');
function openEditor(record){
  editing=record;
  $('#form-title').textContent=record?'编辑条目':'新建条目';
  form.elements.title.value=record?.title || '';
  form.elements.status.value=record?.status || '待整理';
  form.elements.status.disabled=!record;
  $('#form-error').textContent='';
  $('dialog').showModal();form.elements.title.focus();
}
$('#cancel').onclick=()=>$('dialog').close();
form.onsubmit=async event=>{
  event.preventDefault();
  const button=form.querySelector('.primary');button.disabled=true;
  try{
    const title=form.elements.title.value.trim();
    if(!title)throw new Error('请填写条目标题');
    if(editing)await api('/api/records/'+encodeURIComponent(editing.id),'PATCH',{title,status:form.elements.status.value});
    else await api('/api/records','POST',{title});
    $('dialog').close();notice('条目已保存');
    await load();
  }catch(error){if($('dialog').open)$('#form-error').textContent=error.message;else notice(error.message);}
  finally{button.disabled=false;}
};
$('#action').onclick=async()=>{
  if(tab==='records')return openEditor(null);
  $('#action').disabled=true;
  try{
    const result=await api('/api/admin/invites','POST',{});
    $('#code').value=result.code;$('#issued').hidden=false;
    notice('邀请码已生成，7 天内可使用一次。');await load();
  }catch(error){notice(error.message);}finally{$('#action').disabled=false;}
};
$('#copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('#code').value);notice('邀请码已复制');}
  catch{$('#code').select();notice('请复制已选中的邀请码');}
};
try{await load();notice('');}catch(error){notice(error.message);}
