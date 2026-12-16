import {clothing,series,stamps} from './catalog.js';

// Reviewed matches use the practice and the depicted community, never the issuer alone.
// Only a series devoted to a single practice passes its link to every stamp and garment.
const matches=[
  {id:'02090',year:2024,title:'可巴雅：知识、技艺、传统与实践',series:'sg',
    note:'名录中的“可巴雅”与本专题的“可峇雅”同指 Kebaya。新加坡邮政用四款上衣纪念五国联合申遗。'},
  {id:'02139',year:2024,title:'阿尔及利亚东部地区的妇女礼仪服饰',series:'dz',
    note:'三枚单票和小型张展示甘杜拉、梅勒哈与卡夫坦。名录中的“梅莱赫法”即票上的 Melehfa。'},
  {id:'00575',year:2011,title:'马里亚奇：弦乐、歌曲与小号',series:'us',
    note:'美国邮政描绘的是墨西哥马里亚奇乐队。乐手的演出服借鉴了查罗礼服。'},
  {id:'01108',year:2016,title:'墨西哥马术传统“查雷里亚”',dress:'charro',context:true,
    note:'在墨西哥查雷里亚马术活动中，牧人穿传统服装，男牧人戴宽檐帽。可与马里亚奇乐手的演出服对照。'},
  {id:'00213',year:2009,title:'中国朝鲜族农乐舞',stamp:'cn-10',context:true,
    note:'《民族大团结》第 10 枚画有击鼓的朝鲜族舞者，可对照农乐舞的鼓乐与舞服。发行题名仅标注“朝鲜族”，未指明舞种。'}
];

const byPage=new Map();
const byElement=new Map();
for(const match of matches){
  const project={...match,href:'#/research/techniques/element/'+match.id};
  const groups=series.filter(g=>g.id===match.series);
  const plates=stamps.filter(s=>groups.includes(s.group)||s.id===match.stamp);
  const garments=clothing.filter(d=>d.id===match.dress||
    (groups.length&&d.examples.length&&d.examples.every(s=>groups.includes(s.group))));
  const rows=[...groups,...garments,...plates];
  byElement.set(match.id,{project,groups,garments,plates,rows});
  for(const row of rows){
    if(!byPage.has(row.href))byPage.set(row.href,[]);
    byPage.get(row.href).push(project);
  }
}
export const heritageFor=row=>byPage.get(row.href)||[];
export const stampLinksFor=id=>byElement.get(id);
export function stampKeywords(id){
  const match=byElement.get(id);
  return match?[match.project.title,...match.rows.flatMap(row=>[row.title,...row.names.map(n=>n.text)])]:[];
}
