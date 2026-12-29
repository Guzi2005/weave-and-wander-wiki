export function tracePair(p,sheet){
  const [x,y,w,h]=p.rect;
  const size=Math.max(w,h);
  const box=[x+(w-size)/2,y+(h-size)/2,size,size];
  return `<span class="trace-pair"><img src="${p.cover}" alt="${p.title}" loading="lazy">
    <svg viewBox="${box.join(' ')}" aria-hidden="true"><svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden"><image x="${-x}" y="${-y}" href="${sheet.path}" width="${sheet.width}" height="${sheet.height}"/></svg></svg></span>`;
}
