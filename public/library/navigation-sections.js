// 民族色沿用原颜色页签地址。
import {weaveTitle} from './word-gloss.js';
export const materialSections = [
  ['models','模型'], ['images','影像'],
  ['motifs','纹样'], ['colors','民族色','color-swatch'], ['nodes','节点样式']
].map(([key,label,icon])=>({key,label,icon:icon||key,href:key==='all'?'#/assets':'#/assets?type='+key}));

export const researchSections = [
  ['books','图书与文献','recipes'], ['institutions','人文机构','building-arch'],
  ['exhibitions','展览','images'], ['websites','站点','globe'], ['techniques','技艺与目录','motifs'],
  ['calendar','世界日历','calendar']
].map(([key,label,icon])=>({key,label,icon,href:key==='all'?'#/research':'#/research/'+key}));

const choices = rows => rows.map(([href,label,icon])=>({href,label,icon}));
export const tabSections = {
  guide: choices([
    ['#/guide?section=start','第一次开店','building-store'],
    ['#/guide?section=view','视图与窗口','layout-dashboard'],
    ['#/guide?section=rest','长椅与小睡','zzz'],
    ['#/guide?section=mint','前台薄荷糖','candy'],
    ['#/guide?section=staff','员工个性','id-badge-2'],
    ['#/guide?section=research','查询与练习','search'],
    ['#/guide?section=mobile','手机与平板','devices'],
    ['#/guide?section=wiki','怎样使用 Wiki','book-2'],
    ['#/guide?section=co-create','一起共创','users-group'],
    ['#/guide?section=workshop-design','工坊设计','tools'],
    ['#/guide?section=supply','供应目录','packages'],
    ['#/guide?section=quiz','答题','help-square'],
    ['#/guide?section=market','赶集','basket'],
    ['#/guide?section=fieldwork','采风','camera'],
    ['#/guide?section=exhibition','布展','layout-board'],
    ['#/guide?section=residence','换个驻地','home-move'],
    ['#/practice','答题练习','list-check']
  ]),
  atlas: [{key:'atlas',label:'地图',icon:'map',href:'#/atlas'},...materialSections,
    {key:'relations',label:'知识图谱',icon:'affiliate',href:'#/relations'}],
  research: researchSections,
  experience: choices([
    ['#/experience/swatches','色彩分析','color-swatch'], ['#/experience/plaid','色织编辑器','grid'],
    ['#/experience/ribbon','织带生成器','grid'],
    ['#/experience/pattern','纹样编辑器','grid'], ['#/experience/material-lab','材质实验室','nodes'], ['#/experience/palette','IrisLoom 条带纹样','stripe-fan'],
    ['#/experience/skirt','百褶裙编辑器','hanger'], ['#/experience/beads','珠串编辑器','folk-strand'],
    ['#/experience/beads?preset=weave',weaveTitle,'folk-sylianka-girl'],
    ['#/experience/aigala','爱情之眼挂件编辑器','nodes'], ['#/experience/cut','剪贴编辑器','scissors'],
    ['#/experience/woodblock','木模戳编辑器','scissors'], ['#/experience/shelf','抽屉','sample-cabinet']
  ])
};
