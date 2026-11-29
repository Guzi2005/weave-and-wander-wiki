// Each preceding segment is [label, href]; the final plain label is current.
export function breadcrumb(el,...segments){
  const children=[];
  for(const segment of segments){
    if(children.length)children.push(el('span',{'aria-hidden':'true',text:'›'}));
    children.push(Array.isArray(segment)?el('a',{text:segment[0],href:segment[1]}):el('span',{'aria-current':'page',text:segment}));
  }
  return el('nav',{class:'rm-breadcrumb','aria-label':'当前位置'},children);
}

const escape=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
// The string-rendered library views use the same markup as DOM-rendered pages.
export function breadcrumbHTML(...segments){
  return breadcrumb((tag,{text,...attributes},children=[])=>{
    const attrs=Object.entries(attributes).map(([key,value])=>` ${key}="${escape(value)}"`).join('');
    return `<${tag}${attrs}>${text===undefined?children.join(''):escape(text)}</${tag}>`;
  },...segments);
}
