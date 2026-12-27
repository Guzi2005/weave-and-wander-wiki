// Each step gives the visible interval in the flat cord's arc-length coordinates.
// References refer to operations, not to elapsed time in the animation.
const flower=[
  [.49,.51,'116 · 找中点'],
  [.24,.52,'116–117 · 绕两圈，并排留在食指上'],
  [.24,.64,'118–119 · 右股作大耳，横包双圈，向外翻'],
  [.15,.64,'120–122 · 左股穿两圈，走右股下方，向上挑入翻耳'],
  [.11,.64,'122 · 穿回双圈，回到左侧'],
  [.11,.8,'123–125 · 展开右耳，再包一次，翻出小耳'],
  [.065,.8,'126–127 · 从小耳下方挑入'],
  [.03,.8,'127–128 · 再穿回双圈'],
  [.03,.89,'129 · 右端隔股挑第一、第三股'],
  [.03,.978,'130 · 翻面半周，挑近身一耳'],
  [0,1,'131 · 检查两端和七个外耳'],
  [0,1,'132–136 · 先理结心，再匀外耳']
];
const cloth=[
  [.49,.51,'2 · 红蓝标出两端，食指留环'],
  [.46,.65,'3 · 绕过拇指'],
  [.44,.73,'4–5 · 拇指环套住食指环'],
  [.32,.93,'6–7 · 抽出食指环'],
  [.25,.93,'8 · 红端挑过蓝线，从下方穿出'],
  [.08,.93,'9–10 · 红端穿上环，留中央方孔'],
  [0,.93,'11–12 · 红端由下穿出方孔'],
  [0,1,'13 · 蓝端由同孔穿出'],
  [0,1,'14–22 · 对齐两脚，逐股收紧，最后理顶']
];
const button=[
  [.57,.63,'1 · 对折留环'],[.5,.73,'2 · 绕圈压线'],[.46,.86,'3 · 翻圈再压'],
  [.30,.86,'4 · 从下绕入，压二挑一压一'],[.30,.9,'5 · 提起另一端'],
  [.30,1,'6 · 从下回穿中央孔'],[0,1,'7 · 绕顶，从同孔穿出'],[0,1,'8 · 收紧顶圈和两脚']
];
export function lesson(g,s){
  const known=!s.paths&&!s.graph&&!Object.values(s.flip).some(Boolean)&&
    ({gukhwa:flower,sampin:cloth,'double-button':button})[s.id];
  if(known)return known;
  const n=Math.max(1,Math.min(20,Math.max(...g.lines.map(l=>l.hits.length))));
  return [...Array.from({length:n},(_,i)=>[0,(i+1)/n,'沿绳穿绕']),[0,1,'整理绳路']];
}
export function interval(rows,t){
  const index=Math.max(0,Math.min(rows.length-1,Math.ceil(t)-1));
  const [a,b,title]=rows[index],prev=rows[index-1]||[a,a];
  const f=Math.min(1,Math.max(0,t-index));
  return {lo:prev[0]+(a-prev[0])*f,hi:prev[1]+(b-prev[1])*f,title,index,
    dress:index===rows.length-1?f:0};
}
export function player(host,signal){
  const bar=host.querySelector('[data-lesson]'),range=bar.querySelector('input'),play=bar.querySelector('[data-play]');
  let frame=0,rows=[],viewer,graph,last=0;
  function stop(){
    cancelAnimationFrame(frame);frame=0;play.textContent='播放';
  }
  function seek(t){
    range.value=t;
    const state=interval(rows,t);
    const prev=rows[state.index-1]||[rows[0][0],rows[0][0]];
    const left=state.lo<prev[0];
    const lastHit=graph.cuts.filter(c=>c.pair.every(h=>{
      const f=h.d/graph.lines[h.line].len;
      return state.lo<=f&&f<=state.hi;
    })).flatMap(c=>c.pair.map(h=>({...h,f:h.d/graph.lines[h.line].len})))
      .filter(h=>left?h.f<prev[0]:h.f>prev[1])
      .sort((a,b)=>left?a.f-b.f:b.f-a.f)[0];
    bar.querySelector('output').textContent=(state.index+1)+' / '+rows.length+'　'+state.title+
      (lastHit&&state.dress===0?'　交点 '+(lastHit.id+1)+(lastHit.up?' 压':' 挑'):'');
    viewer.reveal(state);
  }
  function tick(now){
    const t=Math.min(rows.length,+range.value+Math.min(100,now-last)/1600);
    last=now;seek(t);
    if(t>=rows.length)stop();else frame=requestAnimationFrame(tick);
  }
  play.onclick=()=>{
    if(frame)return stop();
    if(+range.value>=rows.length)seek(0);
    play.textContent='暂停';last=performance.now();frame=requestAnimationFrame(tick);
  };
  range.oninput=()=>{stop();seek(+range.value);};
  for(const b of bar.querySelectorAll('[data-skip]'))b.onclick=()=>{
    stop();const dir=+b.dataset.skip;
    seek(Math.max(1,Math.min(rows.length,Math.ceil(+range.value)+dir)));
  };
  signal.addEventListener('abort',stop,{once:true});
  return (view,g,s)=>{
    stop();bar.hidden=!view||!g.lines.some(l=>l.len);
    if(bar.hidden)return;
    viewer=view;graph=g;rows=lesson(g,s);range.max=rows.length;
    range.value=rows.length;
    bar.querySelector('output').textContent=rows.length+' 步'+(rows===cloth?' · E. Bolor 图 2–22 · 背面推演':rows===flower?' · 《매듭장》照片 116–136 · 遮挡处推演':' · 走线回放');
  };
}
