import directory from './profile-directory.json' with {type:'json'};

const separator = ' / ';
const jobs = ['学生','学者','手工艺从业者','游戏美术','独立工作室','教师','研究员','策展人','服装设计师','纺织设计师','插画师','摄影师','绣娘','织工','裁缝','文物修复师','编辑','自由职业者'];
const join = path=>path.join(separator);
const normalize = text=>text.toLowerCase().replace(/[\s/·]+/g,'');
export function suggestPaths(rows, text) {
  const parts=text.trim().toLowerCase().split(/[\s/·]+/).filter(Boolean);
  if(!parts.length)return [];
  return rows.filter(row=>parts.every(part=>normalize(join(row)).includes(part)))
    .sort((a,b)=>Number(!a.at(-1).toLowerCase().includes(parts.at(-1)))-Number(!b.at(-1).toLowerCase().includes(parts.at(-1))) || a.length-b.length)
    .slice(0,12);
}

function field(form,name,title,value,rows,levels=[]) {
  const box=document.createElement('div');
  box.innerHTML='<label></label><div class="pi-entry"><input type="text" maxlength="80" autocomplete="off"><div class="pi-matches" hidden></div></div><div class="pi-path"></div>';
  const label=box.querySelector('label'), input=box.querySelector('input');
  const menu=box.querySelector('.pi-matches'), path=box.querySelector('.pi-path');
  label.textContent=title;
  label.htmlFor=input.id='pi-'+name;
  input.name=name;
  input.placeholder='输入'+title+'，或从下方选择';
  input.value=value||'';
  form.append(box);
  const close=()=>{menu.hidden=true};
  function choose(parts){
    input.value=join(parts);
    close();
    refresh();
    input.dispatchEvent(new Event('pick'));
  }
  function refresh(){
    path.replaceChildren();
    const selected=input.value.split(separator);
    let choices=rows, prefix=[];
    for(let i=0;i<levels.length && choices.length;i++){
      const select=document.createElement('select');
      select.setAttribute('aria-label',levels[i]);
      select.add(new Option(levels[i],''));
      const names=[...new Set(choices.map(row=>row[i]).filter(Boolean))];
      if(!names.length)break;
      for(const option of names)select.add(new Option(option,option));
      const parent=prefix;
      select.onchange=()=>choose(select.value?[...parent,select.value]:parent);
      path.append(select);
      if(!names.includes(selected[i]))break;
      select.value=selected[i];
      prefix=[...prefix,selected[i]];
      choices=choices.filter(row=>row[i]===selected[i]);
    }
  }
  input.oninput=()=>{
    refresh();
    const matches=suggestPaths(rows,input.value);
    menu.replaceChildren();
    for(const row of matches){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=join(row);
      button.onclick=()=>{input.focus();choose(row)};
      menu.append(button);
    }
    menu.hidden=!matches.length;
  };
  box.onfocusout=e=>{if(!box.contains(e.relatedTarget))close()};
  box.onkeydown=e=>{
    if(menu.hidden)return;
    if(e.key==='Escape'){e.preventDefault();close();input.focus()}
    if(e.key==='ArrowDown'){e.preventDefault();(e.target===input?menu.firstChild:e.target.nextSibling)?.focus()}
    if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousSibling||input).focus()}
    if(e.target===input && e.key==='Enter' && !e.isComposing){e.preventDefault();menu.firstChild.click()}
  };
  refresh();
  return {input,setRows(next){rows=next;refresh();close()}};
}

export function openIdentityDialog(mode,user,onSave){
  const home=mode==='city', region=home?'residenceRegion':'originRegion';
  const dialog=document.createElement('dialog');
  dialog.className='profile-place-dialog';
  dialog.setAttribute('aria-labelledby','pi-title');
  dialog.innerHTML='<form><h2 id="pi-title"></h2><section></section><p role="alert"></p><footer><button type="button">取消</button><button type="submit">保存</button></footer></form>';
  const form=dialog.querySelector('form'), fields=form.querySelector('section');
  form.querySelector('h2').textContent=home?'我在…':'我是…';
  const location=field(fields,mode,home?'常住地':'籍贯 / 原生文化',user[mode],directory.places,['国家或地区','一级区划','市 / 区县','区县']);
  const country=()=>location.input.value.split(separator)[0].trim();
  let current=country();
  const regions=()=>Object.hasOwn(directory.culture,current)?directory.culture[current]:[];
  const extra=field(fields,region,'民族志区域（选填）',user[region],regions(),['选择区域','下属地区']);
  const show=()=>{extra.input.closest('.pi-entry').parentElement.hidden=!regions().length && !extra.input.value};
  show();
  function update(){
    if(country()===current)return;
    current=country();
    extra.input.value='';
    extra.setRows(regions());
    show();
  }
  location.input.addEventListener('pick',update);
  location.input.addEventListener('input',update);
  if(!home){
    field(fields,'ethnicity','民族',user.ethnicity,directory.people.map(x=>[x]),['选择民族']);
    field(fields,'occupation','职业',user.occupation??user.identityTags?.join('、'),jobs.map(x=>[x]),['选择职业']);
  }
  form.querySelector('button').onclick=()=>dialog.close();
  form.onsubmit=async e=>{
    e.preventDefault();
    if(form.inert)return;
    const patch=Object.fromEntries(new FormData(form));
    form.inert=true;
    try{await onSave(patch);dialog.close()}
    catch(error){form.querySelector('[role=alert]').textContent=error.message}
    finally{form.inert=false}
  };
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
