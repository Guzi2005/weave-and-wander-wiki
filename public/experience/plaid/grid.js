import {weavePaths,cellBounds} from '../ribbon/weave.js';
export const modulo = (value, period) => ((value % period) + period) % period;
export const fraction = value => value - Math.floor(value);
export function axisIndices(length, mirror = false) {
  const indices = Array.from({ length }, (_, index) => index);
  return mirror && length > 1 ? [...indices, ...indices.slice(1, -1).reverse()] : indices;
}
export function axisLayout(bands, mirror = false) {
  const indices = axisIndices(bands.length, mirror);
  const weights = bands.map((_, index) => indices.filter(i => i === index).length);
  let start = 0;
  return indices.map((index, position) => {
    const segment = { index, start, width: bands[index].width };
    start += segment.width;
    const right = indices[position + 1];
    if (right !== undefined && right !== index) {
      const divisor = weights[index] === weights[right] ? weights[index] : 1;
      const leftStep = weights[right] / divisor, rightStep = weights[index] / divisor;
      const coefficient = indices.slice(0, position + 1).reduce((sum, i) => sum + (i === index ? leftStep : i === right ? -rightStep : 0), 0);
      if (coefficient) segment.edge = { left: index, right, leftStep, rightStep, coefficient, thread: start };
    }
    return segment;
  });
}
export function axisRegions(bands, pixels, unitPixels) {
  const total = bands.reduce((sum, band) => sum + band.width, 0);
  let units = 0, start = 0;
  return bands.map((band, index) => {
    units += band.width;
    const end = index === bands.length - 1 ? pixels : Math.round(units * (unitPixels ?? pixels / total));
    const region = { index, start, size: end - start };
    start = end;
    return region;
  });
}
export function gridPoint(x, y, width = 1, height = width) {
  return { column: Math.floor(x / width), row: Math.floor(y / height), u: fraction(x / width), v: fraction(y / height) };
}
export function localPoint(x, y, bounds) {
  return { u: (x - bounds.x) / bounds.w, v: (y - bounds.y) / bounds.h };
}
export function cellPolygons(cell) {
  const square = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const parts = cell.shape === 'half' ? [square.slice(0, 3), [square[0], square[2], square[3]]] : cell.shape === 'quarter' ? square.map((point, i) => [point, square[(i + 1) % 4], [.5, .5]]) : [square];
  return parts.map((points, index) => ({ color: cell.colors[index], points: points.map(([x, y]) => {
    for (let turn = 0; turn < cell.rotation; turn++) [x, y] = [1 - y, x];
    return [x, y];
  }) }));
}
export function rowPosition(grid,y){
  return axisPosition(grid.rowEdges,y);
}
export function axisPosition(a,y){
  if(!a)return y;
  const v=modulo(y,a.length-1);
  let lo=0,hi=a.length-1;
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(v<a[mid])hi=mid;else lo=mid;
  }
  return lo+(v-a[lo])/(a[hi]-a[lo]);
}
export function blockRole(geometry, x, y) {
  const point = gridPoint(x, geometry.rowEdges?rowPosition(geometry,y/geometry.cell)*geometry.cell:y, geometry.cell*(geometry.pitchX??1),geometry.cell);
  if(geometry.columnEdges||geometry.boxes||geometry.fullCells){
    const px=axisPosition(geometry.columnEdges,x/(geometry.cell*(geometry.pitchX??1)));
    point.column=Math.floor(px);
    const i=modulo(point.row,geometry.rows)*geometry.columns+modulo(point.column,geometry.columns);
    const [l,t,r,b]=cellBounds(geometry,i);
    point.u=(fraction(px)-l)/(r-l);
    point.v=(point.v-t)/(b-t);
    if(point.u<0||point.u>1||point.v<0||point.v>1)return 0;
  }else point.u=(point.u-.5)*(1+(geometry.gap??0))+.5;
  const cell = geometry.cells[modulo(point.row, geometry.rows) * geometry.columns + modulo(point.column, geometry.columns)];
  let { u, v } = point;
  if(u<0||u>1){
    // The two half-gap tips meet only between matching diagonal cells.
    const dx=u<0?-1:1,dy=v<.5?-1:1;
    const distance=2*Math.max(-u,u-1)+Math.min(v,1-v);
    if(cell.shape!=='solid'||!cell.colors[0]||distance>geometry.gap)return 0;
    const at=(x,y)=>{
      const row=modulo(point.row+y,geometry.rows),col=modulo(point.column+x,geometry.columns);
      const other=geometry.cells[row*geometry.columns+col];
      return other.shape==='solid'?other.colors[0]:0;
    };
    return !at(dx,0)&&!at(0,dy)&&at(dx,dy)===cell.colors[0]?cell.colors[0]:0;
  }
  for (let turn = 0; turn < cell.rotation; turn++) [u, v] = [v, 1 - u];
  const part = cell.shape === 'half' ? (v <= u ? 0 : 1) : cell.shape === 'quarter' ? (v <= u && v <= 1 - u ? 0 : u >= v && u >= 1 - v ? 1 : v >= u && v >= 1 - u ? 2 : 3) : 0;
  return cell.colors[part];
}
export function validateBlock(value, colorCount) {
  if (!value || value.type !== 'quilt' || !Number.isInteger(value.cell) || value.cell < 8 || value.cell > 128 || !Number.isInteger(value.columns) || value.columns < 2 || value.columns > 72 || !Number.isInteger(value.rows) || value.rows < 2 || value.rows > 160 || !Array.isArray(value.cells) || value.cells.length !== value.columns * value.rows) throw new Error('格子单元应为 2–72 列、2–160 行，格子尺寸 8–128');
  const cells = Array.from(value.cells, cell => {
    const count = { solid: 1, half: 2, quarter: 4 }[cell?.shape];
    if (!count || !Number.isInteger(cell.rotation) || cell.rotation < 0 || cell.rotation > 3 || !Array.isArray(cell.colors) || cell.colors.length !== count || !Array.from(cell.colors).every(color => Number.isInteger(color) && color >= 0 && color < colorCount)) throw new Error('格子形状、旋转或用色无效');
    return { shape: cell.shape, rotation: cell.rotation, colors: [...cell.colors] };
  });
  const result={type:'quilt',cell:value.cell,columns:value.columns,rows:value.rows,cells};
  if(value.rowEdges!==undefined){
    const a=value.rowEdges;
    if(!Array.isArray(a)||a.length!==value.rows+1||a[0]!==0||a.at(-1)!==value.rows||
      Array.from(a).some((v,i)=>!Number.isFinite(v)||(i&&v<=a[i-1])))throw Error('行高无效');
    result.rowEdges=a.slice();
  }
  if(value.columnEdges!==undefined){
    const a=value.columnEdges;
    if(!Array.isArray(a)||a.length!==value.columns+1||a[0]!==0||a.at(-1)!==value.columns||
      Array.from(a).some((v,i)=>!Number.isFinite(v)||(i&&v<=a[i-1])))throw Error('列宽无效');
    result.columnEdges=a.slice();
  }
  for(const key of ['boxes','fullCells']){
    const a=value[key];
    if(a===undefined)continue;
    if(!Array.isArray(a)||a.length!==cells.length)throw Error('格子边界数量无效');
    result[key]=Array.from(a,b=>{
      if(key==='fullCells'&&typeof b==='boolean'||key==='boxes'&&b===null)return b;
      if(key!=='boxes'||!Array.isArray(b)||b.length!==4||Array.from(b).some(v=>!Number.isFinite(v)||v<0||v>1)||b[0]>=b[2]||b[1]>=b[3])throw Error('格子边界无效');
      return b.slice();
    });
  }
  if(value.gap!==undefined||value.pitchX!==undefined){
    const {gap=0,pitchX=1}=value;
    if(!Number.isFinite(gap)||gap<0||gap>.5||!Number.isFinite(pitchX)||pitchX<.5||pitchX>2.1)throw Error('格子列缝或宽高比无效');
    Object.assign(result,{gap,pitchX});
  }
  if(value.cell*Math.max(value.columns*(result.pitchX??1),value.rows)>4096)throw Error('格子图纸边长不能超过 4096 像素');
  return result;
}

// Solid cells use the same repeat and diagonal joins as the ribbon editor.
// Split cells retain their own polygons inside the same column margins.
export function blockPaths(grid,palette){
  const {columns,rows,cells,gap=0,pitchX=1}=grid;
  const chart=Array.from({length:rows},(_,y)=>cells.slice(y*columns,(y+1)*columns).map(c=>c.shape==='solid'?c.colors[0]:0));
  const result=weavePaths({...grid,rows:chart,palette,gap,pitchX,join:'tip'});

  cells.forEach((cell,i)=>{
    if(cell.shape==='solid')return;
    const x=i%columns,y=Math.floor(i/columns);
    const [l,t,r,b]=cellBounds(grid,i);
    const x1=grid.columnEdges?.[x]??x,x2=grid.columnEdges?.[x+1]??x+1;
    const y1=grid.rowEdges?.[y]??y,y2=grid.rowEdges?.[y+1]??y+1;
    for(const part of cellPolygons(cell)){
      const pts=part.points.map(([u,v])=>[(x1+(x2-x1)*(l+u*(r-l)))*pitchX,y1+(y2-y1)*(t+v*(b-t))].join(' '));
      result.paths[part.color]+='M'+pts.join('L')+'Z';
    }
  });
  return result;
}
