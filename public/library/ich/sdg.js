export const SDG_INDEX = '#/research/techniques/catalog/sdgs';
export const SDG_SOURCE = 'https://www.un.org/sustainabledevelopment/news/communications-material/';
const names = ['无贫穷','零饥饿','良好健康与福祉','优质教育','性别平等','清洁饮水和卫生设施','经济适用的清洁能源','体面工作和经济增长','产业、创新和基础设施','减少不平等','可持续城市和社区','负责任消费和生产','气候行动','水下生物','陆地生物','和平、正义与强大机构','促进目标实现的伙伴关系'];
export const SDGS = names.map((name,i)=>({number:i+1,name,icon:'/assets/sdg/C-WEB-Goal-'+String(i+1).padStart(2,'0')+'.png'}));
export const sdgHref = number => '#/research/techniques/sdg/'+number;

export function sdgNumber(concept) {
  if(concept?.type!=='sdg')return null;
  const number=Number(/^SDG\s+(\d+)\s*:/i.exec(concept.label||'')?.[1]);
  return Number.isInteger(number)&&number>=1&&number<=17?number:null;
}
export function sdgConcepts(concepts,number){
  return concepts.filter(concept=>sdgNumber(concept)===number);
}
export function sdgEntries(entries,concepts,number){
  const ids=new Set(sdgConcepts(concepts,number).map(c=>c.id));
  return entries.filter(entry=>entry.conceptIds.some(id=>ids.has(id)));
}
export function sdgTile(el,number,{role='',count}={}){
  const goal=SDGS[number-1];
  if(!goal)return null;
  const label='目标'+number+'：'+goal.name;
  return el('a',{class:'sdg-tile',href:sdgHref(number),title:label+(role?' · '+role:''),'aria-label':label+(role?' · '+role:'')},[
    el('img',{src:goal.icon,alt:label,loading:'lazy',width:1500,height:1500}),
    role?el('small',{class:'sdg-role',text:role.replace('概念','')}):null,
    count!==undefined?el('small',{class:'sdg-count',text:count+' 项关联非遗'}):null
  ]);
}
