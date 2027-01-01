import {issues,sourceIndex,dollBookId} from '../public/library/knk.js';
import {plates} from '../public/library/mudragel-plates.js';
import {dollTags} from '../public/library/doll-tags.js';

// 实售期号。按 knk-rsl.json 分期著录及各期 ToyByToy 正文复核，未采用预告编号。
// 第 9 期预告称冬装，实刊与分期正文作节庆服。主题词沿用现有人偶目录。
const subjects={
  '冬装':[1,5,39,47,51],
  '夏装':[2,4,8,12,14,17,24,25,26,30,34,41,43,45,53,59,69,71,76,77],
  '节庆服饰':[3,7,9,10,16,19,20,21,22,23,28,29,36,38,42,46,48,49,50,52,54,57,58,62,63,64,70,80,86,95,97],
  '婚服':[6,13,31,56,96],
  '日常服':[18],
  '收获季服饰':[61],
  '少女服':[15,27,32,37,40,44,55,60,66,67,72,82,85,92,94],
  '女装':[11,22,33,35,38,46,63,64,65,68,73,74,75,76,78,79,80,81,83,84,86,87,88,89,90,91,93,95,97,98,99,100],
  '男装':['特1','特2','特3','特4','特5','特6']
};
const topics=new Map();
for(const [tag,keys] of Object.entries(subjects)){
  for(const key of keys){
    const issue=String(key);
    if(!topics.has(issue))topics.set(issue,[]);
    topics.get(issue).push(tag);
  }
}

export function knkDolls(){
  const illustrated=new Set(plates.flatMap(p=>p.matches.map(m=>m.issue)));
  return [...issues.values()].map(({id,bookId,issue,name,label,year,title,url,path,photo,width,height})=>{
    const catalog={id:'knk',publisher:'De Agostini',country:'俄罗斯',year,style:name,
      numberLabel:'原刊期号',tags:['随刊人偶','民族服饰',...topics.get(issue)],regions:[],url:sourceIndex};
    const record={
      id,title:name,record_type:'object',category:'图像',collection_id:'doll-catalogs',
      revision:1,status:'已整理',tagIds:['representation-2'],observations:[],date_text:year,
      museumObject:{topic:'dolls',dollKind:'costume',catalog,model:label,type:'随刊人偶',material:'瓷、纺织品'},
      source:{record_id:bookId,site:'ToyByToy',website_id:'toybytoy',title,url,language:'ru',year,country:'俄罗斯',accessed:'2026-12-30'},
      related_ids:illustrated.has(issue)?[dollBookId]:[],
      media:[{role:'source',title:name,width,height,path,originalUrl:photo,credit:'ToyByToy · '+title}]
    };
    record.tagIds.push(...dollTags(record).map(tag=>tag.id));
    return record;
  });
}
