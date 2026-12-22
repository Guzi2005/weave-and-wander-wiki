import {lineIcon} from './line-icons.js';
import {breadcrumb} from './breadcrumb.js';
import {stamps} from './stamps/catalog.js';
import {exercises,makeRound,grids,gridAnswer} from './practice-deck.js';

import {maskRows,stampFigure} from './practice-mask.js';
import {stampMasks} from './stamp-masks.js';

const modes={mix:'综合练习',grid:'九宫格',stamp:'服饰邮票',motif:'日本家纹',heritage:'国家级非遗',approved:'审定题',wrong:'错题'};
const sessionKey='ww-practice-round-v1',wrongKey='ww-practice-wrong-v1';
function read(storage,key){
  try{return JSON.parse(window[storage].getItem(key))}catch{return null}
}
function save(storage,key,value){
  try{window[storage].setItem(key,JSON.stringify(value));return true}catch{return false}
}

export async function practice({view,el,api,isStale,token,canEdit}){
  const page=el('section',{class:'pr-page'});
  const status=el('p',{role:'status',text:'正在准备图文…'});
  view.replaceChildren(page);
  page.append(breadcrumb(el,['游戏指南','#/guide'],'答题练习'),status);
  const [families,plates,china,bank,edits]=await Promise.all([
    '/library/black-silk-catalog.json','/library/black-silk-plates.json',
    '/library/ich/china-catalog.json','/api/questions','/api/section-edits'
  ].map(path=>api(path).catch(()=>null)));
  if(isStale(token))return;
  const deck=exercises({stamps,families:families||[],plates:plates||{},entries:china?.entries,approved:bank?.questions});
  deck.push(...grids(deck));
  const masks=maskRows(edits);
  const byId=new Map(deck.map(q=>[q.id,q]));
  const stored=read('localStorage',wrongKey);
  const wrong=new Set(Array.isArray(stored)?stored:[]);

  let state=read('sessionStorage',sessionKey);
  if(!state||!Object.hasOwn(modes,state.mode)||!Array.isArray(state.round)||!state.round.length||
    !Number.isInteger(state.index)||state.index<0||state.index>state.round.length||
    !state.round.every(r=>{
      const q=byId.get(r?.id);
      if(!q||!Array.isArray(r.options))return false;
      if(q.kind==='grid')return r.options.length===9&&new Set(r.options).size===9&&
        r.options.every(id=>[...q.yes,...q.no].some(m=>m.id===id))&&gridAnswer(q,r.options)===r.correct;
      return r.correct===q.answer&&r.options.includes(r.correct)&&r.options.every(a=>q.answers.includes(a));
    }))state=null;
  const btn=(text,action,cls='')=>{
    const b=el('button',{type:'button',text,class:cls});
    b.onclick=action;return b;
  };
  const nav=el('nav',{class:'pr-modes','aria-label':'练习类型'});
  const stage=el('div',{class:'pr-stage'});
  const filter=el('input',{type:'checkbox',id:'adopted-only'});
  filter.checked=!!state?.adopted;
  const adopted=el('label',{},[filter,' 只看游戏采用的题目']);
  const tools=el('div',{class:'pr-tools'});
  page.append(nav,tools,stage);
  if(families&&plates&&china&&bank)status.remove();
  else status.textContent='部分资料暂未加载，刷新后可重试。';
  function pool(mode){
    return deck.filter(q=>mode==='wrong'?wrong.has(q.id):mode==='mix'?q.kind!=='approved':
      q.kind===mode&&(mode!=='approved'||!filter.checked||q.adopted));
  }
  function start(mode,rows=pool(mode)){
    state={mode,adopted:filter.checked,index:0,round:makeRound(rows,mode==='mix')};
    draw();
  }
  filter.onchange=()=>start('approved');
  function tabs(){
    nav.replaceChildren();
    for(const [key,name] of Object.entries(modes)){
      const tab=btn(key==='wrong'?name+' '+pool(key).length:name,()=>{if(state.mode!==key)start(key)});
      tab.setAttribute('aria-pressed',String(key===state.mode));
      nav.append(tab);
    }
  }
  const correct=r=>r.picked===r.correct;
  function checkmark(){
    const icon=el('span',{class:'pr-check',role:'img','aria-label':'正确'});
    icon.innerHTML=lineIcon('check');
    return icon;
  }
  function preview(href,label){
    const dialog=el('dialog',{class:'pr-preview','aria-label':label});
    const close=btn('×',()=>dialog.close(),'pr-dismiss');
    close.setAttribute('aria-label','关闭出处');
    const open=el('a',{href,target:'_blank',rel:'noopener',text:'打开条目 ↗'});
    const frame=el('iframe',{title:label});
    frame.onload=()=>{
      const doc=frame.contentDocument;
      if(!doc)return;
      doc.documentElement.classList.add('pr-embedded');
      doc.addEventListener('keydown',event=>{
        if(event.key==='Escape'&&!event.defaultPrevented&&!doc.querySelector('dialog[open]'))dialog.close();
      });
      doc.addEventListener('click',event=>{
        const link=event.target.closest?.('a[href]');
        if(!link||link.hasAttribute('download')||event.defaultPrevented)return;
        const url=new URL(link.getAttribute('href'),doc.baseURI);
        if(!['http:','https:'].includes(url.protocol))return;
        if(url.pathname===doc.location.pathname&&url.origin===doc.location.origin&&
           link.getAttribute('href').startsWith('#')&&!url.hash.startsWith('#/'))return;
        event.preventDefault();
        event.stopPropagation();
        window.open(url.href,'_blank','noopener');
      },true);
    };
    dialog.append(el('div',{class:'pr-preview-bar'},[open,close]),frame);
    dialog.onclose=()=>dialog.remove();
    dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
    frame.src=href;
    page.append(dialog);
    dialog.showModal();
    close.focus({preventScroll:true});
  }
  function source(q){
    const button=btn('查看出处',()=>preview(q.href,'查看出处'),'pr-source');
    button.setAttribute('aria-haspopup','dialog');
    return button;
  }
  function draw(){
    const {round,index,mode}=state;
    const item=round[index],q=item&&byId.get(item.id);
    const score=round.filter(correct).length;
    save('sessionStorage',sessionKey,state);
    tabs();
    stage.onkeydown=null;
    stage.replaceChildren();
    tools.replaceChildren();
    if(mode==='approved')tools.append(adopted);
    else tools.append(el('span',{text:mode==='wrong'?'在此设备复习':'据本站条目生成 · '+pool(mode).length+' 题'}));
    if(pool(mode).length)tools.append(btn('换一组',()=>start(mode)));
    if(canEdit)nav.append(el('a',{class:'pr-manage',text:'题目管理',href:'#/questions?mode=stamp'+(q?.kind==='stamp'?'&id='+encodeURIComponent(q.id.slice(6)):'')}));
    if(!round.length){
      stage.append(el('h2',{text:mode==='wrong'?'暂时没有错题':'当前没有符合条件的题目'}),btn('开始综合练习',()=>start('mix'),'pr-next'));
      return;
    }
    const meter=el('div',{class:'pr-meter','aria-label':'已答 '+round.filter(r=>r.picked!=null).length+' 题，共 '+round.length+' 题'});
    round.forEach((r,i)=>meter.append(el('span',{class:r.picked!=null?correct(r)?'hit':'miss':i===index?'now':''})));
    stage.append(meter);
    if(!item){
      const misses=round.filter(r=>!correct(r));
      const results=el('section',{class:'pr-results'});
      results.append(el('h2',{text:'答对 '+score+' / '+round.length+' 题'}));
      if(misses.length)results.append(btn('重练本组错题',()=>start('wrong',misses.map(r=>byId.get(r.id))),'pr-next'));
      results.append(btn('再练一组',()=>start(mode==='wrong'&&!pool(mode).length?'mix':mode),'pr-next'));
      stage.append(results);return;
    }
    const answered=item.picked!=null;
    const visual=el('div',{class:'pr-visual '+q.kind});
    const grid=q.kind==='grid';
    if(q.kind==='stamp'){
      const id=q.id.slice(6);
      visual.append(stampFigure(el,q.image,masks.get(id)??stampMasks[id]));
    }else if(grid){
      visual.className='pr-grid';
    }else if(q.image){
      const img=el('img',{src:q.image,alt:answered?q.title:modes[q.kind]+'题图'});
      img.onerror=()=>visual.replaceChildren(el('p',{text:'题图未能加载'}),btn('重试',()=>{visual.replaceChildren(img);img.src=q.image}));
      visual.append(img);
    }else{
      visual.append(el('span',{text:q.kind==='heritage'?'国家级非物质文化遗产代表性项目':'游戏指南 · 审定题'}),
        el('strong',{text:q.title||'服饰知识'}));
      if(q.kind==='heritage')visual.append(el('span',{text:q.detail}));
    }
    const panel=el('div',{class:'pr-panel'});
    const heading=el('h1',{tabindex:'-1'});
    for(const [i,text] of (q.parts||[q.prompt]).entries()){
      heading.append(i%2?el('strong',{class:'pr-keyword',text}):text);
    }
    const counter=el('div',{class:'pr-counter'},[modes[q.kind]+'　'+(index+1)+' / '+round.length,el('span',{text:'答对 '+score})]);
    const options=el('div',{class:'pr-options',role:'group','aria-label':'答案'});
    const feedback=el('div',{class:'pr-feedback',role:'status'});
    panel.append(counter,heading,options,feedback);
    stage.append(el('div',{class:'pr-spread'},[visual,panel]));
    function choose(value){
      if(item.picked!=null)return;
      item.picked=value;
      if(correct(item))wrong.delete(item.id);else wrong.add(item.id);
      save('localStorage',wrongKey,[...wrong]);
      draw();
      const next=stage.querySelector('.pr-next');
      next.focus({preventScroll:true});
      if(next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:'nearest'});
    }
    const selected=new Set(item.picked?.split(',')||[]);
    const submit=btn('提交',()=>choose(item.options.filter(id=>selected.has(id)).join(',')),'pr-next');
    if(grid&&!answered){submit.disabled=true;options.append(submit)}
    item.options.forEach((value,i)=>{
      if(grid){
        const motif=byId.get(value);
        const image=el('img',{src:motif.image,alt:answered?'':'图 '+(i+1)});
        if(answered){
          const hit=item.correct.split(',').includes(value);
          const tile=el('div',{class:'pr-cell '+(hit?'hit':selected.has(value)?'miss':''),
            'data-selected':String(selected.has(value))},[image]);
          tile.append(el('span',{class:'pr-type',text:motif.tags.join(' · ')}));
          if(hit)tile.append(checkmark());
          const label='查看出处 · '+motif.variantName;
          const href=motif.href+'?no='+encodeURIComponent(motif.variantNumber)+'&slot=1';
          const eye=btn('',()=>preview(href,label),'pr-eye');
          eye.title=label;
          eye.setAttribute('aria-label',label);
          eye.setAttribute('aria-haspopup','dialog');
          tile.append(el('div',{class:'pr-caption'},[el('span',{lang:'ja',text:motif.variantName}),eye]));
          visual.append(tile);
        }else{
          const tile=btn('',()=>{
            if(selected.has(value))selected.delete(value);else selected.add(value);
            tile.setAttribute('aria-pressed',String(selected.has(value)));
            submit.disabled=!selected.size;
          });
          tile.setAttribute('aria-pressed','false');
          tile.append(image);
          visual.append(tile);
        }
        return;
      }
      const b=btn('',()=>choose(value));
      b.append(el('span',{text:'ABCD'[i]||String(i+1)}),el('span',{text:value}));
      if(answered){
        b.disabled=true;
        if(value===q.answer||value===item.picked){
          b.className=value===q.answer?'hit':'miss';
          if(value===q.answer)b.append(checkmark());
        }
      }
      options.append(b);
    });
    if(answered){
      const next=btn(index+1===round.length?'查看结果':'下一题 →',()=>{
        state.index++;draw();
        stage.querySelector('h1')?.focus({preventScroll:true});
        if(page.getBoundingClientRect().top<0)page.scrollIntoView({block:'start'});
      },'pr-next');
      feedback.append(el('div',{},grid?[next]:[source(q),next]));
      if(q.kind==='motif')visual.append(el('small',{text:q.title}));
    }
    stage.onkeydown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||answered)return;
      const choice=(grid?visual:options).children[Number(e.key)-1];
      if(choice){e.preventDefault();choice.click()}
    };
  }
  if(state)draw();else start('mix');
}
