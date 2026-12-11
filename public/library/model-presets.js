// 带参考照片的配方并入模型详情页当预设：每张卡片给出「使用该预设的样子」与配方色卡。
// 配方不再单独成页，旧直链 #/asset/<预设 id> 仍可解析，落到宿主模型页并选中该预设。
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const presetHref=(hostId,presetId)=>'#/asset/'+encodeURIComponent(hostId)+'?preset='+encodeURIComponent(presetId);

// 配方里的颜色写法不统一：#rrggbb 与不带 # 的 8 位 rrggbbaa 都要认。
const normalizeHex=value=>{
  const match=/^#?([\da-f]{6})(?:[\da-f]{2})?$/i.exec(String(value??'').trim());
  return match?'#'+match[1].toLowerCase():null;
};

// 色卡按配方实际呈现的顺序排：彩条按 u0 排序还原裙身上的先后，流苏按 colors 数组顺序。
export function presetSwatchColors(preset){
  const outfit=preset.lhasaOutfit?.colors;
  if(outfit)return Object.values(outfit).map(normalizeHex).filter(Boolean);
  const parameters=preset.entry?.parameters||{};
  const raw=[];
  if(parameters.base_color)raw.push(parameters.base_color);
  if(Array.isArray(parameters.sequence)){
    for(const stripe of [...parameters.sequence].sort((a,b)=>(a.u0??0)-(b.u0??0)))raw.push(stripe.color);
  }
  if(Array.isArray(parameters.colors))raw.push(...parameters.colors);
  return raw.map(normalizeHex).filter(Boolean);
}

function swatchStrip(colors){
  if(!colors.length)return '';
  return `<svg class="ap-preset-swatches" aria-hidden="true" viewBox="0 0 ${colors.length} 1" preserveAspectRatio="none">${colors.map((color,index)=>`<rect x="${index}" width="1" height="1" fill="${color}"/>`).join('')}</svg>`;
}

export function presetCards(item){
  const presets=item.presets;
  if(!presets?.length)return '';
  const hostId=item.presetHost||item.id;
  const cards=presets.map(preset=>{
    const active=preset.id===item.presetId;
    return `<a class="ap-card ap-preset-card${active?' is-active':''}" href="${presetHref(hostId,preset.id)}"${active?' aria-current="true"':''}><div class="ap-card-image"><img src="${escape(preset.cover)}" alt="${escape(preset.title)}" loading="lazy" decoding="async"></div><div class="ap-card-caption"><span>${escape(preset.title)}</span>${swatchStrip(presetSwatchColors(preset))}</div></a>`;
  }).join('');
  return `<section class="ap-detail-section ap-presets"><h2>预设</h2><div class="ap-card-grid ap-preset-grid">${cards}</div></section>`;
}
