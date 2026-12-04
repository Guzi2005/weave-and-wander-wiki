import {parseContentsLine} from './book-pagination.js';

const escape=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function printedLabel(value){
  return String(value).replace(/^原书\s*/,'').split(/\s*[-–—至]\s*/u).map(part=>{
    const m=/^(?:p\.?\s*)?(\d+|[ivxlcdm]+)$/i.exec(part.trim());
    return m?(/^\d+$/.test(m[1])?Number(m[1]):m[1]):part;
  }).join('–');
}

export function contentsLocator(row,segments=[]){
  const value=row.locator||row.pages||row.page;
  if(!value)return '';
  if(Array.isArray(value))return [...new Set(value.map(printedLabel))].join('–');
  const pdf=/^PDF\s+(\d+)$/i.exec(value);
  if(!pdf)return printedLabel(value);
  const n=Number(pdf[1]);
  const section=segments.filter(s=>n>=s.pdfStart && (s.pdfEnd==null || n<=s.pdfEnd)).at(-1);
  return section?String(section.printStart+n-section.pdfStart):'';
}

export function contentsList(rows,segments,formatTitle=escape){
  const tree=[],parents=[];
  const zeroBased=rows.some(row=>row?.level===0);
  for(const input of rows){
    const row=typeof input==='string'?parseContentsLine(input):input;
    const depth=Math.min(parents.length,Math.max(0,(Number(row.level)||0)-(zeroBased?0:1)));
    const node={row,children:[]};
    (depth?parents[depth-1].children:tree).push(node);
    parents.length=depth;parents.push(node);
  }
  function list(nodes){
    return '<ol class="ap-toc-list">'+nodes.map(({row,children})=>{
      const page=contentsLocator(row,segments);
      return '<li><div class="ap-toc-line"><span>'+formatTitle(row.title)+'</span>'+
        (page?'<span class="ap-contents-leader" aria-hidden="true"></span><span class="ap-folio">'+escape(page)+'</span>':'')+
        '</div>'+(children.length?list(children):'')+'</li>';
    }).join('')+'</ol>';
  }
  return tree.length?list(tree):'';
}
