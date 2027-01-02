import {catIcon} from './sansheng/render.js';

const icons={atles:'atles',knots:'folk-knots',
  'flat-cut':'folk-flat-cut','material-lab':'folk-material',swatches:'folk-swatches',plaid:'folk-tartan-boy',palette:'folk-stripes',
  beads:'folk-strand','beads?preset=weave':'folk-sylianka-girl','beads?preset=sylianka':'folk-sylianka-girl',aigala:'folk-aigala',woodblock:'folk-stamp',palm:'folk-palm',
  shelf:'folk-drawer',cut:'cut-print',skirt:'folk-dance-poster'
};
export const icon=name=>name==='fabric-layout'||name==='chapan'?'<img src="/experience/fabric-layout/icon.svg" width="144" height="144" alt="" draggable="false">':name==='tape'?'<img src="/experience/tape/icon.svg" width="144" height="144" alt="" draggable="false">':name==='pattern'?'<img class="mu-icon" src="/experience/icons/folk-pattern.webp" alt="" draggable="false">':name==='ribbon'
  ?'<img class="ribbon-icon" src="/experience/ribbon/ribbons.webp" alt="" draggable="false">'
  :name==='sansheng'
  ?`<img class="ss-icon" alt="" draggable="false" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(catIcon())}">`
  :`<img src="/experience/icons/${icons[name]||(name.startsWith('beads?')?icons.beads:icons.shelf)}.webp" width="144" height="144" alt="" draggable="false" decoding="async">`;
export const appNames={'fabric-layout':'纸样配布',chapan:'纸样配布',atles:'艾德莱斯编辑器',tape:'纸胶带创作',pattern:'纹样编辑器',knots:'结艺编辑器','flat-cut':'传统平裁编辑器',ribbon:'织带生成器',sansheng:'三生万物','material-lab':'材质实验室',swatches:'色彩分析',woodblock:'木模戳编辑器',beads:'珠串编辑器',aigala:'爱情之眼挂件编辑器',plaid:'色织编辑器',cut:'剪贴编辑器',skirt:'百褶裙编辑器',palette:'IrisLoom 条带纹样编辑器',gallery:'公共作品库',shelf:'抽屉'};
