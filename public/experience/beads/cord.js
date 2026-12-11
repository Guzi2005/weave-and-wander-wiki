export const cordMaterials={
  elastic:{name:'弹力线',color:'#9a8465',glint:'#fff7e4',opacity:.68},
  crystal:{name:'水晶线',color:'#94a9b5',glint:'#ffffff',opacity:.38},
  silk:{name:'丝线',color:'#a32d32',glint:'#ffab80',opacity:1,twist:1.2},
  waxed:{name:'蜡绳',color:'#463528',glint:'#bb9066',opacity:1,twist:2.2},
  silver:{name:'银链',color:'#657078',glint:'#fafcff',opacity:1,twist:3.4}
};
export const defaultCord={material:'elastic',diameter:.4,opacity:cordMaterials.elastic.opacity};

export function parseCord(value){
  if(!value||typeof value.material!=='string'||!Object.hasOwn(cordMaterials,value.material)||
    !Number.isFinite(value.diameter)||value.diameter<.1||value.diameter>3||
    !Number.isFinite(value.opacity)||value.opacity<0||value.opacity>1)throw Error('穿绳参数无效。');
  return {material:value.material,diameter:value.diameter,opacity:value.opacity};
}

export function cordStrokes(cord=defaultCord,pixelsPerMm){
  const {color,glint,twist}=cordMaterials[cord.material];
  const width=cord.diameter*pixelsPerMm;
  return [{color,width},{color:glint,width:width*(twist?.52:.29),
    dash:twist?[width*twist*.62,width*twist*.38]:[]}];
}

export function cordDrawing(path,cord=defaultCord,pixelsPerMm){
  const strokes=cordStrokes(cord,pixelsPerMm);
  return `<g data-cord-style="" opacity="${cord.opacity}" fill="none" stroke-linejoin="round">${strokes.map(({color,width,dash})=>
    `<path d="${path}" data-cord="" stroke="${color}" stroke-width="${width}"${dash?.length?` stroke-dasharray="${dash.join(' ')}"`:''}/>`
  ).join('')}</g>`;
}

export function updateCordPath(svg,path){
  for(const line of svg.querySelectorAll('[data-cord]'))line.setAttribute('d',path);
}
