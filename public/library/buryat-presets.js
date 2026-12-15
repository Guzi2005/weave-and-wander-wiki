export const rainLook=Object.freeze({
  top:'chaobu',bottom:'chaobu',hat:'yuden',shoes:'basic',
  yudenMode:'back',braidStyle:'double-front',hairColor:'#211c20'
});
export const yudenModes = [
  ['chin','颌下系合'], ['open','自然垂耳'], ['rolled','翻檐露耳'],
  ['front','前额系结'], ['back','后脑系结'], ['neck','后披挂颈']
];
export const rainSets = [
  ['black','玄黑宝蓝','#171820','#343540','#2354bd','图 1–6'],
  ['lake','靛青湖蓝','#164466','#307397','#3789cb','图 13'],
  ['navy','藏蓝翠绿','#19283e','#24242c','#258758','图 14'],
  ['grey','烟灰深蓝','#524f50','#243c68','#24478a','图 17'],
  ['purple','墨紫玫红','#231826','#862448','#ce2369','图 12'],
  ['green','墨绿藏青','#163e35','#19283e','#293e68','文献配色推演']
].map(([id,label,color,trim,cord,source])=>({id,label,source,params:{color,trim,cord}}));
export const rainSet = id => rainSets.find(set=>set.id===id)||rainSets[0];
export const photoLink='https://www.xiaohongshu.com/discovery/item/6b1df6d800000000140200d6?source=webshare&xhsshare=pc_web&xsec_token=LBW4ilpc3UZJx7ygcbc7q2J7k-LtJZjNgdJaAVC8CyL6A=&xsec_source=pc_share';
export const buryatSources = {
  paper:'https://fliphtml5.com/mwjca/bfmz/2021-Nomadic-Studies-28/#p=59',
  rain:'https://nmgqq.com.cn/quqinggailan/neimengguyinxiang/qita/2024-09-23/32183.html',
  hat:'https://inews.nmgnews.com.cn/system/2009/11/28/010333785.shtml',
  silk:'https://collection.ethnomuseum.ru/entity/OBJECT/752621'
};

export function yudenPalette(id){
  const set=rainSet(id);
  return {...set.params,lining:set.id==='black'?'#292836':set.params.color,
    cord:set.id==='black'?'#20212b':set.params.cord,tassel:set.id!=='black'};
}
