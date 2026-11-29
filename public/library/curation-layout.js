const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const smooth = value => value * value * (3 - 2 * value);

export function curationTimeline(scroll, header, height, distance) {
  const expansion = Math.max(header, height * .4);
  const reveal = height * .7;
  const expand = smooth(clamp(scroll / expansion, 0, 1));
  const exit = smooth(clamp((scroll - expansion) / reveal, 0, 1));
  const galleryStart = expansion + reveal;
  return {
    coverHeight: height - header * (1 - expand),
    coverScale: .965 + .035 * expand,
    exit: exit ? -105 * exit : 0,
    opacity: clamp((scroll - expansion) / (reveal * .15), 0, 1),
    x: clamp(scroll - galleryStart, 0, distance),
    galleryStart,
    sceneHeight: height + galleryStart + distance - header
  };
}

// Assign variable-width exhibits to the shortest row, preserving every item once.
export function curationRows(aspects, height, viewportWidth = 0) {
  let count = clamp(Math.floor((height - 24) / 170), 2, 5);
  // With a short exhibition, fewer rows keep the sequence horizontal.
  while (count > 2) {
    const estimate = Math.min(220, (height - 24) / count) - 30;
    const total = aspects.reduce((sum, aspect) => sum + clamp(estimate * (aspect || 1), 96, 220), 0);
    if (total / count >= viewportWidth * 1.15) break;
    count--;
  }
  const rowHeight = Math.min(220, (height - 24) / count);
  const widths = Array(count).fill(0);
  const rows = Array.from({length: count}, () => []);
  aspects.forEach((aspect, index) => {
    const row = widths.indexOf(Math.min(...widths));
    const width = clamp((rowHeight - 30) * (aspect || 1), 96, 220);
    rows[row].push({index, width});
    widths[row] += width;
  });
  return {rows, rowHeight, width: Math.max(0, ...widths)};
}
