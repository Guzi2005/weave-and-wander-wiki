import countries from '../public/library/world-m49.json' with {type:'json'};
import japan from '../public/library/japan-boundaries.json' with {type:'json'};
import russia from '../public/library/russia-directory.json' with {type:'json'};
import {adminCountries,divisionHref} from '../public/library/adm1.js';
import {dollTags} from '../public/library/doll-tags.js';

// 原刊期号，不按再版顺序。末列仅作现代定位参照，不表示历史省界或族群分布范围。
const issues=new Map(`
001 俄罗斯 莫斯科省 MOS
002 俄罗斯 科斯特罗马省 KOS
003 北高加索 卡拉恰伊人 KC
004 乌克兰 基辅省 UA-32
005 俄罗斯 阿尔汉格尔斯克省 ARK
006 俄罗斯 普斯科夫省 PSK
007 俄罗斯 卡尔梅克人 KL
008 白俄罗斯 明斯克省 BY-MI
009 俄罗斯 斯摩棱斯克省 SMO
010 俄罗斯 沃罗涅日省 VOR
011 西伯利亚 布里亚特人 BU
012 乌兹别克斯坦 乌兹别克
013 俄罗斯 圣彼得堡省 SPE
014 俄罗斯 沃洛格达省 VLG
015 高加索 奥塞梯人 SE
016 蒙古 蒙古
017 俄罗斯 梁赞省 RYA
018 俄罗斯 彼尔姆省 PER
019 俄罗斯 巴什基尔人 BA
020 亚美尼亚 亚美尼亚
021 俄罗斯 卡卢加省 KLU
022 俄罗斯 斯塔夫罗波尔省/顿河哥萨克 STA
023 土库曼斯坦 土库曼
024 摩尔多瓦 摩尔多瓦
025 俄罗斯 诺夫哥罗德省 NGR
026 俄罗斯 图拉省 TUL
027 俄罗斯 楚瓦什人 CU
028 哈萨克斯坦 哈萨克
029 俄罗斯 坦波夫省 TAM
030 俄罗斯 雅罗斯拉夫尔省 YAR
031 俄罗斯 鞑靼族 TA
032 阿塞拜疆 阿塞拜疆
033 俄罗斯 奔萨省 PNZ
034 俄罗斯 奥廖尔省 ORL
035 西西伯利亚 汉特人 KHM
036 拉脱维亚 拉脱维亚
037 俄罗斯 托木斯克省/旧礼仪派 TOM
038 俄罗斯 库尔斯克省 KRS
039 东北欧 卡累利阿 KR
040 格鲁吉亚 格鲁吉亚
041 俄罗斯 辛比尔斯克省 ULY
042 俄罗斯 弗拉基米尔省 VLA
043 俄罗斯 哈卡斯 KK
044 立陶宛 立陶宛
045 俄罗斯 萨马拉省 SAM
046 俄罗斯 奥伦堡哥萨克 ORE
047 西伯利亚 鄂温克人 KYA
048 吉尔吉斯斯坦 吉尔吉斯
049 俄罗斯 叶尼塞省 KYA
050 俄罗斯 特维尔省 TVE
051 俄罗斯 楚科奇 CHU
052 俄罗斯 马里族 ME
053 俄罗斯 伊尔库茨克 IRK
054 俄罗斯 萨拉托夫省 SAR
055 俄罗斯 阿斯特拉罕省 AST
056 塔吉克斯坦 塔吉克
057 俄罗斯 托博尔斯克省 TYU
058 俄罗斯 下诺夫哥罗德省 NIZ
059 俄罗斯 莫尔多瓦人 MO
060 爱沙尼亚 爱沙尼亚
061 俄罗斯 奥洛涅茨省 KR
062 波兰 波兰
063 克里米亚 克里米亚鞑靼人 UA-43
064 伏尔加河流域 伏尔加德意志人 SAR
065 俄罗斯 乌德穆尔特 UD
066 白俄罗斯 维捷布斯克省 BY-VI
067 - 罗姆人 area-150
068 俄罗斯 涅涅茨人 NEN
069 俄罗斯 维亚特卡省 KIR
070 塞尔维亚 塞尔维亚
071 俄罗斯 别尔哥罗德省 BEL
072 俄罗斯 科米人 KO
073 东欧 犹太人 area-151
074 乌克兰 利沃夫省 UA-46
075 俄罗斯 图瓦 TY
076 黑龙江流域 阿穆尔哥萨克 AMU
077 保加利亚 保加利亚
078 俄罗斯 雅库特 SA
079 芬兰 芬兰
080 - 哥萨克/涅克拉索夫哥萨克 STA
081 高加索 列兹金人 DA,阿塞拜疆
082 斯洛伐克 斯洛伐克
083 俄罗斯 纳盖巴克人 CHE
084 俄罗斯 摩尔曼斯克州/萨米人 MUR
085 希腊 希腊
086 乌克兰 扎波罗热哥萨克 UA-23
087 黑龙江流域 那乃人 KHA
088 俄罗斯远东 尼夫赫人 SAK,KHA
089 斯洛文尼亚 斯洛文尼亚
090 北高加索 卡巴尔达人 KB
091 俄罗斯 科米－彼尔米亚克人 PER
092 波斯尼亚和黑塞哥维那 波斯尼亚
093 白俄罗斯 莫吉廖夫省 BY-MA
094 高加索 阿布哈兹 GE-AB
095 俄罗斯 阿尔泰 AL
096 巴尔干半岛 马其顿 北马其顿
097 乌拉尔河流域 乌拉尔哥萨克 KZ-ZAP
098 北高加索 诺盖人 DA
099 俄罗斯远东 乌德盖人 PRI
100 俄罗斯 恩加纳桑人 KYA
S1 俄罗斯 莫斯科省 MOS
S2 乌克兰 基辅省 UA-32
S3 北高加索 切尔克斯人 KC
S4 摩尔多瓦 摩尔多瓦
S5 哈萨克斯坦 哈萨克
S6 - 哥萨克 ROS
`.trim().split('\n').map(line=>{const [key,...data]=line.split(' ');return [key,data]}));

const codes=new Map(countries.countries.map(row=>[row.name,row.m49Code]));
codes.set('中国','156');
const republics={摩尔达维亚:'摩尔多瓦',乌兹别克:'乌兹别克斯坦',哈萨克:'哈萨克斯坦',吉尔吉斯:'吉尔吉斯斯坦',塔吉克:'塔吉克斯坦',土库曼:'土库曼斯坦'};
const communities={阿塞拜疆人:'阿塞拜疆',格鲁吉亚人:'格鲁吉亚',巴什基尔人:'俄罗斯',布里亚特人:'西伯利亚',车臣人:'北高加索',卡巴尔达人:'北高加索',卡尔梅克人:'俄罗斯',奥塞梯人:'高加索',巴伐利亚:'德国','施普雷森林（Spreewald）':'德国',诺曼底:'法国','萨米地区（Sápmi，北欧）':'北欧'};
const refs={巴什基尔人:'BA',巴什基尔族:'BA',布里亚特人:'BU',车臣人:'CE',车臣族:'CE',卡巴尔达人:'KB',卡尔梅克人:'KL',马里族:'ME',乌德穆尔特:'UD',南乌德穆尔特:'UD',北乌德穆尔特:'UD'};
function locator(locator,label,path){
  return {locator,label,href:'#/region/'+path};
}
function russian(code){
  const id='RU-'+code;
  return locator(id,russia.find(row=>row.id===id).name,'world-643/adm1/'+id.toLowerCase());
}
function country(name){
  const code=codes.get(name);
  return code&&locator('world-'+code,name,'world-'+code);
}
// 现代参照用于导航，不能据此反推产地或文化边界。跨地区人偶另标语境。
// 015 https://www.culture.ru/objects/2811/svadebnyi-obryad-severnykh-osetin
// 047 https://www.culture.ru/institutes/10352/evenkiiskii-kraevedcheskii-muzei
// 064 https://www.culture.ru/institutes/2942/engelsskii-kraevedcheskii-muzei
// 067 https://www.coe.int/en/web/congress/focus-roma-and-travellers
// 073 分期目录与正文明确为东欧。096 分期正文介绍 Galičnik 的婚礼。
// 080 https://artmuseum26.ru/news/620/
// 097 https://e-history.kz/ru/historical-education/show/12915
// S3 https://www.culture.ru/objects/2908/tradiciya-muzhskogo-mnogogolosnogo-peniya-s-burdonom-u-adygov
// S6 分期正文介绍顿河哥萨克。https://www.culture.ru/objects/2866/sovremennye-voinskie-ritualy-i-chinoposledovaniya-donskikh-kazakov
const contexts=new Set(['015','047','064','080','096','097','S3','S6']);
const adminCodes={UA:'804',GE:'268',BY:'112',KZ:'398'};
function mapReference(code){
  if(code==='area-150'||code==='area-151'){
    const east=code==='area-151';
    return {locator:code,label:east?'东欧':'欧洲',href:'#/atlas',
      caption:east?'服饰区域参照':'罗姆人文化背景 · 未定具体地域'};
  }
  const m49=adminCodes[code.split('-')[0]];
  if(!m49)return country(code)||russian(code);
  const row=adminCountries[m49].rows.find(r=>r.id===code);
  return {locator:code,label:row.name,href:divisionHref(m49,row),adminCountry:m49};
}
function locate(regions,leaf,reference){
  if(leaf==='苏格兰')return [locator('GB-SCT','苏格兰','world-826/adm1/gb-sct')];
  if(reference)return reference.split(',').map(mapReference);
  if(regions[0]==='苏联')return [country(republics[leaf]||leaf)];
  if(regions.includes('贵州'))return [locator('520000','贵州省','520000')];
  if(regions[0]==='日本'){
    const name=leaf.replace(/^四国·/,'').split('·')[0];
    const row=japan.find(r=>r.name===name||r.name.replace(/[府县都]$/,'')===name||r.name.startsWith(regions[1]||'—'));
    if(row)return [locator('JP-'+row.code,row.name,'world-392-'+row.code)];
  }
  return regions.map(country);
}

export function prepareDoll(record){
  const o=record.museumObject,c=o.catalog;
  let leaf=record.culture?.text,regions=c?.regions||[],reference;
  if(c?.id==='knk'){
    const [area,path,ref]=issues.get(record.id.split('-').at(-1));
    regions=c.regions=area==='-'?[]:[area];
    c.culturePath=path.split('/');
    leaf=c.culturePath.at(-1);
    record.culture={text:leaf};
    reference=ref;
  }else if(!regions.length&&leaf){
    const parent=communities[leaf]||(codes.has(leaf)&&leaf);
    if(parent)regions=(c||o).regions=[parent];
  }
  if(!leaf)return record;
  if(c&&regions[0]==='日本'&&leaf==='德岛')c.regions=regions=['日本','德岛'];
  if(c&&regions[0]==='俄罗斯'&&leaf==='乌德穆尔特')c.regions=regions=['俄罗斯','乌德穆尔特'];
  // A catalogue may name both a province and a more specific locality.
  if(c&&!c.culturePath&&!o.cultures&&regions.length===1){
    const parent=leaf.split('·')[0].trim();
    if(leaf.includes('·')&&parent!==regions[0]&&!['冲绳','纪伊'].includes(parent))c.culturePath=[parent,leaf];
    if(leaf.startsWith('爱沙尼亚 · Hiiumaa'))c.culturePath=['希乌马岛',leaf];
  }
  const places=locate(regions,leaf,reference||refs[leaf]).filter(Boolean);
  if(c?.id==='knk'&&contexts.has(record.id.split('-').at(-1))){
    for(const place of places)place.caption='相关地区参照';
  }
  if(places.length&&!record.source.regionHref){
    record.source.places=[...(record.source.places||[]),...places];
  }
  record.tagIds=[...new Set([...record.tagIds.filter(id=>!id.startsWith('doll-culture-')),...dollTags(record).map(t=>t.id)])];
  return record;
}
