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

export function exercises({stamps=[],families=[],plates={},entries=[],approved=[]}){
  const deck=[];
  function add(kind,rows,prompt){
    const answers=[...new Set(rows.map(r=>r.answer))];
    if(answers.length<4)return;
    for(const row of rows)deck.push({...row,kind,prompt,id:kind+':'+row.id,answers});
  }
  add('stamp',unique(stamps,'cover').filter(s=>s.group.country&&s.href&&s.title).map(s=>({
    id:s.id,image:s.cover,answer:s.group.country,href:s.href,
    title:s.title,detail:[s.group.country,s.date,s.number].filter(Boolean).join(' · '),
    explanation:'「'+s.title+'」的发行地是'+s.group.country+'。'+(s.group.title?'所属系列为「'+s.group.title+'」。':'')
  })),'这枚邮票的发行地是哪里？');
  const motifs=families.map(f=>({
    id:f.slug,image:plates[f.slug]?.cover,answer:f.title.split('（')[0].trim(),tags:f.tags,
    href:'#/asset/images-'+(f.slug==='crest-cherry-blossom'?'WW-PAT-JP-SAKURA-00':'WW-KAMON-'+f.slug.toUpperCase()),
    // The plate importer crops the first cell for the cover.
    variantName:f.variants[0].name,variantNumber:f.variants[0].number,
    title:f.title,detail:['京の黒染屋',...f.tags].join(' · '),
    explanation:'图录将这幅图归在「'+f.title+'」下。该题材在本站收录了 '+f.variants.length+' 幅图例。'
  })).filter(r=>r.image);
  add('motif',unique(unique(motifs,'answer'),'image'),'这枚家纹在图录中属于哪种题材？');
  // A project name can recur in several provinces. Do not guess which entry was meant.
  add('heritage',unique(entries,'title').filter(e=>e.area&&e.id).map(e=>({
    id:e.id,answer:e.area,href:'#/research/techniques/china/'+encodeURIComponent(e.id),
    title:e.title,detail:e.batch+' · '+e.year+' 年 · '+e.category,
    explanation:'「'+e.title+'」在国家级非遗名录中的申报地区为'+e.area+'。'+(e.protectionUnit?'保护单位为'+e.protectionUnit+'。':'')
  })),'这个国家级非遗项目的申报地区是哪里？');
  for(const q of approved){
    if(q.status!=='approved'||q.needs_review||!q.options?.[q.correct_index])continue;
    deck.push({id:'approved:'+q.id,kind:'approved',prompt:q.prompt,answers:q.options,
      answer:q.options[q.correct_index],adopted:!!q.game_versions?.length,
      explanation:q.explanation,detail:q.evidence_note,href:'#/record/'+encodeURIComponent(q.record_id)});
  }
  return deck;
}

export function grids(deck){
  const motifs=deck.filter(q=>q.kind==='motif'&&q.tags.length===1);
  return [...new Set(motifs.map(q=>q.tags[0]))].flatMap(tag=>{
    const yes=motifs.filter(q=>q.tags[0]===tag),no=motifs.filter(q=>q.tags[0]!==tag);
    if(yes.length<2||no.length<7)return [];
    return [{kind:'grid',id:'grid:'+tag,yes,no,title:tag,prompt:'请选出下面所有的'+tag,
      href:'#/asset/jp-kamon?tag='+encodeURIComponent(tag)}];
  });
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
      const options=shuffle([...shuffle(q.yes).slice(0,count),...shuffle(q.no).slice(0,9-count)]).map(r=>r.id);
      return {id:q.id,options,correct:gridAnswer(q,options)};
    }
    // Keep overlapping postal jurisdictions out of the same choice set.
    const choices=q.answers.filter(a=>a!==q.answer&&!(q.kind==='stamp'&&a.startsWith('中国')&&q.answer.startsWith('中国')));
    const options=q.kind==='approved'?[...q.answers]:shuffle([q.answer,...shuffle(choices).slice(0,3)]);
    return {id:q.id,options,correct:q.answer};
  });
}
