import { exportAigalaSvg, eyeVertices, pompomSvg, svgBead, miniEyeConfig } from './model.js';

// A slot is a gap in the original column, before removal of the source.
export function placeNode(tails, from, index, to, slot, copy = false, branchMove = false) {
  const { branches } = tails;
  const source = branches[from]?.nodes, target = branches[to]?.nodes;
  if (!source?.[index] || !target || slot < 0 || slot > target.length) return null;
  const same = from === to;
  const count = branchMove && !copy ? source.length - index : 1;
  if ((copy || !same) && target.length + count > 8) return null;
  if (same && !copy && slot >= index && slot <= index + count) return null;
  const nodes = copy ? [structuredClone(source[index])] : source.splice(index, count);
  if (same && !copy && slot > index) slot -= count;
  target.splice(slot, 0, ...nodes);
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

export function structureView(design, branch, index, cordSelected, part = '', corner = 0) {
  // Keep narrow strands pickable even if the actual threads nearly coincide.
  const diagram = structuredClone(design);
  diagram.tails.forkSpread = Math.max(4.6, diagram.tails.forkSpread);
  const selected = part === 'pompoms' ? `data-corner="${corner}"` : part === 'eye'
    ? 'data-ag-part="eye"' : cordSelected ? 'data-ag-cord-select'
    : `data-ag-sel-node="${index}" data-col="${branch}"`;
  return '<div class="ag-links">' + exportAigalaSvg(diagram, true)
    .replace(selected, selected + ' aria-pressed="true"') + '</div>';
}

export function bindStructureDrag(body, signal, onPlace, withBranch) {
  let drag;
  function clean() {
    if (!drag) return;
    for (const el of drag.group) el.removeAttribute('transform');
    drag.line?.remove();
    drag = null;
  }
  body.addEventListener('keydown', e => {
    if (e.key === 'Escape') clean();
    if (e.target.matches('g[role=button]') && ['Enter',' '].includes(e.key)) {
      e.preventDefault();
      e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    }
  }, {signal});
  body.addEventListener('pointerdown', e => {
    const source = e.target.closest('[data-ag-sel-node]');
    if (!source || !e.isPrimary || e.button !== 0) return;
    const svg = source.ownerSVGElement;
    const pieces = [...svg.querySelectorAll('[data-ag-sel-node]')];
    const from = +source.dataset.col, index = +source.dataset.agSelNode;
    const branch = withBranch() && !e.altKey;
    const group = pieces.filter(el => el === source || (branch && +el.dataset.col === from && +el.dataset.agSelNode > index));
    const columns = [];
    for (const el of pieces) (columns[+el.dataset.col] ??= []).push(el.getBBox());
    drag = {source, svg, group, columns, from, index, branch, id:e.pointerId, x:e.clientX, y:e.clientY};
    source.setPointerCapture(e.pointerId);
  }, {signal});
  function move(e) {
    if (drag?.id !== e.pointerId) return;
    const {svg, group, columns, x, y} = drag;
    if (!drag.line && Math.hypot(e.clientX-x,e.clientY-y)<5) return;
    const matrix = svg.getScreenCTM().inverse();
    const point = (x,y) => new DOMPoint(x,y).matrixTransform(matrix);
    const start = point(x,y), p = point(e.clientX,e.clientY);
    for (const el of group) el.setAttribute('transform',`translate(${p.x-start.x} ${p.y-start.y})`);
    const box = svg.viewBox.baseVal;
    const centers = columns.map(col => col.at(-1).x + col.at(-1).width/2);
    const to = centers.reduce((best,c,i) => Math.abs(c-p.x)<Math.abs(centers[best]-p.x)?i:best,0);
    const col = columns[to];
    const before = col.findIndex(r => p.y < r.y+r.height/2);
    const slot = before === -1 ? col.length : before;
    const ty = col[slot]?.y ?? col.at(-1).y+col.at(-1).height;
    const valid = p.x>=box.x && p.x<=box.x+box.width && p.y>=col[0].y-2 && p.y<=box.y+box.height;
    drag.drop = valid ? [to,slot] : null;
    if (!drag.line) {
      drag.line = document.createElementNS(svg.namespaceURI,'path');
      drag.line.setAttribute('class','ag-drop');
      svg.append(drag.line);
    }
    drag.line.setAttribute('d',valid ? `M${centers[to]-1.8} ${ty}h3.6` : '');
  }
  body.addEventListener('pointermove',move,{signal});
  body.addEventListener('pointerup',e=>{
    if (drag?.id !== e.pointerId) return;
    move(e);
    const {source, from, index, branch, drop, line} = drag;
    clean();
    if (!line) return;
    const suppress = ev => ev.stopPropagation();
    source.addEventListener('click',suppress,{once:true,signal});
    setTimeout(()=>source.removeEventListener('click',suppress),0);
    if (drop) onPlace(from,index,...drop,false,branch);
  },{signal});
  for (const type of ['lostpointercapture','pointercancel']) body.addEventListener(type,clean,{signal});
  window.addEventListener('blur',clean,{signal});
  signal.addEventListener('abort',clean,{once:true});
}
