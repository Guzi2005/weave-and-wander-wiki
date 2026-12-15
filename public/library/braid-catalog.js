const previewDir='/assets/node-styles/previews/';
export const braidCover=id=>previewDir+encodeURIComponent(id)+'.webp';

const base={
  '圈数':1,'编织股数':3,'辫半宽 / m':.075,'交叉节距 / m':.18,'径向厚度 / m':.042,
  '发色':'#352930','单股粗细倍率':1,'交叉相位 / °':0,'纤维纹理强度':.5,
  weave_mode:'classic',length:.95,taper:.36,puffiness:0,feed_mask:0,
  ribbon_slot:-1,ribbon_color:'#ab454d',ribbon_tail:0,bundle_tie:0
};
function preset(style,id,label,changes={}){
  const counts={single:1,double:2,array:24,scalp:2,crown:1,bun:1,wreath:1};
  return {id,label,style,parameters:{...base,style,braid_count:counts[style],...changes}};
}
// Same head-local braid recipe for the standalone robe, wardrobe and hair editor.
export const frontTwinBraid={
  ...base,style:'double',braid_count:2,drape:'front',length:1.02,taper:.40,
  '发色':'#211c20','辫半宽 / m':.039,'径向厚度 / m':.029,'交叉节距 / m':.22,
  fall_spread:.183,fall_wave:.22,pitch_bias:.22,
  tie_style:'plain',tie_color:'#38343a',tie_position:.89,tie_loose:true,tie_width:.012,tie_wraps:2
};
export function braidFamilies(nodes){
  const crown=nodes.map(row=>({...row,style:'crown',parameters:{...base,style:'crown',braid_count:1,...row.parameters}}));
  const families=[
    ['crown','盘辫','double-yak',crown],
    ['single','单辫','single-classic',[
      preset('single','single-classic','身前三股单麻花',{drape:'front','辫半宽 / m':.065,'交叉节距 / m':.34}),
      preset('single','single-back','背垂松编长辫',{drape:'back',attachment_azimuth:180,attachment_elevation:6,
        length:1.26,'发色':'#653a2a','交叉节距 / m':.42,fall_spread:0,puffiness:.28,pitch_bias:.36,
        tie_style:'plain',tie_position:.88,tie_color:'#825037',tie_loose:true}),
      preset('single','single-ponytail','单马尾',{weave_mode:'ponytail',length:.85,taper:.7}),
      preset('single','single-reverse','反编单麻花',{weave_mode:'reverse',puffiness:.4}),
      preset('single','single-fish','鱼骨辫',{weave_mode:'fishtail','编织股数':6,'交叉节距 / m':.12})]],
    ['double','双辫','double-classic',[
      preset('double','double-classic','背垂双麻花',{drape:'back','辫半宽 / m':.057,'交叉节距 / m':.30}),
      preset('double','double-front','身前双麻花',frontTwinBraid),
      preset('double','double-ponytail','双马尾',{weave_mode:'ponytail',length:.78,taper:.66}),
      preset('double','double-ribbon','丝带双麻花',{ribbon_slot:1,ribbon_tail:.32,ribbon_color:'#c85952'}),
      preset('double','double-twist','双束扭辫',{weave_mode:'twist','编织股数':2})]],
    ['scalp','贴头编辫','scalp-feed',[
      preset('scalp','scalp-feed','贴头渐进加股',{feed_mask:1}),
      preset('scalp','scalp-reverse','贴头反编',{weave_mode:'reverse',feed_mask:.8,puffiness:.2})]],
    ['wreath','环头冠辫','wreath-classic',[
      preset('wreath','wreath-classic','单圈冠辫',{'发色':'#865338','圈数':1,'辫半宽 / m':.063,taper:.18}),
      preset('wreath','wreath-double','双圈冠辫',{'发色':'#a98152','圈数':2,'辫半宽 / m':.049,taper:.18})]],
    ['array','阵列细辫','array-loose',[
      preset('array','array-loose','垂落细辫',{braid_count:24,'辫半宽 / m':.048,'径向厚度 / m':.022}),
      preset('array','array-tied','细辫末端扎拢',{braid_count:36,bundle_tie:.8,'辫半宽 / m':.044,'径向厚度 / m':.018})]]
  ];
  return families.filter(([, , ,variants])=>variants.length).map(([style,title,preferred,variants])=>{
    const initial=variants.some(v=>v.id===preferred)?preferred:variants[0].id;
    return {style,title,kind:'nodes',id:style==='crown'?'node-braid':'node-braid-'+style,initial,cover:braidCover(initial),variants};
  });
}

export const bunAccessory={id:'node-bun',kind:'nodes',style:'bun',title:'盘发发髻',initial:'bun-coil',cover:braidCover('bun-coil'),variants:[
  preset('bun','bun-coil','圆盘髻',{'圈数':3,'辫半宽 / m':.067,bun_depth:.16,taper:.2}),
  preset('bun','bun-flat','小盘髻',{'圈数':2,'辫半宽 / m':.054,bun_depth:.11,taper:.25})
]};
