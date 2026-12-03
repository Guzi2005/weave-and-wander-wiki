import {parseContentsLine} from './book-pagination.js';

const escape=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function printedLabel(value){
  return String(value).replace(/^原书\s*/,'').split(/\s*[-–—至]\s*/u).map(part=>{
    const m=/^(?:p\.?\s*)?(\d+|[ivxlcdm]+)$/i.exec(part.trim());
    return m?'p'+(/^\d+$/.test(m[1])?Number(m[1]):m[1]):part;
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
  return section?'p'+(section.printStart+n-section.pdfStart):'PDF '+n;
}

export function contentsList(rows,segments){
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
      return '<li><div class="ap-toc-line"><span>'+escape(row.title)+'</span>'+
        (page?'<span class="ap-contents-leader" aria-hidden="true"></span><span class="ap-folio">'+escape(page)+'</span>':'')+
        '</div>'+(children.length?list(children):'')+'</li>';
    }).join('')+'</ol>';
  }
  return tree.length?list(tree):'';
}

export function paginationDetails(entry){
  const segments=entry?.pagination?.segments||[];
  if(!entry?.tocSource && !segments.length)return '';
  const rows=segments.map(({pdfStart,pdfEnd,printStart})=>{
    const delta=printStart-pdfStart;
    return '<li>PDF '+pdfStart+(pdfEnd && pdfEnd!==pdfStart?'–'+pdfEnd:'')+'，起始印刷页 p'+printStart+'，差值 '+(delta>0?'+':'')+delta+'</li>';
  }).join('');
  return '<details class="ap-pagination"><summary>目录来源与页码对照</summary>'+
    (entry.tocSource?'<p>'+escape(entry.tocSource)+'</p>':'')+
    (rows?'<p>印刷页码 = PDF 页序 + 差值</p><ul>'+rows+'</ul>':'')+'</details>';
}
