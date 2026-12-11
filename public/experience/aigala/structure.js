import { TAIL_NODE_TYPES, cornerPompomIndexes, eyeVertices, pompomColorAt, pompomBackColorAt, pompomSvg, svgBead, miniEyeConfig } from './model.js';

// A slot is a gap in the original column, before removal of the source.
export function placeNode(tails, from, index, to, slot, copy = false) {
  const { branches } = tails;
  const source = branches[from]?.nodes, target = branches[to]?.nodes;
  if (!source?.[index] || !target || slot < 0 || slot > target.length) return null;
  const same = from === to;
  if ((copy || !same) && target.length >= 8) return null;
  if (same && !copy && (slot === index || slot === index + 1)) return null;
  const node = copy ? structuredClone(source[index]) : source.splice(index, 1)[0];
  if (same && !copy && slot > index) slot--;
  target.splice(slot, 0, node);
  if (!same) {
    tails.symmetric = false;
    if (!source.length) {
      branches.splice(from, 1);
      if (from < to) to--;
    }
  } else if (tails.symmetric) {
    for (const branch of branches) if (branch.nodes !== target) branch.nodes = structuredClone(target);
  }
  return [to, slot];
}

// Keep the drawing at a readable scale even for very long strings. The
// frame and the first fork use the same arm indices as the physical layout.
function drawing(content, box = '-20 -20 40 40') {
  return `<svg viewBox="${box}" aria-hidden="true">${content}</svg>`;
}

function eyeDrawing(eye) {
  const verts = eyeVertices(eye);
  let turns = eye.rings.reduce((sum, r) => sum + r.turns, 0);
  const total = turns;
  const bands = [...eye.rings].reverse().map(r => {
    const k = turns / total;
    turns -= r.turns;
    return `<path fill="${r.color}" d="M${verts.map(([x,y]) => [x*k,-y*k].join(' ')).join('L')}Z"/>`;
  }).join('');
  const size = eye.size * Math.max(1, eye.aspect);
  return drawing((eye.doubleLayer ? `<g transform="rotate(${180/eye.arms})">${bands}</g>` : '') + bands,
    `${-size} ${-size} ${size*2} ${size*2}`);
}

function pomDrawing(p, color, back) {
  const r = p.radius, extent = r * 1.45;
  const paired = p.paired || p.arrangement === 'paired';
  return drawing((paired ? pompomSvg(.35*r, -.27*r, r*.93, back, p, true) : '') +
    pompomSvg(0, 0, r, color, p, true), `${-extent} ${-extent} ${extent*2} ${extent*2}`);
}

export function componentDrawing(n, eye) {
  if (n.type === 'pompom') return pomDrawing(n, n.color, n.backColor);
  if (n.type === 'miniEye') return eyeDrawing(miniEyeConfig(n, eye));
  if (n.type === 'beads') {
    const count = Math.min(n.count, 7), gap = 34 / count;
    return drawing(`<path stroke="${n.threadColor}" d="M0 -20V20"/>` + Array.from({ length: count }, (_, i) => {
      const accent = n.accentCenter && i === Math.floor(count / 2);
      return svgBead(0, (i - (count-1)/2)*gap, Math.min(12, gap*(accent ? 1.26 : .83)),
        n.shape, accent ? n.accentColor : n.colors[i%n.colors.length], n.material);
    }).join(''));
  }
  if (n.type === 'cord') return drawing(`<path stroke="${n.color}" stroke-width="5" d="M0 -20V20"/>
    <path stroke="${n.style === 'braided' ? n.braidColor : n.color}" stroke-width="2" stroke-dasharray="4 4" d="M0 -20V20"/>`);
  const spread = Math.min(16, 6 + n.spread * 18);
  return drawing(Array.from({ length: 13 }, (_, i) =>
    `<path fill="none" stroke="${n.colors[i%n.colors.length]}" stroke-width="2.3" d="M0 -14L${spread*(i-6)/6} ${16+2*Math.sin(i*7)}"/>`).join('') +
    `<rect x="-4.5" y="-19" width="9" height="8" rx="2" fill="${n.capColor}"/>`);
}

export function structureView(design, branch, index, cordSelected, actions = '') {
  const { tails, cord, eye, pompoms } = design;
  const columns = tails.branches, corners = cornerPompomIndexes(pompoms.placement, eye.arms);
  const vertices = eyeVertices(eye).map(([x,y]) => [50 + x/eye.size*22, 88 - y/eye.size*33/Math.max(1,eye.aspect)]);
  const bottom = eye.arms/2, side = Math.ceil(eye.arms/4);
  const links = columns.map((_, i) => {
    const offset = i - (columns.length-1)/2;
    const arm = tails.corners && offset ? (offset < 0 ? eye.arms-side : side) : bottom;
    const [x,y] = vertices[arm], end = (i+.5)*100/columns.length;
    return `<path d="M${x} ${y} C${x} ${y+26} ${end} 126 ${end} 152"/>`;
  });
  const controls = corners.map(i => {
    const [x,y] = vertices[i];
    return `<button type="button" class="ag-corner" data-x="${x}" data-y="${y}" data-ag-part="pompoms"
      title="角绒球" aria-label="第 ${i+1} 个角绒球">${pomDrawing(pompoms, pompomColorAt(pompoms,i,eye.arms), pompomBackColorAt(pompoms,i,eye.arms))}</button>`;
  });
  return `<div class="ag-tree">
    <div class="ag-trunk">
      <svg class="ag-links" viewBox="0 0 100 152" preserveAspectRatio="none" aria-hidden="true">
        <path d="M50 33V88"/>${vertices.map(([x,y]) => `<path d="M50 88L${x} ${y}"/>`).join('')}${links.join('')}
      </svg>
      <button type="button" data-ag-cord-select aria-label="挂绳" title="挂绳" aria-pressed="${cordSelected}">
        ${drawing(`<path d="M0 19Q-18 -16 0 -16Q18 -16 0 19" stroke="${cord.color}" stroke-width="3" fill="none"/>` +
          (cord.ring ? '<circle cy="-15" r="4" fill="none" stroke="#dbad6c" stroke-width="2"/>' : ''))}</button>
      <button type="button" data-ag-part="eye" title="主菱形" aria-label="主菱形">${eyeDrawing(eye)}</button>
      ${controls.join('')}
    </div>
    <div class="ag-columns">${columns.map(({nodes}, col) => `
      <div class="ag-column" data-ag-column="${col}">
        ${nodes.map((n, row) => `<button type="button" class="ag-piece" data-ag-sel-node="${row}" data-col="${col}"
          title="${TAIL_NODE_TYPES[n.type]}" aria-label="第 ${col+1} 股第 ${row+1} 个${TAIL_NODE_TYPES[n.type]}"
          aria-pressed="${!cordSelected && col === branch && row === index}">
          ${componentDrawing(n, eye)}
        </button>`).join('')}
      </div>`).join('')}</div>
    ${actions}
    <div class="ag-radio-row ag-branch-tools"><span>并排</span><div>
      ${[0,1,2,3].map(n => `<button type="button" data-ag-branch-count="${n}" aria-pressed="${columns.length === n}">${n ? n+' 股' : '无'}</button>`).join('')}
    </div>
    ${columns.length > 1 ? `<label>同步 <input type="checkbox" data-ag="tails.symmetric" ${tails.symmetric ? 'checked':''}></label>` : ''}
    </div>
  </div>`;
}

export function bindStructureDrag(body, signal, onPlace) {
  let drag, raf;
  function clean() {
    if (!drag) return;
    cancelAnimationFrame(raf);
    drag.ghost?.remove();
    drag.source.classList.remove('moving');
    drag.marker?.classList.remove('before', 'after');
    drag = null;
  }
  function track() {
    const { x, y, ghost, source } = drag;
    if (!source.isConnected) return clean();
    const rect = body.getBoundingClientRect();
    if (y < rect.top + 26) body.scrollTop -= 6;
    if (y > rect.bottom - 26) body.scrollTop += 6;
    ghost.style.transform = `translate(${x - ghost.offsetWidth / 2}px,${y - 20}px)`;
    drag.marker?.classList.remove('before', 'after');
    drag.drop = null;
    const area = source.closest('.ag-columns').getBoundingClientRect();
    if (x >= area.left - 8 && x <= area.right + 8 && y >= area.top - 18 && y <= area.bottom + 18) {
      const columns = body.querySelectorAll('[data-ag-column]');
      const col = Math.max(0, Math.min(columns.length-1, Math.floor((x-area.left)*columns.length/area.width)));
      const pieces = [...columns[col].children];
      const before = pieces.findIndex(el => {
        const r = el.getBoundingClientRect();
        return y < r.top + r.height/2;
      });
      const row = before < 0 ? pieces.length : before;
      drag.marker = pieces[row] || pieces.at(-1);
      drag.marker.classList.add(before < 0 ? 'after' : 'before');
      drag.drop = [col, row];
    }
    raf = requestAnimationFrame(track);
  }
  body.addEventListener('pointerdown', e => {
    const source = e.target.closest('[data-ag-sel-node]');
    if (!source || !e.isPrimary || e.button !== 0) return;
    drag = { source, id:e.pointerId, x:e.clientX, y:e.clientY };
    source.setPointerCapture(e.pointerId);
  }, { signal });
  body.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
      const ghost = document.createElement('span');
      ghost.className = 'ag-piece-ghost';
      ghost.append(drag.source.querySelector('svg').cloneNode(true));
      drag.ghost = ghost;
      body.closest('.ag-studio').append(ghost);
      drag.source.classList.add('moving');
      track();
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
  }, { signal });
  body.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.ghost) return clean();
    cancelAnimationFrame(raf);
    drag.x = e.clientX;
    drag.y = e.clientY;
    track();
    if (!drag) return;
    const { source, drop } = drag;
    clean();
    const suppressClick = ev => ev.stopPropagation();
    source.addEventListener('click', suppressClick, { once:true, signal });
    setTimeout(() => source.removeEventListener('click', suppressClick), 0);
    if (drop) onPlace(+source.dataset.col, +source.dataset.agSelNode, ...drop);
  }, { signal });
  for (const type of ['lostpointercapture','pointercancel']) body.addEventListener(type, clean, { signal });
  window.addEventListener('blur', clean, { signal });
  signal.addEventListener('abort', clean, { once:true });
}
