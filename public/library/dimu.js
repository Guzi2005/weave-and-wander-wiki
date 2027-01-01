export function dimuDetails(record,escape,replica){
  const {dimu:v,metadataPath}=record.museumObject;
  const rows=[
    ['题名',v.title],['名称',v.designation],['类型',v.type],['检索词',v.indexingTerm],['编号',v.identifier],
    ['原说明',v.about],['署名',v.inscription],['长度',v.dimensions.length],['宽度',v.dimensions.width],
    ['材料',v.materials],['工艺',v.techniques],['其他信息',v.otherInformation],['制作年代',v.production],
    ['使用地原字段',v.usage.brukningsort],['分类',v.classification],['所属收藏',v.partOfCollection],
    ['收藏所有者',v.ownerOfCollection],['机构',v.institution],['发布',v.datePublished],['更新',v.dateUpdated],
    ['DiMu',v.dimuCode],['UUID',v.uuid],['许可',v.license]
  ];
  const link=(url,text)=>'<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(text)+' ↗</a>';
  if(replica)return `    <section class="ap-detail-section" data-ai-section="${record.id}:model"><h2>三维复原依据</h2>
    <p>馆图 1、6 对照前后轮廓，图 3 定位褶组，图 4 对照绿条中间的细白线。图 2、5 显示内侧的棉布贴边，切换到「裙摆内侧」可沿整圈查看。</p>
    <p>模型把馆录宽度 283 厘米作为展开的下摆周长，94 厘米作为含腰头的总长。褶深、条纹间距、扣件位置与穿着时的轮廓按照片推算。织纹由程序生成，馆图单独展示。</p></section>
`;
  return `<section class="ap-detail-section" data-ai-section="${record.id}:history"><h2>署名与流传</h2>
    <p>${link(v.url,'馆方')}依据使用者资料推定制作年代。Kungsäter 是使用地。署名栏记有 Märtha Carlsson，馆方未列制作者。腰带内缝着博物馆清查私人或地方乡土馆所藏服装时使用的标记带。</p>
    <p>Märtha 保存了母亲 Elmina Andersson 的衣物，后来由女儿 Birgith Siberg 交给两馆。馆方提及 Märtha 所著《Minnesanteckningar, berättelser, dikter》，此处仅据馆录转引。</p></section>
    <details class="ap-detail-section" data-ai-section="${record.id}:dimu" data-content-origin="original" data-origin-url="${escape(v.url)}"><summary>DigitaltMuseum 原始著录与六张馆图</summary>
    <dl class="lem-fields">${rows.map(([key,value])=>'<dt>'+key+'</dt><dd lang="sv">'+escape(Array.isArray(value)?value.join(', '):value).replaceAll('\n','<br>')+'</dd>').join('')}</dl>
    <p>${escape(v.institution)} / ${link(v.licenseUrl,v.license)}</p>
    ${v.photos.map((p,i)=>'<p>'+link(p.original,'馆图 '+(i+1)+' / '+p.id)+'</p>').join('')}
    <p><a download href="${escape(metadataPath)}">下载瑞典语著录与图档信息（JSON）</a></p></details>`;
}
