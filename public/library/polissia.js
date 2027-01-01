const region='https://www.encyclopediaofukraine.com/display.asp?linkpath=pages%5CP%5CO%5CPolisia.htm';
export function polissiaMap(){
  return `<template data-source-site><div class="rm-toc-site" data-polissia-map>
    <small>实物来源地区</small>
    <a href="#/region/world-804"><img style="display:block;width:100%;max-width:260px;height:auto" src="/assets/research/polissia/locator.svg" alt="乌克兰西北部区域示意">
      乌克兰　西波利西亚</a>
    <small>仅示意大致范围，村镇未详。<a href="${region}" target="_blank" rel="noreferrer">地理依据 ↗</a></small>
  </div></template>`;
}
export function polissiaDetails(r,escape){
  const cite=label=>'<a target="_blank" rel="noreferrer" href="'+escape(r.source.url)+'">'+label+' ↗</a>';
  const section=(key,title,body)=>'<section class="ap-detail-section" data-ai-section="'+r.id+':'+key+'"><h2>'+title+'</h2>'+body+'</section>';
  if(r.externalPhotos)return section('inventory','实物与著录',
    '<p>店方将这两件女装定在约 1930–1950 年，来源记作乌克兰西波利西亚。套装包括马甲和裙子。白色花绣衬衫和围裙只在搭配说明中提到。'+cite('Description，Origin 至 Includes 和 Additional Notes')+'</p>'+
    '<p>马甲为哑光蓝色，里布有污迹。店方描述的棉质条纹裙表面有光泽，腰扣失去光亮，前面未打褶处有三个小孔。'+cite('Condition 与 Additional Notes')+'</p>'+
    '<dl class="lem-fields">'+r.measurements.map(m=>'<dt>'+escape(m.label)+'</dt><dd>'+m.inches+'″　'+m.cm+' cm</dd>').join('')+'</dl>'+
    '<p>依原页平放量取，腰围按整圈计。'+cite('Measurements')+'</p>')+
    section('plates','原始影像','<p>摄影者及转载许可未注明。点击图号在 Ellis Island Vintage 查看原图。</p><ol style="columns:15rem;line-height:2.1">'+
      r.externalPhotos.map(m=>'<li><a target="_blank" rel="noreferrer" href="'+escape(m.url)+'">'+escape(m.label)+' ↗</a></li>').join('')+'</ol>');
  const vest=!r.id.endsWith('SKIRT'),skirt=!r.id.endsWith('VEST');
  return section('cut','版型与装饰试作',
    (vest?'<p>马甲的前襟左右对称。黄色波带缝在红色直带上，外侧另排细绿带、粉带与浅色花边。下缘以绿波带横贯前后，分开领缘、袖窿包边与内衬。'+cite('图 2–8')+'</p>':'')+
    (skirt?'<p>裙腰下方先压住褶根，侧后方放褶，前中保留平幅。九道彩带从上到下依次为粉、浅蓝、橙红、黄绿、玫红、米白、蓝、朱红和黄，随褶面折返。'+cite('图 9–13')+'</p>':'')+
    '<p>按店方尺寸定标。胸背厚度、褶深、褶数、波带间距和穿着松量均为推算。未模拟磨损、小孔或里布污渍。'+cite('Measurements 与 Condition')+'</p>'+
    (r.parent_id?'<a href="#/asset/WW-EIV-15332">两件合穿</a>':'<a href="#/asset/WW-EIV-15332-VEST">单看马甲</a>　<a href="#/asset/WW-EIV-15332-SKIRT">单看裙子</a>'));
}
