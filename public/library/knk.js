import entries from './knk-issues.json' with {type:'json'};

export const series='Куклы в народных костюмах';
export const sourceIndex='https://www.toybytoy.com/doll/dolls_in_national_costumes';
export const restart='https://www.toybytoy.com/doll/Dolls-in-folk-costumes-restart';
export const dollBookId='WW-BIB-RK-MUD-2020';
// 再刊次序与正刊不同。同款只著录一次，不把预告的特刊 7 当作已发行实物。
const second=[26,25,35,38,36,64,37,41,45,32,44,12,81,14,15,70,40,66,39,42,21,69,23,24,33,34,27,82,29,71];
export const issues=new Map(entries.map(row=>{
  const issue=row.issue;
  const special=issue.startsWith('特');
  const number=Number(issue.replace('特',''));
  const code=special?'S'+number:issue.padStart(3,'0');
  const year=String(special?(number===1?2013:2014):number<=25?2012:number<=51?2013:number<=77?2014:2015);
  const reprint=special?(number>=4?issue:null):(second.indexOf(number)+1||null);
  return [issue,{...row,year,reprint,id:'WW-CAT-KNK-'+code,label:special?'特刊 '+number:'第 '+number+' 期',
    path:'/assets/research/travel-dolls/knk-'+code+'.jpg'}];
}));
