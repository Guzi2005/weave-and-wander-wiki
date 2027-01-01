import {includePolissia} from './ellis-vintage.mjs';

// Replace only the original production notes. Preserve custom observations.
const ukrainianUpdates = new Map([
  ['制作决定｜腰带中心保持 y=1.42、罩裙腰口 y=1.44（模型米）；三圈布带贴合穿着后的截面，黄紫毛线流苏独立建模。', '制作决定｜高腰处用黄布带束起衬衣。腰结下垂两束短穗，左右长带各缀一束黄紫混色流苏。'],
  ['用户说明｜衬裙是长至脚踝的长衬衫，胸口中央开领，由红丝带打结固定。', '用户说明｜长衬衫长至脚踝，胸口中央开领。参考照片中胸前以红丝带系合。'],
  ['制作决定｜建立蓬松灯笼袖与收窄袖口；下摆增加细织带，身体、手臂与手腕位置不变。', '制作决定｜白色长衬衫前中开襟，衣身直裁至脚踝，腰间由外系织带收束，露在罩裙下的是同一件衬衫的下摆。'],
  ['制作决定｜遵循项目百褶裙参数合约，增加褶谷暗色、底布织纹点与黄色下摆织带；高位腰口未下调。', '制作决定｜罩裙下段有两组横向压褶，每组三道。经向彩条随褶面起伏。'],
  ['制作决定｜以局部弧形褶裙覆盖罩裙前片，保留下摆织带。', '制作决定｜紫红围裙在腰间收褶，下缘留出一段条纹裙边。'],
  ['制作决定｜三圈布带随身体与裙层截面缠绕，带轻微倾斜和皱褶；毛线段和绒球簇按双色分组。', '制作决定｜前腰略偏一侧打结，结下两束短穗一高一低。两条长带末端散成细绳，分别垂挂黄紫混色穗簇。'],
  ['制作决定｜四圈黑白交替珠串沿领口至胸前排列，每圈前侧下垂量分别控制。', '制作决定｜上层深色颈带间隔排列浅色小珠，下方两圈浅色珠串随领口下垂。'],
]);

ukrainianUpdates.set('制作决定｜白衬衣从领口起褶，在腰带和袖口处收拢。白衬裙露出一段下摆。',
  ukrainianUpdates.get('制作决定｜建立蓬松灯笼袖与收窄袖口；下摆增加细织带，身体、手臂与手腕位置不变。'));

const NEW_RECORDS = [
  {
    id: 'WW-UKR-001-C06',
    title: '绑带鞋',
    record_type: 'component',
    category: '服装',
    status: '待考证',
    parent_id: 'WW-UKR-001',
    collection_id: 'ukrainian_photo_001',
    culture: { text: '乌克兰（用户提供）', attribution: 'user' },
    place: '乌克兰',
    date_text: null,
    notes: '从乌克兰套装整套模型中拆出的搭带鞋与白色袜面部件，对应模型 ukrainian_shoes_001.glb，便于单独检视结构、共享动作与换装搭配。',
    observations: [
      '深褐色圆头鞋身搭配足背横系绊带与白色袜面衬里。',
    ],
    source: {
      author: null,
      captured_at: null,
      place: null,
      url: null,
      license: null,
    },
    media: [
      {
        path: '/assets/ukrainian-source.jpg',
        role: 'source',
        label: '乌克兰套装参考照片',
        focus: { x: 50, y: 90 },
      },
    ],
    related_ids: ['WW-UKR-001'],
    created_at: '2026-12-07T08:00:00.000Z',
    updated_at: '2026-12-07T08:00:00.000Z',
    revision: 1,
  },
  {
    id: 'WW-MOS-001-C04',
    title: '宽幅织花腰带',
    record_type: 'component',
    category: '服装',
    status: '待考证',
    parent_id: 'WW-MOS-001',
    collection_id: 'mosuo_photo_001',
    culture: { text: '摩梭（用户提供）', attribution: 'user' },
    place: '云南宁蒗 / 四川盐源',
    date_text: null,
    notes: '从摩梭人服饰套装上衣（mosuo_top_001.glb）中单独拆分的宽幅腰带部件，对应模型 mosuo_sash_001.glb，保留织纹细线层次与完整骨骼权重。',
    observations: [
      '缠裹于腰际的宽幅腰带，上下缘可见平行细织线纹理。',
    ],
    source: {
      author: null,
      captured_at: null,
      place: null,
      url: null,
      license: null,
    },
    media: [
      {
        path: '/assets/source.png',
        role: 'source',
        label: '原始照片局部',
        focus: { x: 45, y: 46 },
      },
    ],
    related_ids: ['WW-MOS-001', 'WW-MOS-001-C02'],
    created_at: '2026-12-07T08:00:00.000Z',
    updated_at: '2026-12-07T08:00:00.000Z',
    revision: 1,
  },
];

/**
 * 规范化模型记录分类与拆分部件（幂等运行，不破坏已有手动修订）：
 * - 将 WW-GEN-001「深色鞋履」更名为「圆头鞋」并归入「游戏基础模型」（ww_game_basics）
 * - 去除 WW-UKR-001 标题中的「（参考照片适配）」后缀
 * - 补充独立部件记录 WW-UKR-001-C06（绑带鞋）与 WW-MOS-001-C04（宽幅织花腰带）
 */
export function normalizeModelCatalogRecords(db) {
  if (!db || !Array.isArray(db.records)) return;
  if(db.seeded_at||db.library)includePolissia(db);
  const byId = new Map(db.records.map(r => [r.id, r]));

  // A fitted ensemble is a model record. The individual LIMIS records retain
  // their accessions and media, including the embroidered shirt.
  const setId='WW-LIMIS-LEM-AD-7241';
  const pieces=[3,1,2,4].map(n=>byId.get(setId+'-'+n));
  if(pieces.every(Boolean)){
    const [skirt]=pieces;
    if(!byId.has(setId)){
      const set={id:setId,title:'苏瓦尔基亚女装',category:'服装',record_type:'ensemble',
        revision:1,status:'试作',collection_id:'limis',media:[],names:[],
        date_text:skirt.date_text,place:skirt.place,tagIds:[...new Set(pieces.flatMap(p=>p.tagIds))],
        source:skirt.source,citations:pieces.slice(1).map(p=>p.source),related_ids:pieces.map(p=>p.id)};
      byId.set(setId,set);
      db.records.push(set);
    }
    for(const part of pieces){
      part.parent_id=setId;
      if(!(part.related_ids??=[]).includes(setId))part.related_ids.push(setId);
    }
  }

  const basicShoes = byId.get('WW-GEN-001');
  if (basicShoes) {
    if (['深色鞋履（通用基底）', '深色鞋履', '通用基底鞋履（无文化归属）'].includes(basicShoes.title)) {
      basicShoes.title = '圆头鞋';
    }
    if (!basicShoes.collection_id) {
      basicShoes.collection_id = 'ww_game_basics';
    }
  }

  for(const record of db.records){
    if(record.collection_id==='ukrainian_photo_001'&&typeof record.notes==='string'){
      record.notes=record.notes.replace('分件：C01 长衬衫衬裙，C02 条纹罩裙，C03 紫色围裙，C04 黄色腰带与流苏，C05 黑白珠串。M01/M02 为可复用 motif 参数资产。','长衬衫、条纹罩裙、紫色围裙、腰带、珠串和鞋共用一张穿着照。罩裙条纹与腰带流苏分别引用原图局部。')
        .replace('M01 stripe-overskirt','stripe-overskirt').replace('M02 tassel-sash','tassel-sash');
    }
    if(record.collection_id==='ukrainian_photo_001' && Array.isArray(record.observations)){
      record.observations=record.observations.flatMap(line=>{
        const next=ukrainianUpdates.get(line)??line;
        return next===line||!record.observations.includes(next)?[next]:[];
      });
    }
  }
  const overskirt = byId.get('WW-UKR-001-C02');
  if (overskirt) {
    const references = overskirt.citations ??= [];
    const source = 'https://er.knutd.edu.ua/bitstream/123456789/24640/1/APSD_2023_V1_P236-240.pdf#page=4';
    if (!references.some(ref => ref.url === source)) references.push({
      author: 'Пашкевич К., Рябуха Ю., Колосніченко М., Рябенькій Є.',
      title: 'Художньо-конструктивні рішення українського традиційного костюму Полтавської області',
      language: 'uk', documentType: 'C/OL', date: '2023', accessed: '2026-12-29',
      site: 'Київський національний університет технологій та дизайну',
      section: 'Актуальні проблеми сучасного дизайну, т. 1, с. 236–240', figure: '第 239 页；第 238 页图 2a',
      url: source
    });
    if (!references.some(ref => ref.source === source && ref.text?.startsWith('文献比对｜'))) references.push({
      text: '文献比对｜波尔塔瓦州哈尔基夫齐村 Рябуха 家族旧服饰实例的裙由四幅矩形布拼成，腰部前褶少而宽、后褶多而窄；裙长过膝，侧边扣合。见第 239 页及第 238 页图 2a（1938 年家族婚礼照）。本项目罩裙参照该直幅抽褶结构作推演，不代表照片中人物或实物的确切地域、年代。四幅各 68 cm、腰围 68 cm、彩条配比和六道横折均为本模型的估计或制作决定，非文献实测。',
      source
    });
  }
  const shirt = byId.get('WW-UKR-001-C01');
  if (shirt) {
    if (['白色长衬衫衬裙与红丝带', '前中开襟长衬衫与红丝带'].includes(shirt.title)) shirt.title = '长衬衫';
    const legacyNote = '对应模型 ukrainian_undershirt_001.glb；衬衫、袖口、领口蝴蝶结和白色下摆同属此部件。';
    const updatedNote = '对应模型 ukrainian_undershirt_001.glb；衣身、袖口和白色下摆属于长衬衫。页面默认搭配红色丝带，可单独调色或取下。';
    if (typeof shirt.notes === 'string' && shirt.notes.includes(legacyNote)) {
      shirt.notes = shirt.notes.replace(legacyNote, updatedNote);
    }
  }
  const ukrSet = byId.get('WW-UKR-001');
  if (ukrSet && ukrSet.title === '乌克兰套装（参考照片适配）') {
    ukrSet.title = '乌克兰套装';
  }

  for (const record of NEW_RECORDS) {
    if (!byId.has(record.id)) {
      const copy = structuredClone(record);
      db.records.push(copy);
      byId.set(copy.id, copy);
    }
  }
}
