import { buildChart, chartRows } from './chart.js';
import { WEAVE_PERIOD, liftAt, shaftAt, pedalAt } from './weave.js';

const escapeXml = value => String(value).replace(/[<>&"']/g, char => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[char]));

/** Legend row: symbol, colour, count, and the skein estimate when the craft uses floss. */
export function legendLine(entry, craft) {
  return `${entry.symbol} · ${entry.name} · ${entry.count} ${craft.unit}`
    + (entry.skeins ? ` · 约 ${entry.skeins} 支（估算）` : '');
}

/** Open Cross Stitch XML: palette index 0 is the cloth, so yarn indices start at 1. */
export function chartOxs(chart, name) {
  if (chart.columns * chart.rows > 40000) throw new Error('OXS 导出上限为 40000 格，请提高取样间隔');
  const item = (index, number, label, color, symbol) =>
    `  <palette_item index="${index}" number="${escapeXml(number)}" name="${escapeXml(label)}" color="${color}" printcolor="${color}"`
    + ` blendcolor="nil" comments="" strands="2" symbol="${symbol}" dashpattern="" misc1="" bsstrands="2" bscolor="${color}"/>`;
  const palette = [
    item(0, 'cloth', 'cloth', 'FFFFFF', '100'),
    ...chart.legend.map(entry => {
      const hex = entry.color.slice(1).toUpperCase();
      return item(entry.index + 1, hex, `${entry.name} ${entry.symbol}`, hex, entry.index + 1);
    }),
  ].join('\n');
  const stitches = [];
  for (let row = 0; row < chart.rows; row++) for (let column = 0; column < chart.columns; column++) {
    stitches.push(`  <stitch x="${column + 1}" y="${row + 1}" palindex="${chart.cells[row * chart.columns + column] + 1}"/>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<chart>
 <format comments01="Open Cross Stitch 1.0" comments02="由格物布料工坊生成" comments03="每格一个全针"/>
 <properties oxsversion="1.0" software="Gewu Fabric Studio" software_version="1.0" chartwidth="${chart.columns}" chartheight="${chart.rows}" charttitle="${escapeXml(name)}" author="" copyright="" instructions="${escapeXml(chart.craft.note)}" stitchesperinch="14" stitchesperinch_y="14" palettecount="${chart.legend.length}"/>
 <palette>
${palette}
 </palette>
 <fullstitches>
${stitches.join('\n')}
 </fullstitches>
 <partstitches/>
 <backstitches/>
</chart>
`;
}

export const wifSupported = project => !(project?.kind === 'bangdian-patchwork' || project?.geometry);

/** WIF 1.1: export the same shaft and pedal orders used for the drawdown. */
export function chartWif(project, name) {
  if (!wifSupported(project)) throw new Error('WIF 导出需要经纬格纹；几何与拼布请用图解 SVG、OXS 或图片。');
  if(project.origin==='folio:hickman-22' && project.weave==='plain')name+=' (plain weave simulation only)';
  const chart = buildChart(project, 'weaving');
  const d=project.draft;
  const shafts=d?.shafts??(chart.weave==='dundee'?2:WEAVE_PERIOD[chart.weave]);
  const pedals=d?.tieup.length??shafts;
  const pedalList=mask=>Array.from({length:pedals},(_,i)=>i+1).filter(i=>mask&(1<<(i-1))).join(',')||'0';
  const density=n=>d?['Units='+(d.unit==='cm'?'centimeters':'inches'),'Spacing='+(1/n).toFixed(7)]:['Units=Decipoints','Thickness=10'];
  const colors = [];
  for (const color of [...chart.warp, ...chart.weft]) if (!colors.includes(color)) colors.push(color);
  const colorIndex = color => colors.indexOf(color) + 1;
  const section = (title, lines) => `[${title}]\n${lines.join('\n')}\n\n`;
  const threading = chart.warp.map((_, index) => `${index + 1}=${(d?d.threading[index%d.threading.length]:shaftAt(chart.weave,index)) + 1}`);
  const treadling = chart.weft.map((_, index) => `${index + 1}=${d?pedalList(d.treadling[index%d.treadling.length]):pedalAt(chart.weave,index) + 1}`);
  // Use the same tie-up and draft sequences as the preview.
  const tieup = Array.from({ length: pedals }, (_, treadle) => {
    const lifted = Array.from({ length: shafts }, (_, shaft) => shaft)
      .filter(shaft => d?d.tieup[treadle]&(1<<shaft):liftAt(chart.weave, shaft, treadle))
      .map(shaft => shaft + 1);
    return `${treadle + 1}=${lifted.join(',')||'0'}`;
  });
  return [
    section('WIF', ['Version=1.1', 'Date=April 20, 1997', 'Developers=wif@mhsoft.com', 'Source Program=Gewu Fabric Studio', 'Source Version=1.0']),
    section('CONTENTS', ['COLOR PALETTE=yes', 'TEXT=yes', 'WEAVING=yes', 'WARP=yes', 'WEFT=yes', 'COLOR TABLE=yes', 'THREADING=yes', 'TIEUP=yes', 'TREADLING=yes', 'WARP COLORS=yes', 'WEFT COLORS=yes']),
    section('TEXT', [`Title=${name}`, 'Author=', 'Address=', 'EMail=', 'Telephone=', 'FAX=']),
    section('WEAVING', ['Rising Shed=yes', `Treadles=${pedals}`, `Shafts=${shafts}`]),
    section('WARP', [`Threads=${chart.warp.length}`, ...density(d?.ends), `Color=${colorIndex(chart.warp[0])}`]),
    section('WEFT', [`Threads=${chart.weft.length}`, ...density(d?.picks), `Color=${colorIndex(chart.weft[0])}`]),
    section('COLOR PALETTE', [`Entries=${colors.length}`, 'Range=0,255']),
    section('COLOR TABLE', colors.map((color, index) => `${index + 1}=${[1, 3, 5].map(at => parseInt(color.slice(at, at + 2), 16)).join(',')}`)),
    section('THREADING', threading),
    section('TIEUP', tieup),
    section('TREADLING', treadling),
    section('WARP COLORS', chart.warp.map((color, index) => `${index + 1}=${colorIndex(color)}`)),
    section('WEFT COLORS', chart.weft.map((color, index) => `${index + 1}=${colorIndex(color)}`)),
  ].join('');
}

/** Vector chart: cell fills plus the emphasis grid, ready for the cut-paper editor's pen tools. */
export function chartSvg(chart, name, { cell = 10, symbols = true } = {}) {
  const w = chart.columns * cell, h = Math.round(chart.rows * cell / chart.craft.aspect);
  const rowHeight = h / chart.rows;
  const rects = [];
  for (let row = 0; row < chart.rows; row++) {
    let column = 0;
    while (column < chart.columns) {
      const value = chart.cells[row * chart.columns + column];
      let span = 1;
      while (column + span < chart.columns && chart.cells[row * chart.columns + column + span] === value) span++;
      rects.push(`<rect x="${column * cell}" y="${(row * rowHeight).toFixed(2)}" width="${span * cell}" height="${rowHeight.toFixed(2)}" fill="${chart.legend[value]?.color ?? '#ffffff'}"/>`);
      column += span;
    }
  }
  const lines = [];
  const weight = index => index % chart.craft.emphasis === 0 ? 1 : index % chart.craft.subEmphasis === 0 ? 0.7 : 0.35;
  const shade = index => index % chart.craft.emphasis === 0 ? '#2b2b2b' : index % chart.craft.subEmphasis === 0 ? '#5f5f5f' : '#9a9a9a';
  for (let column = 0; column <= chart.columns; column++) {
    const edge = column === chart.columns;
    lines.push(`<line x1="${column * cell}" y1="0" x2="${column * cell}" y2="${h}" stroke="${edge ? '#2b2b2b' : shade(column)}" stroke-width="${edge ? 1 : weight(column)}"/>`);
  }
  for (let row = 0; row <= chart.rows; row++) {
    const edge = row === chart.rows, y = (row * rowHeight).toFixed(2);
    lines.push(`<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${edge ? '#2b2b2b' : shade(row)}" stroke-width="${edge ? 1 : weight(row)}"/>`);
  }
  const marks = symbols ? chart.legend.map(entry =>
    `<text x="4" y="${h + 16 + entry.index * 14}" font-size="11" fill="#2b2b2b">${escapeXml(legendLine(entry, chart.craft))}</text>`
  ).join('') : '';
  const legendHeight = symbols ? chart.legend.length * 14 + 24 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h + legendHeight}" viewBox="0 0 ${w} ${h + legendHeight}">`
    + `<title>${escapeXml(name)} · ${escapeXml(chart.craft.name)}</title>`
    + `<rect width="${w}" height="${h + legendHeight}" fill="#ffffff"/>`
    + rects.join('') + lines.join('') + marks + '</svg>';
}

/** Plain-text worked instructions, in the craft's own reading order. */
export function chartInstructions(chart, name) {
  const rows = chartRows(chart);
  const label = index => chart.legend[index]?.name ?? '未知';
  const header = [
    `${name} · ${chart.craft.name}（${chart.craft.english}）`,
    `${chart.columns} × ${chart.rows} ${chart.craft.unit} · 共 ${chart.total} ${chart.craft.unit}`,
    `${chart.craft.gauge} · ${chart.craft.note}`,
    chart.step > 1 ? `取样间隔：每 ${chart.step} 根取 1。` : null,
    '',
    '用量统计',
    ...chart.legend.map(entry => `  ${legendLine(entry, chart.craft)} · 占 ${(entry.count / chart.total * 100).toFixed(1)}%`),
    chart.craft.perSkein ? `  支数按 14 ct / 2 股、每支约 ${chart.craft.perSkein} 针估算，仅作参考。` : null,
    '',
    '逐行说明',
  ].filter(line => line !== null);
  const body = rows.map(row => {
    const direction = chart.craft.origin === 'bottom-right' ? (row.rightToLeft ? '右→左' : '左→右') : '左→右';
    const side = chart.craft.serpentine ? `${row.face === 'right' ? '正面' : '反面'}，` : '';
    return `第 ${row.number} 行（${side}${direction}）：${row.runs.map(run => `${run.count} ${label(run.index)}`).join('，')}`;
  });
  return [...header, ...body].join('\n');
}
