import {kamonVariantCode,patternCode} from '../public/library/pattern-code.js';
import {websiteCode} from '../public/library/website-code.js';

export function kamonChildren(records,existing,root){
  const byCode=new Map(existing.filter(x=>x.编号).map(x=>[x.编号,x]));
  const aliases=new Set(records.filter(r=>r.collection_id==='jp_sakura'&&r.blackSilkNumber).map(r=>r.blackSilkNumber));
  const rows=[];
  for(const r of records.filter(x=>x.blackSilk)){
    const family=byCode.get(patternCode(r.id));
    if(!family)throw Error('缺少纹系 '+r.id);
    r.blackSilk.variants.forEach(([number,name,image],index)=>{
      if(r.collection_id==='jp_sakura'&&aliases.has(number))return;
      rows.push({编号:kamonVariantCode(r,index),纹样名:name,父记录:[{id:family.record_id}],
        层级:'单纹',分类:r.blackSilk.tags.join('、'),品类:'纹样',地域:'日本',
        原站序号:number,图版:String(index+1),来源编号:websiteCode(r.source.site_id),出处:r.source.site,
        关联站点:family.关联站点,来源链接:r.source.url,图片链接:image||'https://www.black-silk.com/kamon/'+number+'.jpg',
        Wiki链接:root+'#/asset/images-'+encodeURIComponent(r.id)+'?no='+number+'&slot='+(index+1)});
    });
  }
  if(new Set(rows.map(x=>x.编号)).size!==rows.length)throw Error('家纹编号重复');
  return rows;
}
