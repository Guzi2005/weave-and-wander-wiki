import ethnicA from '../public/library/research/ethnic-a.json' with {type:'json'};
import ethnicB from '../public/library/research/ethnic-b.json' with {type:'json'};
import provinces from '../public/library/research/provinces.json' with {type:'json'};
import ningbo from '../public/library/china-divisions/ningbo.json' with {type:'json'};
import directory from '../public/library/china-divisions/directory.json' with {type:'json'};
import sichuan from '../public/library/sichuan/directory.json' with {type:'json'};
import guizhou from '../public/library/guizhou/directory.json' with {type:'json'};
import {ethnicBranches} from '../public/library/ethnic-branches.js';
import areaParents from './china-ich-areas.json' with {type:'json'};

// 县名未设词条时，按统计区划回溯到已有的地市。旧地名保留原文，另列今属地。
// https://github.com/modood/Administrative-divisions-of-China/blob/master/dist/pca-code.json
const people=[...ethnicA,...ethnicB,...ethnicBranches];
const regions=new Map([...provinces,...directory,...ningbo].map(r=>[r.id,r]));
for(const tree of [sichuan,guizhou]){
  for(const [parent,children] of Object.entries(tree)){
    for(const [id,name] of children)regions.set(id,{id,name,parent});
  }
}

// 只据项目名与各子项官方档案中对应的传承群体标引。同号项目的介绍常合并多地材料。
const byProject={
  14305:['白族'],23758:['藏族'],14177:['汉族','藏族'],14338:['白族'],
  23540:['蒙古族'],14199:['哈萨克族'],23736:['回族','汉族'],
  14293:['维吾尔族'],14294:['维吾尔族'],14295:['哈萨克族'],
  14301:['苗族','布依族'],14476:['维吾尔族'],14490:['侗族'],
  14497:['瑶族'],14498:['布依族'],14501:['蒙古族'],14506:['回族'],
  23545:['凉山彝族'],14483:['凉山彝族'],15326:['凉山彝族'],14332:['凉山彝族'],
  15042:['汉族'],15043:['汉族'],23630:['汉族']
};
const evidence={
  23758:'https://www.xizang.gov.cn/xwzx_406/qxxw/201812/t20181217_27404.html',
  14177:'https://www.huangzhong.gov.cn/html/g/5832.html',
  14338:'https://www.ynxc.gov.cn/html/2024/zhanlanhuodongxinxi_0116/2015.html',
  15042:'https://www.jsstb.gov.cn/whyc/201301/t20130122_3569916.htm',
  15043:'https://huian.gov.cn/zjha/whly/mswh/201904/t20190409_2043032.htm',
  23630:'https://wlj.ganzhou.gov.cn/whgdxwcblyj/c103382/202012/f705a8c2c3494457a011de18b1a9c06c.shtml'
};

export function tagChinaCatalog(catalog){
  const labels={};
  for(const row of catalog.entries){
    if(row.area==='新疆生产建设兵团农六师')row.provinceIds=['650000'];
    const name=row.title.replace(/苗绣/g,'苗族刺绣').replace(/花瑶挑花/g,'瑶族挑花');
    const extra=byProject[row.id]||[];
    row.ethnicIds=people.filter(p=>name.includes(p.name)||extra.includes(p.name)).map(p=>{
      labels[p.id]=p.name;
      return p.id;
    });
    if(['13995','13997'].includes(row.id)){
      row.ethnicIds.push('ethnic-huayao');
      labels['ethnic-huayao']='花瑶';
    }
    if(evidence[row.id])row.ethnicSource=evidence[row.id];
    const ids=new Set(row.provinceIds);
    for(const province of row.provinceIds){
      const local=[...regions.values()].filter(r=>r.parent&&r.id.startsWith(province.slice(0,2))&&row.area.includes(r.name));
      const fallback=areaParents[row.area];
      if(!local.length&&fallback)local.push(regions.get(fallback));
      for(const r of local){
        if(!r||!r.id.startsWith(province.slice(0,2)))throw Error('地域不匹配 '+row.area);
        ids.add(r.parent);
        ids.add(r.id);
      }
    }
    row.regionIds=[...ids];
    for(const id of ids)labels[id]=regions.get(id).name;
  }
  catalog.tagNames=labels;
  return catalog;
}
