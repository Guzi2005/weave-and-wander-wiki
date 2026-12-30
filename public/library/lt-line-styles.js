import {labels} from './lt-op-sources.js';

// The numbers here refer to motifs in table 10, never to the column indices in tables 11–14.
export const lineStyles=[
  ['plain','单线','paprastų linijų','用单道线勾出母题。',[1,2,3,5,7,8,9,10,13,20,22,24,26,27,29]],
  ['multiple','复线','keliagubų linijų','沿同一走向重复轮廓，形成多道线。',[1,2,3,5,7,8,9,10,13,20,22,24,27,29]],
  ['compressed','压缩线','suspaustų linijų','多道轮廓紧密排列。原表将复线和压缩线合列，正文分别列举。',[1,2,3,5,7,8,9,10,13,20,22,24,27,29]],
  ['rake','耙齿线','grėbliukinių linijų','从主线伸出成排短枝。',[3,7,20,29]],
  ['window','方格线','languotų linijų','线带内部留出连续的小格。',[1,22]],
  ['tooth','锯齿线','dantytų linijų','轮廓边缘连续起伏成齿。',[1,2,5,10,22,27]],
  ['dot','点饰线','taškuotų linijų','用分离的点状单元装饰线带。',[2,8,22,29]],
  ['hook','钩线','kabliukinių linijų','线端折回成钩。作者在另一篇论文中用这个词描述小马纹。',[7]]
];
const paper=(page,text)=>`<a href="#/asset/WW-BIB-LT-TUMENAS-2003?pdfPage=${page-20}">${text}</a>`;
const extra='<a href="https://tautosmenta.lt/wp-content/uploads/2013/12/Tumenas_Vytautas/Tumenas_LK_2004_6.pdf#page=9" target="_blank" rel="noopener noreferrer">Tumėnas 2004，页 27，图 16 i</a>';
const names={1:'菱形',2:'小十字',3:'小蔷薇',5:'小蛙',7:'小马',8:'两端出枝菱形',9:'小云杉',10:'斜线',13:'屋顶形',20:'小耙',22:'横向折线',24:'星形小十字',26:'猫爪',27:'回纹',29:'山羊蹄'};
function motif(i){
  const n=String(i).padStart(2,'0'),key='lt-10-'+n;
  const name=n+' '+names[i];
  return labels[key]?`<a href="#/asset/WW-PAT-PROOF-LT-10-${n}">${name}</a>`:name;
}
export function styleIndex(){
  const source=paper(30,'Tumėnas 2003，页 30');
  return `<link rel="stylesheet" href="/library/lt-op-proof.css">
  <section class="lt-styles" data-ai-section="WW-PAT-LT-10:line-styles"><h2>线条风格</h2>
  <p>表 10 按母题分类。下列词条按作者列举的表现方式查找相关母题，编号沿用表 10。同一母题可有多种画法。<sup>${paper(29,'表 10')} · ${paper(30,'表 11–14')}</sup></p>
  <p>作者提到八种表现方式。表中列六行，正文把复线和压缩线分开，共可核实七个名称。钩线据 2004 年论文补列，尚不能确认它就是 2003 年所指的第八种。<sup>${source} · ${extra}</sup></p>
  <div class="lt-terms">${lineStyles.map(([id,zh,lt,note,ids])=>`<details data-ai-section="WW-PAT-LT-10:style-${id}"><summary>${zh} <span lang="lt">🇱🇹 ${lt}</span></summary>
    <p>${note} <sup>${id==='hook'?extra:source}</sup></p><p>${ids.map(motif).join('　')}</p></details>`).join('')}</div>
  <details data-ai-section="WW-PAT-LT-10:reading"><summary>织工怎样区分纹样 · 选译</summary>
  <p>「乡村织工把那些在风格上已经远离基本理想型的符号看成不同的类型，因为她们给它们起了不同的名字。」<sup>${paper(29,'页 29，左栏')}</sup></p>
  <p>「猫爪纹只有单线式。」作者还举出小云杉作为反例。它虽然古老，表现方式却不多，因此不能只凭风格数量判断母题的年代。<sup>${source}</sup></p>
  <p>「民族纹样的形成并不单由织造技术及由此形成的传统构图规则决定。」作者认为，纹样的传播、借用以及不同地方织工的创造活动也可能产生重要影响。<sup>${paper(30,'页 30 末')}–${paper(31,'31 页左栏')}</sup></p>
  <small>引号内为原文节译，其余为整理。词条释义据图表归纳。表 11–14 的列号与表 10 的编号不同。</small></details></section>`;
}
