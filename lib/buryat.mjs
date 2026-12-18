import {photoLink} from '../public/library/buryat-presets.js';

const labels=['颌下系合','帽扇垂放','翻檐','雨袍正面','宽袖与襟扣','后披','红帽金边','皮面与系带','内衬与箭形刺绣','垂耳与皮搭扣','前额系结','墨紫玫红','靛青湖蓝','藏蓝翠绿','后侧系带','前额穗头','烟灰深蓝','翻檐与中缝','白色卷毛翻起与红缨','护耳放下'];
const heights=[1620,1620,1620,1587,1546,1632,1620,1080,1080,1440,1440,1439,1434,1433,1440,1440,1440,1800,1620,1620];
const groups=[
  ['WW-BUR-001','草原尤登帽',[1,2,3,4,5,6],{author:'蒙古族摄影师 srgleng',site:'小红书',title:'☄️草原尤登帽～',url:photoLink}],
  ['WW-BUR-002','布里亚特雨袍与配帽',[12,13,14,17,10,11],{title:'用户提供的雨袍参考图'}],
  ['WW-BUR-003','尤登帽的内衬、包边与系法',[8,9,7,15,16,18],{title:'用户提供的帽饰参考图'}],
  ['WW-BUR-004','红缨角帽 · 布里亚特冬帽',[19,20],{title:'用户提供的冬帽参考图'}]
];
export function addBuryatRecords(db){
  for(const [id,title,images,source] of groups){
    const existing=db.records.find(record=>record.id===id);
    const ethnicities=['ethnic-02','ethnic-buryat'];
    if(existing){
      existing.ethnicities=[...new Set([...existing.ethnicities||[],...ethnicities])];
      continue;
    }
    db.records.push({id,title,category:'图像',record_type:'object',collection_id:'buryat',revision:1,status:'已整理',
      culture:{text:'布里亚特蒙古族'},ethnicities,observations:[],source:{...source},
      citations:source.url?[{...source,accessed:'2026-12-13'}]:[],
      media:images.map(n=>({role:'source',label:'图 '+n+'　'+labels[n-1],width:[8,9].includes(n)?1440:1080,
        height:heights[n-1],path:'/assets/research/buryat/'+String(n).padStart(2,'0')+(n>=19?'.png':'.webp')}))});
  }
}
