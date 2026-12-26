// Local head axes are +Y up and +Z forward. The front view reverses
// the sign of roll so the hat leans towards the dragged handle.
export const hatPivotY = .29;
const axes = [
  {key:'wearPitch', label:'前后倾', limit:12, sign:1},
  {key:'wearRoll', label:'左右倾', limit:12, sign:-1},
  {key:'wearYaw', label:'水平转', limit:30, sign:1}
];

function degrees(value, limit) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(-limit, Math.min(limit, Math.round(n))) || 0 : 0;
}

export function normalizeHatFit(params) {
  return Object.fromEntries(axes.map(({key,limit}) => [key,degrees(params?.[key],limit)]));
}

export function applyHatFit(object, params) {
  const {wearPitch,wearRoll,wearYaw} = normalizeHatFit(params);
  const rad = Math.PI / 180, pivot = hatPivotY;
  object.rotation.set(wearPitch*rad,wearYaw*rad,wearRoll*rad,'YXZ');
  // T(pivot) · R · T(-pivot). Always start from the neutral head frame.
  object.position.set(0,-pivot,0).applyQuaternion(object.quaternion);
  object.position.y += pivot;
  return object;
}

function dial({key,label,limit}, index) {
  return `<div class="fit-view"${index ? ' hidden' : ''}>
    <svg data-fit-dial="${key}" role="slider" aria-label="${label}" tabindex="0"
      aria-valuemin="-${limit}" aria-valuemax="${limit}" aria-valuenow="0" viewBox="0 0 104 104">
      <g aria-hidden="true" fill="none" stroke-linecap="round">
        <g stroke="currentColor" stroke-width=".85">
          <path d="M13.82 29.22a54 54 0 0 1 76.36 0" opacity=".55"/>
          <path d="M11 26.4l5.6 5.6M52 9.4v8M87.4 32l5.6-5.6"/>
          <path d="M30.6 15.7l1.5 3.7m39.8 0 1.5-3.7"/>
        </g>
        <g data-fit-knob><rect x="40" y="1.4" width="24" height="24" fill="currentColor" opacity="0"/>
          <rect x="49" y="6.4" width="6" height="14" rx="1" fill="currentColor" stroke="var(--paper)" stroke-width="1.5"/></g>
      </g>
    </svg>
  </div>`;
}

function axisRow({key,label,limit}, index) {
  return `<div class="fit-axis">
    <button type="button" data-fit-axis="${key}" aria-pressed="${index===0}">${label}</button>
    <span><input data-fit-number="${key}" type="number" aria-label="${label}角度" value="0"
      min="-${limit}" max="${limit}" step="1">°</span>
  </div>`;
}

export function hatFitControls() {
  return `<details data-hat-fit>
    <summary>佩戴角度</summary>
    <div class="fit-axes">
      <div class="fit-stage"><canvas data-fit-portrait width="288" height="224" aria-hidden="true"></canvas>${axes.map(dial).join('')}</div>
      <div>${axes.map(axisRow).join('')}</div>
    </div>
    <div class="fit-caption"><small>拖动小人或输入角度</small><button type="button" data-fit-reset>回正</button></div>
  </details>`;
}

// The panel uses one live, orthographic snapshot. No second model or GL context.
function mountHeadPreview(wrap,signal,getViewer) {
  if (!getViewer) return ()=>{};
  const canvas = wrap.querySelector('[data-fit-portrait]');
  const faces = {wearPitch:'left',wearRoll:'front',wearYaw:'top'};
  let frame, retry, visible=false, source, last=-Infinity;
  function paint(now) {
    frame=0;
    if (!visible || signal.aborted || !wrap.open) return;
    const figures=getViewer()?.figures;
    if (!figures) {
      // A panel can open while the viewer module is still loading.
      clearTimeout(retry);
      retry=setTimeout(refresh,350);
      return;
    }
    if (figures!==source) {
      source=figures;
      source.watch(refresh,signal);
    }
    if (now-last<66) { frame=requestAnimationFrame(paint); return; }
    const axis=wrap.querySelector('[data-fit-axis][aria-pressed=true]').dataset.fitAxis;
    source.drawHead(canvas,faces[axis]);
    last=now;
  }
  function refresh() {
    if (!visible || signal.aborted) return;
    if (!frame) frame=requestAnimationFrame(paint);
  }
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if (visible) refresh();
  });
  observer.observe(canvas);
  signal.addEventListener('abort',()=>{
    observer.disconnect(); cancelAnimationFrame(frame); clearTimeout(retry);
  },{once:true});
  return refresh;
}

export function mountHatFit(root, signal, onChange, initial = {}, getViewer) {
  const wrap = root.matches?.('[data-hat-fit]') ? root : root.querySelector('[data-hat-fit]');
  const doc = wrap.ownerDocument;
  if (!doc.head.querySelector('link[data-hat-fit-style]')) {
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/library/hat-fit.css';
    link.dataset.hatFitStyle = '';
    doc.head.append(link);
  }
  const refresh = mountHeadPreview(wrap,signal,getViewer);
  let current = normalizeHatFit(initial);
  const read = () => ({...current});
  const reset = wrap.querySelector('[data-fit-reset]');
  const selectors = wrap.querySelectorAll('[data-fit-axis]');
  const panels = wrap.querySelectorAll('.fit-view');
  function select(key) {
    selectors.forEach((button, i) => {
      const active = button.dataset.fitAxis === key;
      button.setAttribute('aria-pressed',active);
      panels[i].hidden = !active;
    });
    refresh();
  }
  for (const button of selectors) {
    button.addEventListener('click', () => select(button.dataset.fitAxis), {signal});
  }
  const fields = axes.map(axis => {
    const {key,limit,sign} = axis;
    const chart = wrap.querySelector(`[data-fit-dial="${key}"]`);
    const knob = chart.querySelector('[data-fit-knob]');
    const input = wrap.querySelector(`[data-fit-number="${key}"]`);
    function change(value, typing = false) {
      const next = degrees(value,limit);
      if (current[key] === next) return;
      current[key] = next;
      render(typing);
      updateReset();
      onChange(read());
    }
    function render(typing = false) {
      const angle = current[key];
      if (!typing) input.value = angle;
      chart.setAttribute('aria-valuenow',angle);
      chart.setAttribute('aria-valuetext',angle + '°');
      knob.setAttribute('transform',`rotate(${sign*angle/limit*45} 52 67.4)`);
    }
    // Map the dial's arc onto the full width, allowing fine drags even
    // on narrow screens. Grabbing the handle must not change the angle.
    const position = x => {
      return Math.asin(Math.max(-1,Math.min(1,x/54)))*4/Math.PI*limit*sign;
    };
    let originX, scale;
    chart.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      chart.setPointerCapture(e.pointerId);
      // Dragging the portrait is relative. Tapping the scale jumps to that tick.
      const rect = chart.getBoundingClientRect();
      scale = 104/rect.width;
      const onScale = e.clientY-rect.top < rect.height*.32;
      const knobX = 54*Math.sin(sign*current[key]/limit*Math.PI/4);
      originX = onScale && !knob.contains(e.target) ? rect.left+rect.width/2 : e.clientX-knobX/scale;
      change(position((e.clientX-originX)*scale));
    },{signal});
    chart.addEventListener('pointermove', e => {
      if (chart.hasPointerCapture(e.pointerId)) change(position((e.clientX-originX)*scale));
    },{signal});
    chart.addEventListener('keydown', e => {
      const step = e.shiftKey ? 5 : 1;
      const n = current[key];
      const next = {ArrowLeft:n-sign*step,ArrowRight:n+sign*step,ArrowUp:n+step,ArrowDown:n-step,
        Home:-limit,End:limit,PageUp:n+5,PageDown:n-5}[e.key];
      if (typeof next !== 'number') return;
      e.preventDefault();
      change(next);
    },{signal});
    input.addEventListener('focus', () => { select(key); input.select(); }, {signal});
    input.addEventListener('input', () => {
      if (input.value !== '' && input.validity.valid) change(input.valueAsNumber,true);
    },{signal});
    input.addEventListener('blur', () => {
      if (input.value !== '') change(input.valueAsNumber);
      render();
    },{signal});
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
    },{signal});
    return render;
  });
  function updateReset() {
    reset.disabled = axes.every(({key}) => !current[key]);
  }
  function set(params) {
    current = normalizeHatFit(params);
    for (const render of fields) render();
    updateReset();
  }
  reset.addEventListener('click', () => { set(); onChange(read()); },{signal});
  set(initial);
  return {read,set};
}
