// Names follow the two published lists. Start with the red agate beside
// the pagoda and follow the string clockwise, independent of the array seam.
const common='https://www.sina.cn/news/detail/4928492279697458.html';
const bodhi='https://www.zhongguoguwan.com/putizi/zhishi/32412.html';
const bamboo='https://www.dpm.org.cn/Uploads/pdf/1566/T00051_00.pdf';
const colour='https://www.dpm.org.cn/historical/talk/204840.html';
const red=['红玛瑙','出入平安'];
const tiger=['虎眼石','康健、事业有成'];
const will=['大天意','明智、顺遂'];
const phoenix=['凤眼菩提','吉祥平安'];
const timber=['黑檀木','吉祥'];
const seed=['星月菩提','喜乐、涵养心性'];
const smooth=['无齿金刚','仁厚、兴盛'];
const cane=['金丝玉竹','澄心、安康'];
const culm=['金丝竹','竹报平安','故宫博物院 · 竹的典故',bamboo];
const readings={
  'shibazi-daci':[
    red,cane,tiger,will,['天河石','好运、财运'],['冰花摩尼籽','安康、幸福'],
    ['黑山石','财源广进'],['金刚菩提','坚毅、智勇'],phoenix,
    ['金丝菩提','自强、好运'],['红玉石','仁爱、喜庆'],timber,cane,
    ['黑玛瑙','平安'],smooth,
    ['海蓝宝','勇敢','余生静待花开吖 · 十八籽的寓意','https://www.toutiao.com/zixun/7506344287573755941/'],
    ['黄玉髓','学业有成、财运'],seed
  ],
  'shibazi-jiming':[
    red,culm,tiger,will,
    ['蓝玉髓','平静表达','首饰设计释义 · 織光沐藍','https://www.satistudio.com.tw/products/04185b85-7ff8-4cf7-8dda-ad70366c593b'],
    ['老菩提','觉悟、智慧','故宫博物院 · 菩提释义','https://www.dpm.org.cn/collection/religion/230972.html'],
    ['地图石','辨明方向','首饰设计释义 · 日立方原礦','https://www.pinkoi.com/product/tLchQ2km'],
    ['小金刚','坚毅、智勇'],phoenix,['龙眼菩提','吉庆如意','古玩网 · 菩提种类',bodhi],
    ['红石','喜庆、幸福','故宫博物院 · 红色的寓意',colour],timber,culm,
    ['随配珠','随材而异','知事南京工作室 · 珠单','https://kknews.cc/zh-sg/travel/bn5x6po.html'],
    smooth,['蓝砂石','进取、有成','当代饰品释义 · 蓝砂石','https://kknews.cc/zh-my/fashion/5m2pbll.html'],
    ['黄龙玉','吉祥兴旺','龙陵县人民政府 · 黄龙玉','https://www.longling.gov.cn/info/5634/3814859.htm'],seed
  ]
};

export function beadReadings(id,beads){
  const start=beads.findIndex(b=>b.knot);
  return readings[id].map(([name,meaning,author='白秋洁-杨杨丹吖 · 十八籽',url=common],i)=>
    ({index:(start+1+i)%beads.length,name,meaning,author,url}));
}

export function notes(id){
  const daci=id==='shibazi-daci';
  const source=daci?
    ['又 又','大慈寺 · 十八籽疑难问题解答','63f0a86c0000000013000db5','原图标有珠名。金丝玉竹穿了两颗，分别排在虎眼石和黑玛瑙之前。']:
    ['无常无果（旅行ing）','鸡鸣寺——十八籽','6438f2930000000013036cd1','原照未逐颗标名。知事南京工作室的珠单列有两颗金丝竹和一颗随机珠，不能据照片确定随机珠的材质。'];
  const museum=(file,number,title,text)=>`<a href="https://www.dpm.org.cn/collection/jewelry/${number}.html" target="_blank" rel="noreferrer">
    <img loading="lazy" referrerpolicy="no-referrer" alt="${title}" src="https://img.dpm.org.cn/Uploads/Picture/dc/${file}[1024].jpg">
    <span><small>故宫博物院 · 清</small><strong>${title}</strong>${text}</span></a>`;
  return `<section data-ai-section="node-shibazi:notes"><h2>十八籽与十八界</h2>
    <p>“十八子”按环珠的颗数得名。同一种材料可以重复使用。两款手串都另配佛塔，佛塔和绳端的两颗尾珠不计入十八颗。</p>
    <p>民间常以十八颗珠寄意佛教的“十八界”。以看见花朵为例，眼是根，花的形色是境，辨认形色的是眼识。六根各有相应的境与识，合为十八界。</p>
    <div class="sz-realms">${[['六根','眼耳鼻舌身意'],['六尘','色声香味触法'],['六识','眼耳鼻舌身意']].map(([title,chars],r)=>
      '<div><b>'+title+'</b>'+[...chars].map(c=>'<span>'+c+(r===2?'识':'')+'</span>').join('')+'</div>').join('')}</div>
    <p class="sz-credit"><a href="https://www.lingyinsi.org/detail_55_6680.html" target="_blank" rel="noreferrer">杭州灵隐寺 · 白话《六祖大师法宝坛经·付嘱品第十》</a></p>
  </section>
  <section data-ai-section="node-shibazi:${daci?'daci':'jiming'}-sources"><h2>参考资料</h2>
    <div class="sz-sources"><a href="https://www.xiaohongshu.com/explore/${source[2]}" target="_blank" rel="noreferrer">
      <img alt="本站复原图" src="/assets/node-styles/${id}.webp">
      <span><small>${source[0]} · 配图为本站复原</small><strong>${source[1]}</strong>${source[3]}</span></a>
    ${museum('23125','231466','碧玺珠翠手串','十八颗碧玺珠之间另穿两颗翠质结珠，其中一颗下接佛塔。')}
    ${museum('15892','232169','翠十八子手串','十八颗翠珠配粉色碧玺结珠。清宫手串中也有以单一材质穿成的十八子。')}</div>
  </section>`;
}
