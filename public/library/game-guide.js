// Match RestBench.available_span at reservation time, before recovery begins.
export function reserveSeats(energy,occupied){
  if(energy<=15){
    for(let i=0;i<2;i++)if(!occupied[i]&&!occupied[i+1])return [i,i+1];
  }
  const seat=occupied.indexOf(false);
  return seat<0?[]:[seat];
}

const benchHref='#/model-assets/WW-GAME-REST-BENCH';
const chapterHref=id=>'#/guide?section='+id;
const topics=[
  ['start','从选中第一位员工开始'],
  ['view','跟随、旋转与视角复位'],
  ['staff','工作速度与休息时机'],
  ['mint','取糖、补货与每日余量'],
  ['rest','试试怎样留出相邻空位'],
  ['research','从服饰原图找到三维部件'],
  ['wiki','影像、模型与节点样式'],
  ['mobile','在触屏上看原图与模型'],
  ['co-create','补充资料、修订与投稿'],
  ['quiz','按主题练习，回看出处'],
];

function restDemo(el){
  const range=el('input',{type:'range',min:0,max:100,value:15,'aria-label':'预约时体力'});
  const value=el('output');
  const result=el('p',{class:'gg-result',role:'status'});
  const occupied=[false,false,false];
  const seats=['左座','中座','右座'].map((name,i)=>{
    const button=el('button',{type:'button','aria-label':name+'有其他员工'});
    button.onclick=()=>{occupied[i]=!occupied[i];update();};
    return button;
  });
  function update(){
    const energy=Number(range.value);
    value.textContent=energy+'%';
    range.setAttribute('aria-valuetext',value.textContent);
    const chosen=energy>=85?[]:reserveSeats(energy,occupied);
    seats.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(occupied[i]));
      button.classList.toggle('is-chosen',chosen.includes(i));
      button.textContent=['左','中','右'][i]+'座　'+(occupied[i]?'有人':chosen.includes(i)?'预约':'空闲');
    });
    result.textContent=energy>=85?'已达到 85% 的复工体力，无需继续占座。':
      !chosen.length?'满座了。腾出一个座位再试。':
      chosen.length===2?'侧躺小睡。体力不高于 15%，有相邻的两个空位。':
      energy<=15?'坐下休息。没有相邻的两个空位，只预约一席。':
      '坐下休息。预约时体力高于 15%，即使有相邻空位也只占一席。';
  }
  range.oninput=update;
  update();
  return el('div',{class:'gg-demo'},[
    el('a',{href:benchHref},[el('img',{src:'/assets/guide/props/rest-bench.webp',alt:'三人长椅'}),'查看三维模型 →']),
    el('div',{},[
      el('h3',{text:'试着安排一次休息'}),
      el('p',{text:'假设员工正要休息。点中座让别人坐下，再试试调节体力。'}),
      el('label',{},['预约时体力',range,value]),
      el('div',{class:'gg-seats'},seats),result,
    ]),
  ]);
}

export function showGuide(view,el,chapters,requested){
  const find=id=>chapters.find(c=>c.id===id);
  const current=find(requested);
  const illustration=c=>el('img',{src:'/assets/guide/'+c.image+'-game-blocks.png',alt:'',width:96,height:96});
  const jump=(text,href)=>el('a',{href,text});
  const planned=chapters.filter(c=>c.planned);
  const directory=()=>el('details',{class:'gg-later'},[
    el('summary',{text:'筹备中的章节'}),
    el('nav',{'aria-label':'筹备中的章节'},planned.map(c=>jump(c.title,chapterHref(c.id)))),
  ]);
  const shell=el('div',{class:'game-guide'});
  document.title=(current?current.title+' | ':'')+'游戏指南 | W&W Wiki';
  if(!current){
    const tiles=items=>el('nav',{class:'gg-tiles'},items.map(([id,description])=>{
      const c=find(id);
      return el('a',{href:chapterHref(id)},[
        illustration(c),el('span',{},[el('strong',{text:c.title}),el('small',{text:description})]),
      ]);
    }));
    const section=(key,title,children)=>el('section',{'data-ai-section':'game-guide:'+key},[
      el('h2',{text:title}),...children,
    ]);
    shell.append(
      el('header',{class:'gg-banner'},[
        el('h1',{text:'游戏指南'}),
        el('p',{text:'从第一天开店，到看懂一件衣服。'}),
        el('nav',{'aria-label':'指南快捷入口'},[
          jump('第一次开店 →',chapterHref('start')),jump('模型资产','#/model-assets'),jump('答题练习','#/practice'),
        ]),
      ]),
      el('div',{class:'gg-shop'},[
        section('shop','照看店铺',[tiles(topics.slice(0,4))]),
        el('section',{class:'gg-feature','data-ai-section':'game-guide:bench'},[
          el('h2',{text:'长椅与小睡'}),
          el('p',{text:'空着两个座位，为什么员工还是坐着休息？'}),
          el('a',{href:benchHref},[el('img',{src:'/assets/guide/props/rest-bench.webp',alt:'查看三人长椅模型'})]),
          el('nav',{},[jump('试排座位 →',chapterHref('rest')),jump('三人长椅 3D',benchHref)]),
        ]),
      ]),
      section('explore','查阅与参与',[tiles(topics.slice(5))]),directory(),
    );
  }else{
    const ids=topics.map(([id])=>id);
    const index=ids.indexOf(current.id);
    const next=find(ids[index+1]);
    const content=el('section',{class:'gg-reader','data-ai-section':'game-guide:chapter-'+current.id},[
      el('h2',{},[illustration(current),current.title]),
      current.planned?el('small',{text:'筹备中'}):null,
      ...current.content,
      el('nav',{class:'gg-end'},[
        jump('← 指南目录','#/guide'),
        next&&!current.planned?jump('下一篇　'+next.title+' →',chapterHref(next.id)):null,
      ]),
    ]);
    if(current.id==='rest')content.querySelector('p').after(restDemo(el));
    const list=el('nav',{class:'gg-index','aria-label':'更多章节'},[
      ...ids.map(id=>el('a',{href:chapterHref(id),text:find(id).title,...(current.id===id?{'aria-current':'page'}:{})})),
      directory(),
    ]);
    shell.append(el('header',{class:'gg-crumb'},[
      el('h1',{},[jump('游戏指南','#/guide')]),jump('模型资产','#/model-assets'),jump('答题练习','#/practice'),
    ]),el('div',{class:'gg-spread'},[list,content]));
  }
  view.replaceChildren(shell);
  window.scrollTo(0,0);
}
