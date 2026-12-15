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

// Match the avatar's flat palette and proportions. Only the cap turns.
const face = '#eac1a9', hair = '#4b3935', eyes = '#342422';
const cap = `<g data-fit-hat>
  <path fill="#307e77" d="M23 55C24 40 35 32 52 32S80 40 81 55Z"/>
  <path fill="#40968a" d="M37 54Q38 34 52 32Q66 34 67 54Z"/>
  <rect x="21.5" y="51" width="61" height="7" rx="2.7" fill="#205d59"/>
  <path stroke="#e8bc78" stroke-width="1.2" d="M23 55.5H81"/>
  <ellipse cx="52" cy="32" rx="3" ry="1.7" fill="#c15b4c"/>
</g>`;
const collar = `<path fill="${face}" d="M46 82h12v12H46z"/>
  <path fill="#9ec7d0" d="M39 99l5-7h16l5 7Z"/>
  <rect x="44" y="90" width="16" height="4.5" rx="1" fill="#9dc19f"/>`;
const views = {
  wearPitch: `${collar}
    <circle fill="${hair}" cx="29" cy="80" r="9"/>
    <ellipse fill="${face}" cx="53" cy="64" rx="26" ry="23.5"/>
    <circle fill="${face}" cx="78" cy="71" r="4.8"/>
    <path fill="${hair}" d="M73 46C70 54 57 59 45 66Q39 71 34 81C21 74 20 53 35 43Q54 30 73 46Z"/>
    <ellipse fill="${face}" cx="39" cy="67" rx="3.6" ry="5.8"/>
    <ellipse fill="${eyes}" cx="73" cy="64" rx="1.8" ry="3.9"/>
    <path stroke="${hair}" stroke-width="1.2" d="M70 58q2-1 4 0M70 78q1.6 2 4 0"/>
    ${cap}`,
  wearRoll: `${collar}
    <g fill="${hair}"><circle cx="27" cy="81" r="9"/><circle cx="77" cy="81" r="9"/>
      <ellipse cx="52" cy="62" rx="29" ry="24"/></g>
    <ellipse fill="${face}" cx="52" cy="64" rx="24.5" ry="23"/>
    <path fill="${hair}" d="M26 73Q20 55 30 47Q52 30 74 47Q84 55 78 73Q64 66 52 53Q40 66 26 73Z"/>
    <g fill="${eyes}"><ellipse cx="40" cy="68" rx="2" ry="3.9"/><ellipse cx="64" cy="68" rx="2" ry="3.9"/></g>
    <path stroke="${hair}" stroke-width="1.2" d="M37 62q3-1 6 0m18 0q3-1 6 0M48 78q4 3 8 0"/>
    ${cap}`,
  wearYaw: `<g fill="${face}"><circle cx="52" cy="36" r="5"/><ellipse cx="52" cy="57" rx="27" ry="20"/></g>
    <g fill="${hair}"><circle cx="29" cy="86" r="9"/><circle cx="75" cy="86" r="9"/>
      <ellipse cx="52" cy="67" rx="29" ry="25"/></g>
    <g data-fit-hat>
      <ellipse fill="#205d59" cx="52" cy="64" rx="29" ry="25"/>
      <ellipse fill="#307e77" cx="52" cy="64" rx="27" ry="23"/>
      <path fill="#40968a" d="M38 44Q52 38 66 44L52 64Z"/>
      <path stroke="#e8bc78" stroke-width="1.5" d="M40 43Q52 38 64 43M52 42V62"/>
      <circle fill="#c15b4c" cx="52" cy="64" r="3"/>
    </g>`
};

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
        <g data-fit-knob><circle cx="52" cy="13.4" r="12" fill="currentColor" opacity=".1"/>
          <circle cx="52" cy="13.4" r="5.3" fill="currentColor" stroke="var(--paper)" stroke-width="1.5"/></g>
        <g pointer-events="none">${views[key]}</g>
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
      <div>${axes.map(dial).join('')}</div>
      <div>${axes.map(axisRow).join('')}</div>
    </div>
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
  const selectors = wrap.querySelectorAll('[data-fit-axis]');
  const panels = wrap.querySelectorAll('.fit-view');
  function select(key) {
    selectors.forEach((button, i) => {
      const active = button.dataset.fitAxis === key;
      button.setAttribute('aria-pressed',active);
      panels[i].hidden = !active;
    });
  }
  for (const button of selectors) {
    button.addEventListener('click', () => select(button.dataset.fitAxis), {signal});
  }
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
      hat.setAttribute('transform',`rotate(${sign*angle} 52 ${key==='wearYaw'?64:61})`);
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
