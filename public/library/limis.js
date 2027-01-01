import {mountSam,samStudy} from './sam-study.js';
import {mountRepeat,repeatStudy} from './lem-356.js';
import {bandChart} from './lem-631-pattern.js';
import {skirtStudy} from './lem-study.js';
import {vestPatterns} from './lem-vest-sources.js';
import {study7241,mountBandStudy} from './lem-7241-study.js';

export function mountLemDetails(root){
  mountSam(root);
  mountBandStudy(root);
  mountRepeat(root);
  for(const img of root.querySelectorAll('.lem-closeups img[data-crop]')){
    const [zoom,x,y]=img.dataset.crop.split(',').map(Number);
    img.style.width=zoom*100+'%';
    img.style.transform='translate(-'+100*x+'%,-'+100*y+'%)';
  }
}
export function limisDetails(record,escape,{localViews,replica,archive}={}){
  const v=record.museumObject.limis;
  const fields=rows=>'<dl class="lem-fields">'+rows.filter(([,value])=>value).map(([name,value])=>
    '<dt>'+name+'</dt><dd>'+escape(value)+'</dd>').join('')+'</dl>';
  const text=(value='')=>(value||'').replace(/<\/?p>/g,'').replaceAll('&nbsp;',' ');
  const names=rows=>rows?.map(o=>o.title).join('、');
  const original=fields([
    ['馆方题名',v.title],['藏品类型',v.valuableType],['类别',v.type.title],['主题',v.themes.map(t=>t.title).join('、')],
    ['原件',v.authenticity?.title],['藏品分级',v.fund],['收藏部类',v.set],
    ['馆藏号',v.inventoryNo],['初始登记号',v.primaryAccountingNo],['制作年代',v.manufactureDateStr],
    ['制作地',v.manufactureLocation?.title],['制作说明',v.manufactureNote],
    ['作者',names(v.authors)],['制作者',names(v.manufacturers)],['制作过程',text(v.manufactureDescription)],
    ['创作年代',v.creationDateStr],['创作地',v.creationLocation?.title],['创作风格',names(v.creationStylesPeriods)],
    ['制作风格',names(v.manufactureStylesPeriods)],['附注',text(v.note)?.replaceAll('&scaron;','š')],
    ['材料',v.materials.map(m=>m.title).join('、')],['技术',v.techniques.map(t=>t.title).join('、')],
    ['尺寸原文',v.measurements?.join('、')],['保存状况',[v.condition?.title,text(v.conditionDescription)].filter(Boolean).join('，')],
    ['编目人',v.inventoryInfo.author?.title],['发布日期',record.source.date],['更新日期',record.source.modified],
    ['机构',v.museum.title],['机构编号',v.museum.id],['对象编号',v.id]
  ]);
  const photos=v.digitalObjectDataList.map((file,i)=>{
    const info=file.descriptionMetadata?.descriptionInfo||{},meta=file.metadata||{};
    const {originalFile,highestQualityImage}=file.media;
    const url='https://www.limis.lt/api/media/image/'+v.id+'/'+highestQualityImage.id+'/false';
    const heading=localViews?'<button type="button" data-photo-ref="'+i+'">馆图 '+(i+1)+'　'+escape(localViews[i].label)+'</button>':
      '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">馆图 '+(i+1)+' ↗</a>';
    return '<p><strong>'+heading+'</strong></p>'+fields([
      ['数字对象',file.id],['描述编号',file.descriptionId],['影像作者',info.authors?.map(a=>a.title).join('、')],
      ['制作日期',info.creationDateStr],['原始文件',originalFile.name],['原文件编号',originalFile.id],
      ['高清图像',highestQualityImage.resolution+' px'],['图像编号',highestQualityImage.id],
      ['设备',meta.deviceType],['拍摄说明',meta.originalFileData?.photoFixationMoment],['使用许可',file.licence.abbreviation==='PD'?'公有领域':file.licence.abbreviation+' 4.0']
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
        data-crop="${zoom},${x},${centerY}"></span>
      ${escape(title)}<small>馆图 ${i+1}</small></button>`;
  }).join('');
  const details=gallery?`<section class="ap-detail-section" data-ai-section="${record.id}:details"><h2>馆图局部</h2>
    <div class="lem-closeups">${gallery}</div>
    <p>局部定位来自 <a href="${escape(record.source.url)}" target="_blank" rel="noopener noreferrer">LIMIS 馆图 ${v.digitalObjectDataList.map((_,i)=>i+1).join("、")}</a>。点击放大，可拖动查看原图。<br>${record.media.map((m,i)=>'<a href="'+escape(m.originalUrl)+'" target="_blank" rel="noopener noreferrer">'+escape(m.label)+'</a>').join('<br>')}</p></section>`:'';
  const technical=archive?'':samStudy(record)+(record.id==='WW-LIMIS-LEM-AD-356'?repeatStudy(record):'')+ensemble7241(record,escape)+costumeNotes(record,escape)+model+assessment;
  if(replica)return technical;
  return technical+details+'<details class="ap-detail-section" data-toc-title="原始著录" data-ai-section="'+record.id+':limis" data-content-origin="original" data-origin-url="'+escape(record.source.url)+'">'+
    '<summary>LIMIS 原始著录与馆图（'+v.digitalObjectDataList.length+' 张）</summary>'+original+(v.publicityInformation?'<blockquote lang="lt">'+escape(text(v.publicityInformation))+'</blockquote>':'')+
    photos+(localViews?'':'<p><a href="'+escape(record.museumObject.metadataPath)+'" download>下载完整著录与图档元数据（JSON）</a></p>')+'</details>';
}

export function fitting7241(record,escape){
  return `<section class="ap-detail-section" data-ai-section="${record.id}:fitting"><h2>四件合穿试作</h2>
    <p>竖纹裙收褶入腰，围裙的灰带覆在裙头上，马甲最外。前片分开露出上排花，后腰六褶向外放开。围裙下沿比裙摆高约 10 厘米。腰头的相对高度、褶量分配和背后系法均为试穿推定。</p>
    <p>同套的 <a href="#/asset/${record.id}-4">衬衫</a> 穿在最里层，下摆掖进裙腰。肩袖间的抽褶从马甲袖窿放出。各层接触位置由试穿模型计算，实际穿法仍待核实。</p></section>`+ensemble7241(record,escape);
}
function ensemble7241(record,escape){
  if(!/^WW-LIMIS-LEM-AD-7241(?:-[1234])?$/.test(record.id))return '';
  const outfit=record.record_type==='ensemble'?'':'<a href="#/asset/WW-LIMIS-LEM-AD-7241">查看四件合穿试作</a>';
  const members=['围裙','马甲','竖纹裙','衬衫'].map((name,i)=>{
    const id='WW-LIMIS-LEM-AD-7241-'+(i+1);
    const label=name+' <bdi class="ap-accession">LEM AD 7241/'+(i+1)+'</bdi>';
    return record.id===id?'<strong>'+label+'</strong>':'<a href="#/asset/'+id+'">'+label+'</a>';
  });
  const link=(url,label)=>'<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>';
  const ref=link(record.source.url,'LIMIS 馆录');
  const photo=record.media[0]&&link(record.media[0].originalUrl,'正面馆图');
  const shirt=record.id.endsWith('-4')?`<section class="ap-detail-section" data-ai-section="${record.id}:cut-and-drape"><h2>版型与垂坠</h2>
    <p>馆录给出肩宽 38.5 厘米、衣长 53 厘米、下摆宽 53 厘米、袖长 64 厘米。试作把下摆宽按平量处理，前后片各取 53 厘米，合围约 106 厘米。衣身从肩部垂下，单穿时保留下摆的余量，合穿时余量在裙腰内收拢。平量口径和缝份未见纸样证实。${ref}、${photo}</p>
    <p>试作采用前中短开衩和翻领。袖山的褶集中在肩缝附近，袖身留宽，到腕部再抽入窄袖口。平铺照片中手肘向两侧摊开的弯折没有定入纸样。袖后的两圈花孔沿布纹排列，折入处的孔位、茎叶与扣合方式为推定。${photo}、${link(record.media[1].originalUrl,'背面馆图')}</p>
    <p>《立陶宛通用百科全书》把宽袖与密集抽褶列为苏瓦尔基亚衬衫的特征。该记述只用于核对地区常见结构。${link('https://www.vle.lt/straipsnis/suvalkieciu-tautiniai-drabuziai/','suvalkiečių tautiniai drabužiai，女装衬衫段')}</p>
    <p><strong>试作参数</strong>　袖片上宽 45.8 厘米，近腕宽 42.6 厘米，抽入长 21 厘米、宽 4.3 厘米的袖口，约两份布收成一份。袖长包含袖口。上述裁片分配为建模估算。肩线与袖口固定后，袖片依靠重力、经纬向拉伸、斜向剪切和弯曲约束落在手臂上。馆图未提供面料力学实测值。</p>
    </section><section class="ap-detail-section" data-ai-section="${record.id}:catalog-notes"><h2>织造与年代</h2>
    <p>技术栏列出家庭织造和镂空绣，说明中的“Namų audimas (?)”对家庭织造存疑。制作年代栏记约 1930 年，创作年代栏和说明给出的范围为约 1930–1932 年。${ref}</p>
  </section>`:'';
  const trial=record.id.endsWith('-1')?`<section class="ap-detail-section" data-ai-section="${record.id}:construction">
    <h2>十二朵挑花与横带</h2>
    <p>从腰头往下数，每排三朵，花下各有一道横带。第一排和第四排的左右两朵都是红黄方心，上排红在上，下排黄在上。第二排右花的白色方心分成八瓣，深蓝底布从瓣间露出。横带中央的深浅格子有宽窄两种，两侧有红、绿和紫色细条。最下方一道紧贴裙边。${photo}</p>
    <p>另见<a href="#/asset/WW-LIMIS-LEM-PAD-1079-2">横带彩花毛围裙 LEM PAD 1079/2</a>。那件的五排花落在彩色横带上，这件的四排花落在深蓝地上。${photo}、${link('https://www.limis.lt/valuables/e/805307/815788033','1079/2 馆录与图像')}</p>
  </section><section class="ap-detail-section" data-ai-section="${record.id}:trial"><h2>三维试作与推定范围</h2>
    <p>长 77 厘米，腰宽 51 厘米，下摆宽 71 厘米。馆方制作年代栏记约 1930 年，创作年代和说明记约 1930–1932 年。${ref}</p>
    <p>平展版与围系版共用花位和横带。挑花由横向毛线段组成，线粗、挑线间隔、褶内花枝和两端带长按正面估计。<strong>背面与系结为推定。</strong>馆图中两带散开，围系版示范一种后腰系法。背面只示意底布和横带，未推演花线在背面的走向。${photo}</p>
    <p>立陶宛民族志博物馆提供原图，未署摄影者。${link(record.citations[0].url,'CC BY-NC-ND 4.0')}。模型纹样独立绘制。<a href="/assets/models/lem_ad_7241_1_flat.glb" download>下载平展版 GLB</a></p>
  </section>`:'';
  return `<section class="ap-detail-section" data-ai-section="${record.id}:ensemble-7241"><h2>同套服饰</h2>
    <p>${members.join('　')}　${outfit}</p><p>四件均属小学教师 Antanina Jonkaitytė-Banionienė 的同一套服装。初始登记号依次为 LEM LEM 54572/1、54572/2、54572/3 和 54572/4。${[1266182567,1266187360,1266188172,1266188678].map((n,i)=>link('https://www.limis.lt/valuables/e/805307/'+n,'馆录 '+(i+1))).join('、')}</p></section>`+shirt+trial;
}

function costumeNotes(record,escape){
  if(record.id==='WW-LIMIS-LEM-AD-631'){
    const link=(url,title)=>'<a href="'+escape(url)+'" target="_blank" rel="noreferrer">'+title+' ↗</a>';
    const photo=link(record.media[0].originalUrl,'馆图 1');
    return `<section class="ap-detail-section" data-ai-section="${record.id}:draft"><h2>织带两面与纹样对照</h2>
      <p>左图为浅地红花（A 面），右图为红地浅花（B 面）。沿同一道菱边翻看，红线与浅色线交换位置，中心的空眼也换了颜色。馆方未指定正反，A、B 仅用于对照。${photo}</p>
      ${bandChart()}
      <p>每格中央的四臂各自分叉，近似表 10 的<a href="#/asset/WW-PAT-PROOF-LT-10-03">第 3 型小玫瑰（roželė，试作）</a>。向外还有四个小点。围住花心的斜线连成一片菱网，外框可与<a href="#/asset/WW-PAT-LT-10-01">第 1 型菱形（rombas）</a>比较。两项均为形态对照，馆录未给纹样定名。${photo}、<a href="#/asset/WW-IMG-LT-TUMENAS-10">图梅纳斯表 10</a>（<a href="#/asset/WW-BIB-LT-TUMENAS-2003">2003 年论文</a>，${link(record.citations[1].url,'第 29 页')}）</p>
      <p>两面共用一个 28 格循环，相邻两排错开 14 格。图中格数用来描述排列，实物的经纬密度尚未核定。<a href="#/asset/WW-PAT-LT-10">查看立陶宛挑织带纹样索引</a></p>
      </section>
      <section class="ap-detail-section" data-ai-section="${record.id}:reconstruction"><h2>尺寸与复原依据</h2>
      <p>1967 年量得全长 282 厘米、宽 7 厘米。模型暂将两端各约 11 厘米的散经计入全长，主体花回约 4.23 厘米。六道红档之外保留红白散经，另从两侧引出彩色线束。折放方式、藏在带内的线头、穗长与线径均按图估计。${link(record.source.url,'馆录尺寸与制作说明')}、${photo}</p>
      <p>馆图由立陶宛民族志博物馆提供，未列摄影者。原图及据图制作的复原按 ${link(record.citations[0].url,record.source.license)} 标注。<a href="/assets/models/lem_ad_631.glb" download>下载双面织带 GLB</a></p></section>`;
  }
  if(record.id==='WW-LIMIS-LEM-AD-7241-2')return study7241(record)+vestNotes(record,escape);
  if(record.id==='WW-LIMIS-LEM-AD-7241-3'){
    const cite=(url,label)=>'<a href="'+escape(url)+'" target="_blank" rel="noreferrer">'+label+' ↗</a>';
    return study7241(record)+`<section class="ap-detail-section" data-ai-section="${record.id}:construction">
      <h2>裙幅与收褶</h2>
      <p>馆方把制作年代记作约 1930 年，说明中给出的织造和缝制时间为约 1930–1932 年。裙长 87.5 厘米，腰宽 33 厘米，下摆宽 101.5 厘米。材料栏列棉和羊毛，说明指出以细羊毛作纬，技术栏记家庭织造。黄花是否另加绣线未见单独著录。 ${cite(record.source.url,'馆录、材料与尺寸')}</p>
      <p>模型把腰宽和摆宽按平量折算为约 66 和 203 厘米的周长。腰口压平，褶裥从下方展开。按全貌图可见的条带间距，暂以一圈六对花带排布，估计每个纵向花回约 3.1 厘米。背面未单独拍摄，整圈条数、褶量、腰边与折边宽度均为推定。 ${cite(record.media[0].originalUrl,'馆图 1')}、${cite(record.media[1].originalUrl,'馆图 2')}</p>
      <p>单元划分参考 <a href="#/asset/WW-BIB-KUMPIKAITE-KOT-2014">Kumpikaitė 与 Kot 的裙料研究</a>。本件的排列和颜色依据本件馆图。 ${cite(record.citations.at(-1).url,'第 206–207 页')}</p>
      <p>馆图由立陶宛民族志博物馆提供，摄影者未详。 ${cite(record.citations[0].url,'CC BY-NC-ND 4.0')}。模型以独立绘制的纹样表现面料。</p>
    </section>`;
  }
  if(!record.id.startsWith('WW-LIMIS-LEM-PAD-1079-'))return '';
  const apron=record.id.endsWith('-2'),partner=apron?1:2;
  const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+escape(url)+'">'+label+' ↗</a>';
  const photo=i=>link(record.media[i-1].originalUrl,'馆图 '+i);
  const ref=(i,label)=>link(record.citations[i].url,label);
  const cloth=apron?
    '五排花落在酒红与绿色横带上，蓝线和紫红细线沿横带交界走向延伸。第三排的蓝白花从浅色外缘向深蓝花心换色，旁边的蓝花以单色为主。馆录将机缝与挑花织造分别列出。模型让各段毛线横跨底布，空隙处露出底色。':
    '红绿细条构成底纹。窄彩条有两种醒目的组合，一种在深色中心的两侧夹明黄线，另一种以紫红条为主。沿紫红条两边及双黄线内侧放大，可见短黄线和灰色线交替显露，区别于较连续的明黄边。模型依图估计交织的方向和间距，灰色线的原色还会受褶影影响。腰头的红绿细条横向排列，右侧接一段带浅色斜纹的紫褐布。';
  const shape=apron?
    '围裙按长 67 厘米、下缘展开宽 108 厘米建模。白色窄布带绕至后腰打结，两端扭转下垂。照片中间露出的是配套裙。单件模型保留开口，选择“成套穿着”可查看两层。褶内花位、带尾长度和结内的穿绕按图估算，白带材质未详。':
    '模型按长 94 厘米、裙摆展开宽 298 厘米围合。前中片保留较宽的平缓面，后腰密褶向下松开，褶谷遮去数道彩条。馆方未列腰围、褶数或穿综图。模型暂取约 62 厘米的腰口，将黄线组与紫红组交替排布，合计十一对。腰头下约 12 厘米至下摆，顺着褶面横量均约为 298 厘米。系上围裙后，侧褶收拢，围裙下缘以下的裙摆逐渐放开。褶深、底边折量、腰口接缝及被遮住的色序按图推定。';
  return `<section class="ap-detail-section" data-ai-section="${record.id}:costume"><h2>同套服饰与制作工坊</h2>
    <a class="lem-pair" href="#/asset/WW-LIMIS-LEM-PAD-1079-${partner}?view=model"><img loading="lazy" alt="套装复原示意" src="/assets/research/limis/lem-pad-1079-set-model.webp"><span>${apron?'红绿地彩条毛裙':'横带彩花毛围裙'}　LEM PAD 1079/${partner} →</span></a>
    <p>两件的初始登记号分别为 LEM P 717/1 和 LEM P 717/2。馆方说明两件均于 1979 年由 LBM 修复工坊依据 Vitalija Lamauskaitė 的设计制作。馆方旧称 Lietuvos liaudies buities muziejus，现称 Lietuvos etnografijos muziejus。${link(record.source.url,'本件馆录')}、${link('https://www.limis.lt/valuables/e/805307/'+(apron?'815781371':'815788033'),'配套馆录')}、${ref(0,'馆方更名说明')}</p>
    <p>馆录将这套改制款的风格写作“近似<a href="#/region/world-440/ethno/suvalkija">苏瓦尔基亚</a>”。立陶宛国家文化中心记载，当地宽裙常有成组重复的多色窄纵条，围裙则有多色挑织的装饰传统。两件的实际制作地均为 Rumšiškės 镇。${ref(1,'地区服饰资料')}、${ref(2,'裙装与围裙')}</p>
  </section><section class="ap-detail-section" data-ai-section="${record.id}:reconstruction"><h2>三维复原依据</h2>
    <p>${cloth} ${photo(1)}</p><p>${shape} ${photo(2)}</p>
    <p>两张图均由立陶宛民族志博物馆提供，未列摄影者。${ref(3,'CC BY-NC-ND 4.0')}。三维模型独立生成，馆图只用于对照。</p></section>`;
}

function vestNotes(r,escape){
  const link=(url,label)=>'<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>';
  const photo=i=>link(r.media[i-1].originalUrl,'馆图 '+i);
  const paper='<a href="#/asset/WW-BIB-KUMPIKAITE-KOT-2014">织纹论文</a>';
  const cuts=vestPatterns.map(({n,pdf,description})=>'<li>女装 '+n+'　'+link(description,'裁剪说明')+'　'+link(pdf,'纸样第 1 页')+'</li>').join('');
  return `<section class="ap-detail-section" data-ai-section="${r.id}:construction">
    <h2>裁片与里布</h2>
    <p>衣长 52 厘米，肩、腰、下摆分别宽 37.5、40、44 厘米。模型按平量处理这三处宽度，围合时保留肩宽，让前襟随胸腰曲线分开。前片和侧面有加硬层，宽度和厚度按图估计。${link(r.source.url,'馆录及尺寸')}、${photo(1)}</p>
    <p>前领深，后领浅。从前襟能看见灰米色里布和背中缝。背面两道弧缝从袖窿下方向腰部收拢。腰线下的蓝花布在背中左右各压三道褶，模型把每道褶的正面、向内的折返和被盖住的底层连续接起来。折量、里布下缘和钩扣间距为推定，衬料纤维未详。${photo(1)}、${photo(2)}</p>
    <p>立陶宛国家文化中心电子版<a href="#/asset/WW-BIB-JURKUVIENE-2006">《立陶宛民族服装》</a>的苏瓦尔基亚女装 IV 纸样中，第 2、3 片沿弧线缝合，第 4、5 片另裁接摆。裁剪说明将褶片排除在通常加里布的部位之外。这组十九世纪服装的复原纸样仅供比较，本件的尺寸和加硬做法采用馆录。${link(vestPatterns[0].description,'女装 IV 说明')}、${link(vestPatterns[0].pdf,'纸样')}</p>
    <details><summary>四种马甲裁剪图样</summary><p>纸样和裁剪说明由 Danutė Keturakienė 编制，图纸不含缝份。${link('https://www.lnkc.lt/eknygos/lt_kostiumas/sudarytojai.htm','电子版署名')}</p><ul>${cuts}</ul></details>
  </section><section class="ap-detail-section" data-ai-section="${r.id}:weave">
    <h2>织纹单元与压褶</h2>
    <p>背中每朵蓝花有四行短线，从上到下各有两、三、三、两块，中间两行的中央一块较窄。隔行错开半个花距，花间的小蓝点排成竖列，一道细褐线穿过花心。黄线在下一行花的上方升高，在上一行花的下方落低，空隙间还露出细黄点。${photo(2)}</p>
    <p>按背中较平整处估计，横向花距约 3.48 厘米，行距约 2.58 厘米，纵向每两行约 5.16 厘米才回到同一列。各裁片分别排纹，后摆沿展开布长连续排花，折入处随布面藏进褶底。</p>
    <p>划分纹样单元的方法参考 Kumpikaitė 与 Kot 的${paper}，研究对象为裙料。本件的经纬密度、穿综和提花方式均未见馆录，模型只模拟可见的交织效果。${link(r.citations.at(-1).url,'第 206–207 页')}</p>
    <p>馆图由立陶宛民族志博物馆提供，公开著录未列摄影者。${link(r.citations[0].url,'CC BY-NC-ND 4.0')}。三维织纹独立绘制。<a href="/assets/models/lem_ad_7241_2_flat.glb" download>下载平展版 GLB</a></p>
  </section>`;
}
