const mos='/assets/source.png', ukr='/assets/ukrainian-source.jpg';
// 固定核对时的档案修订。后续修订由题库编辑复核，不能跟随档案自动升级。
const rows=[
  ['MOS-001-C01',4,mos,'从头侧一直垂到裙面的紫色米珠串，档案把它归在哪个部件？','腰带 头饰 上衣 长裙',1,'沿珠串向上看，它从头饰一侧垂下。案例提供者确认，珠串和头饰属于同一部件。','user_clarification'],
  ['MOS-001-C02',2,mos,'只看中央人物的花纹上衣，哪条记录有画面依据？','花纹用丝线绣成 衣身用棉布裁成 领口和前襟有浅色缘饰 背后用暗扣固定',2,'沿领口向下能看到一圈浅色边。照片没有展示背面，也不足以判定纤维和花纹工艺。'],
  ['MOS-001-C03',3,mos,'中央人物的浅蓝长裙上，褶裥和下部紫红细线分别朝哪个方向延伸？','竖褶、横线 横褶、竖线 竖褶、竖线 横褶、横线',0,'密集的褶裥从腰部往下延伸，靠近裙摆的紫红细线横穿这些褶裥。'],
  ['MOS-001-P01',3,mos,'中央人物双手间的物件有灰色表面和玫红镶边。案例提供者怎样称呼它？','荷包 袖套 针插 鞋垫',3,'档案将手中的鞋垫单列为手工对象。裙摆下露出的深色鞋面属于另一条鞋履记录。','user_clarification'],
  ['UKR-001-C01',2,ukr,'胸前的红丝带用来固定哪一处开口？','围裙腰口 长衬衫前襟 罩裙侧缝 长衬衫袖口',1,'套装说明把白色长衬衫记作衬裙。它长至脚踝，胸口中央的开襟用红丝带打结固定。','user_clarification'],
  ['UKR-001-C02',2,ukr,'看围裙两侧露出的罩裙，档案记录了哪三种条纹颜色？','红、白、蓝 黄、白、黑 黄、紫、绿 红、紫、蓝',2,'前方的紫色围裙遮住了一部分罩裙。沿两侧看，可以分辨黄、紫、绿三色条纹。','user_clarification'],
  ['UKR-001-C03',2,ukr,'从正面看，哪件衣物盖住了条纹罩裙的前片？','紫色围裙 白色衬裙 黄色披肩 红色坎肩',0,'紫色布片位于套装正前方，档案将它单列为围裙。两侧露出的条纹属于罩裙。','user_clarification'],
  ['UKR-001-C04',2,ukr,'黄色布腰带上的流苏用了哪两种颜色？','黑与白 红与绿 蓝与白 黄与紫',3,'腰带主体是黄色布带，垂下的毛线流苏同时出现黄色和紫色。','user_clarification'],
  ['UKR-001-C05',2,ukr,'沿领口向胸前看，颈饰由什么组成？','单圈金属链 多圈黑白珠串 三排红丝带 一串紫色流苏',1,'多圈黑白珠串在胸前层层垂下。旁边的红丝带用来系住长衬衫。'],
];
const basics=[
  ['001','apron','围裙','两条肩带接到胸前的布片，腰侧有系带，下方还有一只口袋。','连衣裙 马甲 半裙'],
  ['002','waistcoat','马甲','前片左右分开，领缘从肩头延伸到下摆，图中没有衣袖。','衬衣 围裙 娃娃衫'],
  ['006','beret','贝雷帽','帽身扁圆，顶部有小突起，下缘收拢，没有向外伸出的宽帽檐。','渔夫帽 宽檐帽 布艺发箍'],
  ['007','bucket_hat','渔夫帽','帽身两侧较直，短帽檐沿四周向下倾斜。对照宽檐帽，注意帽檐伸出的距离。','贝雷帽 宽檐帽 遮阳空顶帽'],
  ['008','sun_hat','宽檐帽','帽冠较低，帽檐向左右铺开，明显超出帽冠。','贝雷帽 渔夫帽 布艺发箍'],
  ['010','cuban_shirt','古巴领衬衫','先看领口，两片翻领向外摊开，中央留出开口，再看两侧的短袖。','立领衬衫 圆领汗衫 V领背心'],
  ['013','v_neck_tank','V领背心','深色缘边在胸前交成一个 V 字，两侧没有衣袖。','圆领背心 古巴领衬衫 立领衬衫'],
];
for(const [i,[id,file,name,detail,others]] of basics.entries()){
  const options=others.split(' ');
  options.splice(i%4,0,name);
  rows.push(['BASIC-'+id,1,'/assets/'+file+'-cover.png','这幅轮廓图对应服饰图鉴里的哪一件单品？',options.join(' '),i%4,detail]);
}

export function siteQuestions({records,questions}){
  const overrides=new Set(questions.map(q=>q.id));
  const result=[...questions];
  for(const [key,record_revision,image,prompt,choices,correct_index,explanation,evidence_kind='image_observation'] of rows){
    const id='WW-Q-SITE-'+key,record_id='WW-'+key;
    const record=records.find(r=>r.id===record_id);
    if(overrides.has(id)||!record?.media?.some(m=>m.path===image))continue;
    const date='2026-12-22T05:42:00Z';
    result.push({id,record_id,record_revision,image,prompt,options:choices.split(' '),correct_index,
      explanation,evidence_kind,evidence_note:record_id+' · '+record.title,status:'approved',
      reviewed_by:'Codex（AI 核对）',reviewed_at:date,created_at:date,updated_at:date,revision:1,game_versions:[]});
  }
  return result;
}
