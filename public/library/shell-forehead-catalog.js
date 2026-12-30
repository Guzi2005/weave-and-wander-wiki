import {languageText} from './web-reference.js';
import {titleTags} from './title-tags.js';

export const bandId='WW-AM-SHELL-BAND';
export const bandSource='https://australian.museum/learn/cultures/first-nations-collections/cultural-objects/shell-forehead-band/';
const am='#/research/institutions/entries/australian-museum';
const au='#/region/world-036',qld=au+'/adm1/au-qld';
export const bandPlaces=[
  {id:'au-qld',label:'昆士兰州',parentId:'world-036',dimension:'region',href:qld,aliases:['Queensland'],recordIds:[]},
  {id:'au-cooktown-area',label:'库克敦附近',parentId:'au-qld',dimension:'region',aliases:['Cooktown'],recordIds:[]},
];
export const bandTerms=[
  ['culture-gugu-yalanji','古古亚兰吉','culture'],
  ['object-type-forehead-band','额带','object-type','object-type-2-1'],
  ['object-type-neckwear','颈饰','object-type','object-kind-2'],
  ['object-type-necklace','项链','object-type','object-type-neckwear'],
  ['feature-shell','贝壳','feature'],
  ['feature-nautilus','鹦鹉螺贝片','feature','feature-shell'],
  ['feature-plant-fibre','植物纤维','feature'],
  ['feature-bark-cord','树皮绳','feature','feature-plant-fibre'],
  ['feature-twin-ply','双股搓捻','feature','feature-bark-cord'],
  ['feature-shell-drilling','钻孔穿缀','feature'],
].map(([id,label,dimension,parentId])=>({id,label,dimension,parentId}));
export const bandTagIds=['world-036',...bandPlaces.map(p=>p.id),'object-kind-2','object-type-2-1',...bandTerms.map(t=>t.id)];
export function bandTags(){
  const term=id=>[bandTerms.find(n=>n.id===id).label,null,id];
  return [
    [['澳大利亚',au,'world-036'],['昆士兰州',qld,'au-qld'],['库克敦附近',null,'au-cooktown-area']],
    [term('culture-gugu-yalanji')],
    [['头饰',null,'object-type-2-1'],term('object-type-forehead-band')],
    [term('object-type-neckwear'),term('object-type-necklace')],
    [term('feature-shell'),term('feature-nautilus')],
    [term('feature-plant-fibre'),term('feature-bark-cord'),term('feature-twin-ply')],
    [term('feature-shell-drilling')]
  ].map(path=>titleTags(path,true)).join('');
}
export const bandFacts={
  department:'Roth Collection',material:'鹦鹉螺贝片、树皮纤维、红色植物纤维',
  dimensions:'绳总长 119 cm，贝片 59 片，单片 1.8 × 0.8 cm',
  technique:'双股手搓，中心钻孔，穿缀叠压，绕缠',
  credit:'Walter Edmund Roth 采集，澳大利亚博物馆于 1905 年购藏',
  photographer:'摄影者不详，© Australian Museum',
  collected:'1905',collector:'Walter Edmund Roth',collectionLocality:'澳大利亚昆士兰州北部库克敦附近',
  wear:'古古亚兰吉男性系于前额，女性戴在颈间。部分邻近语群的男性也将它戴作项链。',
  description:'两股树皮纤维在大腿上搓成绳。矩形贝片中央钻孔，穿绳后拉紧，使相邻贝片相叠。两端留绳打结，贴肤的绳段缠有红色植物纤维。'
};
const passages=['This is an shell forehead band','This shell forehead band','Nautilus shell is valued','The shell shown was cut','Shell forehead bands and necklaces','This forehead band was collected'];
function cite(i){
  return `<sup><a href="${bandSource}#:~:text=${encodeURIComponent(passages[i-1])}" target="_blank" rel="noreferrer" title="澳大利亚博物馆，正文第 ${i} 段">[${i}]</a></sup>`;
}
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function bandMetadata(record,number=''){
  const o={...bandFacts,...record?.museumObject};
  const fields=[
    ['本地名称',languageText('jil-nga','gvn')+cite(2)],['语群','古古亚兰吉（Gugu-Yalanji）'+cite(2)],
    ['采集时间',esc(o.collected)+' 年'],['采集地',esc(o.collectionLocality)+cite(1)],
    ['材质',esc(o.material)],['尺寸与数量',esc(o.dimensions)+cite(1)],
    ['采集人',esc(o.collector)+cite(6)],['收藏',`<a href="${am}">澳大利亚博物馆</a>　${esc(o.department)}`+cite(6)],
    ['佩戴方式',esc(o.wear)+cite(2)],['描述',esc(o.description)+cite(1)+cite(4)]
  ];
  return '<dl class="ich-facts ap-entry-metadata ap-sampler-facts sfb-meta" data-toc-title="著录项" aria-label="参考实物元数据">'+fields.map(([label,value])=>'<dt>'+label+'</dt><dd>'+value+'</dd>').join('')+number+'</dl>';
}
export function bandNotes(node){
  const id=node?'node-shell-forehead-band:notes':bandId+':description';
  return `<section class="ap-detail-section" data-ai-section="${id}"><h2>${node?'复刻依据':'采集与流通'}</h2>
    ${node?`<p>参考<a href="#/asset/${bandId}">北昆士兰贝片额带</a>。馆方记载的钻具材料有骨、齿或贝壳，未指明这件实物用的是哪一种。${cite(4)}</p>
    <p>试戴按模特头围和领口调整。绳径、捻距、绕线圈数、结法、垂长和摆动幅度为模拟值。119 cm 是馆录绳长，不能用试戴模型量取。</p>`:
    `<p>古古亚兰吉语群的地域包括库克敦附近的 Butchers Hill。馆方只将采集地记为库克敦附近。${cite(1)}${cite(2)}</p>
    <p>约克角半岛沿海和内陆都有这类饰物。馆方推测，远离海岸的语群可能通过交易获得贝壳原料或成品。${cite(5)}</p>
    <p>Walter Edmund Roth 于 1905 年采集此件。<a href="${am}">澳大利亚博物馆</a>同年购入他的整批收藏，现称 Roth Collection。${cite(6)}</p>`}
    <small>馆方资料转述　<a href="${bandSource}" target="_blank" rel="noreferrer" lang="en">Australian Museum, Shell forehead band from northern Queensland</a>　更新于 2023-06-13</small>
  </section>`;
}
