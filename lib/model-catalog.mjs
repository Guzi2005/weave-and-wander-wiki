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
  const byId = new Map(db.records.map(r => [r.id, r]));

  const basicShoes = byId.get('WW-GEN-001');
  if (basicShoes) {
    if (['深色鞋履（通用基底）', '深色鞋履', '通用基底鞋履（无文化归属）'].includes(basicShoes.title)) {
      basicShoes.title = '圆头鞋';
    }
    if (!basicShoes.collection_id) {
      basicShoes.collection_id = 'ww_game_basics';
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
