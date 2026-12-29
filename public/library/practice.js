import {orderSteps} from './practice-order.js';
import {lineIcon} from './line-icons.js';
import {breadcrumb} from './breadcrumb.js';
import {makeRound,gridAnswer,gridVariant,sampleVariant} from './practice-deck.js';
import {practiceSources,mixedSlots,fillSlots} from './practice-data.js';

const modes={mix:'综合练习',grid:'九宫格',stamp:'服饰邮票',motif:'日本家纹',heritage:'国家级非遗',approved:'审定题',wrong:'错题'};
const sessionKey='ww-practice-round-v1',wrongKey='ww-practice-wrong-v1';
function read(storage,key){
  try{return JSON.parse(window[storage].getItem(key))}catch{return null}
}
function save(storage,key,value){
  try{window[storage].setItem(key,JSON.stringify(value));return true}catch{return false}
}

export function practice({view,el,api,isStale,token,canEdit,published=false}){
  const page=el('section',{class:'pr-page'});
  view.replaceChildren(page);
  page.append(breadcrumb(el,['游戏指南','#/guide'],'答题练习'));
  const sources=practiceSources(api,published);
  const {byId}=sources;
  let pickTape,editable=false,generation=0;
  const stored=read('localStorage',wrongKey);
  const wrong=new Set(Array.isArray(stored)?stored.filter(id=>typeof id==='string'):[]);

  let state=read('sessionStorage',sessionKey);
  if(!state||!Object.hasOwn(modes,state.mode)||!Array.isArray(state.round)||!state.round.length||
    !Number.isInteger(state.index)||state.index<0||state.index>state.round.length||
    !state.round.every(r=>typeof r?.id==='string'||(state.mode==='mix'&&['grid','stamp','motif','heritage'].includes(r?.pending))))state=null;
  let active=state?.mode||'mix';
  function validItem(r){
    const q=byId.get(r?.id);
    if(!q||!Array.isArray(r.options))return false;
    if(q.kind==='grid'){
      if(r.options.length!==9||new Set(r.options).size!==9||
        !r.options.every(id=>[...q.yes,...q.no].some(m=>m.id===id))||gridAnswer(q,r.options)!==r.correct)return false;
      // Earlier rounds only showed covers. Preserve those already answered.
      if(!r.picks)r.picks=r.options.map(id=>sampleVariant(byId.get(id),r.picked==null?Math.random:()=>0));
      return r.options.every((id,i)=>gridVariant(byId.get(id),r.picks[i]));
    }
    if(q.ordering){
      const valid=a=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(v=>q.answers.includes(v));
      return r.correct===q.answer&&valid(r.options)&&r.options.length===q.answers.length&&valid(r.order)&&
        (r.picked==null||(r.order.length===q.answers.length&&JSON.stringify(r.order)===r.picked));
    }
    return r.correct===q.answer&&r.options.includes(r.correct)&&r.options.every(a=>q.answers.includes(a));
  }
  const btn=(text,action,cls='')=>{
    const b=el('button',{type:'button',text,class:cls});
    b.onclick=action;return b;
  };
  const nav=el('nav',{class:'pr-modes','aria-label':'练习类型'});
  const host=el('div',{class:'pr-host'});
  const filter=el('input',{type:'checkbox',id:'adopted-only'});
  filter.checked=!!state?.adopted;
  const types=['工艺排序','情境选择','文化对照'];
  const topics=['历史与传说','婚姻与人生礼俗','服饰里的语言','手艺与原理','互动练习','公基民族文化','民族服饰与手工艺'];
  const selector=(label,values)=>el('select',{'aria-label':label},[el('option',{value:'',text:label}),...values.map(text=>el('option',{value:text,text}))]);
  const topic=selector('全部主题',topics),type=selector('全部互动题型',types);
  const craftTopic='民族服饰与手工艺';
  const craftGroups={DRESS:'民族衣饰',LOOM:'织染与刺绣',NMP:'馆藏读图',KY:'京都工艺',AP:'美洲工艺',ORDER:'工艺排序',SCENE:'情境选择',LOCAL:'地方样式辨析',PAIR:'文化对照'};
  const craftGroup=q=>craftGroups[q.id.match(/^approved:WW-Q-PLUS-([A-Z]+)-/)?.[1]]||
    (q.category===craftTopic?'六组题源精选':'');
  const group=selector('全部专题',[...Object.values(craftGroups),'六组题源精选']);
  if([...group.options].some(o=>o.value===state?.group))group.value=state.group;
  group.onchange=()=>start('approved');
  if(topics.includes(state?.topic))topic.value=state.topic;
  if(types.includes(state?.type))type.value=state.type;
  topic.onchange=()=>{type.value='';group.value='';start('approved')};
  type.onchange=()=>start('approved');
  function matches(q){
    if(topic.value===craftTopic)return (!filter.checked||q.adopted)&&!!craftGroup(q)&&(!group.value||group.value===craftGroup(q));
    return (!filter.checked||q.adopted)&&(!topic.value||(topic.value==='互动练习'?
      (type.value?q.category===type.value:types.includes(q.category)):q.category===topic.value));
  }
  const adopted=el('label',{},[filter,' 只看游戏采用的题目']);
  const tools=el('div',{class:'pr-tools'});
  page.append(nav,tools,host);
  function pool(mode){
    return [...byId.values()].filter(q=>mode==='wrong'?wrong.has(q.id):q.kind===mode&&(mode!=='approved'||matches(q)));
  }

  function management(){
    if(!editable)return;
    const item=state?.round[state.index],q=byId.get(item?.id);
    nav.append(el('a',{class:'pr-manage',text:'题目管理',href:active==='approved'?'#/questions':'#/questions?mode=stamp'+
      (active===state?.mode&&q?.kind==='stamp'?'&id='+encodeURIComponent(q.id.slice(6)):'')}));
  }
  function controls(mode,loading=false){
    tabs();
    management();
    tools.replaceChildren();
    if(mode==='approved'){
      tools.append(topic);
      if(topic.value===craftTopic)tools.append(group);
      if(topic.value==='互动练习')tools.append(type);
    }
    const count=mode==='mix'?10:pool(mode).length;
    const summary=mode==='mix'?'综合练习 · 每组 10 题':mode==='wrong'?'在此设备复习':
      loading?'正在读取题目…':(mode==='approved'?'':'据本站条目生成 · ')+'共 '+count+' 题';
    tools.append(el('span',{text:summary}));
    if(mode==='approved')tools.append(adopted);
    if(count||loading)tools.append(btn('换一组',()=>start(mode)));
  }

  function start(mode,ids,resume=null,advance=false){
    active=mode;
    const request=++generation;
    controls(mode,true);
    const pending=el('p',{role:'status',text:'正在加载题目…'});
    host.replaceChildren(pending);
    const slot=resume?.round[resume.index];
    const kinds=mode==='mix'?(resume&&!slot?[]:[slot?.pending||slot?.id?.split(':')[0]||'grid']):
      mode==='wrong'?[...new Set([...(ids||wrong)].map(id=>String(id).split(':')[0]))]:[mode];
    Promise.all(kinds.map(sources.ensure)).then(()=>{
      if(request!==generation||isStale(token))return;
      if(resume&&(mode==='mix'||resume.round.every(validItem))){
        state=resume;
        draw(advance);
        return;
      }
      const rows=ids?ids.map(id=>byId.get(id)).filter(Boolean):pool(mode);
      begin(mode,rows);
    }).catch(()=>{
      if(request!==generation||isStale(token))return;
      pending.replaceChildren('题目暂时加载失败。',btn('重试',()=>start(mode,ids,resume,advance),'pr-next'));
    });
  }

  function begin(mode,rows){
    // 换组时先出尚未出现的题，当前筛选下的题走完一轮才重新抽。
    const same=mode==='approved'&&state?.mode===mode&&state.topic===topic.value&&
      state.type===type.value&&(state.group||'')===group.value&&state.adopted===filter.checked;
    const seen=new Set(same&&Array.isArray(state.seen)?state.seen:[]);
    if(same){
      const remaining=rows.filter(q=>!seen.has(q.id));
      if(remaining.length)rows=remaining;
      else seen.clear();
    }
    const intro=mode==='approved'&&state?.mode!=='approved'&&rows.find(q=>q.id==='approved:WW-Q-MOS-RED-LINE');
    const round=mode==='mix'?mixedSlots():intro?[...makeRound([intro]),...makeRound(rows.filter(q=>q!==intro)).slice(0,9)]:makeRound(rows);
    if(mode==='approved')for(const item of round)seen.add(item.id);
    state={mode,group:group.value,seen:[...seen],topic:topic.value,type:type.value,adopted:filter.checked,index:0,round};
    draw();
  }
  filter.onchange=()=>start('approved');
  function tabs(){
    nav.replaceChildren();
    for(const [key,name] of Object.entries(modes)){
      const tab=btn(key==='wrong'?name+' '+wrong.size:name,()=>{if(active!==key)start(key)});
      tab.setAttribute('aria-pressed',String(key===active));
      nav.append(tab);
    }
  }
  const correct=r=>r.picked!=null&&r.picked===r.correct;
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
  function source(q,label='查看出处'){
    if(q.href.startsWith('https://'))return el('a',{class:'pr-source',href:q.href,text:label+' ↗',target:'_blank',rel:'noopener noreferrer'});
    const button=btn(label,()=>preview(q.href,label),'pr-source');
    button.setAttribute('aria-haspopup','dialog');
    return button;
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(advance=false){
    if(isStale(token))return;
    const {index,mode}=state;
    const current=state.round[index];
    if(mode==='mix'&&current){
      const kind=current.pending||current.id.split(':')[0];
      if(current.pending){
        state.round=fillSlots(state.round,kind,[...byId.values()]);
        if(state.round[index]?.pending)return start('mix',null,state,advance);
      }else if(!validItem(current))return start('mix');
    }
    const request=++generation;
    const stage=el('div',{class:'pr-stage'});
    const previous=host.querySelector('.pr-stage:not(.pr-outgoing)');
    if(previous)previous.inert=true;
    else host.replaceChildren();
    render(stage,request);
    const oldHeight=host.offsetHeight;
    host.getAnimations().forEach(animation=>animation.cancel());
    host.querySelector('.pr-outgoing')?.remove();
    if(previous&&!reduced.matches){
      const opacity=getComputedStyle(previous).opacity;
      previous.getAnimations().forEach(animation=>animation.cancel());
      previous.classList.add('pr-outgoing');
      previous.setAttribute('aria-hidden','true');
      host.prepend(stage);
      const height=host.offsetHeight;
      const out=previous.animate([{opacity},{opacity:0}],{duration:150,easing:'ease-out',fill:'forwards'});
      out.onfinish=()=>previous.remove();
      stage.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
        {duration:210,easing:'ease-out'});
      if(oldHeight!==height)host.animate([{height:oldHeight+'px'},{height:height+'px'}],
        {duration:210,easing:'ease-out'});
    }else host.replaceChildren(stage);
    if(advance){
      stage.querySelector('h1')?.focus({preventScroll:true});
      if(page.getBoundingClientRect().top<0)page.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
    }
  }
  function render(stage,request){
    const {round,index,mode}=state;
    const item=round[index],q=item&&byId.get(item.id);
    const score=round.filter(correct).length;
    save('sessionStorage',sessionKey,state);
    controls(mode);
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
      if(misses.length)results.append(btn('重练本组错题',()=>start('wrong',misses.map(r=>r.id)),'pr-next'));
      results.append(btn('再练一组',()=>start(mode==='wrong'&&!pool(mode).length?'mix':mode),'pr-next'));
      stage.append(results);return;
    }
    const answered=item.picked!=null;
    const visual=el('div',{class:'pr-visual '+q.kind});
    const grid=q.kind==='grid';
    if(q.kind==='stamp'){
      const id=q.id.slice(6);
      const {stampFigure,maskRows,stampMasks,tapePicker,practiceTape}=sources.stamps;
      const loading=el('span',{role:'status',text:'正在加载邮票…'});
      visual.append(loading);
      // Resolve only this stamp's overrides before exposing its image.
      api('/api/section-edits?id='+encodeURIComponent('practice-mask:'+id)).catch(()=>[]).then(rows=>{
        if(request!==generation||isStale(token))return;
        const frame=stampFigure(el,q.image,maskRows(rows).get(id)??stampMasks[id]);
        visual.replaceChildren(frame);
        pickTape??=tapePicker();
        Promise.resolve(practiceTape(el,tools,frame,item,pickTape)).then(()=>{
          if(request===generation&&!isStale(token))save('sessionStorage',sessionKey,state);
        });
      });
    }else if(grid){
      visual.className='pr-grid';
    }else if(q.image){
      const img=el('img',{src:q.image,alt:answered?q.title:modes[q.kind]+'题图'});
      img.onerror=()=>visual.replaceChildren(el('p',{text:'题图未能加载'}),btn('重试',()=>{visual.replaceChildren(img);img.src=q.image}));
      visual.append(img);
    }else{
      visual.append(el('span',{text:q.kind==='heritage'?'国家级非物质文化遗产代表性项目':'服饰与生活 · 审定题'}),
        el('strong',{text:q.title||'服饰知识'}));
      if(q.kind==='heritage')visual.append(el('span',{text:q.detail}));
    }
    const panel=el('div',{class:'pr-panel'});
    const heading=el('h1',{tabindex:'-1'});
    for(const [i,text] of (q.parts||[q.prompt]).entries()){
      heading.append(i%2?el('strong',{class:'pr-keyword',text}):text);
    }
    const counter=el('div',{class:'pr-counter'},[(q.category||modes[q.kind])+'　'+(index+1)+' / '+round.length,el('span',{text:'答对 '+score})]);
    const options=el('div',{class:'pr-options',role:'group','aria-label':'答案'});
    const feedback=el('div',{class:'pr-feedback',role:'status'});
    panel.append(counter,heading,options,feedback);
    stage.append(el('div',{class:'pr-spread'},[visual,panel]));
    function choose(value){
      if(item.picked!=null)return;
      item.picked=value;
      if(correct(item))wrong.delete(item.id);else wrong.add(item.id);
      save('localStorage',wrongKey,[...wrong]);
      save('sessionStorage',sessionKey,state);
      nav.querySelector('button:last-of-type').textContent=modes.wrong+' '+wrong.size;
      meter.children[index].className=correct(item)?'hit':'miss';
      meter.setAttribute('aria-label','已答 '+(index+1)+' 题，共 '+round.length+' 题');
      counter.lastElementChild.textContent='答对 '+round.filter(correct).length;
      reveal();
      const next=feedback.querySelector('.pr-next');
      next.focus({preventScroll:true});
      if(!q.ordering&&next.getBoundingClientRect().bottom>innerHeight)next.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
    }
    const variants=grid&&item.options.map((id,i)=>gridVariant(byId.get(id),item.picks[i]));
    const selected=new Set(item.picked?.split(',')||[]);
    const submit=btn('提交',()=>choose(item.options.filter(id=>selected.has(id)).join(',')),'pr-next');
    if(grid){submit.disabled=true;options.append(submit)}
    let lockOrder;
    if(q.ordering){
      heading.after(el('p',{class:'pr-instruction',text:'拖动右侧手柄排列步骤，也可聚焦步骤后按 ↑ ↓ 调整。'}));
      submit.textContent='提交顺序';
      submit.onclick=()=>choose(JSON.stringify(item.order));
      options.after(submit);
      lockOrder=orderSteps(options,item,submit,()=>save('sessionStorage',sessionKey,state));
    }else item.options.forEach((value,i)=>{
      if(grid){
        const tile=btn('',()=>{
          if(selected.has(value))selected.delete(value);else selected.add(value);
          tile.setAttribute('aria-pressed',String(selected.has(value)));
          submit.disabled=!selected.size;
        });
        tile.setAttribute('aria-pressed',String(selected.has(value)));
        const {image,cols,rows,col,row}=variants[i];
        const sheet=el('img',{alt:'图 '+(i+1),draggable:'false'});
        sheet.onerror=()=>{
          if(request!==generation||isStale(token)||item.picked!=null)return;
          crop.hidden=true;
          tile.append('重试加载');
          const chooseTile=tile.onclick;
          tile.onclick=()=>{
            tile.onclick=chooseTile;
            crop.hidden=false;
            tile.replaceChildren(crop);
            sheet.src=image;
          };
        };
        Object.assign(sheet.style,{width:cols*100+'%',height:rows*100+'%',left:-col*100+'%',top:-row*100+'%'});
        const crop=el('span',{class:'pr-crop'},[sheet]);
        tile.append(crop);
        sheet.src=image;
        visual.append(tile);
      }else{
        const b=btn('',()=>choose(value));
        b.append(el('span',{text:'ABCD'[i]||String(i+1)}),el('span',{text:value}));
        options.append(b);
      }
    });
    function reveal(){
      stage.onkeydown=null;
      submit.remove();
      if(q.ordering){
        lockOrder(q.answers,panel.querySelector('.pr-instruction'));
      }else item.options.forEach((value,i)=>{
        if(grid){
          const motif=byId.get(value);
          const button=visual.children[i];
          const image=button.firstElementChild;
          image.firstElementChild.alt='';
          const hit=item.correct.split(',').includes(value);
          const tile=el('div',{class:'pr-cell '+(hit?'hit':selected.has(value)?'miss':''),
            'data-selected':String(selected.has(value))},[image]);
          tile.append(el('span',{class:'pr-type',text:motif.tags.join(' · ')}));
          if(hit)tile.append(checkmark());
          const {name,href}=variants[i];
          const label='查看出处 · '+name;
          const eye=btn('',()=>preview(href,label),'pr-eye');
          eye.title=label;
          eye.setAttribute('aria-label',label);
          eye.setAttribute('aria-haspopup','dialog');
          tile.append(el('div',{class:'pr-caption'},[el('span',{lang:'ja',text:name}),eye]));
          button.replaceWith(tile);
        }else{
          const b=options.children[i];
          b.disabled=true;
          if(value===q.answer||value===item.picked){
            b.className=value===q.answer?'hit':'miss';
            if(value===q.answer)b.append(checkmark());
          }
        }
      });
      const next=btn(index+1===round.length?'查看结果':'下一题 →',()=>{
        next.disabled=true;
        state.index++;
        const upcoming=state.round[state.index];
        if(mode==='mix'&&upcoming&&(upcoming.pending||!byId.has(upcoming.id))){
          save('sessionStorage',sessionKey,state);
          start('mix',null,state,true);
        }else draw(true);
      },'pr-next');
      if(q.id==='approved:WW-Q-MOS-RED-LINE'&&q.image==='/assets/mosuo-video-132s.jpg'){
        const frame=visual.querySelector('img');
        if(frame){
          frame.alt='讲述者解释裙上红线代表祖先迁徙的路线';
          frame.src='/assets/mosuo-video-134s.jpg';
        }
      }
      if(q.kind==='approved')feedback.append(el('p',{text:q.explanation}),el('small',{text:[q.detail,q.aiChecked?'AI 核对':''].filter(Boolean).join(' · ')}));
      if(q.original)feedback.append(el('div',{},[source(q,q.comparison?'资料一':'核对资料'),
        ...(q.comparison?[source({href:q.comparison},'资料二')]:[]),
        ...(!craftGroup(q)||q.id.startsWith('approved:WW-Q-PLUS-NMP-')?
          [source({href:q.original},craftGroup(q)?'馆藏原页':'题库原页')]:[])]));
      feedback.append(el('div',{},grid||q.original?[next]:q.comparison?[source(q,'出处一'),source({href:q.comparison},'出处二'),next]:[source(q),next]));
      if(q.kind==='motif'){
        const img=visual.querySelector('img');
        if(img)img.alt=q.title;
        visual.append(el('small',{text:q.title}));
      }
    }
    if(answered){reveal();return;}
    if(!q.ordering)stage.onkeydown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.repeat||item.picked!=null)return;
      const choice=(grid?visual:options).children[Number(e.key)-1];
      if(choice){e.preventDefault();choice.click()}
    };
  }
  start(active,null,state);
  Promise.resolve(canEdit).then(allowed=>{
    if(!allowed||isStale(token))return;
    editable=true;
    management();
  });
}
