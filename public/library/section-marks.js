// 标注偏移与 DOM Range 一样按 UTF-16 计算。传输纯文本、范围和受限的来源字段。
export function webSource(value){
  try{
    const u=new URL(value);
    return typeof value==='string'&&value.length<=3000&&['https:','http:'].includes(u.protocol)&&!!u.hostname&&!u.username&&!u.password;
  }catch{return false;}
}
export function validMarks(marks,changes){
  if(marks===undefined)return true;
  if(!Array.isArray(marks)||marks.length>500)return false;
  const fields=new Map(changes.map(([i,,text])=>[i,text]));
  const sources=new Map();
  return marks.every(mark=>{
    if(!mark||typeof mark!=='object')return false;
    const {i,start,end,kind,source}=mark;
    if(!fields.has(i)||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<=start||end>fields.get(i).length)return false;
    if(kind!=='citation')return ['bold','italic','quote','highlight'].includes(kind)&&source===undefined;
    if(!source||typeof source.id!=='string'||!/^[a-z0-9-]{1,80}$/i.test(source.id)
      ||typeof source.title!=='string'||!source.title.trim()||source.title.length>500
      ||typeof source.locator!=='string'||source.locator.length>500)return false;
    const signature=JSON.stringify(source);
    if(sources.has(source.id)&&sources.get(source.id)!==signature)return false;
    sources.set(source.id,signature);
    return source.bookId!==undefined
      ? typeof source.bookId==='string'&&/^[\w.-]{1,180}$/.test(source.bookId)&&!!source.locator.trim()&&source.url===undefined
      : webSource(source.url);
  });
}

// 输入、粘贴或撤销时以最长公共前后缀界定替换区，完整删掉的选区不再保留脚注。
export function moveMarks(marks,i,before,after){
  if(before===after)return marks;
  let left=0,right=0;
  const min=Math.min(before.length,after.length);
  while(left<min&&before[left]===after[left])left++;
  while(right<min-left&&before[before.length-right-1]===after[after.length-right-1])right++;
  const cut=before.length-right,delta=after.length-before.length;
  return marks.flatMap(mark=>{
    if(mark.i!==i||mark.end<=left)return [mark];
    if(mark.start>=cut)return [{...mark,start:mark.start+delta,end:mark.end+delta}];
    if(mark.start>=left&&mark.end<=cut)return [];
    const start=Math.min(mark.start,left),end=mark.end>cut?mark.end+delta:cut+delta;
    return start<end?[{...mark,start,end}]:[];
  });
}

export function toggleMark(marks,ranges,kind){
  const removing=ranges.every(r=>marks.some(m=>m.kind===kind&&m.i===r.i&&m.start<=r.start&&m.end>=r.end));
  for(const {i,start,end} of ranges){
    let a=start,b=end;
    marks=marks.flatMap(m=>{
      if(m.kind!==kind||m.i!==i||m.end<start||m.start>end)return [m];
      if(removing)return [...(m.start<start?[{...m,end:start}]:[]),...(m.end>end?[{...m,start:end}]:[])];
      a=Math.min(m.start,a);b=Math.max(m.end,b);return [];
    });
    if(!removing)marks.push({i,start:a,end:b,kind});
  }
  return marks;
}
