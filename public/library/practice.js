import {breadcrumb} from './breadcrumb.js';
import {stamps} from './stamps/catalog.js';
import {exercises,makeRound} from './practice-deck.js';

const modes={mix:'综合练习',stamp:'服饰邮票',motif:'日本家纹',heritage:'国家级非遗',approved:'审定题',wrong:'错题'};
const sessionKey='ww-practice-round-v1',wrongKey='ww-practice-wrong-v1';
function read(storage,key){
  try{return JSON.parse(window[storage].getItem(key))}catch{return null}
}
function save(storage,key,value){
  try{window[storage].setItem(key,JSON.stringify(value));return true}catch{return false}
}

export async function practice({view,el,api,isStale,token}){
  const page=el('section',{class:'pr-page'});
  const status=el('p',{role:'status',text:'正在准备图文…'});
  view.replaceChildren(page);
  page.append(breadcrumb(el,['游戏指南','#/guide'],'答题练习'),status);
  const [families,plates,china,bank]=await Promise.all([
    '/library/black-silk-catalog.json','/library/black-silk-plates.json',
    '/library/ich/china-catalog.json','/api/questions'
  ].map(path=>api(path).catch(()=>null)));
  if(isStale(token))return;
  const deck=exercises({stamps,families:families||[],plates:plates||{},entries:china?.entries,approved:bank?.questions});
  const byId=new Map(deck.map(q=>[q.id,q]));
  const stored=read('localStorage',wrongKey);
  const wrong=new Set(Array.isArray(stored)?stored:[]);
  let local=true;
  let state=read('sessionStorage',sessionKey);
  if(!state||!Object.hasOwn(modes,state.mode)||!Array.isArray(state.round)||!state.round.length||
    !Number.isInteger(state.index)||state.index<0||state.index>state.round.length||
    !state.round.every(r=>r&&byId.has(r.id)&&r.correct===byId.get(r.id).answer&&
      Array.isArray(r.options)&&r.options.includes(r.correct)&&r.options.every(a=>byId.get(r.id).answers.includes(a))))state=null;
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
  const foot=el('p',{class:'pr-note'});
  page.append(nav,tools,stage,foot);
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
  const source=q=>el('a',{href:q.href,text:'查看出处 ↗',target:'_blank',rel:'noopener'});
  function draw(){
    const {round,index,mode}=state;
    const item=round[index],q=item&&byId.get(item.id);
    const score=round.filter(correct).length;
    save('sessionStorage',sessionKey,state);
    tabs();
    stage.replaceChildren();
    tools.replaceChildren();
    if(mode==='approved')tools.append(adopted);
    else tools.append(el('span',{text:mode==='wrong'?'在此设备复习':'据本站条目生成 · '+pool(mode).length+' 题'}));
    if(pool(mode).length)tools.append(btn('换一组',()=>start(mode)));
    foot.textContent=local?'错题保存在本机浏览器，答对后自动移出。':'浏览器未允许保存，错题仅在当前页面有效。';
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
      for(const r of misses){
        const row=byId.get(r.id);
        const link=source(row);link.textContent=(row.title||row.prompt)+' ↗';
        results.append(el('div',{},[link,el('span',{text:'你的答案　'+r.picked}),el('strong',{text:'正确答案　'+r.correct})]));
      }
      stage.append(results);return;
    }
    const answered=item.picked!=null;
    const visual=el('div',{class:'pr-visual '+q.kind});
    if(q.image){
      const img=el('img',{src:q.image,alt:answered?q.title:modes[q.kind]+'题图'});
      img.onerror=()=>visual.replaceChildren(el('p',{text:'题图未能加载'}),btn('重试',()=>{visual.replaceChildren(img);img.src=q.image}));
      visual.append(img);
    }else{
      visual.append(el('span',{text:q.kind==='heritage'?'国家级非物质文化遗产代表性项目':'游戏指南 · 审定题'}),
        el('strong',{text:q.title||'服饰知识'}));
      if(q.kind==='heritage')visual.append(el('span',{text:q.detail}));
    }
    const panel=el('div',{class:'pr-panel'});
    const heading=el('h1',{text:q.prompt,tabindex:'-1'});
    const counter=el('div',{class:'pr-counter'},[modes[q.kind]+'　'+(index+1)+' / '+round.length,el('span',{text:'答对 '+score})]);
    const options=el('div',{class:'pr-options',role:'group','aria-label':'答案'});
    const feedback=el('div',{class:'pr-feedback',role:'status'});
    panel.append(counter,heading,options,feedback);
    stage.append(el('div',{class:'pr-spread'},[visual,panel]));
    function choose(value){
      if(item.picked!=null)return;
      item.picked=value;
      if(correct(item))wrong.delete(item.id);else wrong.add(item.id);
      local=save('localStorage',wrongKey,[...wrong]);
      draw();
      const next=stage.querySelector('.pr-next');
      next.focus({preventScroll:true});
      if(next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:'nearest'});
    }
    item.options.forEach((value,i)=>{
      const b=btn('',()=>choose(value));
      b.append(el('span',{text:'ABCD'[i]||String(i+1)}),el('span',{text:value}));
      if(answered){
        b.disabled=true;
        if(value===q.answer||value===item.picked){
          b.className=value===q.answer?'hit':'miss';
          b.append(el('small',{text:value===q.answer?'正确':'你的选择'}));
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
      feedback.append(el('strong',{text:correct(item)?'回答正确':'正确答案是「'+q.answer+'」'}),
        el('p',{text:q.explanation||''}));
      if(q.detail&&q.kind!=='heritage')feedback.append(el('small',{text:q.detail}));
      if(q.kind==='motif'&&!correct(item)){
        const other=deck.find(row=>row.kind==='motif'&&row.answer===item.picked);
        if(other)feedback.append(el('a',{class:'pr-compare',href:other.href,target:'_blank',rel:'noopener'},[
          el('img',{src:other.image,alt:'',width:56,height:56}),'对照你选的「'+other.answer+'」 ↗'
        ]));
      }
      feedback.append(el('div',{},[source(q),next]));
      if(q.image)visual.append(el('small',{text:q.title}));
    }
    panel.onkeydown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||answered)return;
      const choice=options.children[Number(e.key)-1];
      if(choice){e.preventDefault();choice.click()}
    };
  }
  if(state)draw();else start('mix');
}
