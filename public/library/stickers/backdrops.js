const met='https://www.metmuseum.org/art/collection/search/';
const article='https://www.metmuseum.org/perspectives/library-house-albums';
const roomPage=id=>'https://cdn.sanity.io/images/cctd4ker/production/'+id+'.jpg?auto=format&fit=max&q=75&w=3840';
const wellcome='https://wellcomecollection.org/works/';
export const sceneGroups=[
  {title:'纸娃屋',source:article,credit:'大都会艺术博物馆 · 德国纸娃屋册，1883 年',prints:[
    {id:'nursery',title:'育儿室',file:'nursery',url:met+'916267',label:'Paper Doll Nursery · 1970.565.136(3)'},
    {id:'dining',title:'餐厅',file:'dining',url:met+'916269',label:'Paper Doll Dining Room · 1970.565.136(7)'},
    {id:'parrot',title:'鹦鹉卧室',file:'parrot',url:roomPage('b2d7487e0c2ec4228d31915f294adf0a97cd5a8f-5616x3420'),label:'Paper doll house album'}
  ]},
  {title:'室内拼贴册',source:article,credit:'大都会艺术博物馆沃森图书馆 · 波士顿，19 世纪晚期，房间按画面题名',prints:[
    {id:'banquet',title:'圆桌餐室',file:'banquet',url:roomPage('bea950fbcf34488bc23ba04ec205c297554ca97d-3325x2364'),label:'Collage album'},
    {id:'carpet',title:'红毯厅',file:'carpet',url:roomPage('bbb8d8b5cd2b25b79b436e1ee026e65bd90d7da7-3516x2628'),label:'Collage album'},
    {id:'boudoir',title:'梳妆室',file:'boudoir',url:roomPage('6894d229c23b9b3cc3e45cdefe6f52b01c2fadb0-3432x2688'),label:'Collage album'},
    {id:'playroom',title:'玩具房',file:'playroom',url:roomPage('98678480b812534e4e7b472dce585dd8a80aab58-3444x2808'),label:'Collage album'}
  ]},
  {title:'纸剧场',credit:'Wellcome Collection · 公有领域彩色石版画',prints:[
    {id:'parlour',title:'客厅',file:'waterman',url:wellcome+'vk258awk',label:'J. Redington · The Waterman · 33499i'},
    {id:'chalet',title:'山屋',file:'miller',url:wellcome+'dv3tz34z',label:'W. Webb · The Miller and His Men · 33524i'},
    {id:'room',title:'长廊',file:'aladdin',url:wellcome+'wqjtt67x',label:'W. Webb · Aladdin · 33520i'},
    {id:'valley',title:'山谷',file:'regiment',url:wellcome+'qxau8gb9',label:'J. Redington · The Daughter of the Regiment · 33498i'}
  ]}
];
export const sets=sceneGroups.flatMap(group=>group.prints);
