// A two-colour pixel mask shared by the preview and the exported chart.
const cross=[
  '##...##',
  '###.###',
  '.#####.',
  '..###..',
  '.#####.',
  '###.###',
  '##...##'
];
export const pixelSize=cross.length+1;
const runs=cross.flatMap((row,y)=>Array.from(row.matchAll(/#+/g),m=>[m.index,y,m[0].length]));

export function paintCross(ctx,ink){
  ctx.fillStyle=ink;
  for(const [x,y,w] of runs)ctx.fillRect(x,y,w,1);
}

export function stitchDefs(key,ink,pitch,width=1){
  const path=runs.map(([x,y,w])=>`M${x} ${y}h${w}v1h-${w}Z`).join('');
  return `<pattern id="${key}x" patternUnits="userSpaceOnUse" width="${width}" height="${pitch}" viewBox="${-(width-1)*pixelSize/2} 0 ${width*pixelSize} ${pixelSize}" preserveAspectRatio="none"><path fill="${ink}" d="${path}"/></pattern>`;
}
