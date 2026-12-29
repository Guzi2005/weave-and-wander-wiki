// Descriptive headings are presentation data. Keep source titles and identifiers
// available to search, citations, saved edits and bibliographic exports.
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const images='#/assets?type=images';
const hierarchyCollections=new Set(['by1953-plates','local-gazetteer','adu','hero-band','grm-costume','nmp-oceania','paper-sheets']);
const volumes=/^WW-BIB-(?:NIHON-DESIGN|SHIKISAI-TAIKAN|HAMONSHU|WADA-SOKAN|EDO-DRESS|REKIHAKU-CATALOG)-/;
const issues=/^WW-BIB-(?:LHJ|PR)-\d/;

export function displayTitle(title,record={}){
  const plain={title,path:[]};
  if(!title?.includes(' · '))return plain;
  const parts=title.split(' · ');
  const first=parts[0],last=parts.at(-1);
  if(first==='装饰结')return {title:last,path:[['绳结','#/asset/node-knots'],first]};
  if(['织锦','邦典'].includes(first))return {title:last,path:[['织锦与邦典','#/asset/node-textiles'],first]};
  if(first==='布里亚特雨具')return {title:last,path:['布里亚特蒙古族',first]};
  if(first==='红缨角帽')return {title:first,path:['帽子',last]};
  if(issues.test(record.id))return {title:first,path:['期刊',last]};
  if(volumes.test(record.id)){
    if(/^(?:[上中下]卷|第\s*\d+\s*[帖辑])$/.test(last))return {title:first,path:[first,last]};
    return {title:last,path:['图书与文献',first]};
  }
  const collection=record.collection_id;
  if(collection==='eyewear')return {title:parts.slice(0,-1).join(' '),path:[['眼镜','#/asset/node-eyewear'],last]};
  if(collection==='sarafan-fit')return {title:first,path:[['影像',images],last]};
  if(collection==='fourdculture'||collection==='simuna')return {title:first,path:[last]};
  if(!hierarchyCollections.has(collection))return plain;
  const path=parts.slice(0,-1);
  if(first==='邮票')path[0]=['邮票',images+'&topic=stamps'];
  if(collection==='paper-sheets')path.unshift(['纸偶',images+'&topic=paper-dolls']);
  if(collection==='by1953-plates')path.splice(0,1,['《白俄罗斯民间纹样》',record.source?.record_id?'#/asset/'+encodeURIComponent(record.source.record_id):''],'民间织造');
  if(collection==='adu')path[0]=[first,'#/asset/node-yi-adu-hat'];
  return {title:last,path};
}

// A known path is kept separate from the automatically grouped, editable tags.
// Inside a link the segments are spans so that no anchor contains another one.
export function titleTags(path,links=true){
  if(!path?.length)return '';
  const tags=path.map(segment=>{
    const [text,href,id]=Array.isArray(segment)?segment:[segment];
    const anchor=links&&href?.startsWith('#/');
    const name=anchor?'a':'span';
    return `<${name} class="ap-bookmark-tag${id?' ap-community-tag':''}" data-primary-tag${id?' data-tag-id="'+esc(id)+'"':''}${anchor?' href="'+esc(href)+'"':''}>${esc(text)}</${name}>`;
  }).join('');
  return path.length===1?tags:'<span class="ap-bookmark-chain" data-primary-tag data-title-path>'+tags+'</span>';
}

export function compactTags(path){
  return path?.length?'<span class="mp-card-tags title-tags">'+titleTags(path,false)+'</span>':'';
}

export function stampTitle(s){
  if(!s.group||!s.title.includes(' · '))return {title:s.title,path:[]};
  const [group,title]=s.title.split(' · ');
  return title==='带边纸'?{title:group,path:[title]}:{title,path:[group]};
}
