import {defaultHat, winterDimensions} from './buryat-tassel-model.js';

const handles = {
  height: {label:'帽高',min:.85,max:1.25,vertical:true},
  width: {label:'帽围',min:.98,max:1.12},
  topWidth: {label:'顶宽',min:.7,max:1.5,cut:true},
  topSlope: {label:'坡度',min:8,max:32,cut:true,vertical:true}
};

export function winterProfileHTML() {
  const knobs = Object.entries(handles).map(([key,h]) => `
    <g data-winter-anchor="${key}" role="slider" tabindex="0" aria-label="${h.label}"
        aria-orientation="${h.vertical?'vertical':'horizontal'}" aria-valuemin="${h.min}" aria-valuemax="${h.max}">
      <rect x="-17" y="-17" width="34" height="34" fill="transparent"/>
      <rect x="-4" y="-9" width="8" height="18" rx="1" transform="rotate(${h.vertical?90:0})" stroke="var(--paper)" stroke-width="2" fill="currentColor"/>
      <text x="${key==='topWidth'?-12:12}" y="5" text-anchor="${key==='topWidth'?'end':'start'}">${h.label}</text>
    </g>`).join('');
  return `<figure data-winter-profile>
    <figcaption>帽胎侧视<small>拖动游标调整</small></figcaption>
    <svg viewBox="0 0 320 202" role="group" aria-label="帽胎侧视图，前方朝左，方向键微调">
      <path class="wp-axis" d="M16 170H304"/>
      <text x="15" y="196">前</text><text x="291" y="196">后</text>
      <path data-winter-crown/>
      <path class="wp-axis" data-winter-guides/>
      <path data-winter-cut/>
      ${knobs}
    </svg>
  </figure>`;
}

// Orthographic view along the head's X axis. Keep a fixed scale during
// edits. Both edges use the same rounded generators as the 3D mesh.
function projection(params) {
  const d = winterDimensions(params);
  const project = (c,y) => [150-270*(d.shift(y)+1.075*c*d.crown(y)),170-270*(y-.477)];
  const edge = c => Array.from({length:65},(_,i) => project(c,.477+(d.cutY(c)-.477)*i/64));
  const front = edge(1), rear = edge(-1);
  const a = front[64], b = rear[64], centre = project(0,d.peak);
  const [x,y] = centre;
  const cut = params.style==='white';
  // Extend the cut line to separate the two touch targets, even at
  // minimum top width. The slope handle follows the actual cut plane.
  const points = {
    width:rear[0],height:[x,y-(cut?28:0)],
    topWidth:[a[0]-24,a[1]],
    topSlope:cut ? [x+64,y+64*(b[1]-a[1])/(b[0]-a[0])] : null
  };
  const xy = pair => pair.map(n=>n.toFixed(2)).join(' ');
  return {
    points,
    crown:'M'+[...front,...rear.reverse()].map(xy).join('L')+'Z',
    guides:`M150 170L${xy(centre)}L${xy(points.height)}`+
      (cut ? `M${xy(points.topWidth)}H${a[0]}M${xy(b)}L${xy(points.topSlope)}M${xy(centre)}h64` : ''),
    line:cut ? `M${xy(a)}L${xy(b)}` : ''
  };
}

export function mountWinterProfile(root, signal, read, change) {
  const wrap = root.matches?.('[data-winter-profile]') ? root : root.querySelector('[data-winter-profile]');
  const svg = wrap.querySelector('svg'), info = wrap.querySelector('small');
  const knobs = [...svg.querySelectorAll('[data-winter-anchor]')];
  let drag = null;
  const value = (key,params=read()) => Number(params[key] ?? defaultHat[key]);
  function update() {
    const params = read(), drawing = projection(params);
    const format = key => key==='topSlope' ? value(key,params)+'°' : value(key,params).toFixed(2)+'×';
    svg.querySelector('[data-winter-crown]').setAttribute('d',drawing.crown);
    svg.querySelector('[data-winter-guides]').setAttribute('d',drawing.guides);
    svg.querySelector('[data-winter-cut]').setAttribute('d',drawing.line);
    for (const el of knobs) {
      const key = el.dataset.winterAnchor;
      const visible = !handles[key].cut || params.style==='white';
      el.toggleAttribute('hidden',!visible);
      if (!visible) continue;
      el.setAttribute('transform',`translate(${drawing.points[key]})`);
      el.setAttribute('aria-valuenow',value(key,params));
      el.setAttribute('aria-valuetext',format(key));
    }
    const active = drag?.key || svg.querySelector(':focus')?.dataset.winterAnchor;
    info.textContent = active ? handles[active].label+' '+format(active) : '拖动游标调整';
  }
  function write(key,v) {
    const {min,max} = handles[key];
    const next = Math.min(max, Math.max(min, Number(v.toFixed(key==='topSlope'?0:2))));
    if (Number.isFinite(next) && next!==value(key)) {
      change(key,next);
      update();
    }
  }
  function local(e) {
    return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  }
  svg.addEventListener('pointerdown', e => {
    const knob = e.target.closest('[data-winter-anchor]');
    if (!knob || e.button!==0 || !e.isPrimary) return;
    const key = knob.dataset.winterAnchor;
    drag = {id:e.pointerId,key,start:local(e),initial:value(key)};
    svg.setPointerCapture(e.pointerId);
    knob.focus({preventScroll:true});
    update();
  },{signal});
  svg.addEventListener('pointermove', e => {
    if (drag?.id!==e.pointerId) return;
    const {key,start,initial} = drag, pt = local(e);
    const dx = pt.x-start.x, dy = pt.y-start.y;
    // The narrow width ranges would otherwise cover only a few pixels.
    if (key==='width') write(key,initial+dx*.003);
    if (key==='topWidth') write(key,initial-dx*.01);
    if (key==='height') write(key,initial-dy/(270*(read().style==='white'?.358:.427)));
    if (key==='topSlope') write(key,180/Math.PI*Math.atan(Math.tan(initial*Math.PI/180)+dy/64));
  },{signal});
  svg.addEventListener('lostpointercapture', e => {
    if (drag?.id===e.pointerId) { drag=null; update(); }
  },{signal});
  svg.addEventListener('focusin',update,{signal});
  svg.addEventListener('focusout',update,{signal});
  svg.addEventListener('keydown', e => {
    const key = e.target.dataset.winterAnchor;
    if (!key) return;
    const {min,max} = handles[key];
    const step = (key==='topSlope'?1:.01)*(e.shiftKey?5:1);
    const delta = {ArrowUp:1,ArrowRight:1,ArrowLeft:-1,ArrowDown:-1}[e.key];
    if (!delta && e.key!=='Home' && e.key!=='End') return;
    e.preventDefault();
    write(key,e.key==='Home'?min:e.key==='End'?max:value(key)+step*delta);
  },{signal});
  update();
  return update;
}
