export function mountRoster(load,dress,portrait){
  const root=document.querySelector('#roster'), lineup=root.querySelector('#lineup');
  const creator=root.querySelector('#creator'), name=creator.querySelector('input');
  const draft={kind:'create',title:'创建角色',wardrobe:{topColor:'#8ebac4',bottomColor:'#30486d',hairColor:'#493530'}};
  const personal={kind:'personal',title:'个人形象',image:'./personal.webp'};
  const choices=[draft,{kind:'preset',title:'墨黑博拉',image:'./preset.webp'},personal];
  let index=1, key, bottom;
  const session=fetch('/api/auth/session',{cache:'no-store'}).then(r=>r.json()).catch(()=>null);
  function align(){
    const selected=lineup.children[index];
    lineup.style.setProperty('--offset',-(selected.offsetLeft+selected.offsetWidth/2)+'px');
  }
  function measure(){
    if(root.hidden)return;
    align();
    bottom=root.getBoundingClientRect().top-12;
    document.querySelector('canvas').dispatchEvent(new Event('redraw'));
  }
  new ResizeObserver(measure).observe(root);
  function show(next){
    const direction=Math.sign(next-index);
    index=next;
    const choice=choices[index];
    creator.hidden=choice!==draft;
    root.querySelector('#signin').hidden=choice!==personal||!!personal.user;
    for(const [i,item] of choices.entries()){
      const btn=lineup.children[i]??lineup.appendChild(document.createElement('button'));
      btn.type='button';
      btn.setAttribute('aria-label',item.title);
      const art=document.createElement('span');
      if(item.kind==='create')art.textContent='+';
      else if(item.image){
        const img=new Image();img.src=item.image;img.alt='';
        art.append(img);
      }
      const title=document.createElement('span');
      title.textContent=item.title;
      btn.replaceChildren(art,title);
      btn.setAttribute('aria-current',String(i===index));
      btn.hidden=Math.abs(i-index)>1;
      btn.onclick=()=>show(i);
    }
    root.querySelector('#prev').disabled=index===0;
    root.querySelector('#next').disabled=index===choices.length-1;
    align();
    if(direction)load(choice,direction);
  }
  function step(delta){show(Math.min(choices.length-1,Math.max(0,index+delta)));}
  root.querySelector('#prev').onclick=()=>step(-1);
  root.querySelector('#next').onclick=()=>step(1);
  for(const [field,label,options] of [
    ['hat','帽子',[['none','无帽'],['lhasa-black-hat','宽檐帽'],['beret','贝雷帽']]],
    ['braidStyle','发型',[['default','原发'],['single-classic','单辫'],['double-front','双辫']]]
  ]){
    const group=document.createElement('div');
    group.setAttribute('role','group');group.setAttribute('aria-label',label);
    for(const [value,title] of options){
      const button=document.createElement('button');
      button.type='button';button.textContent=title;
      button.setAttribute('aria-pressed',String(!group.childElementCount));
      button.onclick=()=>{
        for(const el of group.children)el.setAttribute('aria-pressed',String(el===button));
        draft.wardrobe[field]=value;
        dress(draft.wardrobe);
      };
      group.append(button);
    }
    creator.append(group);
  }
  for(const [field,label] of [['hairColor','发色'],['topColor','上装'],['bottomColor','下装']]){
    const swatch=document.createElement('input');
    swatch.type='color';swatch.value=draft.wardrobe[field];swatch.title=label;swatch.setAttribute('aria-label',label);
    swatch.oninput=()=>{draft.wardrobe[field]=swatch.value;dress(draft.wardrobe);};
    root.querySelector('#looks').append(swatch);
  }
  creator.onsubmit=async e=>{
    e.preventDefault();
    await session;
    if(index!==0)return;
    choices.push({kind:'local',image:portrait(),title:name.value.trim()||'角色 '+(choices.length-2),wardrobe:{...draft.wardrobe}});
    name.value='';
    try{localStorage.setItem(key,JSON.stringify(choices.slice(3)));}catch{document.querySelector('#mode').textContent='仅本次可用';}
    show(choices.length-1);
  };
  show(index);
  session.then(data=>{
    const user=data?.user;
    key='ww.palm.characters.'+(user?.id??'guest');
    if(user?.avatar)personal.image=user.avatar;
    personal.user=user;personal.wardrobe=user?.wardrobe??{};
    try{
      for(const item of JSON.parse(localStorage.getItem(key)||'[]')){
        if(item?.kind==='local'&&item.wardrobe&&typeof item.title==='string'){
          if(!item.image?.startsWith('data:image/'))delete item.image;
          choices.push(item);
        }
      }
    }catch{/* Storage may be unavailable in private mode. */}
    show(index);
    if(index===2&&user)load(personal);
  });
  function capture(item,image){
    if(!image||item===draft||item!==choices[index])return;
    item.image=image;
    const img=lineup.children[index].querySelector('img');
    if(img)img.src=image;
  }
  return {step,capture,current:()=>choices[index],bottom:()=>bottom};
}
