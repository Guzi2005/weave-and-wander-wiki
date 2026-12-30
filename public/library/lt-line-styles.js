const styles=[
 ['plain','单线','Paprastų linijų',10,75,'各地都有简洁的单线纹。把线条排得紧密的压缩式是它的一个分支，在小立陶宛尤其常见。'],
 ['ground','底色勾边','Fonu apvedžiotų kontūrų',12,76,'用底色沿纹样外缘勾出一圈负形，像一道贴着轮廓的影子。苏瓦尔基亚常见，祖基亚较少。'],
 ['fine','细线随形','Siauresnėmis rašto linijomis apvedžiotų pagrindinių linijų',13,76,'一条或几条细线沿主线走向重复。细线宽一根纱，留出的底色也宽一根纱。'],
 ['multiple','复线','Keliagubų atkartotų linijų',14,77,'三根纱宽的轮廓重复两次或更多次，中间隔一根纱宽的底色。也可在宽轮廓内重复细线。'],
 ['window','宽线开格','Labai plačios linijos su langučiais kontūro viduje',15,78,'宽线内部留出一格格空隙。苏瓦尔基亚最流行，祖基亚次之，萨莫吉希亚和奥克施泰蒂亚较少见。'],
 ['rake','耙齿线','Grėbliukinės linijos',16,78,'短枝垂直伸出主线，形如小耙或尖刺。除小立陶宛外，各地都很常见。'],
 ['dot','点饰面','Taškuotų plotų',17,79,'用点填饰成片的区域，常与底色勾边合用。多见于苏瓦尔基亚和萨莫吉希亚，小立陶宛也有。'],
 ['tooth','锯齿轮廓','Dantytų siluetų',18,79,'在菱形、十字、半菱形折线组合等纹样的边缘加齿。主要见于祖基亚和苏瓦尔基亚。']
];
export function styleIndex(cite){
  const roman=['X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII'];
  const strip=(plate,page)=>`<a class="lt-strip" href="#/asset/WW-BIB-LT-TUMENAS-2002?pdfPage=${page-1}" title="查看原书表 ${roman[plate-10]}"><img loading="lazy" src="/assets/patterns/lt-op/lt-style-${plate}.webp" alt="表 ${roman[plate-10]} 织带局部"></a>`;
  return `<section class="lt-styles" data-ai-section="WW-PAT-LT-10:line-styles"><h2>同一母题的不同织法</h2>
  <p>表 10 按母题区分图形。下图按线条与轮廓的处理方式排列，取自图梅纳斯专著的前八类。原书另列较晚出现的文字纹（<i lang="lt">šriftinis ornamentas</i>）。次年论文提到八种表现方式，表 11–14 的分组与专著并不完全相同。${cite('style')}${cite('paper')}</p>
  <div class="lt-terms">${styles.map(([id,zh,lt,plate,page,text])=>`<section data-ai-section="WW-PAT-LT-10:style-${id}"><h2>${zh} ${cite('ex'+page)}</h2>
    <div class="lt-strips">${strip(plate,page)}${plate===10?strip(11,76):''}</div><p>${text}</p><small lang="lt">🇱🇹 ${lt}</small></section>`).join('')}</div></section>
  <section class="lt-reading" data-ai-section="WW-PAT-LT-10:reading"><h2>织工怎样区分纹样</h2>
  <p>「乡村织工把那些在风格上已经远离基本理想型的符号看成不同的类型，因为她们给它们起了不同的名字。」${cite('paper')}</p>
  <p>「猫爪纹只有单线式。」作者将猫爪纹（<i lang="lt">katpėdėlė</i>）与小云杉（<i lang="lt">eglutė</i>）等纹样放在一起讨论。小云杉虽然古老，表现方式却不多，因此不能只凭风格数量判断母题的年代。${cite('paper')}</p>
  <p>「民族纹样的形成并不单由织造技术及由此形成的传统构图规则决定。」纹样的传播、借用以及不同地方织工的创造活动也可能影响纹样形成。${cite('paper')}</p>
  <small>引号内为节译，其余为转述。图版可点开原页。</small></section>`;
}
