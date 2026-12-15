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

const views = {
  wearPitch: `<path d="M29 65a23 23 0 0 1 45 0l1 7 6 7-6 2q-2 16-13 16H51Q29 90 29 65Z"/>
    <path d="M46 75c-6-9-14 5-2 9m22-11h2"/>
    <g data-fit-hat><path d="M24 65q4-23 26-23t27 23Zm0 0h54v5H24Z"/></g>`,
  wearRoll: `<path d="M27 74c-13-5-7 10 1 10m49-10c13-5 7 10-1 10M27 67a25 25 0 0 1 50 0q0 31-25 31T27 67Z"/>
    <path d="M40 78h2m20 0h2M48 88q4 3 8 0"/>
    <g data-fit-hat><path d="M24 65q4-23 28-23t28 23Zm-1 0h58v5H23Z"/></g>`,
  wearYaw: `<path d="M45 44l7-7 7 7M26 64c-11-5-8 14 0 10m52-10c11-5 8 14 0 10"/>
    <ellipse cx="52" cy="70" rx="26" ry="28"/>
    <g data-fit-hat><ellipse cx="52" cy="70" rx="23" ry="26"/>
      <path d="M33 55q19-10 38 0M52 45v25"/><circle cx="52" cy="70" r="2"/></g>`
};

function dial({key,label,limit}) {
  return `<div class="fit-axis">
    <div>${label}</div>
    <svg data-fit-dial="${key}" role="slider" aria-label="${label}" tabindex="0"
      aria-valuemin="-${limit}" aria-valuemax="${limit}" aria-valuenow="0" viewBox="0 0 104 104">
      <g aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">
        <path d="M14 29a54 54 0 0 1 76 0M11 26l6 6M52 8v8m35 16 6-6"/>
        <path stroke-dasharray="2 4" d="M52 23v76"/>
        <g data-fit-knob><circle cx="52" cy="13.4" r="12" stroke="none" opacity=".12"/>
          <circle cx="52" cy="13.4" r="6" fill="currentColor" stroke="var(--paper)" stroke-width="2"/></g>
        <g stroke-width="1.6">${views[key]}</g>
      </g>
    </svg>
    <span><input data-fit-number="${key}" type="number" aria-label="${label}角度" value="0"
      min="-${limit}" max="${limit}" step="1">°</span>
  </div>`;
}

export function hatFitControls() {
  return `<details data-hat-fit>
    <summary>佩戴角度</summary>
    <div class="fit-axes">${axes.map(dial).join('')}</div>
    <div class="fit-caption"><small>拖动圆点或输入角度</small><button type="button" data-fit-reset>回正</button></div>
  </details>`;
}

export function mountHatFit(root, signal, onChange, initial = {}) {
  const wrap = root.matches?.('[data-hat-fit]') ? root : root.querySelector('[data-hat-fit]');
  const doc = wrap.ownerDocument;
  if (!doc.head.querySelector('link[data-hat-fit-style]')) {
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/library/hat-fit.css';
    link.dataset.hatFitStyle = '';
    doc.head.append(link);
  }
  let current = normalizeHatFit(initial);
  const read = () => ({...current});
  const reset = wrap.querySelector('[data-fit-reset]');
  const fields = axes.map(axis => {
    const {key,limit,sign} = axis;
    const chart = wrap.querySelector(`[data-fit-dial="${key}"]`);
    const knob = chart.querySelector('[data-fit-knob]');
    const hat = chart.querySelector('[data-fit-hat]');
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
      hat.setAttribute('transform',`rotate(${sign*angle} 52 ${key==='wearYaw'?70:67})`);
    }
    // Map the dial's arc onto the full width, allowing fine drags even
    // on narrow screens. Grabbing the handle must not change the angle.
    const position = e => {
      const rect = chart.getBoundingClientRect();
      const x = ((e.clientX-rect.left)/rect.width-.5)*104;
      return Math.asin(Math.max(-1,Math.min(1,x/54)))*4/Math.PI*limit*sign;
    };
    let offset = 0;
    chart.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      chart.setPointerCapture(e.pointerId);
      offset = knob.contains(e.target) ? current[key]-position(e) : 0;
      change(position(e)+offset);
    },{signal});
    chart.addEventListener('pointermove', e => {
      if (chart.hasPointerCapture(e.pointerId)) change(position(e)+offset);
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
    input.addEventListener('focus', () => input.select(), {signal});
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
