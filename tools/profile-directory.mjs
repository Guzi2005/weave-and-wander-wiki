import {readFileSync,writeFileSync} from 'node:fs';
import {adminCountries} from '../public/library/adm1.js';
import {regions} from '../public/library/estonian-regions.js';
const dir=new URL('../public/library/',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name+'.json',dir)));
const features=name=>read(name).features.map(f=>f.properties);
const places=[],culture={},people=new Set('汉族 蒙古族 回族 藏族 维吾尔族 苗族 彝族 壮族 布依族 朝鲜族 满族 侗族 瑶族 白族 土家族 哈尼族 哈萨克族 傣族 黎族 傈僳族 佤族 畲族 高山族 拉祜族 水族 东乡族 纳西族 景颇族 柯尔克孜族 土族 达斡尔族 仫佬族 羌族 布朗族 撒拉族 毛南族 仡佬族 锡伯族 阿昌族 普米族 塔吉克族 怒族 乌孜别克族 俄罗斯族 鄂温克族 德昂族 保安族 裕固族 京族 塔塔尔族 独龙族 鄂伦春族 赫哲族 门巴族 珞巴族 基诺族 凉山彝族 花瑶 摩梭人 革家人 穿青人 阿伊努民族'.split(' '));

for(const c of read('world-m49').countries){
 const name=c.m49Code==='156'?'中国':c.name;

 places.push([name]);
 for(const row of adminCountries[c.m49Code]?.rows||[])places.push([name,row.name]);
}
const cn=new Map();
for(const row of features('china.geo'))if(row.name)cn.set(String(row.adcode),[row.name]);
for(const row of read('china-divisions/directory'))if(cn.has(row.parent))cn.set(row.id,[...cn.get(row.parent),row.name]);
for(const folder of ['sichuan','guizhou'])for(const [parent,rows] of Object.entries(read(folder+'/directory')))for(const [id,name] of rows)cn.set(id,[...cn.get(parent),name]);
for(const row of features('china-divisions/ethnic-counties'))if(cn.has(String(row.parent.adcode)))cn.set(String(row.adcode),[...cn.get(String(row.parent.adcode)),row.name]);
for(const path of cn.values())places.push(['中国',...path]);
for(const row of read('japan-boundaries'))places.push(['日本',...(row.code==='26100'?['京都府']:[]),row.name]);
for(const row of features('lithuania-counties.geo'))places.push(['立陶宛',row.name]);
culture.中国=read('china-ethno-regions.geo').tags.map(t=>[t.level==='macro'?'地理大区':'民族志区域',t.name]);
for(const [country,key] of Object.entries({俄罗斯:'russia',波兰:'poland',白俄罗斯:'belarus'}))culture[country]=features(key+'-ethnography.geo').map(t=>[t.name]);
culture.立陶宛=features('lithuania-ethnography.geo').map(t=>[t.name]);
culture.爱沙尼亚=regions.flatMap(([,label,rows])=>[[label],...rows.map(([,name])=>[label,name])]);
for(const [en,zh] of Object.values(read('greg-groups').groups))people.add(zh||en);
writeFileSync(new URL('profile-directory.json',dir),JSON.stringify({places,culture,people:[...people]})+'\n');
