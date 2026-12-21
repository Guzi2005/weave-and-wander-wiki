import {validISBN} from './book-archive.js';

const isbnLabel=/^ISBN(?:[- ]?(10|13))?(?=$|[（( ])/i;
const introLabel=/^(?:内容简介|补充简介|简介)$/;
export function parseSheet(text,fields,book){
  const rows=[],values=[],pending=fields.map((f,i)=>({...f,i}));
  let intro=null;
  for(const raw of text.split('\n')){
    if(intro!==null){intro+='\n'+raw;continue;}
    if(/^(?:  |\t)/.test(raw)&&rows.length){
      rows.at(-1)[1]+='\n'+raw.replace(/^(?:  |\t)/,'');continue;
    }
    if(!raw.trim())continue;
    const match=/^([^：:\t]+)[：:\t](.*)$/.exec(raw);
    if(!match||!match[1].trim())throw Error('请按「栏名：内容」填写，续行请缩进两格。');
    const label=match[1].trim(),value=match[2].trim();
    if(book&&introLabel.test(label)){intro=value;continue;}
    if(!value)throw Error('请补全「'+label+'」的内容。');
    rows.push([label,value]);
  }
  const added=[];
  for(const [name,value] of rows){
    const index=pending.findIndex(f=>f.label===name);
    if(index!==-1){
      const [field]=pending.splice(index,1);
      values[field.i]=value===field.value.trim()?field.value:value;
      continue;
    }
    if(!book)throw Error('无法新增「'+name+'」，请保留原栏名。');
    if(name==='档案编号')throw Error('档案编号由系统管理。');
    added.push([name,value]);
  }
  if(pending.length)throw Error('请保留原有栏位「'+pending[0].label+'」。');
  return {values,extra:book?{rows:added,intro:(intro||'').trim()}:undefined};
}

export function checkNumber(label,value){
  const type=isbnLabel.exec(label);
  if(!type)return '';
  const digits=value.replace(/[\s-]/g,'').toUpperCase();
  if(!validISBN(digits)||type[1]&&Number(type[1])!==digits.length)return '请核对书号位数和校验位，每行填写一个书号。';
  return 'ISBN-'+digits.length;
}
