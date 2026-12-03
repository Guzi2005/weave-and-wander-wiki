// IrisLoomPanel's digitized mode follows the image in order, averaging the
// central 50% of each scanline and merging consecutive lines by RGB distance.
const distance = (a, b) => Math.hypot(...a.map((channel, i) => channel - b[i]));

function combine(left, right) {
  const count = left.count + right.count;
  const rgb = left.rgb.map((value, i) =>
    Math.round((value * left.count + right.rgb[i] * right.count) / count));
  return {rgb, count};
}

export function defaultSampleArea(vertical) {
  return vertical ? {x:0,y:0.25,w:1,h:0.5} : {x:0.25,y:0,w:0.5,h:1};
}

export function extractBands({data, width, height}, vertical = false, generalize = 40, area = defaultSampleArea(vertical)) {
  const length = vertical ? width : height;
  const breadth = vertical ? height : width;
  const crossStart = vertical ? area.y : area.x;
  const start = Math.min(breadth - 1, Math.floor(breadth * crossStart));
  const end = Math.min(breadth, Math.max(start + 1, Math.floor(breadth * (crossStart + (vertical ? area.h : area.w)))));
  const lineStart = vertical ? area.x : area.y;
  const first = Math.min(length - 1, Math.floor(length * lineStart));
  const limit = Math.min(length, Math.max(first + 1, Math.ceil(length * (lineStart + (vertical ? area.w : area.h)))));
  const threshold = 0.2 + (generalize / 100) * 199.8;
  const bands = [];
  for (let line = first; line < limit; line++) {
    const sum = [0, 0, 0];
    let opacity = 0;
    for (let cross = start; cross < end; cross++) {
      const offset = 4 * (vertical ? cross * width + line : line * width + cross);
      const alpha = data[offset + 3] / 255;
      opacity += alpha;
      for (let i = 0; i < 3; i++) sum[i] += data[offset + i] * alpha;
    }
    if (!opacity) continue;
    const band = {rgb:sum.map(value => Math.round(value / opacity)), count:1};
    const last = bands.at(-1);
    if (last && distance(last.rgb, band.rgb) < threshold) bands[bands.length - 1] = combine(last, band);
    else bands.push(band);
  }
  if (!bands.length) throw Error('取样区域没有可见颜色。');
  // Fold only adjacent segments so repeated colors keep their position.
  while (bands.length > 64) {
    let index = 0, cost = Infinity;
    for (let i = 0; i < bands.length - 1; i++) {
      const left = bands[i], right = bands[i + 1];
      const error = distance(left.rgb, right.rgb) ** 2 * left.count * right.count / (left.count + right.count);
      if (error < cost) { cost = error; index = i; }
    }
    bands.splice(index, 2, combine(bands[index], bands[index + 1]));
  }
  return bands.map(({rgb, count}) => ({
    color:'#' + rgb.map(value => value.toString(16).padStart(2, '0')).join(''),
    weight:count
  }));
}
