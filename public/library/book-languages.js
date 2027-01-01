// ISO 639-2/T. Accept older bibliographic aliases and local catalog labels on input.
// https://www.loc.gov/standards/iso639-2/php/code_list.php
const languages=[
  'zho 中文 zh chi 汉 汉文 汉语 中 中國語 漢語 漢文 繁体 简体 简体中文 繁体中文 chinese',
  'eng 英语 en 英 英文 english','jpn 日语 ja 日 日文 japanese','rus 俄语 ru 俄 俄文 russian',
  'mon 蒙古语 mn 蒙古文 蒙文 蒙语 mongolian','chv 楚瓦什语 cv 楚瓦什文',
  'ces 捷克语 cs cze czech','pol 波兰语 pl 波兰文 polish',
  'slk 斯洛伐克语 sk slo slovak','hrv 克罗地亚语 hr croatian','slv 斯洛文尼亚语 sl slovenian',
  'ukr 乌克兰语 uk ukrainian','hun 匈牙利语 hu hungarian','bul 保加利亚语 bg bulgarian',
  'srp 塞尔维亚语 sr serbian','sqi 阿尔巴尼亚语 sq alb albanian','tur 土耳其语 tr turkish',
  'ell 希腊语 el gre greek','nld 荷兰语 nl dut dutch','ron 罗马尼亚语 ro rum romanian',
  'swe 瑞典语 sv swedish','lav 拉脱维亚语 lv latvian','uzb 乌兹别克语 uz uzbek',
  'hye 亚美尼亚语 hy arm armenian','wen 索布语 sorbian','rue 卢森尼亚语 rusyn','tat 鞑靼语 tt tatar','chm 马里语 mari','wym 维拉莫维采语 vilamovian','sh 塞尔维亚克罗地亚语','bel 白俄罗斯语 be 白俄罗斯文','deu 德语 de ger 德文 german',
  'fra 法语 fr fre 法文 french','kor 韩语 ko 韩文 朝鲜文 朝鲜语','spa 西班牙语 es 西班牙文 spanish',
  'ita 意大利语 it 意大利文','est 爱沙尼亚语 et estonian','lit 立陶宛语 lt lithuanian','uig 维吾尔语 ug 维吾尔文',
  'bod 藏语 bo tib 藏文','bua 布里亚特语 布里亚特文','vie 越南语 vi','msa 马来语 ms may'
];
const aliases=new Map();
export const bookLanguageOptions=languages.map(line=>{
  const [code,name,...keys]=line.split(' ');
  const entry={code,name};
  for(const key of [code,name,...keys])aliases.set(key,entry);
  return entry;
});

export function bookLanguages(record,entry={}){
  const inputs=[record.source?.language,record.language,record.dc?.language,
    ...Array.from(String(record.notes||'').matchAll(/^(?:语言|语种)[：:]\s*(.+)$/gm),m=>m[1]),
    ...(entry.facts||[]).filter(([key])=>['语言','语种'].includes(key)).map(row=>row[1])].flat().filter(Boolean);
  if(!inputs.length&&record.bookTitles?.language)inputs.push(record.bookTitles.language);
  const result=new Map();
  for(const raw of inputs){
    const value=String(raw).trim().replace(/^(?:中英|汉英|中日)(?:文|双语)?$/,m=>'中、'+m[1]);
    for(const token of value.split(/[、，,;；\/+\s]+/).filter(Boolean)){
      const lang=aliases.get(token.toLowerCase())||aliases.get(token.toLowerCase().split(/[-_]/)[0]);
      if(lang)result.set(lang.code,lang);
      else result.set(token,{name:token,code:null});
    }
  }
  return [...result.values()].sort((a,b)=>Number(b.code==='zho')-Number(a.code==='zho'));
}
