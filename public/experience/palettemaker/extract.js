const hex = channels => '#' + channels.map(value => Math.round(value).toString(16).padStart(2, '0')).join('');

export function extractColors(pixels, limit) {
  // Keep a small histogram but average the original channel values in each bin.
  const bins = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;
    if (!alpha) continue;
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const key = (r >> 3) * 1024 + (g >> 3) * 32 + (b >> 3);
    const bin = bins.get(key) || {rgb: [0, 0, 0], weight: 0};
    bin.rgb[0] += r * alpha;
    bin.rgb[1] += g * alpha;
    bin.rgb[2] += b * alpha;
    bin.weight += alpha;
    bins.set(key, bin);
  }
  if (!bins.size) return [];
  const samples = [...bins.values()];
  for (const bin of samples) bin.rgb = bin.rgb.map(sum => sum / bin.weight);
  function group(items) {
    const lo = [255, 255, 255], hi = [0, 0, 0];
    let weight = 0;
    for (const item of items) {
      weight += item.weight;
      item.rgb.forEach((value, c) => {
        lo[c] = Math.min(lo[c], value);
        hi[c] = Math.max(hi[c], value);
      });
    }
    const ranges = hi.map((value, c) => value - lo[c]);
    const range = Math.max(...ranges);
    return {items, weight, axis: ranges.indexOf(range), score: weight * range ** 2};
  }
  const groups = [group(samples)];
  while (groups.length < limit) {
    const next = groups.reduce((best, item) => best.score >= item.score ? best : item);
    if (!next.score) break;
    next.items.sort((a, b) => a.rgb[next.axis] - b.rgb[next.axis]);
    let cut = 1, sum = next.items[0].weight;
    while (cut < next.items.length - 1 && sum < next.weight / 2) sum += next.items[cut++].weight;
    groups.splice(groups.indexOf(next), 1, group(next.items.slice(0, cut)), group(next.items.slice(cut)));
  }
  return [...new Set(groups.sort((a, b) => b.weight - a.weight).map(({items, weight}) =>
    hex([0, 1, 2].map(c => items.reduce((sum, item) => sum + item.rgb[c] * item.weight, 0) / weight))))];
}
