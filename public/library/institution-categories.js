export const institutionCategories=[
  {slug:'museums',label:'博物馆'},
  {slug:'specialist-libraries',label:'专题图书馆'},
  {slug:'reconstruction-studios',label:'复原工作室'},
  {slug:'creative-brands',label:'文创品牌',hideWhenEmpty:true},
  {slug:'universities',label:'大学'},
  {slug:'cultural-centres',label:'文化中心'},
  {slug:'associations',label:'协会与学会'},
  {slug:'research-institutes',label:'研究机构'},
  {slug:'heritage-authorities',label:'文物行政机构',hideWhenEmpty:true},
  {slug:'government-agencies',label:'政府机构',hideWhenEmpty:true},
  {slug:'editorial-institutions',label:'编纂机构',hideWhenEmpty:true}
];

export const institutionTypes=institutionCategories.map(row=>row.label);
