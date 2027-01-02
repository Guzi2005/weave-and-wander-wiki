import './library/control-hint.js';
import {hasPermission} from './library/account-permissions.js';
import {mountAdminMediaTable} from './library/admin-media-table.js';
import {mountAdminPageWorkspace} from './library/admin-page-workspace.js';
const $ = selector => document.querySelector(selector);
const text = (tag, content) => Object.assign(document.createElement(tag), {textContent:content});
const notice = message => { $('#notice').textContent = message; };
const permissionLabels={content:'内容编辑',reviews:'图书验收',invites:'邀请码',users:'人员权限'};
const labels={records:'档案条目',media:'图像管理',users:'人员账户',applications:'权限申请',invites:'邀请码'};
const columns={records:['条目','类别','状态','操作'],users:['账户','权限','操作'],applications:['申请人','申请说明','申请时间','操作'],invites:['编号','到期时间','使用状态','操作']};
const placeholders={records:'搜索标题或条目编号',users:'搜索用户名或邮箱',applications:'搜索申请人或申请说明',invites:'搜索邀请编号或状态'};
const tabPermissions={pages:'content',records:'content',tags:'content',standards:'content',media:'content',users:'users',applications:'users',invites:'invites'};
const production=document.querySelector('meta[name="ww-public"]')?.content==='true';
const data={records:[],media:[],users:[],applications:[],invites:[]};
let self,tab,page=0,editing,accessTarget,loadVersion=0,mediaTable,pageWorkspace,tagsWorkspace;
const pageSize = 20;
async function api(path,method='GET',body) {
  const response = await fetch(path,{method,cache:'no-store',headers:body && {'Content-Type':'application/json'},body:JSON.stringify(body)});
  if (response.status===401) {
    $('#workspace').hidden = true;
    document.querySelectorAll('dialog[open]').forEach(d=>d.close());
    $('#login').hidden = false;
    throw new Error('请使用管理员账号登录后进入工作台。');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '操作失败，请重试');
  return result;
}
async function load() {
  const version=++loadVersion;
  $('#list-panel').hidden=true;
  $('#media-panel').hidden=true;
  $('#pages-panel').hidden=true;
  $('#tags-panel').hidden=true;
  const standards=$('#standards-panel');
  standards.hidden=tab!=='standards';
  if(tab==='standards'){
    for(const button of document.querySelectorAll('[data-tab]')){
      button.setAttribute('aria-current',button.dataset.tab===tab?'page':'false');
    }
    standards.textContent='正在读取标准词典…';
    const {mountStandards}=await import('./library/admin-standards.js');
    if(version!==loadVersion)return;
    await mountStandards(standards,$('[data-tab="standards"] b'),()=>version===loadVersion);
    return;
  }
  if(tab==='tags'){
    for(const button of document.querySelectorAll('[data-tab]')){
      button.setAttribute('aria-current',button.dataset.tab==='tags'?'page':'false');
    }
    $('#tags-panel').hidden=false;
    if(!tagsWorkspace){
      const {mountAdminTags}=await import('./library/admin-tags.js');
      if(version!==loadVersion)return;
      tagsWorkspace=mountAdminTags({
        container: $('#tags-panel'), api, notice,
        onCount: count => {
          if(tab!=='tags')return;
          const badge = document.querySelector('[data-tab="tags"] b');
          if (badge) badge.textContent = String(count);
        },
      });
    }
    await tagsWorkspace.load();
    return;
  }
  if(tab==='pages'){
    for(const button of document.querySelectorAll('[data-tab]')){
      button.setAttribute('aria-current',button.dataset.tab==='pages'?'page':'false');
    }
    $('#pages-panel').hidden=false;
    pageWorkspace ??= mountAdminPageWorkspace({
      container: $('#pages-panel'), api, notice, production,
      onCount: count => { document.querySelector('[data-tab="pages"] b').textContent=String(count); },
    });
    await pageWorkspace.load();
    return;
  }
  if(tab==='media'){
    for(const button of document.querySelectorAll('[data-tab]')){
      button.setAttribute('aria-current',button.dataset.tab==='media'?'page':'false');
    }
    $('#media-panel').hidden=false;
    mediaTable ??= mountAdminMediaTable({
      container: $('#media-panel'),
      api,
      notice,
      onCount: count => {
        const badge = document.querySelector('[data-tab="media"] b');
        if (badge) badge.textContent = String(count);
      },
    });
    await mediaTable.load();
    return;
  }
  if(tab==='records'){
    const result=await api('/api/records');
    if(version!==loadVersion)return;
    data.records=result.records;
  }else if(tab==='users'||tab==='applications'){
    const result=await api('/api/admin/access');
    if(version!==loadVersion)return;
    data.users=result.users;data.applications=result.applications;
  }else if(tab==='invites'){
    const result=await api('/api/admin');
    if(version!==loadVersion)return;
    data.invites=result.invites;
  }else return;
  $('#list-panel').hidden=false;
  render();
}
async function initialize(){
  const {user}=await api('/api/auth/session');
  self=user?.id;
  $('#review-link').hidden=!hasPermission(user,'reviews');
  $('#book-link').hidden=production||!hasPermission(user,'content');
  const requestedTab=location.hash.replace(/^#/,'');
  for(const button of document.querySelectorAll('[data-tab]')){
    const key=button.dataset.tab;
    button.hidden=!hasPermission(user,tabPermissions[key]) || (production && key==='records');
    if(!button.hidden&&key===requestedTab)tab=key;
  }
  if(!tab)for(const button of document.querySelectorAll('[data-tab]')){
    if(!button.hidden){tab=button.dataset.tab;break;}
  }
  if(tab)syncTabHash();
  if(!tab && $('#review-link').hidden){
    $('#login').hidden=Boolean(user);
    notice(user?'此账户没有可用的后台功能。':'请先登录管理员账户。');return;
  }
  $('#workspace').hidden=false;notice('');await load();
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
    const permissions=Object.keys(permissionLabels).filter(key=>hasPermission(row,key));
    const name=document.createElement('div');
    name.append(text('strong',row.username||row.email),text('small',row.username?row.email:row.id));
    return [name,permissions.map(key=>permissionLabels[key]).join('、')||'普通用户',row.id===self?'当前账户':action('调整权限',()=>openAccess(row))];
  }
  if(tab==='applications'){
    const actions=document.createElement('div');
    const user=data.users.find(person=>person.id===row.userId);
    if(user && user.id!==self){
      actions.append(action('审核',()=>openAccess(user,row)),action('驳回',async()=>{
        if(!confirm('驳回 '+row.email+' 的权限申请？'))return;
        await api('/api/admin/access','PATCH',{userId:user.id,applicationId:row.id,permissions:[]});
        await load();notice('申请已驳回');
      }));
    }
    return [row.username||row.email,row.reason,new Date(row.createdAt).toLocaleString('zh-CN'),actions];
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
    button.querySelector('b').textContent=(key===tab||(key==='applications'&&tab==='users')||(key==='users'&&tab==='applications'))?data[key].length:'';
  }
  $('#caption').textContent=labels[tab];
  $('#query').placeholder=placeholders[tab];
  $('#action').hidden=tab==='users'||tab==='applications';
  $('#ai-action').hidden=tab!=='records';
  $('#action').textContent=tab==='records'?'＋ 新建条目':'＋ 生成邀请码';
  const term=$('#query').value.trim().toLowerCase();
  const rows=data[tab].filter(row=>{
    const fields=tab==='records'?[row.title,row.id]:tab==='users'||tab==='applications'?[row.email,row.username,row.reason]:[row.id,inviteState(row)];
    return fields.join(' ').toLowerCase().includes(term);
  });
  const pages=Math.max(1,Math.ceil(rows.length/pageSize));
  page=Math.min(page,pages-1);
  const head=document.createElement('tr');
  for(const col of columns[tab]) head.append(text('th',col));
  $('#list-panel thead').replaceChildren(head);
  const body=$('#list-panel tbody');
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
function syncTabHash(){
  try{
    const next=['tags','standards'].includes(tab)?'#'+tab:'';
    if(next){if(location.hash!==next)history.replaceState(null,'',next);}
    else if(['#tags','#standards'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search);
  }catch{}
}
for(const button of document.querySelectorAll('[data-tab]')) button.onclick=async()=>{
  tab=button.dataset.tab;page=0;$('#query').value='';$('#issued').hidden=true;notice('');
  syncTabHash();
  try{await load();}catch(error){notice(error.message);}
};
$('#query').oninput=()=>{page=0;render();};
$('#prev').onclick=()=>{page--;render();};
$('#next').onclick=()=>{page++;render();};
const recordDialog=$('#record-dialog');
const form=recordDialog.querySelector('form');
function openEditor(record){
  editing=record;
  $('#form-title').textContent=record?'编辑条目':'新建条目';
  form.elements.title.value=record?.title || '';
  form.elements.status.value=record?.status || '待整理';
  form.elements.status.disabled=!record;
  $('#form-error').textContent='';
  recordDialog.showModal();form.elements.title.focus();
}
$('#cancel').onclick=()=>recordDialog.close();
form.onsubmit=async event=>{
  event.preventDefault();
  const button=form.querySelector('.primary');button.disabled=true;
  try{
    const title=form.elements.title.value.trim();
    if(!title)throw new Error('请填写条目标题');
    if(editing)await api('/api/records/'+encodeURIComponent(editing.id),'PATCH',{title,status:form.elements.status.value});
    else await api('/api/records','POST',{title});
    recordDialog.close();notice('条目已保存');
    await load();
  }catch(error){if(recordDialog.open)$('#form-error').textContent=error.message;else notice(error.message);}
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
const accessDialog=$('#access-dialog');
const checkboxes=[...document.querySelectorAll('#permissions input')];
const template=$('#access-template');
function syncTemplate(){
  const value=checkboxes.filter(box=>box.checked).map(box=>box.value).join(',')||'reader';
  template.value=[...template.options].some(option=>option.value===value)?value:'';
}
template.onchange=()=>{
  if(!template.value)return;
  const selection=template.value.split(',');
  checkboxes.forEach(box=>{box.checked=selection.includes(box.value);});
};
checkboxes.forEach(box=>{box.onchange=syncTemplate;});
function openAccess(user,application){
  accessTarget={user,application};
  $('#access-title').textContent=application?'审核权限申请':'分配账户权限';
  $('#access-person').textContent=user.email;
  $('#application-reason').hidden=!application;
  $('#application-reason').textContent=application?.reason||'';
  for(const box of checkboxes)box.checked=hasPermission(user,box.value);
  syncTemplate();
  $('#access-error').textContent='';
  $('#save-access').textContent=application?'批准申请':'保存权限';
  accessDialog.showModal();
}
$('#close-access').onclick=()=>accessDialog.close();
$('#access-form').onsubmit=async event=>{
  event.preventDefault();
  const {user,application}=accessTarget;
  const permissions=checkboxes.filter(box=>box.checked).map(box=>box.value);
  if(application&&!permissions.length){$('#access-error').textContent='请至少选择一项要授予的权限。';return;}
  $('#save-access').disabled=true;
  try{
    await api('/api/admin/access','PATCH',{userId:user.id,permissions,...(application?{applicationId:application.id}:{})});
    accessDialog.close();await load();notice(application?'申请已批准':'账户权限已更新');
  }catch(error){if(accessDialog.open)$('#access-error').textContent=error.message;else notice(error.message);}
  finally{$('#save-access').disabled=false;}
};
try{await initialize();}catch(error){notice(error.message);}
