import {breadcrumb} from '../breadcrumb.js';
export const yanchuan = {
  title: '陕北延川布堆画补丁艺术',
  href: '#/research/techniques/entries/yanchuan-buduihua',
  cover: '/experience/icons/cut-print.webp',
  studio: '非遗天才妈妈延川布堆画布梦想工坊',
  account: '3880829847'
};

export function renderYanchuan({view,el,setNavCurrent}){
  setNavCurrent('research');
  const link=(href,text)=>el('a',{href,text});
  view.replaceChildren(el('article',{class:'research-page ich-page'},[
    breadcrumb(el,['研究资料','#/research'],['技艺与目录','#/research/techniques'],yanchuan.title),
    el('h1',{class:'page-title',text:yanchuan.title}),
    el('figure',{},[
      el('img',{src:yanchuan.cover,width:'256',height:'256',alt:'黑底鼠形布堆画，身饰花卉，长尾向上卷起'}),
      el('figcaption',{text:'工坊插画据延川布堆画鼠形作品转绘。'})
    ]),
    el('dl',{class:'ich-facts'},[
      el('dt',{text:'图源'}),el('dd',{text:`小红书 · ${yanchuan.studio}（${yanchuan.account}）`}),
      el('dt',{text:'关联工具'}),el('dd',{},[link('#/experience/cut','剪贴编辑器')])
    ])
  ]));
  document.title=yanchuan.title+' · W&W Wiki';
}
