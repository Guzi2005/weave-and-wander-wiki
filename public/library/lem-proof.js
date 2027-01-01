import {flowers,rows,bands,flowerU,span} from './lem-7241-apron.js';
// Each camera is an orthographic render of the downloadable GLB, produced
// by tools/render-lem-proof.mjs or tools/render-bkm-4217.mjs. Anchors use natural pixels on the unedited
// source and on the render. Never rescale the two axes independently.
const feltHat='WW-4DC-LT-FIG-15';
const prince='WW-RO-STOMFF-2065';
const front=[
  ['前襟黄波带',2,620,435,1351,1320,.309,369,'以第三粒扣和两侧黄波带为准。右侧波峰基本相合，左侧上下略有错位。实物两列的齿距不完全一致，试作按同一循环镜像铺排。',1],
  ['腰间绿波带',2,610,770,1351,2397,.317,530,'对齐前中线与红底中轴。实物左右带端略有高低差，试作对称，外侧波峰受弧度影响。',1],
  ['后肩与袖窿',3,614,242,1351,738,.313,1080,'后肩斜率和袖窿深度由平铺照片推定，立体围合后外缘比平铺窄。',2]
];
const hem=[
  ['九道彩带',9,627,484,1626,1818,.25,536,'按第五道玫红带的中线定位。九道横带色序一致，实物下方的带距略大。平铺时带缘两侧上扬，试穿图随褶面起伏。',1],
  ['腰头与平幅',9,637,115,1626,358,.25,418,'以腰头下边为准。前中平幅两旁压褶，褶距和扣位按图估计。',1],
  ['后摆褶裥',10,620,468,1626,1818,.25,790,'核对背面彩带不断开。模型的折返方向和褶数为推定。',2]
];
const studies={
  'WW-EIV-15332':[...front,...hem],
  'WW-EIV-15332-VEST':front,
  'WW-EIV-15332-SKIRT':hem,
  'WW-LIMIS-LEM-AD-7241-4':[
    ['领角花孔',1,980,297,1422,411,.693,412,'以左领角环状花孔为准。孔组、叶脉和波瓣分别制作。平摊与翻领角度不同，边缘无法同时对齐。'],
    ['袖身花孔',2,372,972,610,1845,.662,519,'以背面左袖的一圈孔眼为基准。另一圈被褶峰分开，折入的茎叶和孔数为推定。'],
    ['袖口与扣眼',1,2148,1598,2782,2325,.67,475,'对照收褶、波边和扣眼。原图袖口散开，试作呈扣合状态。'],
    ['肩袖与下摆',2,1240,850,1738,1360,.49,2520,'肩宽 38.5 厘米，衣长 53 厘米。衣身自然围合，袖子按穿着姿势下垂。']
  ],
  'WW-LIMIS-LEM-AD-1045':[
    ['四点花心',1,1093,979,725,472,.248,160,'以正面中片一枚花心为原点。深色四点之间留细线，四边各有一对绿线束。原图线束宽窄不一，试作的轮廓仍较规整。',3,-1],
    ['斜向错行',1,1093,979,725,472,.248,325,'同排相距约 69 像素，下一排横移半个花距。斜向相接的深色角块与底组织分开。中间一组定位，左右褶面投影略有偏移。',3,-1],
    ['前片与结饰',1,1139,855,1406,1400,.625,2340,'按裙长比较两道黑带的高度及前片开口。馆图为平铺，模型为围合，侧片收进轮廓，结饰不能同时对齐。'],
    ['后片与拼缝',2,1120,934,1406,1400,.669,2360,'对照后腰褶量和横带的连续性。拼缝两侧分别排花，折入处的花位和被遮挡的接缝为推定。']
  ],
  'WW-LIMIS-LEM-AD-7241-1':[
    ...flowers.map(([x,y,,,,,label,note],i)=>{
      const t=rows[Math.floor(i/3)];
      // 2800 px orthographic image, 0.88 m high. Never rectify one axis alone.
      const mx=1320.5+(flowerU(i)-.5)*span(t)*2800/.88;
      return [label+'花',1,x,y,mx,175+2450*t,[.74,.77,.76,.78][Math.floor(i/3)],518,note,1,
        [10,1,-6,3,0,-5,4,0,-5,4,0,-4][i]];
    }),
    ['格带与白线',1,1230,1046,1597,175+2450*bands[1],.755,540,'第二道格带中央有四行深浅小格，宽格与窄格相接。对照两侧白线和红、绿、紫各道。格距会随布幅和褶面变化。',1,-5],
    ['灰带接缝',1,1520,106,2098,196,.75,525,'核对右上角灰带接入腰头的位置。两端的扭转、带长按平铺照估计，原图没有打结。',1,-12],
    ['下摆',1,1204,2000,1635,175+2450*bands[3],.736,658,'下摆的第四道格带较窄，下缘只留半道绿色和紫色细边。折入量未见著录。',1,-3],
    ['整幅',1,951,1088,1320.5,1400,.765,1990,'按总长核对四排花和四道横带。平展模型按馆录的腰宽、摆宽放样，原图腰边弯曲，中央纵褶遮住部分花枝，左右轮廓不能同时贴合。']
  ],
  [prince]:[
    ['帽型',1,311,198,512,512,.224,308,'以左侧帽口和右侧帽顶为参照。帽口内侧在照片中被头发遮挡。'],
    ['毛面与弧口',1,297,220,450,610,.224,166,'核对前额弧线与毛面轮廓。供图为单色印相，毛色与单根毛发的卷度不能由像素差确定。']
  ],
  'WW-LIMIS-LEM-AD-631':[
    ['A 面浅地红花',1,1350,733.5,700,500,.296,201,'以中排花心为准，检查四向分叉、四个小点和相邻菱边。右侧馆图略向上斜，花心开口被红线遮住了一部分。',1,-3],
    ['B 面红地浅花',1,1067,998,700,500,.286,201,'模型取同一段的背面。红白换位后，可用中央红点和左右两处菱格交点定位。馆图中浅色细线的粗细不完全相同。',2,2],
    ['错行与接缝',1,1067,998,700,500,.286,363,'上下两排错开半个花回，跨过菱格交点继续排列。模型等距重复，馆图边缘略有弯曲。',2,2],
    ['彩色织边',1,1067,911,700,200,.286,175,'从外向内核对红、绿、紫、浅色和黄线。模型铺平了织边，未逐个复原边缘的毛圈。',2,2],
    ['带端与穗根',1,1465,1004,905,500,.2927,219,'六条红色横档与白线间隔排列。按较窄的首档与末档定位，散经交界略不齐。彩穗的根数与埋入深度只能估算。',3,2]
  ],
  [feltHat]:[
    ['整帽轮廓',1,112.5,106.5,600,571,167/1200,216,'按图版正面的冠顶、两侧和檐口定位。单幅照片只能检验这个方向的投影，不能确定实物尺寸。'],
    ['冠顶',1,114,44,611,122,167/1200,117,'冠顶略偏向一侧，中部有浅凹。图版分辨率有限，凹陷的深度按大图估计。'],
    ['窄檐',1,112,159,596,949,167/1200,196,'对比帽身向外转折的高度和前檐弧线。沿檐有两排缝合线。针距与线径按图估计，模型的檐边较平顺。']
  ],
  'WW-LIMIS-LEM-AD-7241-3':[
    ['褐底黄花',2,1699,775,500,493,.4185,248,'以并排两束长线为起点，核对外列的长短变化和中轴的细接点。模型为裙身正面正交近照。',3],
    ['蓝底黄花',2,991,630,500,493,.4185,248,'按花带中轴对齐。对照左右浅线、深褐边界和窄红条。弧面上的横向距离有透视缩短。',4],
    ['全裙与腰口',1,902,1150,1162,1400,.74,1910,'按裙长定位。馆图平放，模型围合，不能同时对齐两侧轮廓。腰边和折入的褶量为推定。',1]
  ],
  'WW-LIMIS-LEM-AD-7241-2':[
    ['后摆六褶',2,1000,1440,1350,1950,.83,1180,'以背中下摆为准，左右各三道折返。馆图两组褶并不完全对称，模型按平整布面推定褶深和褶距。'],
    ['方格花与黄线',2,974,622,1401,594,.78,520,'按背中黄带的波峰和下方蓝花中心对齐。相邻两行蓝花错开半格，隔一行才回到同列。可调低不透明度核对黄线起伏与花间细点。图鉴试样不参与叠合。'],
    ['领口内衬',1,920,311,1350,378,.76,1230,'按后领中点定位。里布中缝、领缘明线与前襟开度可分别核对。馆图是自然摊放，左右肩高略有差异。'],
    ['正面全貌',1,963,1073,1350,1400,.76,2050,'按衣长估计比例。模型用平量尺寸，前襟自然分开。袖窿曲线、胸腰省量和钩扣位置按图推定。'],
    ['背面全貌',2,1015,900,1350,1100,.79,2100,'比较弧形侧背缝、腰节和后摆。馆图下方露出较长的前摆。拍摄时朝内折起的部分在模型中摊开显示。']
  ],
  'WW-LIMIS-LEM-AD-1062':[
    ['线束形状',1,1187,766,1942,1413,.478,134,'以中间红白红三道短线为准。馆图可见参差的线头和织入的端点，模型束端较齐，轮廓偏规整。'],
    ['行列疏密',1,1187,766,1942,1413,.478,538,'前中部横向相邻的三束中心约在馆图第 1143、1187、1226 像素，间距 44 和 39 像素。按默认比例，模型两处投影均约 38 像素。纵向相邻两行在馆图中相距约 32 像素，在模型中约 33 像素。侧面的线束会因裙身弯曲而显得更密。'],
    ['黑绒边宽度',1,1135,1650,1920,3317,.478,466,'对齐绒带上沿。馆图横坐标 1135 处从约 1650 到 1728 像素，模型同处投影约 81 像素。模型带宽取 4.8 厘米，馆方未给实测带宽。绒毛磨损、接头和下缘起伏仍有偏差。'],
    ['整裙正面',1,1174,916,1952,1810,.478,2410,'按前中裙长统一比例。馆图为平铺，模型是围合后的立体裙，侧缘和褶位不能逐点相合。'],
    ['整裙背面',2,1234,854,1952,1810,.472,2530,'背面以中线和裙长定位。后腰褶量与裙摆的横向展幅受摆放方式影响。']
  ],
  'WW-LIMIS-LEM-PAD-1079-1':[
    ['黄灰交织',1,624,1354,249,420,.3472,151,'以紫色窄条为中心，左右可见两道短黄线，间隙露出灰暗色。模型按可见交错复原，原图短线的长短和亮度更不规则。此处为模型局部正交近照。',3],
    ['彩条循环',1,899,1354,1019,1400,.93,812,'以两道明黄之间的深色窄条为准，向左看紫红组和红绿底。紫红条两侧与深色条内可见黄灰交织。模型的交织节距较均匀。'],
    ['腰头接色',1,872,220,989,266,.93,806,'以红绿横织腰头与紫褐段的交界为准。右侧浅色斜纹与接缝按图估计。'],
    ['后腰褶根',2,820,300,889,342,.91,1110,'按腰头下口中点对齐。后腰比前腰密，褶脊遮断部分色条，模型褶深、压叠方向和逐褶位置仍有差异。'],
    ['整裙正面',1,793,1262,889,1400,.93,1670,'按 94 厘米裙长估算比例。核对前片两组主条与下摆距离，侧边受镜头视角和腰量影响。'],
    ['整裙背面',2,826,1290,889,1400,.91,1690,'核对后腰放量及垂褶。馆图下摆有不规则堆叠，模型中深褶展开的位置为推定。']
  ],
  'WW-LIMIS-LEM-PAD-1079-2':[
    ['蓝白花心',1,721,1389,904,1592,.928,438,'对齐第三排蓝白花。中间四枚深蓝短瓣各有上下两道白线，浅蓝大瓣内另有白线穿过。右瓣受褶面牵伸，外缘仍有偏差。'],
    ['粉白花心',1,1046,981,1262,1144,.855,407,'对齐第二排粉白花的两枚内侧短瓣。深粉上下各挑一道白线，右侧浅粉瓣在原图中受褶谷挤压。',1,-7],
    ['橙黄花心',1,389,1773,604,2032,.83,438,'对齐第四排橙黄花的红色花心。内侧短瓣上下挑浅色线，外侧短瓣下缘露出浅色线。左缘在模型中折入较多。',1,7],
    ['底排蓝白',1,696,2170,900,2470,.814,420,'对齐第五排蓝白花。花心白线成对，上下两组浅蓝花瓣中也有白线。右侧褶谷及局部毛羽未逐根复原。'],
    ['单色与渐变',1,1052,1742,1250,2055,.89,1040,'第四排紫红、红、粉白花横向排列。单色花保留底布间隙，侧花的压缩量为估计。'],
    ['白布带结',2,834,208,1037,145,.884,602,'沿左右腰带查看交叠、反折和两条垂带。结心按可见的斜压与拱起定位，遮挡处的穿绕路径为推定。'],
    ['五排花位',1,816,1246,1050,1400,.89,1760,'按 67 厘米总长定比例。核对绿地、酒红地和五排花位。背向、折入和两侧不完整的花色按可见顺序补配。'],
    ['围系背面',2,850,1250,1050,1400,.88,1740,'馆图露出配套竖条裙，复刻层单独显示围裙。背面左带稍长，扭转位置和垂带间距仍有差异。']
  ]
};
function proofSources(record,i,render){
  if(record.id.startsWith('WW-EIV-15332')){
    const part=i<9?'vest':'skirt';
    const code=({2:'011',3:'015',9:'018',10:'025'})[i];
    const originalUrl='http://www.ellisislandvintage.com/wp-content/uploads/2018/06/0526-'+code+'.jpg';
    return {ref:{originalUrl,label:'原图 '+i,filename:'0526-'+code+'.jpg'},model:'/assets/research/polissia/eiv-15332-'+part+'-proof-'+render+'.webp'};
  }
  if(record.id===prince)return {ref:record.media[0],model:'/assets/research/stomff/hat.webp'};
  const file=record.museumObject?.limis?.digitalObjectDataList?.[i-1]?.media.highestQualityImage;
  const hat=record.id===feltHat;
  const ref=hat?record.media?.[0]:file&&record.media?.find(m=>m.originalUrl?.includes('/'+file.id+'/'));
  const model=hat?'/assets/research/4dculture/bkm-4217-model.webp':record.museumObject?.metadataPath?.replace('.json','-proof-'+render+'.webp');
  return {ref,model};
}

// The gallery uses the same two projections and the same scale as the proof.
export function proofPair(record){
  const entry=studies[record?.id]?.[0];
  if(!entry)return;
  const [label,i,x,y,mx,my,k,width,,render=i]=entry;
  const {ref,model}=proofSources(record,i,render);
  if(ref?.path&&model)return {label,photo:[ref.path,x,y,width],model:[model,mx,my,width/k]};
}
const modes=['原图','叠合','复刻','差异'];
export function lemProof(record){
  const presets=studies[record.id];
  if(!presets)return '';
  const button=(name,key,i)=>`<button type="button" data-proof-${key}="${i}">${name}</button>`;
  return `<section class="ap-detail-section lem-proof" data-ai-section="${record.id}:proof"><h2>叠合检验</h2>
    <div class="lp-row" role="group" aria-label="对照部位">${presets.map(([name],i)=>button(name,'view',i)).join('')}</div>
    ${record.id.startsWith('WW-EIV-')?'<label>选择对应店方原图 <input type="file" data-local-proof accept="image/jpeg,image/png,image/webp" multiple></label><small>仅在本机对照，支持按原文件名一次选择多张。</small>':''}
    <div class="lp-frame" tabindex="0" aria-label="拖动或用方向键微调复刻层，按住 Shift 加快">
      <img class="lp-photo" draggable="false" loading="lazy" alt="${record.id.startsWith('WW-EIV-')?'店方原图':record.id===prince?'供图正面':record.id===feltHat?'4DCulture 图 15':'LIMIS 馆藏原图'}">
      <img class="lp-model" draggable="false" loading="lazy" alt="三维模型正交渲染">
      <span role="status"></span>
    </div>
    <div class="lp-row lp-actions"><div role="group" aria-label="检验方式">${modes.map((name,i)=>button(name,'mode',i)).join('')}</div>
      <button type="button" data-proof-reset>恢复对齐</button></div>
    <div class="lp-axes">${['复刻层不透明度','复刻层比例'].map((name,i)=>{
      const bounds=i?'min="50" max="200" step="0.5" value="100"':'min="0" max="100" step="1" value="50"';
      return `<div><span>${name}</span><input type="range" data-proof-axis="${i}" aria-label="${name}" ${bounds}><input type="number" aria-label="${name}百分比" ${bounds}>%</div>`;
    }).join('')}</div>
    <div class="lp-row lp-help"><a target="_blank" rel="noopener noreferrer"></a><span>拖动复刻层微调位置，方向键逐像素移动</span></div>
    <p class="lp-reading" aria-live="polite"></p>
    <small>复刻层取自本条目${/^WW-LIMIS-LEM-AD-7241-[12]$/.test(record.id)?'平展版':''} GLB 的固定视角，按参考图局部定位。差异图越暗表示像素颜色越接近，光照、阴影和褶向也会影响结果。上方三维视角独立转动。</small>
  </section>`;
}

export function mountLemProof(root,record){
  const el=root.querySelector('.lem-proof'),presets=studies[record?.id];
  if(!el||!presets)return;
  const frame=el.querySelector('.lp-frame'),photo=frame.querySelector('.lp-photo'),model=frame.querySelector('.lp-model');
  const axes=[...el.querySelectorAll('input[type=range]')];
  let index=0,mode=1,x=0,y=0,drag;
  const cropWidth=()=>{
    const crop=presets[index][7];
    return crop>1500||(record.id===feltHat&&index===0)?Math.max(crop,photo.naturalHeight*frame.clientWidth/Math.max(1,frame.clientHeight)):crop;
  };
  const position=()=>{
    const [,,px,py,mx,my,k,,,,angle=0]=presets[index],width=cropWidth();
    const ratio=k*axes[1].valueAsNumber/100;
    const opacity=axes[0].valueAsNumber;
    // Coordinates are relative to the width of the reference crop.
    function layer(node,cx,cy,scale,dx,dy){
      if(!node.naturalWidth){
        node.style.cssText='width:100%;left:0;top:0';
        return;
      }
      node.style.width=node.naturalWidth*scale*100/width+'%';
      node.style.left=50+(dx-cx*scale)*100/width+'%';
      node.style.top='50%';
      node.style.transform='translateY('+((dy-cy*scale)*frame.clientWidth/width)+'px)';
    }
    layer(photo,px,py,1,0,0);
    layer(model,mx,my,ratio,x,y);
    if(angle&&model.naturalWidth){
      model.style.transformOrigin=(100*mx/model.naturalWidth)+'% '+(100*my/model.naturalHeight)+'%';
      model.style.transform+=' rotate('+angle+'deg)';
    }
    model.style.opacity=mode===1?opacity/100:mode===0?0:1;
    photo.style.opacity=mode===2?0:1;
    model.style.mixBlendMode=mode===3?'difference':'normal';
    for(const b of el.querySelectorAll('[data-proof-mode]'))b.setAttribute('aria-pressed',+b.dataset.proofMode===mode);
    for(const b of el.querySelectorAll('[data-proof-view]'))b.setAttribute('aria-pressed',+b.dataset.proofView===index);
    const ready=[photo,model].every(a=>a.complete&&a.naturalWidth);
    frame.querySelector('span').textContent=photo.hidden?(mode===2?'':'请选择下方链接对应的原图'):ready?'':[photo,model].some(a=>a.complete&&!a.naturalWidth)?'图像无法加载，请打开馆图核对':'正在加载对照图…';
  };
  const local=el.querySelector('[data-local-proof]'),files=new Map();
  if(local)local.onchange=()=>{
    const key=presets[index][1];
    for(const file of local.files){
      const i=[2,3,9,10].find(n=>proofSources(record,n).ref.filename===file.name)??(local.files.length===1?key:0);
      if(!i)continue;
      if(files.has(i))URL.revokeObjectURL(files.get(i));
      files.set(i,URL.createObjectURL(file));
    }
    preset();
  };
  const observer=new ResizeObserver(position);
  function preset(){
    const [,i,,,,,,width,,render=i]=presets[index];
    const hat=record.id===feltHat;
    const {ref,model:renderPath}=proofSources(record,i,render);
    const link=el.querySelector('.lp-help a');
    link.href=ref.originalUrl||record.source.url;
    link.textContent=local?'店方原图 '+i+'（'+ref.filename+'）↗':record.id===prince?'明信片目录 ↗':hat?'4DCulture 图 15 ↗':'馆图 '+i+' ↗';
    link.title=ref.label;
    photo.style.cssText=model.style.cssText='width:100%;left:0;top:0';
    const path=local?files.get(i):ref.path;
    if(path)photo.src=path;
    else photo.removeAttribute('src');
    photo.hidden=!path;photo.style.display=path?'':'none';
    model.src=renderPath;
    frame.classList.toggle('lp-full',width>1500||(hat&&index===0));
    el.querySelector('.lp-reading').textContent=presets[index][8];
    x=y=0;mode=1;
    axes[1].value=axes[1].nextElementSibling.value=100;
    position();
  }
  for(const img of [photo,model])img.onload=img.onerror=position;
  for(const axis of axes){
    const number=axis.nextElementSibling;
    axis.oninput=()=>{number.value=axis.value;if(axis===axes[0])mode=1;position()};
    number.oninput=()=>{if(number.validity.valid&&number.value!==''){axis.value=number.value;if(axis===axes[0])mode=1;position()}};
    number.onchange=number.onblur=()=>{number.value=axis.value};
  }
  el.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-proof-view')){index=+b.dataset.proofView;preset()}
    if(b.hasAttribute('data-proof-mode')){mode=+b.dataset.proofMode;position()}
    if(b.hasAttribute('data-proof-reset')){axes[0].value=axes[0].nextElementSibling.value=50;preset()}
  };
  frame.oncontextmenu=e=>e.preventDefault();
  frame.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return;
    e.preventDefault();frame.focus({preventScroll:true});frame.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x,y,cx:e.clientX,cy:e.clientY};
  };
  frame.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const factor=cropWidth()/frame.clientWidth;
    x=drag.x+(e.clientX-drag.cx)*factor;y=drag.y+(e.clientY-drag.cy)*factor;position();
  };
  frame.onlostpointercapture=frame.onpointercancel=frame.onpointerup=()=>{drag=null};
  frame.onkeydown=e=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!delta)return;
    e.preventDefault();x+=delta[0]*(e.shiftKey?10:1);y+=delta[1]*(e.shiftKey?10:1);position();
  };
  observer.observe(frame);
  preset();
  return ()=>{observer.disconnect();for(const path of files.values())URL.revokeObjectURL(path);};
}
