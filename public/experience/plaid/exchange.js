import { validateProject } from './weave.js';
import { validatePatchProject } from './patchwork.js';
import { axisLayout, blockPaths, cellPolygons } from './grid.js';

function checkedProject(project) {
  return project?.kind === 'bangdian-patchwork' ? validatePatchProject(project) : validateProject(project);
}
export function makeExchange(project) {
  const source = checkedProject(project);
  let warp, weft;
  if (source.kind === 'bangdian-patchwork') {
    const panels = source.panels.map(panel => ({ width: panel.width }));
    warp = source.axis === 'horizontal' ? panels : [{ width: 5 }];
    weft = source.axis === 'vertical' ? panels : [{ width: 5 }];
  } else if (source.geometry) {
    warp = Array.from({ length: source.geometry.columns || 2 }, () => ({ width: 1 }));
    weft = Array.from({ length: source.geometry.rows || 2 }, () => ({ width: 1 }));
  } else {
    warp = axisLayout(source.warp, source.mirror).map(segment => ({ width: segment.width }));
    weft = axisLayout(source.linked ? source.warp : source.weft, source.mirror).map(segment => ({ width: segment.width }));
  }
  return { kind: 'textile-grid-unit', version: 1, basis: 'warp-weft-grid', axes: { warp: warp.map(band => band.width), weft: weft.map(band => band.width) }, source };
}
export function readExchange(value) {
  if (!value || value.kind !== 'textile-grid-unit' || value.version !== 1 || value.basis !== 'warp-weft-grid') throw new Error('不是有效的格子单元交换文件');
  const source = checkedProject(value.source), expected = makeExchange(source).axes;
  if (!value.axes || !['warp', 'weft'].every(axis => Array.isArray(value.axes[axis]) && JSON.stringify(value.axes[axis]) === JSON.stringify(expected[axis]))) throw new Error('交换轴序与原始项目不一致，请同时更新 source');
  return source;
}
export function blockSvg(project) {
  const source = validateProject(project), grid = source.geometry;
  if (grid?.type !== 'quilt') throw new Error('矢量单元导出需要格子纹样');
  if(grid.gap!==undefined){
    const colors=source.warp.map(b=>b.color);
    const {paths,width,height}=blockPaths(grid,colors);
    const layers=paths.map((d,i)=>d?`<path fill="${colors[i]}" d="${d}"/>`:'').join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" width="${width*grid.cell}" height="${height*grid.cell}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${colors[0]}"/>${layers}</svg>`;
  }
  const width = grid.columns * grid.cell, height = grid.rows * grid.cell;
  const polygons = grid.cells.flatMap((cell, index) => cellPolygons(cell).map(part => {
    const x = index % grid.columns, y = Math.floor(index / grid.columns);
    const points = part.points.map(([u, v]) => `${(x + u) * grid.cell},${(y + v) * grid.cell}`).join(' ');
    return `<polygon fill="${source.warp[part.color].color}" points="${points}"/>`;
  })).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${polygons}</svg>`;
}
