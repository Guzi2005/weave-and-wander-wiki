import {wovenCharts} from '../ribbon/by1953.js';
import { fromPreset, validateProject, makeTile } from './weave.js';
import { gridPoint,rowPosition,axisPosition } from './grid.js';
import { makeExchange, readExchange, blockSvg } from './exchange.js';

const $ = id => document.getElementById(id);
const copy = value => structuredClone(value);
const solid = color => ({ shape: 'solid', rotation: 0, colors: [color] });
export function blockTemplate(type) {
  const chart=wovenCharts.find(c=>c.id===(type==="by1953-14"?"by1953-14-flower":type));
  if(chart){
    const warp=chart.palette.map(color=>({color,width:1}));
    return validateProject({...fromPreset(0),name:chart.name,linked:true,mirror:false,texture:0,warp,weft:warp,
      geometry:{type:'quilt',cell:16,columns:chart.rows[0].length,rows:chart.rows.length,
        columnEdges:chart.columnEdges,boxes:chart.boxes,fullCells:chart.fullCells,
        rowEdges:chart.rowEdges,gap:chart.gap,pitchX:chart.pitchX,cells:chart.rows.flatMap(row=>[...row].map(c=>solid(Number(c))))}});
  }
  const colors = ['#f0e4d4', '#314e63', '#b5684f', '#9e97b6'];
  const project = { ...fromPreset(0), name: '格子单元', linked: true, mirror: false, texture: .25 };
  project.warp = colors.map(color => ({ color, width: 1 })); project.weft = copy(project.warp);
  const count = type === 'star' ? 4 : type === 'pinwheel' ? 2 : 3;
  const cells = Array.from({ length: count * count }, (_, index) => solid((index % count + Math.floor(index / count)) % 2));
  if (type === 'pinwheel') {
    [0, 1, 3, 2].forEach((index, turn) => { cells[index] = { shape: 'half', rotation: turn, colors: [1, 0] }; });
    project.name = '风车 · 格子练习';
  } else if (type === 'star') {
    cells.fill(null);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) cells[y * 4 + x] = solid(x > 0 && x < 3 && y > 0 && y < 3 ? 1 : 0);
    for (const [index, rotation] of [[1, 1], [2, 0], [4, 2], [8, 1], [7, 3], [11, 0], [13, 2], [14, 3]]) cells[index] = { shape: 'half', rotation, colors: [1, 0] };
    project.name = '星形 · 格子练习';
  } else project.name = '九宫格 · 格子练习';
  project.geometry = { type: 'quilt', cell: 48, columns: count, rows: count, cells };
  return validateProject(project);
}
export function createBlockEditor({ getProject, applyProject, download, notify }) {
  let working, selected = 0, brush = 1, background = 0, shape = 'half', rotation = 0, gesture, undo = [], redo = [];
  const canvas = $('block-canvas'), dialog = $('block-dialog');
  function save() { undo.push(copy(working)); if (undo.length > 60) undo.shift(); redo = []; }
  function restore(direction) {
    const from = direction === 'undo' ? undo : redo, to = direction === 'undo' ? redo : undo;
    if (!from.length) return;
    to.push(copy(working)); working = from.pop(); selected = Math.min(selected, working.geometry.cells.length - 1); render();
  }
  function render() {
    const grid = working.geometry;
    brush = Math.min(brush, working.warp.length - 1); background = Math.min(background, working.warp.length - 1); selected = Math.min(selected, grid.cells.length - 1);
    const size=Math.min(64,Math.floor(4096/Math.max(grid.rows,grid.columns*(grid.pitchX??1))));
    const boundary=i=>(grid.rowEdges?.[i]??i)*size,row=Math.floor(selected/grid.columns);
    const step=size*(grid.pitchX??1),edge=i=>(grid.columnEdges?.[i]??i)*step,col=selected%grid.columns;
    canvas.width = Math.round(grid.columns*step); canvas.height = grid.rows * size;
    const c = canvas.getContext('2d'); c.imageSmoothingEnabled = false;
    c.drawImage(makeTile(working, false), 0, 0, canvas.width, canvas.height);
    c.strokeStyle = '#fff7'; c.lineWidth = 1;
    for (let x = 1; x < grid.columns; x++) { c.beginPath(); c.moveTo(edge(x), 0); c.lineTo(edge(x), canvas.height); c.stroke(); }
    for (let y = 1; y < grid.rows; y++) { c.beginPath(); c.moveTo(0, boundary(y)); c.lineTo(canvas.width, boundary(y)); c.stroke(); }
    c.strokeStyle = '#54253e'; c.lineWidth = 3; c.strokeRect(edge(col)+2, boundary(row)+1, edge(col+1)-edge(col)-4, Math.max(1,boundary(row+1)-boundary(row)-2));
    $('block-columns').value = grid.columns; $('block-rows').value = grid.rows;
    $('block-name').value = working.name;
    $('block-selection').textContent = `${selected % grid.columns + 1} 列 / ${Math.floor(selected / grid.columns) + 1} 行`;
    $('block-undo').disabled = !undo.length; $('block-redo').disabled = !redo.length;
    $('block-colors').replaceChildren(...working.warp.map((band, index) => {
      const button = document.createElement('button'); button.style.background = band.color; button.dataset.colorIndex = index;
      button.setAttribute('aria-label', `画色 ${index + 1}`); button.setAttribute('aria-pressed', String(index === brush));
      button.dataset.tip = `画色 ${index + 1} · Shift 点选为底色`; if (index === background) button.classList.add('background-color');
      return button;
    }));
    $('block-color').value = working.warp[brush].color;
    $('block-background').replaceChildren(...working.warp.map((_, index) => { const option = document.createElement('option'); option.value = index; option.textContent = `用色 ${index + 1}`; return option; }));
    $('block-background').value = background;
    canvas.setAttribute('aria-label', `${grid.columns} 列 ${grid.rows} 行格子单元，方向键选择，空格绘制，R 旋转`);
  }
  function cellAt(event) {
    const rect = canvas.getBoundingClientRect(), grid = working.geometry;
    const { column, row } = gridPoint(axisPosition(grid.columnEdges,(event.clientX - rect.left) / rect.width * grid.columns), rowPosition(grid,(event.clientY - rect.top) / rect.height * grid.rows));
    return column < 0 || column >= grid.columns || row < 0 || row >= grid.rows ? -1 : row * grid.columns + column;
  }
  function paint(index, rotate = false) {
    selected = index;
    const current = working.geometry.cells[index];
    const next = rotate ? { ...current, rotation: (current.rotation + 1) % 4 } : { shape, rotation, colors: shape === 'solid' ? [brush] : shape === 'half' ? [brush, background] : [brush, background, brush, background] };
    if (JSON.stringify(current) !== JSON.stringify(next)) { if (!gesture?.changed) save(); if (gesture) gesture.changed = true; working.geometry.cells[index] = next; }
    render();
  }
  canvas.onpointerdown = event => {
    if (event.button !== 0 || event.isPrimary === false) return;
    const index = cellAt(event); if (index < 0) return;
    gesture = { pointer: event.pointerId, before: copy(working), redo: copy(redo), changed: false, last: index, mode: event.altKey ? 'select' : event.shiftKey ? 'rotate' : 'paint' };
    canvas.setPointerCapture(event.pointerId); canvas.focus(); event.preventDefault();
    if (event.altKey) { selected = index; render(); } else paint(index, event.shiftKey);
  };
  canvas.onpointermove = event => {
    if (!gesture || event.pointerId !== gesture.pointer || gesture.mode !== 'paint') return;
    const index = cellAt(event); if (index >= 0 && index !== gesture.last) { gesture.last = index; paint(index); }
  };
  function finish(cancel) {
    if (!gesture) return;
    const previous = gesture; gesture = null;
    if (cancel && previous.changed) { working = previous.before; undo.pop(); redo = previous.redo; render(); }
    if (canvas.hasPointerCapture(previous.pointer)) canvas.releasePointerCapture(previous.pointer);
  }
  canvas.onpointerup = () => finish(false); canvas.onpointercancel = () => finish(true); canvas.onlostpointercapture = () => finish(false);
  canvas.onkeydown = event => {
    if (event.ctrlKey || event.metaKey) return;
    const grid = working.geometry;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault(); selected = Math.max(0, Math.min(grid.cells.length - 1, selected + ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -grid.columns, ArrowDown: grid.columns }[event.key]))); render();
    } else if (event.key === ' ' || event.key.toLowerCase() === 'r') { event.preventDefault(); paint(selected, event.key.toLowerCase() === 'r'); }
  };
  $('block-shape').onchange = event => { shape = event.target.value; };
  $('block-turn').onclick = () => { rotation = (rotation + 1) % 4; $('block-turn').textContent = `${rotation * 90}°`; };
  $('block-rotate-cell').onclick = () => paint(selected, true);
  $('block-colors').onclick = event => { const button = event.target.closest('[data-color-index]'); if (!button) return; if (event.shiftKey) background = Number(button.dataset.colorIndex); else brush = Number(button.dataset.colorIndex); render(); };
  $('block-color').onchange = event => { save(); working.warp[brush].color = event.target.value; working.weft = copy(working.warp); render(); };
  $('block-background').onchange = event => { background = Number(event.target.value); render(); };
  $('block-name').onchange = event => { save(); working.name = event.target.value.trim().slice(0, 80) || '格子单元'; render(); };
  for (const id of ['block-columns', 'block-rows']) $(id).onchange = () => {
    const columns = Number($('block-columns').value), rows = Number($('block-rows').value), old = working.geometry;
    if (![columns, rows].every(n => Number.isInteger(n) && n >= 2) || columns>72 || rows>160) { render(); notify('列数 2–72，行数 2–160'); return; }
    save();
    const resize=(a,fallback)=>a&&Array.from({length:columns*rows},(_,i)=>{
      const x=i%columns,y=Math.floor(i/columns);
      return x<old.columns&&y<old.rows?a[y*old.columns+x]:fallback;
    });
    working.geometry = { ...old, boxes:resize(old.boxes,null),fullCells:resize(old.fullCells,false),
      columnEdges:columns===old.columns?old.columnEdges:undefined,rowEdges:rows===old.rows?old.rowEdges:undefined, cell:Math.min(old.cell, 4*Math.floor(1024/Math.max(columns*(old.pitchX??1),rows))), columns, rows, cells: Array.from({ length: columns * rows }, (_, index) => {
      const x = index % columns, y = Math.floor(index / columns);
      return x < old.columns && y < old.rows ? copy(old.cells[y * old.columns + x]) : solid(background);
    }) }; selected = Math.min(selected, columns * rows - 1); render();
  };
  $('block-template').onchange = event => { save(); working = blockTemplate(event.target.value); shape=$('block-shape').value='solid'; selected = 0; brush = 1; background = 0; render(); };
  $('block-undo').onclick = () => restore('undo'); $('block-redo').onclick = () => restore('redo');
  $('block-apply').onclick = () => { applyProject(validateProject(working)); dialog.close(); };
  $('block-svg').onclick = () => download(new Blob([blockSvg(working)], { type: 'image/svg+xml' }), '格子单元.svg');
  $('block-json').onclick = () => download(new Blob([JSON.stringify(makeExchange(working), null, 2)], { type: 'application/json' }), '格子单元.json');
  $('block-import').onclick = () => $('block-file').click();
  $('block-file').onchange = async event => {
    const file = event.target.files[0]; if (!file) return;
    try {
      if (file.size > 1500000) throw new Error('单元文件过大');
      const value = JSON.parse(await file.text());
      const project = value?.kind === 'textile-grid-unit' ? readExchange(value) : validateProject(value);
      if (project.geometry?.type !== 'quilt') throw new Error('请选择可编辑的格子单元 JSON');
      save(); working = project; brush = Math.min(brush, project.warp.length - 1); background = Math.min(background, project.warp.length - 1); selected = 0; render();
    } catch (error) { notify(error instanceof SyntaxError ? 'JSON 文件无效' : error.message); }
    event.target.value = '';
  };
  dialog.addEventListener('cancel', () => finish(true));
  dialog.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.target.matches('input,select')) { event.preventDefault(); event.stopPropagation(); restore(event.shiftKey ? 'redo' : 'undo'); }
  });
  return () => {
    const project = getProject(); working = project.geometry?.type === 'quilt' ? copy(project) : blockTemplate('star');
    selected = 0; brush = Math.min(1, working.warp.length - 1); background = 0; undo = []; redo = []; gesture = null;
    shape=$('block-shape').value=working.geometry.gap===undefined?'half':'solid'; $('block-template').value = ''; render(); dialog.showModal();
  };
}
