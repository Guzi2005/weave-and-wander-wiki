const met='https://www.metmuseum.org/art/collection/search/';
const wellcome='https://wellcomecollection.org/works/';
export const sceneGroups=[
  {title:'纸娃屋',credit:'大都会艺术博物馆 · 德国纸娃屋册，1883 年 · 公有领域',prints:[
    {id:'nursery',title:'育儿室',file:'nursery',url:met+'916267',label:'Paper Doll Nursery · 1970.565.136(3)'},
    {id:'dining',title:'餐厅',file:'dining',url:met+'916269',label:'Paper Doll Dining Room · 1970.565.136(7)'}
  ]},
  {title:'纸剧场',credit:'Wellcome Collection · 公有领域彩色石版画',prints:[
    {id:'parlour',title:'客厅',file:'waterman',url:wellcome+'vk258awk',label:'J. Redington · The Waterman · 33499i'},
    {id:'chalet',title:'山屋',file:'miller',url:wellcome+'dv3tz34z',label:'W. Webb · The Miller and His Men · 33524i'},
    {id:'room',title:'长廊',file:'aladdin',url:wellcome+'wqjtt67x',label:'W. Webb · Aladdin · 33520i'},
    {id:'valley',title:'山谷',file:'regiment',url:wellcome+'qxau8gb9',label:'J. Redington · The Daughter of the Regiment · 33498i'}
  ]}
];
export const sets=sceneGroups.flatMap(group=>group.prints);
