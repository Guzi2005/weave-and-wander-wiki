// 独立的族群索引，沿用已有专题地址，不占用民族编号。
export const culturalGroups=[
  {id:'gejia',name:'革家人',aliases:['革家','亻革家人','𱎼家人'],project:'14303'},
  {id:'mosuo',name:'摩梭人',aliases:[]},
  {id:'chuanqing',name:'穿青人',aliases:[]}
].map(g=>({...g,href:'#/culture/'+g.id,topic:g.id==='mosuo'?'culture-mosuo':g.id}));

export function groupArticle(id){
  if(id==='gejia')return `<section data-ai-section="culture-gejia:wax"><h2>黄平蜡染</h2>
    <p>贵州黄平的革家妇女制作的蜡染以蓝白两色为主。太阳常居图案中心，周围的纹样向外展开。国家级非遗档案写作“革家”，贵州地方资料也写作“亻革家人”。</p>
    <p><a href="#/research/techniques/china/14303">黄平蜡染技艺</a> · <a href="https://www.ihchina.cn/project_details/14303.html">中国非物质文化遗产网</a> · <a href="https://nyj.guizhou.gov.cn/nyxgc/201704/t20170427_27677794.html">贵州省能源局 · 麻塘亻革家寨</a></p></section>`;
  if(id==='chuanqing')return `<section data-ai-section="culture-chuanqing:distribution"><h2>地域分布</h2>
    <p>贵州的穿青人主要分布在黔西北的<a href="#/region/520500">毕节市</a>纳雍、织金等地。传统服饰、节庆习俗和民间信仰是当地穿青人文化的组成部分。</p>
    <p><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC12268925/">贵州穿青人研究 · 引言</a> · <a href="https://www.xuancheng.gov.cn/InKnowledgeBase/show/662.html">宣城市人民政府 · 称谓记录</a></p></section>`;
  return '';
}
