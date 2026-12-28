const met='https://www.metmuseum.org/art/collection/search/';
const article='https://www.metmuseum.org/perspectives/library-house-albums';
const roomPage=id=>'https://cdn.sanity.io/images/cctd4ker/production/'+id+'.jpg?auto=format&fit=max&q=75&w=3840';
const commons='https://commons.wikimedia.org/wiki/File:';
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
  {title:'室内画与设计稿',credit:'大都会艺术博物馆 · Open Access（CC0），按画面题名',prints:[
    {id:'canopy',title:'帷幔卧室',url:met+'343119',label:'Henri Perron · Design for a bedroom · 61.622.34'},
    {id:'bedchamber',title:'圆柱寝室',url:met+'387641',label:'School of Charles Percier · Design for a Bedroom · 1991.1202'},
    {id:'blue-salon',title:'蓝壁会客室',url:met+'390163',label:'Interior of a Drawing Room · 1838 · 54.526.7'},
    {id:'clubroom',title:'绿绒沙龙',url:met+'343038',label:'A. Fix · Interior of a Smoking-Room or Club-Room · 1878 · 1979.511'}
  ]},
  {title:'德国纸剧场',credit:'柏林城市博物馆 · Wikimedia Commons 公有领域图版',prints:[
    {id:'hearth',title:'花砖壁炉厅',url:commons+'Zimmer._Nr._5872._(SM_2022-02881,0152).jpg',label:'Zimmer · Nr. 5872'},
    {id:'tavern',title:'乡村客店',url:commons+'Wirthshaus-_und_Bauern-Stube._Hintergrund._No_7547._(SM_2022-02881,0174).jpg',label:'Wirthshaus- und Bauern-Stube · No. 7547'},
    {id:'square',title:'喷泉广场',url:commons+'Stadt_Nr._16_(SM_2022-02881,0047).jpg',label:'Stadt · Nr. 16'},
    {id:'hillside',title:'山麓村庄',url:commons+'Gebirgsgegend._Hintergrund._Nr._7602._(SM_2022-02881,0175).jpg',label:'Gebirgsgegend · Nr. 7602'}
  ]},
  {title:'施赖伯纸剧场',credit:'Schreibers Papiertheater · 19 至 20 世纪之交 · Dorotheum / Wikimedia Commons 公有领域图版',prints:[
    {id:'lantern',title:'日式灯笼间',url:commons+'Papiertheater_Japanisches_Zimmer.jpg',label:'Japanisches Zimmer · 背景片'},
    {id:'fountain',title:'喷泉花廊',url:commons+'Papiertheater_B%C3%BChnenbild_1.jpg',label:'Bühnenhintergrund'},
    {id:'avenue',title:'林荫大道',url:commons+'Papiertheater_B%C3%BChnenbild_2.jpg',label:'Großstadtstraße'}
  ]},
  {title:'英国纸剧场',credit:'Wellcome Collection · 公有领域石版画',prints:[
    {id:'arches',title:'金拱宫门',url:wellcome+'dfxr3fph',label:'Redington · Charles the Second · 33474i'},
    {id:'knights',title:'骑士画廊',url:wellcome+'smyp9vaf',label:'Redington · Don Quixote · 33493i'},
    {id:'columns',title:'石柱大厅',url:wellcome+'tca8k3z8',label:'JL · Cortez or Conquest of Mexico · 33559i'},
    {id:'quay',title:'码头小楼',url:wellcome+'r4z7afmz',label:'Redington · Charles the Second · 33481i'}
  ]},
  {title:'波洛克纸剧场',credit:'大都会艺术博物馆 · Benjamin Pollock 出版 · Jack and the Giant Killer，1870–1890 年 · Open Access（CC0）',prints:[
    {id:'toyshop',title:'玩具店',url:met+'683014',label:'Scene 12 · 52.541.1(20)'},
    {id:'apothecary',title:'彩瓶橱窗',url:met+'683011',label:'Scene 9 · 52.541.1(17)'},
    {id:'parrot-inn',title:'鹦鹉招牌店',url:met+'683015',label:'Scene 13 · 52.541.1(21)'},
    {id:'theatre',title:'剧院门前',url:met+'683009',label:'Scene 7 · 52.541.1(15)'},
    {id:'cloudhall',title:'彩云殿',url:met+'683016',label:'Scene 14 · 52.541.1(22)'}
  ]},
  {title:'纸剧场',credit:'Wellcome Collection · 公有领域彩色石版画',prints:[
    {id:'parlour',title:'客厅',file:'waterman',url:wellcome+'vk258awk',label:'J. Redington · The Waterman · 33499i'},
    {id:'chalet',title:'山屋',file:'miller',url:wellcome+'dv3tz34z',label:'W. Webb · The Miller and His Men · 33524i'},
    {id:'room',title:'长廊',file:'aladdin',url:wellcome+'wqjtt67x',label:'W. Webb · Aladdin · 33520i'},
    {id:'valley',title:'山谷',file:'regiment',url:wellcome+'qxau8gb9',label:'J. Redington · The Daughter of the Regiment · 33498i'}
  ]}
];
export const sets=sceneGroups.flatMap(group=>group.prints.map(print=>({file:'scene-'+print.id,...print})));
