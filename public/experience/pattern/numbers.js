// Keep native number inputs for keyboard entry. One drag commits one undo step.
export function bindNumbers(panel,signal){
  for(const input of panel.querySelectorAll('input[type=number]')){
    const wrap=document.createElement('span');
    wrap.className='mu-number';
    wrap.title='滚轮调节 · 向右或向上拖动增加 · Shift 加速 · 点击键入';
    const label=input.getAttribute('aria-label');
    const delta=input.closest('[data-field=size]') ? 1 : input.dataset.repeat==='pitch' ? 0.1 : Number(input.step)||1;
    input.replaceWith(wrap);
    const value=()=>Number.isFinite(input.valueAsNumber)?input.valueAsNumber:
      +(wrap.parentNode.querySelector('input[type=range]')?.value??input.min);
    const emit=name=>input.dispatchEvent(new Event(name,{bubbles:true}));
    const set=n=>{
      const next=Math.max(+input.min,Math.min(+input.max,+n.toFixed(6)));
      if(input.disabled||input.valueAsNumber===next)return;
      input.value=next;
      emit('input');
    };
    function arrow(sign){
      const button=document.createElement('button');
      button.type='button';
      button.ariaLabel=(sign<0?'减少':'增加')+label;
      button.onclick=e=>{
        e.preventDefault();
        if(e.detail||input.disabled)return;
        set(value()+sign*delta);emit('change');
      };
      button.tabIndex=-1;
      return button;
    }
    wrap.append(arrow(-1),input,arrow(1));
    let drag,delay,timer;
    wrap.addEventListener('wheel',e=>{
      if(input.disabled||e.ctrlKey||!e.deltaY||drag)return;
      e.preventDefault();
      set(value()-Math.sign(e.deltaY)*delta*(e.shiftKey?10:1));
      emit('change');
    },{passive:false});
    wrap.onpointerdown=e=>{
      if(input.disabled||e.button!==0||drag)return;
      const sign=e.target===wrap.firstChild?-1:e.target===wrap.lastChild?1:0;
      e.preventDefault();
      if(panel.contains(document.activeElement))document.activeElement.blur();
      wrap.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:value(),sign};
      if(sign){
        const step=()=>set(value()+sign*delta*(e.shiftKey?10:1));
        step();
        delay=setTimeout(()=>timer=setInterval(step,85),380);
      }
    };
    const stop=()=>{clearTimeout(delay);clearInterval(timer)};
    wrap.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=drag.y-e.clientY;
      const d=Math.abs(dx)>Math.abs(dy)?dx:dy;
      if(Math.abs(d)<4&&!drag.moved)return;
      stop();drag.moved=true;
      set(drag.start+Math.trunc(d/4)*delta*(e.shiftKey?10:1));
    };
    wrap.onpointerup=wrap.onpointercancel=wrap.onlostpointercapture=e=>{
      if(drag?.id!==e.pointerId)return;
      stop();
      if(!drag.moved&&!drag.sign&&e.type==='pointerup'){input.focus();input.select()}
      else emit('change');
      drag=null;
    };
    signal.addEventListener('abort',stop,{once:true});
  }
}
