// Derived exercises are never written to the editorial or game question pool.
export function shuffle(values){
  const out=[...values];
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}

function unique(rows,key){
  const counts=new Map();
  for(const row of rows)counts.set(row[key],(counts.get(row[key])||0)+1);
  return rows.filter(row=>row[key]&&counts.get(row[key])===1);
}

const seriesPlaces=new Map();
for(const [name,ids] of Object.entries({
  中国:'cn dance',法罗群岛:'fo set-fo025-2017',白俄罗斯:'by4 set-by015-2015 set-by010-2023 set-by023-2021',
  阿塞拜疆:'set-az016-2004',巴西:'set-br006-2007',瑞士:'set-ch040-2019',
  爱沙尼亚:'set-ee022-2004 set-ee032-2005 set-ee011-2011 set-ee009-2012',
  斐济:'set-fj005-2009',危地马拉:'set-gt003-2011',克罗地亚:'set-hr040-2008 set-hr024-2018',
  日本:'set-jp156-2021',韩国:'set-kr064-2019 set-kr021-2020 set-kr077-2021',
  缅甸:'set-mm012-2019 set-mm004-2021 set-mm006-2021 set-mm008-2021 set-mm007-2022 set-mm009-2022 set-mm011-2022',
  蒙古国:'set-mn014-2012 set-mn001-2016 set-mn010-2018',阿曼:'set-om024-2021 set-om037-2021',
  罗马尼亚:'set-ro069-2016 set-ro055-2018',坦桑尼亚:'set-tz079-2013',乌干达:'set-ug008-2007',
  乌克兰:'set-ua061-2002 set-ua060-2003 set-ua076-2004 set-ua067-2005 set-ua078-2006 set-ua088-2007 set-ua089-2008 set-ua077-2020'
}))for(const id of ids.split(' '))seriesPlaces.set(id,name);

export function exercises({stamps=[],families=[],plates={},entries=[],approved=[]}){
  const deck=[];
  function add(kind,rows,parts){
    const prompt=parts.join('');
    const answers=[...new Set(rows.map(r=>r.answer))];
    if(answers.length<4)return;
    for(const row of rows)deck.push({...row,kind,prompt,parts,id:kind+':'+row.id,answers});
  }
  // Only use catalogued subjects or series whose subject is known independently of the issuer.
  const local=[],countries=[];
  for(const s of unique(stamps,'cover')){
    if(!s.href||!s.title||s.places?.length>1)continue;
    const answer=s.places?.[0]?.[1]||s.place||seriesPlaces.get(s.group.id);
    if(!answer||answer.includes('、'))continue;
    const region=s.places?.[0]?.[0]||s.depicts;
    const rows=s.place&&!region?.startsWith('world-')?local:countries;
    rows.push({id:s.id,image:s.cover,answer,href:s.href,title:s.title,
      detail:[s.group.country&&'发行地：'+s.group.country,s.date,s.number].filter(Boolean).join(' · '),
      explanation:'「'+s.title+'」描绘的是'+answer+'。'+(s.group.title?'所属系列为「'+s.group.title+'」。':'')});
  }
  // Keep countries and their subdivisions out of each other's distractors.
  for(const rows of [countries,local])add('stamp',rows,['这枚','邮票','描绘的是','哪个地区','？']);
  const motifs=families.map(f=>({
    id:f.slug,image:plates[f.slug]?.cover,answer:f.title.split('（')[0].trim(),tags:f.tags,
    href:'#/asset/images-'+(f.slug==='crest-cherry-blossom'?'WW-PAT-JP-SAKURA-00':'WW-KAMON-'+f.slug.toUpperCase()),
    plate:plates[f.slug],variants:f.variants,
    title:f.title,detail:['京の黒染屋',...f.tags].join(' · '),
    explanation:'图录将这幅图归在「'+f.title+'」下。该题材在本站收录了 '+f.variants.length+' 幅图例。'
  })).filter(r=>r.image);
  add('motif',unique(unique(motifs,'answer'),'image'),['这枚','家纹','在图录中属于哪种','题材','？']);
  // A project name can recur in several provinces. Do not guess which entry was meant.
  add('heritage',unique(entries,'title').filter(e=>e.area&&e.id).map(e=>({
    id:e.id,answer:e.area,href:'#/research/techniques/china/'+encodeURIComponent(e.id),
    title:e.title,detail:e.batch+' · '+e.year+' 年 · '+e.category,
    explanation:'「'+e.title+'」在国家级非遗名录中的申报地区为'+e.area+'。'+(e.protectionUnit?'保护单位为'+e.protectionUnit+'。':'')
  })),['这个','国家级非遗项目','的','申报地区','是哪里？']);
  for(const q of approved){
    if(q.status!=='approved'||q.needs_review||(q.ordering?!q.options?.length:!q.options?.[q.correct_index]))continue;
    deck.push({id:'approved:'+q.id,kind:'approved',prompt:q.prompt,answers:q.options,image:q.image,title:q.theme||(q.image?'档案插图':'服饰文化'),
      aiChecked:q.ai_checked||q.reviewed_by==='Codex（AI 核对）',
      category:q.category,original:q.original,ordering:q.ordering,comparison:q.comparison,
      answer:q.ordering?JSON.stringify(q.options):q.options[q.correct_index],adopted:!!q.game_versions?.length,
      explanation:q.explanation,detail:q.evidence_note,href:q.source_href||'#/record/'+encodeURIComponent(q.record_id)});
  }
  return deck;
}

export function grids(deck){
  const motifs=deck.filter(q=>q.kind==='motif'&&q.tags.length===1);
  return [...new Set(motifs.map(q=>q.tags[0]))].flatMap(tag=>{
    const yes=motifs.filter(q=>q.tags[0]===tag),no=motifs.filter(q=>q.tags[0]!==tag);
    if(yes.length<2||no.length<7)return [];
    return [{kind:'grid',id:'grid:'+tag,yes,no,title:tag,prompt:'请选出下面所有的'+tag,parts:['请选出下面所有的',tag],
      href:'#/asset/jp-kamon?tag='+encodeURIComponent(tag)}];
  });
}

// A catalogue number can occur in more than one slot. Keep both in the saved round.
export function sampleVariant(motif,random=Math.random){
  const index=Math.floor(random()*motif.variants.length);
  return {slot:index+1,number:motif.variants[index].number};
}

export function gridVariant(motif,pick){
  if(!Number.isInteger(pick?.slot))return null;
  const index=pick.slot-1,variant=motif.variants[index];
  if(!variant||variant.number!==pick.number)return null;
  const {image,cols,rows}=motif.plate;
  return {image,cols,rows,col:index%cols,row:Math.floor(index/cols),name:variant.name,
    href:motif.href+'?no='+encodeURIComponent(variant.number)+'&slot='+pick.slot};
}

export function gridAnswer(q,options){
  const ids=new Set(q.yes.map(r=>r.id));
  return options.filter(id=>ids.has(id)).join(',');
}

export function makeRound(pool,mixed=false){
  let rows=shuffle(pool);
  if(mixed){
    const groups=['grid','stamp','motif','heritage'].map(kind=>rows.filter(q=>q.kind===kind));
    rows=[];
    while(rows.length<10&&groups.some(g=>g.length)){
      for(const group of groups)if(group.length)rows.push(group.pop());
    }
  }
  return rows.slice(0,10).map(q=>{
    if(q.kind==='grid'){
      const count=Math.min(q.yes.length,2+Math.floor(Math.random()*3));
      const motifs=shuffle([...shuffle(q.yes).slice(0,count),...shuffle(q.no).slice(0,9-count)]);
      const options=motifs.map(r=>r.id),picks=motifs.map(r=>sampleVariant(r));
      return {id:q.id,options,picks,correct:gridAnswer(q,options)};
    }
    if(q.ordering){
      const options=shuffle(q.answers);
      if(JSON.stringify(options)===q.answer)options.push(options.shift());
      return {id:q.id,options,correct:q.answer,order:[]};
    }
    // Avoid overlapping place names in a single question.
    const choices=q.answers.filter(a=>a!==q.answer&&!(q.kind==='stamp'&&a.startsWith('中国')&&q.answer.startsWith('中国')));
    const options=q.kind==='approved'?[...q.answers]:shuffle([q.answer,...shuffle(choices).slice(0,3)]);
    return {id:q.id,options,correct:q.answer};
  });
}
