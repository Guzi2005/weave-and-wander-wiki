import {liangshanId} from './liangshan-regions.js';

export const ethnicBranches=[
  {id:'ethnic-seediq',name:'赛德克族',parent:'ethnic-23',parentName:'高山族',collection:'seediq'},
  {id:'ethnic-atayal',name:'泰雅族',parent:'ethnic-23',parentName:'高山族',collection:'atayal'},
  {id:'ethnic-huayao',name:'花瑶',parent:'ethnic-13',parentName:'瑶族',cities:['430500','431200'],projects:[['13995','隆回县'],['13997','溆浦县']]},
  {id:liangshanId,name:'凉山彝族',parent:'ethnic-07',parentName:'彝族'},
  {id:'ethnic-buryat',name:'布里亚特蒙古族',parent:'ethnic-02',parentName:'蒙古族',collection:'buryat'}
];

const branchLink=(id,name)=>`<a href="#/ethnic/${id}">${name}</a>`;

export function localBranchesHTML(id){
  const links=ethnicBranches.filter(row=>row.parent===id).map(row=>branchLink(row.id,row.name));
  return links.length?`<section class="rm-knowledge-section"><h2>地方支系</h2>${id==="ethnic-23"?"<p>馆藏分类对照　台湾南岛民族</p>":""}${links.join(' · ')}</section>`:'';
}

export function branchFacts(id){
  const {parent,parentName}=ethnicBranches.find(row=>row.id===id);
  return `<dl class="ich-facts"><dt>所属民族</dt><dd>${branchLink(parent,parentName)}</dd><dt>条目类型</dt><dd>地方支系</dd></dl>`;
}

// Tags on the parent do not make all its books and exhibits branch-specific.
export function branchWearables(data,collection){
  const records=(data.records||[]).filter(r=>r.collection_id===collection);
  const refs=new Set(records.map(r=>r.id));
  const nodes=(data.nodes||[]).filter(n=>refs.has(n.record_id));
  const order=['yuden','chaobu','buryat-tassel'];
  nodes.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  const cards=nodes.map(n=>({kind:'styles',href:'#/asset/node-'+n.id,title:n.label,cover:n.image,alternative:n.id==='buryat-tassel'}));
  if(['chaobu','yuden'].every(id=>nodes.some(n=>n.id===id))){
    const photo=records.flatMap(r=>r.media||[]).find(m=>m.path?.endsWith('/04.webp'));
    cards.splice(2,0,{kind:'styles',href:'#/asset/node-double-front',title:'身前双麻花辫',
      cover:'/assets/node-styles/previews/double-front.webp'});
    cards.unshift({kind:'looks',href:'#/asset/node-chaobu?look=buryat',title:'布里亚特雨具 · 朝布与尤登帽',
      photo:photo?.path,cover:nodes.find(n=>n.id==='chaobu').image});
  }
  return cards;
}
