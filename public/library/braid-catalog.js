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
  return {id,label,style,parameters:{...base,style,braid_count:counts[style],
    ...(['single','double'].includes(style)&&changes.weave_mode!=='ponytail'
      ?{gather_nape:true,attachment_azimuth:style==='single'?135:133,attachment_elevation:-24}:{}),...changes}};
}
// Same head-local braid recipe for the standalone robe, wardrobe and hair editor.
export const frontTwinBraid={
  ...base,style:'double',braid_count:2,drape:'front',length:.89,taper:.36,
  attachment_azimuth:131,attachment_elevation:-24,gather_nape:true,
  '发色':'#211c20','辫半宽 / m':.043,'径向厚度 / m':.028,'交叉节距 / m':.235,
  fall_spread:.209,fall_wave:.21,pitch_bias:.16,
  tie_style:'plain',tie_color:'#332c31',tie_position:.85,tie_loose:true,tie_width:.008,tie_wraps:3
};
// Simuna is a recipe for the shared back plait. Its pre-migration shape
// and strand paths are frozen in assets/node-styles/snapshots/simuna-braid-v1.*.
export const simunaBraid={
  ...base,style:'single',braid_count:1,drape:'back',gather_nape:true,
  attachment_azimuth:180,attachment_elevation:-24,fall_spread:.036,fall_wave:.14,
  length:.71,taper:.32,'发色':'#47322b','辫半宽 / m':.051,'径向厚度 / m':.027,
  '交叉节距 / m':.238,'交叉相位 / °':22,tie_style:'plain',tie_loose:true,
  tie_width:.009,tie_color:'#382322',tie_wraps:2,tie_position:.84
};
// Rebuild the short, full twin braids from the legacy paper doll on this avatar.
export const dollTwinBraid={...frontTwinBraid,'发色':'#49352c','辫半宽 / m':.054,
  '径向厚度 / m':.034,'交叉节距 / m':.285,length:.74,fall_spread:.196,tie_position:.82};
export const mosuoCrown={
  ...base,style:'crown',braid_count:1,crown_profile:1,'圈数':2,'辫半宽 / m':.128,
  '交叉节距 / m':.35,'径向厚度 / m':.062,'发色':'#29252b'
};
export function braidFamilies(nodes){
  const crown=nodes.map(row=>({...row,style:'crown',parameters:{...base,style:'crown',braid_count:1,...row.parameters}}));
  const yak=crown.findIndex(v=>v.id==='double-yak');
  if(yak>=0)crown.splice(yak+1,0,preset('crown','double-mosuo','摩梭套装 · 双盘辫原式',mosuoCrown));
  const families=[
    ['crown','盘辫','double-yak',crown],
    ['single','单辫','single-classic',[
      preset('single','single-classic','身前三股单麻花',{drape:'front','辫半宽 / m':.057,'交叉节距 / m':.31,tie_style:'plain',tie_loose:true,tie_position:.86,tie_width:.014,tie_color:'#392d32'}),
      preset('single','single-back','背垂松编长辫',{drape:'back',attachment_azimuth:180,attachment_elevation:-24,
        length:1.26,'发色':'#653a2a','交叉节距 / m':.42,fall_spread:0,puffiness:.28,pitch_bias:.36,
        tie_style:'plain',tie_position:.88,tie_color:'#825037',tie_loose:true}),
      preset('single','single-simuna','Simuna · 西穆纳单辫',simunaBraid),
      preset('single','single-ponytail','单马尾',{weave_mode:'ponytail',length:.85,taper:.7}),
      preset('single','single-reverse','反编单麻花',{weave_mode:'reverse',puffiness:.4}),
      preset('single','single-fish','鱼骨辫',{weave_mode:'fishtail','编织股数':6,'交叉节距 / m':.12})]],
    ['double','双辫','double-classic',[
      preset('double','double-classic','背垂双麻花',{drape:'back','辫半宽 / m':.052,'交叉节距 / m':.28,tie_style:'plain',tie_loose:true,tie_position:.86,tie_width:.012,tie_color:'#392d32'}),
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
