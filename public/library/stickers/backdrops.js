const met='https://www.metmuseum.org/art/collection/search/';
const article='https://www.metmuseum.org/perspectives/library-house-albums';
const roomPage=id=>'https://cdn.sanity.io/images/cctd4ker/production/'+id+'.jpg?auto=format&fit=max&q=75&w=3840';
const commons='https://commons.wikimedia.org/wiki/File:';
const wellcome='https://wellcomecollection.org/works/';
export const libraryPlate='https://archive.org/details/whatshallwedonow00fish/page/n272/mode/1up';
export const pressPlate='https://library.osu.edu/finding-aids/cartoons/sfaca/html/1201-1300/1218.html';
export const kitchenPlate='https://udspace.udel.edu/server/api/core/bitstreams/247c7bb2-e4b2-4eee-89ef-2c2892507227/content#page=27';
export const cambridgePlate='https://discovery.ucl.ac.uk/id/eprint/1462464/1/Nancy%27s%20thesis%20final%20copy_Jan.2015-signed.pdf#page=156';
const folding=[
  ['fold-376543','Juguetes recortables de 1953','376543218818877233',524,[736,953]],
  ['fold-984458','Vintage Paper Dolls · 45 Albums','984458799784144740',523,[736,953]],
  ['fold-310537','DINETTE 2','310537336780307965',855,[1200,1555]],
  ['salle-de-bain','SALLE DE BAIN','52424783149773147',[[43,91],[242,90],[745,88],[944,86],[44,436],[244,435],[750,431],[950,430],[46,711],[951,707]]],
  ['ma-cuisine','MA CUISINE','367184175843941626',[[43,87],[246,89],[751,94],[953,97],[40,468],[241,470],[748,475],[951,477],[82,703],[902,711]]]
].map(([id,title,pin,fold,foldSize=[1024,752]])=>({id,title,fold,foldSize,url:'https://jp.pinterest.com/pin/'+pin+'/',label:title,
  detail:typeof fold==='number'?'直角折景':'三面折景'}));
export const sceneGroups=[
  {title:'折叠布景',credit:'前两张未印题名，沿用收藏页标题。其余沿用收藏说明或图上题名。',prints:folding},
  {title:'The House That Glue Built · ',credit:'Clara Andrews Williams / George Alfred Williams · 1905 年。书房与家具取自 What Shall We Do Now?（1907）第 244 页对页的单色转载。',prints:[
    {id:'glue-library',title:'The Library',url:libraryPlate,label:'The Library and Furniture from “The House That Glue Built”',furniture:'library'},
    {id:'glue-press',title:'The House That Glue Built · 1905-04-02',url:pressPlate,label:'Ohio State University · SFACA · SFS44-6-1 · 剪报局部，低清',detail:'剪报局部 · 388 × 212',furniture:'nursery'},
    {id:'glue-kitchen',title:'The kitchen',url:kitchenPlate,label:'Winterthur Library · Ashley Vernon（2026）第 13 页图 2 · 已粘贴',detail:'1905 · 已粘贴',furniture:'kitchen'}
  ]},
  {title:'The Doll’s House That Glue Built · ',credit:'1910 年另册，英国版 1912 年。Cambridge University Library · 1912.14.12。Wei-Ning Chen（2014）第 156 页图 4.7、4.8。',prints:[
    {id:'glue-cambridge',title:'The Nursery',url:cambridgePlate,label:'The Nursery · 图 4.7',detail:'The Doll’s House That Glue Built · 1910',furniture:'cambridge'}
  ]},
  {title:'纸娃屋',source:article,credit:'大都会艺术博物馆 · 德国纸娃屋册，1883 年',prints:[
    {id:'nursery',title:'Paper Doll Nursery',file:'nursery',url:met+'916267',label:'Paper Doll Nursery · 1970.565.136(3)'},
    {id:'dining',title:'Paper Doll Dining Room',file:'dining',url:met+'916269',label:'Paper Doll Dining Room · 1970.565.136(7)'},
    {id:'parrot',title:'Paper doll house album · Bedroom',file:'parrot',url:roomPage('b2d7487e0c2ec4228d31915f294adf0a97cd5a8f-5616x3420'),label:'Paper doll house album'}
  ]},
  {title:'室内拼贴册',source:article,credit:'大都会艺术博物馆沃森图书馆 · 波士顿，19 世纪晚期，无独立题名者沿用册名',prints:[
    {id:'banquet',title:'Collage album',file:'banquet',url:roomPage('bea950fbcf34488bc23ba04ec205c297554ca97d-3325x2364'),label:'馆方图像 bea950fb'},
    {id:'carpet',title:'Collage album',file:'carpet',url:roomPage('bbb8d8b5cd2b25b79b436e1ee026e65bd90d7da7-3516x2628'),label:'馆方图像 bbb8d8b5'},
    {id:'boudoir',title:'Collage album',file:'boudoir',url:roomPage('6894d229c23b9b3cc3e45cdefe6f52b01c2fadb0-3432x2688'),label:'馆方图像 6894d229'},
    {id:'playroom',title:'Collage album · Playroom',file:'playroom',url:roomPage('98678480b812534e4e7b472dce585dd8a80aab58-3444x2808'),label:'馆方图像 98678480'}
  ]},
  {title:'室内画与设计稿',credit:'大都会艺术博物馆 · Open Access（CC0）',prints:[
    {id:'canopy',title:'Design for a bedroom · Henri Perron',url:met+'343119',label:'Henri Perron · Design for a bedroom · 61.622.34'},
    {id:'bedchamber',title:'Design for a Bedroom · School of Charles Percier',url:met+'387641',label:'School of Charles Percier · Design for a Bedroom · 1991.1202'},
    {id:'blue-salon',title:'Interior of a Drawing Room',url:met+'390163',label:'Interior of a Drawing Room · 1838 · 54.526.7'},
    {id:'clubroom',title:'Interior of a Smoking-Room or Club-Room',url:met+'343038',label:'A. Fix · Interior of a Smoking-Room or Club-Room · 1878 · 1979.511'}
  ]},
  {title:'德国纸剧场',credit:'柏林城市博物馆 · Wikimedia Commons 公有领域图版',prints:[
    {id:'hearth',title:'Zimmer · Nr. 5872',url:commons+'Zimmer._Nr._5872._(SM_2022-02881,0152).jpg',label:'Zimmer · Nr. 5872'},
    {id:'tavern',title:'Wirthshaus- und Bauern-Stube · No. 7547',url:commons+'Wirthshaus-_und_Bauern-Stube._Hintergrund._No_7547._(SM_2022-02881,0174).jpg',label:'Wirthshaus- und Bauern-Stube · No. 7547'},
    {id:'square',title:'Stadt · Nr. 16',url:commons+'Stadt_Nr._16_(SM_2022-02881,0047).jpg',label:'Stadt · Nr. 16'},
    {id:'hillside',title:'Gebirgsgegend · Nr. 7602',url:commons+'Gebirgsgegend._Hintergrund._Nr._7602._(SM_2022-02881,0175).jpg',label:'Gebirgsgegend · Nr. 7602'}
  ]},
  {title:'施赖伯纸剧场',credit:'Schreibers Papiertheater · 19 至 20 世纪之交 · Dorotheum / Wikimedia Commons 公有领域图版',prints:[
    {id:'lantern',title:'Japanisches Zimmer',url:commons+'Papiertheater_Japanisches_Zimmer.jpg',label:'Japanisches Zimmer · 背景片'},
    {id:'fountain',title:'Papiertheater Bühnenbild 1',url:commons+'Papiertheater_B%C3%BChnenbild_1.jpg',label:'Bühnenhintergrund'},
    {id:'avenue',title:'Großstadtstraße',url:commons+'Papiertheater_B%C3%BChnenbild_2.jpg',label:'Großstadtstraße'}
  ]},
  {title:'英国纸剧场',credit:'Wellcome Collection · 公有领域石版画',prints:[
    {id:'arches',title:'Charles the Second · No. 1',url:wellcome+'dfxr3fph',label:'Redington · Charles the Second · 33474i'},
    {id:'knights',title:'Don Quixote · No. 5',url:wellcome+'smyp9vaf',label:'Redington · Don Quixote · 33493i'},
    {id:'columns',title:'Cortez or Conquest of Mexico · No. 7',url:wellcome+'tca8k3z8',label:'JL · Cortez or Conquest of Mexico · 33559i'},
    {id:'quay',title:'Charles the Second · No. 2',url:wellcome+'r4z7afmz',label:'Redington · Charles the Second · 33481i'}
  ]},
  {title:'波洛克纸剧场',credit:'大都会艺术博物馆 · Benjamin Pollock 出版 · Jack and the Giant Killer，1870–1890 年 · Open Access（CC0）',prints:[
    {id:'toyshop',title:'Jack and the Giant Killer · Scene 12',url:met+'683014',label:'Scene 12 · 52.541.1(20)'},
    {id:'apothecary',title:'Jack and the Giant Killer · Scene 9',url:met+'683011',label:'Scene 9 · 52.541.1(17)'},
    {id:'parrot-inn',title:'Jack and the Giant Killer · Scene 13',url:met+'683015',label:'Scene 13 · 52.541.1(21)'},
    {id:'theatre',title:'Jack and the Giant Killer · Scene 7',url:met+'683009',label:'Scene 7 · 52.541.1(15)'},
    {id:'cloudhall',title:'Jack and the Giant Killer · Scene 14',url:met+'683016',label:'Scene 14 · 52.541.1(22)'}
  ]},
  {title:'纸剧场',credit:'Wellcome Collection · 公有领域彩色石版画',prints:[
    {id:'parlour',title:'The Waterman · Scene 2',file:'waterman',url:wellcome+'vk258awk',label:'J. Redington · The Waterman · 33499i'},
    {id:'chalet',title:'The Miller and His Men',file:'miller',url:wellcome+'dv3tz34z',label:'W. Webb · The Miller and His Men · 33524i'},
    {id:'room',title:'Aladdin',file:'aladdin',url:wellcome+'wqjtt67x',label:'W. Webb · Aladdin · 33520i'},
    {id:'valley',title:'The Daughter of the Regiment · No. 1',file:'regiment',url:wellcome+'qxau8gb9',label:'J. Redington · The Daughter of the Regiment · 33498i'}
  ]}
];
export const sets=sceneGroups.flatMap(group=>group.prints.map(print=>({file:'scene-'+print.id,...print})));
