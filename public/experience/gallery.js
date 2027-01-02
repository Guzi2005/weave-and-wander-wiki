import {workThumbnail} from './work-thumbnails.js';
import {recipeEditor} from './recipe-node.js';
import {cachedPreview} from './shelf-cache.js';

const css=document.createElement('link');
css.rel='stylesheet';css.href='/experience/gallery.css';document.head.append(css);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const home='#/experience/gallery';
const link=(id,v)=>home+'?id='+encodeURIComponent(id)+(v?'&version='+Number(v):'');
const labels={view:'仅展示',use:'允许引用',adapt:'允许改编'};
const states={blocked:'已下架',withdrawn:'已撤回',public:'已公开'};
const formats={'ww-fabric-layout':'纸样配布','ww-atles':'艾德莱斯','ww-tape':'纸胶带','ww-color-set':'色卡','ww-stripe-palette':'条带','ww-ribbon':'织带','ww-bead-weave':'珠织','ww-layered-skirt':'百褶裙','ww-bead-strand':'串珠','ww-bead-material':'珠子','ww-tessellation':'三生万物','ww-button':'纽扣','ww-cloth':'布料','ww-motif':'纹样','ww-plaid':'色织','ww-ethnic-pendant':'挂件','weave-papercut':'剪贴','ww-wiki-image':'图像','ww-drawing-file':'图像','ww-flat-cut-1':'平裁','ww-flat-cut-2':'平裁'};
const date=t=>new Date(t).toISOString().slice(0,10);
async function api(query={},data){
  const r=await fetch('/api/auth/gallery?'+new URLSearchParams(query),{cache:'no-store',...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
  const body=await r.json();
  if(!r.ok)throw Error(body.error||'操作失败，请重试');
  return body;
}
function policy(access,site){
  return `<label>开放权限<select name="access">${Object.entries(labels).map(([k,v])=>`<option value="${k}" ${access===k?'selected':''}>${v}</option>`).join('')}</select></label>
    <label class="wg-check"><input type="checkbox" name="site" ${site?'checked':''}>允许本站选用</label>`;
}
function sources(items){
  return items.map(s=>{
    const label=`${esc(s.title)} <small>${esc(s.author)} · v${Number(s.version)}</small>`;
    return `<li>${s.relation==='adapt'?'改编':'引用'}　${s.state&&s.state!=='public'?label+' · '+states[s.state]:`<a href="${link(s.id,s.version)}">${label}</a>`}
      ${s.pinned?' · 使用 v'+Number(s.pinned):s.latest>s.version&&s.state==='public'?`<a href="${link(s.id)}">查看新版</a>`:''}</li>`;
  }).join('');
}
async function cover(row){
  const box=document.createElement('div');
  const cache=await cachedPreview(row);
  if(cache.image){const img=new Image();img.src=cache.image;box.append(img)}
  else box.innerHTML=workThumbnail(row,true);
  const img=box.querySelector('img');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=canvas.height=600;
  if(img){
    await img.decode();
    const k=580/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k;
    ctx.drawImage(img,(600-w)/2,(600-h)/2,w,h);
  }else{
    ctx.fillStyle='#24554b';ctx.font='32px sans-serif';ctx.textAlign='center';
    ctx.fillText(formats[row.payload.schema]||row.name,300,300,530);
  }
  for(const q of [.92,.75,.5,.25]){
    const url=canvas.toDataURL('image/webp',q);
    if(url.length<=135000)return url;
  }
  throw Error('预览图过大，请精简后再发布');
}
function note(n={}){
  return `<div class="wg-note"><select aria-label="参考类型">${['灵感','参考作品','站内词条','文献'].map(t=>`<option ${t===n.type?'selected':''}>${t}</option>`).join('')}</select><input required maxlength="160" placeholder="题名或说明" value="${esc(n.label)}"><input maxlength="500" placeholder="链接（可选）" value="${esc(n.url)}"><button type="button" aria-label="移除参考">×</button></div>`;
}
export async function publish(row,user,signal){
  if(!row||row.material)return;
  const [{post},preview]=await Promise.all([api({tab:'draft',draft:row.id}),cover(row)]);
  if(signal.aborted)return;
  if(post?.state==='blocked')throw Error('该作品已下架');
  const category=post?.category||(recipeEditor(row.payload)||row.kind==='palette'?'recipe':'work');
  const dialog=document.createElement('dialog');
  dialog.className='wg wg-dialog';
  dialog.innerHTML=`<form><div class="wg-row"><h2>${post?'发布新版本':'发布到公共作品库'}</h2><button type="button" data-close aria-label="关闭">×</button></div>
    <div class="wg-pair"><img alt="发布预览" src="${preview}"><section>
    <label>标题<input required name="title" maxlength="100" value="${esc(row.name)}"></label>
    <label>发布为<select name="category"><option value="work">作品</option><option value="recipe" ${category==='recipe'?'selected':''}>配方</option></select></label>
    ${policy(post?.access||(category==='recipe'?'use':'view'),post?.site)}
    </section></div>
    <p data-tip></p>${row.sources?.length?`<h3>自动署名</h3><ul>${sources(row.sources)}</ul>`:''}
    <div class="wg-row"><h3>手动参考</h3><button type="button" data-add>${glyph("plus")}添加参考</button></div>
    <div data-notes>${JSON.parse(post?.notes||'[]').map(note).join('')}</div>
    <p>发布后立即公开。后续修改只保存在私人抽屉，直到你再次发布。</p>
    <div class="wg-row"><output role="status"></output><button class="wg-primary">发布 v${(post?.latest||0)+1}</button></div></form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'),f=form.elements,notes=dialog.querySelector('[data-notes]');
  const tip=()=>dialog.querySelector('[data-tip]').textContent=({view:'访客可浏览、收藏和分享链接。',use:'可将固定版本作为素材使用，并自动署名。',adapt:'可存入抽屉编辑，发布衍生作品时自动署名。'})[f.access.value];
  f.category.onchange=()=>{f.access.value=f.category.value==='recipe'?'use':'view';tip()};
  f.access.onchange=tip;tip();
  dialog.querySelector('[data-add]').onclick=()=>{if(notes.children.length<16)notes.insertAdjacentHTML('beforeend',note())};
  notes.onclick=e=>{if(e.target.closest('button'))e.target.closest('.wg-note').remove()};
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  signal.addEventListener('abort',()=>dialog.close(),{once:true});
  dialog.onclose=()=>dialog.remove();
  form.onsubmit=async e=>{
    e.preventDefault();
    const button=form.querySelector('.wg-primary');button.disabled=true;
    try{
      const manual=Array.from(notes.children,div=>{const [t,l,u]=div.children;return {type:t.value,label:l.value.trim(),url:u.value.trim()}});
      const out=await api({},{uid:user.id,action:'publish',draft:row.id,base:post?.latest||0,title:f.title.value,kind:row.kind,
        payload:row.payload,preview,category:f.category.value,access:f.access.value,site:f.site.checked,notes:manual,sources:row.sources||[]});
      dialog.close();if(!signal.aborted)location.hash=link(out.id,out.version);
    }catch(err){dialog.querySelector('output').textContent=err.message;button.disabled=false}
  };
  dialog.showModal();
}
const glyph=name=>`<img class="wg-icon" width="18" height="18" alt="" src="/library/icons/tabler/${name}.svg">`;
const categoryName={work:'作品',recipe:'配方'};
const formatName=row=>formats[row.format]||categoryName[row.category]||'工坊';
function card(row,href){
  return `<a class="wg-card" href="${esc(href)}">
    <img class="wg-image" loading="lazy" src="${esc(row.preview)}" alt="">
    <strong>${esc(row.title)}</strong>
    <small>${esc(row.author)} · ${formatName(row)}</small>
    <small>${row.featured?'邮票精选 v'+Number(row.featured)+' · ':''}${row.state==='public'?labels[row.access]:states[row.state]}</small></a>`;
}
// These are bundled editor presets, never attributed to gallery users.
const samples=[
  ['三回盘长','结艺','knots?preset=pan3','/experience/knots/pan3.webp'],
  ['横折抽褶裙','传统平裁','flat-cut?preset=ua-tucked-skirt','/assets/node-styles/ua-tucked-skirt.webp'],
  ['西良卡','珠织','beads?preset=sylianka','/assets/node-styles/sylianka.webp'],
  ['美姑彩裙','百褶裙','skirt?preset=meigu','/assets/node-styles/meigu-skirt.webp'],
  ['五股淡路结','结艺','knots?preset=awaji5','/experience/knots/awaji5.webp']
];
function emptyList(tab,filtered){
  if(filtered)return `<div class="wg-empty">没有符合条件的作品或配方<a href="${home}?tab=${encodeURIComponent(tab)}">清除筛选</a></div>`;
  const message={reports:'暂无待处理的举报',tapes:'暂无可供选用的纸胶带',stars:'还没有收藏',mine:'还没有发布作品'}[tab];
  if(message)return `<div class="wg-empty">${message}<a href="${home}">浏览作品库</a></div>`;
  return `<div class="wg-empty"><a href="#/experience/shelf" aria-label="打开抽屉"><img src="/experience/icons/shelf-guide.webp" alt="" width="100" height="100"></a>
    <h2>还没有公开的作品</h2><p>在<a href="#/experience/shelf">抽屉</a>里选中作品或配方，点击「发布」。</p></div>
    <section class="wg-samples"><h2>工坊样本</h2>
      <div class="wg-grid">${samples.map(([title,tool,route,src])=>`<a class="wg-card" href="#/experience/${route}" title="在${tool}编辑器中打开">
        <img class="wg-image" src="${src}" alt=""><strong>${title}</strong><small>${tool}</small></a>`).join('')}</div></section>`;
}
const action=(key,title,primary=false)=>`<button type="button" data-do="${key}" class="${primary?'wg-primary':''}">${title}</button>`;
export async function mountGallery({root,frame,user,shelf,signal}){
  frame('<div class="wg wg-main" aria-live="polite">正在读取作品…</div>');
  const main=root.querySelector('.wg-main');
  const params=new URLSearchParams(location.hash.split('?')[1]);
  const id=params.get('id'),tab=params.get('tab')||'all';
  const url=changes=>home+'?'+new URLSearchParams({...Object.fromEntries(params),...changes});
  async function show(){
    const data=await api(params);
    if(signal.aborted)return;
    if(id)return detail(data);
    const tabs={all:'公共作品',...(user?{stars:'我的收藏',mine:'我的发布'}:{}),...(data.review?{tapes:'邮票胶带',reports:'举报处理'}:{})};
    const category=params.get('category')||'',offset=Math.max(0,Number(params.get('offset'))||0);
    const query=params.get('q')||'';
    const entry=(name,active,changes)=>`<a href="${esc(url({...changes,offset:0}))}" aria-current="${active}">${name}</a>`;
    main.innerHTML=`<div class="wg-bar">
      ${Object.keys(tabs).length>1?`<nav class="wg-tabs" aria-label="作品范围">${Object.entries(tabs).map(([key,name])=>entry(name,tab===key,{tab:key})).join('')}</nav>`:''}
      <nav class="wg-types" aria-label="作品类别">${Object.entries({'':'全部',...categoryName}).map(([key,name])=>entry(name,category===key,{category:key})).join('')}</nav>
      <form role="search"><input type="search" maxlength="100" name="q" aria-label="搜索标题或作者" placeholder="搜索标题或作者" value="${esc(query)}"><button aria-label="检索">${glyph('search')}</button></form>
      </div>
      ${data.rows.length?`<div class="wg-grid">${data.rows.map(r=>card(r,url({id:r.id}))).join('')}</div>`:emptyList(tab,query.trim()||category||offset)}
      ${offset||data.more?`<nav class="wg-pages" aria-label="翻页">${offset?`<a href="${esc(url({offset:Math.max(0,offset-12)}))}">${glyph('arrow-left')}上一页</a>`:''}
        <span>${Math.floor(offset/12)+1}</span>${data.more?`<a href="${esc(url({offset:offset+12}))}">下一页${glyph('arrow-right')}</a>`:''}</nav>`:''}`;
    const form=main.querySelector('form');
    form.onsubmit=e=>{e.preventDefault();location.hash=url({q:form.elements.q.value.trim(),offset:0})};
  }
  function detail({row,sources:refs,uses,review,reports}){
    const active=row.state==='public',current=row.version===row.latest;
    const level=current?row.access:[row.access,row.original].sort((a,b)=>Object.keys(labels).indexOf(a)-Object.keys(labels).indexOf(b))[0];
    const list=new URLSearchParams(params);
    list.delete('id');list.delete('version');
    main.innerHTML=`<nav class="wg-return"><a href="${home}${list.size?'?'+esc(list.toString()):''}">${glyph('arrow-left')}返回列表</a>${current?'':`<a href="${link(id)}">查看最新版本 v${row.latest}</a>`}</nav>
    <div class="wg-detail"><img class="wg-image" alt="${esc(row.title)}" src="${esc(row.preview)}"><section>
    <small>${[categoryName[row.category],formats[row.format]].filter(Boolean).join(' · ')}</small>
    <h2>${esc(row.title)}</h2><dl>${[['作者',esc(row.author)],['版本','v'+row.version],['发布',date(row.created)],['权限',active?labels[level]:states[row.state]]].map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    <nav>${active?action('share','复制原作链接'):''}${active&&user?action(row.starred?'unstar':'star',row.starred?'已收藏':'收藏'):''}
    ${active&&user&&!row.mine&&level!=='view'?action('use','引用到抽屉',true):''}${active&&user&&!row.mine&&level==='adapt'?action('adapt','改编副本'):''}
    ${active&&user&&!row.mine&&level!=='view'&&row.kind!=='palette'?action('sample','取色制卡'):''}
    ${!user?'<a href="/account.html">登录后收藏或使用</a>':''}</nav><output role="status"></output>
    ${refs.length?`<h3>采用的素材与改编来源</h3><ul>${sources(refs)}</ul>`:''}
    ${row.notes.length?`<h3>作者补充的参考</h3><ul>${row.notes.map(n=>`<li>${esc(n.type)}　${n.url?`<a rel="noopener noreferrer" href="${esc(n.url)}">${esc(n.label)}</a>`:esc(n.label)}</li>`).join('')}</ul>`:''}
    ${uses.length?`<h3>使用这件作品的创作</h3><ul>${sources(uses)}</ul>`:''}
    ${row.mine&&active?`<h3>整件作品的公开设置</h3><div class="wg-policy">${policy(row.access,row.site)}</div><nav>${action('policy','保存权限')}${action('withdraw','撤回作品')}</nav>`:''}
    ${!row.mine&&user&&active?`<details><summary>举报作品</summary><input maxlength="400" name="reason" placeholder="说明举报原因">${action('flag','提交举报')}</details>`:''}
    ${review&&active&&row.format==='ww-tape'?`<h3>邮票练习</h3>
      <p>${!row.site?'作者未授权本站选用':row.featured?'正在使用 '+`<a href="${link(id,row.featured)}">v${row.featured}</a>`:'作者已授权本站选用'}</p>
      ${row.tile?`<img alt="邮票遮挡用循环图" src="${row.tile}" style="width:100%;height:auto;max-height:96px;object-fit:contain;background:#f1e2c4">`:row.site?'缺少循环图，请作者重新保存并发布。':''}
      <nav>${row.tile&&row.version===row.latest&&row.featured!==row.version?action('feature',row.featured?'换用 v'+row.version:'加入邮票精选',true):''}
      ${row.featured?action('unfeature','移出精选'):''}${row.version!==row.latest?`<a href="${link(id)}">查看最新版</a>`:''}</nav>`:''}
    ${review&&active?`<h3>审核</h3>${reports.map(r=>`<p><a href="${link(id,r.version)}">v${r.version}</a> · ${date(r.created)}　${esc(r.reason)}</p>`).join('')}<nav>${reports.length?action('dismiss','驳回举报'):''}${action('block','下架作品')}</nav>`:''}
    </section></div>`;
    main.onclick=async e=>{
      const button=e.target.closest('[data-do]');
      if(!button)return;
      const op=button.dataset.do,output=main.querySelector('output');
      button.disabled=true;
      try{
        if(op==='share'){
          await navigator.clipboard.writeText(new URL(link(id,row.version),location.href).href);
          output.textContent='已复制此版本的原作链接';return;
        }
        if(op==='feature'&&!confirm('确认将 v'+row.version+' 用于邮票练习？'))return;
        if(['withdraw','block'].includes(op)&&!confirm('确认'+button.textContent+'？已使用本作的作品将保留来源。'))return;
        const reason=main.querySelector('[name=reason]')?.value.trim();
        if(op==='flag'&&!reason)throw Error('请说明举报原因');
        const out=await api({},{uid:user.id,id,version:row.version,pinned:row.featured,action:op==='sample'?'use':op,reason,access:main.querySelector('[name=access]')?.value,site:main.querySelector('[name=site]')?.checked});
        if(signal.aborted)return;
        if(op==='sample'){
          const {extractColors}=await import('./palettemaker/extract.js');
          const canvas=document.createElement('canvas'),image=main.querySelector('.wg-detail img');
          canvas.width=canvas.height=256;await image.decode();
          if(signal.aborted||!window.wwShelfKey?.endsWith('.account.'+user.id))return;
          const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,256,256);
          const colors=extractColors(ctx.getImageData(0,0,256,256).data,8);
          if(!colors.length)throw Error('图像中没有可提取的颜色');
          shelf.put({name:row.title.slice(0,90)+' · 取色',kind:'palette',payload:{schema:'ww-color-set',version:1,colors},sources:[out.source]});
          output.innerHTML='已保存带来源的色卡　<a href="#/experience/shelf">查看抽屉</a>';
        }else if(op==='use'||op==='adapt'){
          if(!window.wwShelfKey?.endsWith('.account.'+user.id))throw Error('请等待账号抽屉就绪');
          if(op==='use'&&shelf.list().some(r=>r.material?.id===id&&r.material.version===row.version))throw Error('此版本已在抽屉中');
          shelf.put({name:(row.title+(op==='use'?' · 引用 v'+row.version:' · 改编')).slice(0,100),kind:out.kind,payload:out.payload,
            ...(op==='use'?{material:out.source}:{sources:[out.source]})});
          output.innerHTML='已存入私人抽屉　<a href="#/experience/shelf">查看抽屉</a>'+
            (out.kind==='palette'?'<a href="#/experience/ribbon">制作织带</a>':'');
        }else if(op==='flag')output.textContent='举报已提交';
        else{
          await show();
          if(op==='policy')main.querySelector('output').textContent='已保存权限';
        }
      }catch(err){output.textContent=err.message}
      finally{button.disabled=false}
    };
  }
  try{await show()}catch(err){main.innerHTML=`<a href="${home}">${glyph("arrow-left")}公共作品库</a><p>${esc(err.message)}</p>`}
}
