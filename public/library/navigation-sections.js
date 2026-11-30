export const materialSections = [
  ['all','全部'], ['models','模型'], ['images','影像'],
  ['motifs','纹样'], ['recipes','配方'], ['nodes','节点样式']
].map(([key,label])=>({key,label,icon:key,href:key==='all'?'#/assets':'#/assets?type='+key}));

export const researchSections = [
  ['all','全部','all'], ['books','图书画册','recipes'], ['institutions','人文机构','map'],
  ['exhibitions','展览','images'], ['websites','站点','globe'], ['techniques','技艺与目录','motifs']
].map(([key,label,icon])=>({key,label,icon,href:key==='all'?'#/research':'#/research/'+key}));

const choices = rows => rows.map(([href,label,icon])=>({href,label,icon}));
export const tabSections = {
  guide: choices([
    ['#/guide?section=start','第一次开店','all'], ['#/guide?section=view','视图与窗口','images'],
    ['#/guide?section=research','查询与练习','recipes'], ['#/practice','答题练习','drawings']
  ]),
  atlas: [materialSections[0],{key:'atlas',label:'服饰地图',icon:'map',href:'#/atlas'},...materialSections.slice(1)],
  research: researchSections,
  experience: choices([
    ['#/experience/skirt','百褶裙编辑器','models'], ['#/experience/cut','剪贴编辑器','drawings'],
    ['#/experience/palette','条带色卡','motifs'], ['#/experience/shelf','我的图纸与色卡','files']
  ])
};
