// The motifs are local workshop illustrations, not previews fetched from third-party sites.
export const illustrations=[
  ['swatches','色彩分析','folk-swatches',/配色|色卡|取色|调色|色彩分析/],
  ['pattern','纹样编辑器','folk-pattern',/纹样|纹饰|图案|纹章/],
  ['plaid','色织编辑器','folk-tartan-boy',/格纹|格子布|色织/],
  ['beads','珠串编辑器','folk-strand',/串珠|珠串|珠饰|项链/],
  ['flat-cut','传统平裁编辑器','folk-flat-cut',/裁剪|平裁|纸样|制版|缝纫/],
  ['skirt','百褶裙编辑器','skirt-print',/百褶裙|褶裙/],
  ['palette','条带纹样编辑器','folk-stripes',/织带|条带|条纹|IrisLoom/i],
  ['cut','剪贴编辑器','cut-print',/剪贴|剪纸|拼贴/],
  ['woodblock','木模戳编辑器','folk-stamp',/木模戳|印章|版画/],
  ['shelf','抽屉','folk-drawer',/资料归档|整理素材|收纳|抽屉/]
];
export const artURL=art=>'/experience/icons/'+art[2]+'.webp';

export function webURL(value){
  if(typeof value!=='string'||!value.trim()||value.length>4000||/[\u0000-\u001f\\]/.test(value)) return '';
  const raw=value.trim();
  if(/^\/?#\/[a-z][^ \t]*$/i.test(raw)) return raw.startsWith('/')?raw:'/'+raw;
  try{
    const url=new URL(/^www\./i.test(raw)?'https://'+raw:raw);
    return /^https?:$/.test(url.protocol)&&!url.username&&!url.password?url.href:'';
  }catch{return '';}
}
export function linkName(href){
  return href.startsWith('/#/')?'站内页面':new URL(href).hostname.replace(/^www\./,'');
}

export function referenceParts(text){
  const parts=[];
  const pattern=/\[([^\]\n]{1,160})\]\(((?:https?:\/\/|\/?#\/|www\.)(?:[^\s<>"()]|\([^\s<>"()]*\))+)\)|(?:https?:\/\/|\bwww\.|\/?#\/)[^\s<>"，。！？、；：（）《》【】「」]+/ig;
  let offset=0;
  for(const match of text.matchAll(pattern)){
    let value=match[2]||match[0];
    if(!match[2]){
      value=value.replace(/[.,;:!?'\]]+$/,'');
      const extra=value.split(')').length-value.split('(').length;
      if(extra>0) value=value.replace(/\)+$/,tail=>tail.slice(extra));
    }
    const href=webURL(value);
    if(!href) continue;
    if(match.index>offset) parts.push({text:text.slice(offset,match.index)});
    const name=linkName(href);
    parts.push({href,text:match[1]||(value.length>38?name+' …':value),raw:value});
    offset=match.index+(match[2]?match[0].length:value.length);
  }
  if(offset<text.length) parts.push({text:text.slice(offset)});
  return parts;
}

export function mediaFields(input){
  const result={};
  if(input.url){
    result.url=webURL(input.url);
    if(!result.url) throw Error('请用完整的 HTTP、HTTPS 或站内链接');
    if(typeof input.label==='string'&&input.label.trim()) result.label=input.label.trim().slice(0,100);
  }
  if(input.photo){
    if(typeof input.photo!=='string'||!/^[a-f0-9-]{36}$/i.test(input.photo)) throw Error('图片编号无效');
    result.photo=input.photo;
  }else if(input.art==='none'||illustrations.some(([id])=>id===input.art)) result.art=input.art;
  return result;
}

export function illustration(note){
  if(note.photo||note.art==='none') return;
  if(note.art) return illustrations.find(([id])=>id===note.art);
  const content=note.text+'\n'+note.tag+'\n'+(note.label||'')+'\n'+(note.url||'');
  return illustrations.find(([id,,,keywords])=>content.includes('#/experience/'+id)||keywords.test(content));
}
