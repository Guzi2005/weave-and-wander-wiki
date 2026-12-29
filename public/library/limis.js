import {skirtStudy} from './lem-study.js';
export function limisDetails(record,escape,{localViews}={}){
  const v=record.museumObject.limis;
  const fields=rows=>'<dl class="lem-fields">'+rows.filter(([,value])=>value).map(([name,value])=>
    '<dt>'+name+'</dt><dd>'+escape(value)+'</dd>').join('')+'</dl>';
  const text=(value='')=>value.replace(/<\/?p>/g,'').replaceAll('&nbsp;',' ');
  const names=rows=>rows?.map(o=>o.title).join('、');
  const original=fields([
    ['馆方题名',v.title],['藏品类型',v.valuableType],['类别',v.type.title],['主题',v.themes.map(t=>t.title).join('、')],
    ['原件',v.authenticity.title],['藏品分级',v.fund],['收藏部类',v.set],
    ['馆藏号',v.inventoryNo],['初始登记号',v.primaryAccountingNo],['制作年代',v.manufactureDateStr],
    ['制作地',v.manufactureLocation.title],['制作说明',v.manufactureNote],
    ['作者',names(v.authors)],['制作者',names(v.manufacturers)],['制作过程',text(v.manufactureDescription)],
    ['创作年代',v.creationDateStr],['创作地',v.creationLocation?.title],['创作风格',names(v.creationStylesPeriods)],
    ['制作风格',names(v.manufactureStylesPeriods)],['附注',v.note],
    ['材料',v.materials.map(m=>m.title).join('、')],['技术',v.techniques.map(t=>t.title).join('、')],
    ['尺寸原文',v.measurements.join('、')],['保存状况',[v.condition.title,text(v.conditionDescription)].filter(Boolean).join('，')],
    ['编目人',v.inventoryInfo.author.title],['发布日期',record.source.date],['更新日期',record.source.modified],
    ['机构',v.museum.title],['机构编号',v.museum.id],['对象编号',v.id]
  ]);
  const photos=v.digitalObjectDataList.map((file,i)=>{
    const info=file.descriptionMetadata.descriptionInfo,meta=file.metadata;
    const {originalFile,highestQualityImage}=file.media;
    const url='https://www.limis.lt/api/media/image/'+v.id+'/'+highestQualityImage.id+'/false';
    const heading=localViews?'<button type="button" data-photo-ref="'+i+'">馆图 '+(i+1)+'　'+escape(localViews[i].label)+'</button>':
      '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">馆图 '+(i+1)+' ↗</a>';
    return '<p><strong>'+heading+'</strong></p>'+fields([
      ['数字对象',file.id],['描述编号',file.descriptionId],['影像作者',info.authors?.map(a=>a.title).join('、')],
      ['制作日期',info.creationDateStr],['原始文件',originalFile.name],['原文件编号',originalFile.id],
      ['高清图像',highestQualityImage.resolution+' px'],['图像编号',highestQualityImage.id],
      ['设备',meta.deviceType],['拍摄说明',meta.originalFileData?.photoFixationMoment],['使用许可',file.licence.abbreviation+' 4.0']
    ]);
  }).join('');
  const model=record.id==='WW-LIMIS-LEM-AD-1138'?'<section class="ap-detail-section" data-ai-section="'+record.id+':reconstruction"><h2>三维复原依据</h2>'+
    '<p>背面照可见后腰细褶向下汇成宽褶，正面较平。裙摆金色来自黄色丝线。模型沿着布面分三组排针，每组三道，最下组的间距略窄。放大“丝线针脚”可查看线段如何斜穿布面。</p>'+
    '<p>裙长、裙幅和腰长采用馆方尺寸。褶形、织纹、内贴边的宽度和颜色、线径及针距按照片估算。馆方未注明具体针法，模型的 6,714 针用于表现可见的装饰缝线。</p></section>':'';
  const study=skirtStudy(record.id);
  const assessment=study&&!model?'<section class="ap-detail-section" data-ai-section="'+record.id+':reconstruction"><h2>'+
    (study.modeled?'三维复原依据':'三维复原评估')+'</h2><p>难度'+study.level+'。'+study.detail+'</p>'+
    (study.dimensions?'<p>'+study.dimensions+'</p>':'')+'</section>':'';
  const views=record.museumObject.detailViews;
  const gallery=views?.map(({objectId,title,x,y,zoom},index)=>{
    const i=v.digitalObjectDataList.findIndex(file=>file.id===objectId);
    const file=v.digitalObjectDataList[i]?.media.highestQualityImage;
    const photo=record.media.find(m=>file&&m.originalUrl?.includes('/'+file.id+'/'));
    if(!photo)return '';
    const halfHeight=photo.width/(3.2*zoom*photo.height);
    const centerY=Math.max(halfHeight,Math.min(1-halfHeight,y));
    return `<button type="button" data-lem-detail="${index}" aria-haspopup="dialog" aria-expanded="false">
      <span><img loading="lazy" decoding="async" src="${escape(photo.path)}" alt=""
        style="width:${zoom*100}%;transform:translate(-${100*x}%,-${100*centerY}%)"></span>
      ${escape(title)}<small>馆图 ${i+1}</small></button>`;
  }).join('');
  const details=gallery?`<section class="ap-detail-section" data-ai-section="${record.id}:details"><h2>馆图局部</h2>
    <div class="lem-closeups">${gallery}</div>
    <p>局部定位来自 <a href="${escape(record.source.url)}" target="_blank" rel="noopener noreferrer">LIMIS 馆图 1、2</a>。点击放大，可拖动查看原图。<br>${record.media.map((m,i)=>'<a href="'+escape(m.originalUrl)+'" target="_blank" rel="noopener noreferrer">'+escape(m.label)+'</a>').join('<br>')}</p></section>`:'';
  return details+model+assessment+'<details class="ap-detail-section" data-toc-title="原始著录" data-ai-section="'+record.id+':limis" data-content-origin="original" data-origin-url="'+escape(record.source.url)+'">'+
    '<summary>LIMIS 原始著录与馆图（'+v.digitalObjectDataList.length+' 张）</summary>'+original+'<blockquote lang="lt">'+escape(text(v.publicityInformation))+'</blockquote>'+
    photos+(localViews?'':'<p><a href="'+escape(record.museumObject.metadataPath)+'" download>下载完整著录与图档元数据（JSON）</a></p>')+'</details>';
}
