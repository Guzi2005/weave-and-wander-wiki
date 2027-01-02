import {people,byId,editKey,wearable,movable,pieceKind,fitting,wearAs,wearers} from './plates.js';
import {scene,layout,applyPiece,checkedPage,clamp,stageView} from './model.js';
import {stage,tile,pick,cut,brim,hitLayer,fitGuides} from './paint.js';
import {bounds,corners,noteBox,recut,moveFit,reassign,history,brimPath,setWearer,initialPosition,brushSegment,revertedPiece} from './editor-model.js';
import {sheetCanvas,corrected,brushMask,inkPath,markSheet,toPage} from './editor-tools.js';
import {canvasView} from './editor-view.js';
import {layerEditor,regionBrush} from './editor-layers.js';
import {editorHTML} from './editor-ui.js';
import {coverEditor} from './editor-covers.js';

export async function writePlate(api,page,image){
  const write=(url,method,body)=>api(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  let src=page.src;
  if(image){
    const data=image.toDataURL('image/webp',.97);
    if(!data.startsWith('data:image/webp;base64,'))throw Error('浏览器不支持 WebP 编码');
    const file=await write('/api/media','POST',{mime:'image/webp',data_base64:data.split(',')[1]});
    if(!/^\/media\/[a-z0-9_-]+\.webp$/i.test(file.path))throw Error('图版地址无效');
    src=file.path;
  }
  const changes=[[0,'plate',JSON.stringify({src,pieces:page.pieces,covers:page.covers,fitVersion:1})]];
  const result=await write('/api/admin/section-edits','PUT',{id:editKey(page),revision:page.revision,changes});
  return {...page,revision:result.revision,src};
}

const enlarge=([x,y,w,h],m)=>[x-m,y-m,w+2*m,h+2*m];
const inside=([x,y,w,h],[u,v])=>u>=x&&v>=y&&u<=x+w&&v<=y+h;
const near=(a,b,range)=>Math.hypot(a[0]-b[0],a[1]-b[1])<=range;

export function editPlate(base,source,selected,api,saved,look){
  const page=structuredClone(base);
  const dialog=document.createElement('dialog');dialog.className='sb-editor';
  dialog.setAttribute('aria-labelledby','sb-ed-title');
  dialog.innerHTML=editorHTML();
  const q=sel=>dialog.querySelector(sel),all=sel=>[...dialog.querySelectorAll(sel)];
  const button=id=>q('[data-do="'+id+'"]');
  const action=(id,fn)=>{button(id).onclick=fn};
  const control=id=>q('[data-control="'+id+'"]');
  for(const [key,v] of Object.entries(page.inkSettings||{})){
    const input=control(key);
    input.value=v;input.nextElementSibling.value=v;
  }
  const value=id=>Number(control(id).value);
  const press=(id,on)=>button(id).setAttribute('aria-pressed',String(!!on));
  const save=q('.sb-primary'),status=q('[role=status]');
  q('header small').textContent=page.title+'篇';
  const original=sheetCanvas(page,source);
  const plain=()=>({corners:corners([0,0,page.width-1,page.height-1]),angle:0,exposure:0,warmth:0,contrast:0,saturation:0});
  const stack=history();
  let input=original,image=original,paper=plain(),p=byId(page,selected.id);
  let mode='fit',tool='erase',state=scene(page,look),frame,view,ghost=false,moving=false;
  let hover,active,mask,draft,points=[],busy=false,dirty=false,timer;
  let brimMode='line',anchor,brushHover,addingTab=false;
  const paintingBrim=()=>tool==='brim'&&brimMode!=='line';
  let panTool=false,snap=true;
  const togglePan=on=>{
    panTool=on;press('pan',on);
    left.host.toggleAttribute('data-pan',on);
    right.host.toggleAttribute('data-pan',on&&mode==='layers');
  };
  const film=q('.sb-film');
  const modes=['fit','layers','trim','tab','cover','notes','paper'];
  const hasOutfits=page.pieces.some(wearable);
  button('layers').disabled=!hasOutfits;
  const left=canvasView(q('.sb-source .sb-window'),{
    start:startLeft,hover:hoverLeft,leave:clearHover,change:drawLeft,
    double:()=>{if(points.length>=3)finish();else if(mode==='fit')focusPiece()}
  });
  const right=canvasView(q('.sb-fit .sb-window'),{
    start:startRight,change:drawRightGuides,hover:pos=>{
      if(mode==='layers'){
        if(layers.sorting()){right.host.style.cursor='grab';return}
        right.host.style.cursor='crosshair';
        layers.hover(right.guides,pos,right.scale,frame.scale);
      }else right.host.style.cursor=hitOutfit(pos)?'grab':'default';
    },leave:()=>{if(mode==='layers')drawRight()},
    double:()=>{if(mode!=='layers')right.reset(null)},resize:drawRight,margin:()=>mode==='fit'&&!movable(p)?0:12
  });
  const scan=left.canvas,preview=right.canvas;
  scan.width=page.width;scan.height=page.height;
  const ctx=scan.getContext('2d');
  const viewport=matchMedia('(max-width: 730px)');
  const target=()=>fitting(p,state.actor)||p;
  const layers=layerEditor({page,q,button,action,press,snapshot:()=>snapshot(),record,select,tell,redraw,
    changeMode:()=>setMode('layers'),current:()=>({item:p,actor:state.actor,image,look:state.looks[state.actor]})});
  const sorting=()=>mode==='layers'&&layers.sorting();
  const covers=coverEditor({page,q,button,action,snapshot:()=>snapshot(),record,redraw,tell,
    begin(){togglePan(false);showPane('left')}});
  const snapshot=()=>({actor:state.actor,region:layers.index(),pieces:structuredClone(page.pieces),
    covers:structuredClone(page.covers),coverIndex:covers.index(),id:p.id,paper:structuredClone(paper),input});
  const changed=s=>s.input!==input||JSON.stringify(s.paper)!==JSON.stringify(paper)||
    JSON.stringify(s.covers||[])!==JSON.stringify(page.covers||[])||
    JSON.stringify(s.pieces)!==JSON.stringify(page.pieces);
  const startPage=snapshot();
  function tell(message){
    status.textContent=message;status.hidden=!message;
    clearTimeout(timer);
    if(message)timer=setTimeout(()=>{status.hidden=true},4200);
  }
  function sync(){
    dirty=changed(startPage);
    q('[data-dirty]').textContent=dirty?'未保存':'';
    save.disabled=busy||!dirty||!!points.length;
    button('undo').disabled=!points.length&&!stack.canUndo;
    button('redo').disabled=!!points.length||!stack.canRedo;
    const revert=button('revert');
    revert.title=mode==='tab'?'还原折耳':mode==='trim'?'还原修边':'还原这张贴片的全部修改';
    revert.setAttribute('aria-label',revert.title);
    revert.disabled=!!points.length||JSON.stringify(p)===JSON.stringify(revertedPiece(p,byId(base,p.id),mode));
    button('home').disabled=!wearable(p)||samePosition();
  }
  function record(before,key){
    if(changed(before))stack.record(before,key);
    sync();
  }
  function restore(next){
    if(!next)return;
    const different=next.input!==input||JSON.stringify(paper)!==JSON.stringify(next.paper);
    page.pieces=next.pieces;input=next.input;paper=next.paper;
    page.covers=next.covers;covers.refresh(next.coverIndex);
    if(different)correct();
    select(byId(page,next.id),false,next.actor);
    if(mode==='layers'){layers.restore(next.region);layers.refresh();redraw()}
  }
  function historyStep(dir){
    if(left.active||right.active||busy)return;
    if(points.length){
      if(dir==='undo'){points.pop();updateLine()}
    }else restore(stack[dir](snapshot()));
  }
  action('undo',()=>historyStep('undo'));
  action('redo',()=>historyStep('redo'));
  let displayed;
  function drawLeft(){
    if(sorting())return;
    const guides=left.beginGuides();
    if(mode==='layers'){
      displayed=null;
      return layers.draw(ctx,guides,left.scale);
    }
    const source=mode==='paper'?input:image;
    if(displayed!==source){
      ctx.clearRect(0,0,page.width,page.height);ctx.drawImage(source,0,0);
      displayed=source;
    }
    if(mode==='cover')return covers.draw(guides,left.scale);
    markSheet(guides,source,draft||p,left.scale,{mode,hover,points,quad:paper.corners,active,seam:tool==='brim'&&!!draft,painting:paintingBrim()});
  }
  const showFit=()=>mode==='fit'&&wearable(p)&&(ghost||moving);
  function drawRightGuides(){
    const guides=right.beginGuides();
    if(showFit())fitGuides(guides,byId(page,state.actor),frame,view,right.scale);
  }
  function drawRight(){
    if(mode==='notes'){
      const c=q('.sb-label-detail canvas');
      c.hidden=!p.note;q('.sb-label-detail p').hidden=!!p.note;
      if(p.note){
        const [x,y,w,h]=p.note;
        c.width=w;c.height=h;c.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
      }
      button('locate').disabled=button('remove-note').disabled=!p.note;
    }else if(mode==='paper'||mode==='cover'){
      preview.width=page.width;preview.height=page.height;
      preview.getContext('2d').drawImage(image,0,0);
      if(mode==='cover')covers.draw(preview.getContext('2d'));
    }else if(mode==='trim'&&tool==='brim'&&p.kind==='head'){
      const doll=byId(page,state.actor),[x,y,w]=doll.box;
      const hat=draft||p,fit=fitting(hat,doll.id).fit;
      const top=Math.min(y,fit[1]),bottom=doll.neck+30;
      const scale=Math.min(698/Math.max(w,hat.box[2]),845/(bottom-top));
      const proof={...page,pieces:page.pieces.map(part=>part===p?hat:part)};
      stage(preview,image,proof,state,{frame:{center:x+w/2,baseline:(top+bottom)/2+408/scale,scale}});
    }else if(mode==='trim'||mode==='tab'){
      tile(preview,image,draft||p,18,mode==='tab');
    }else if(movable(p)&&mode!=='layers'){
      const [x,y,w,h]=p.box;
      preview.width=preview.height=Math.ceil(Math.hypot(w,h))+12;
      const c=preview.getContext('2d');
      c.translate(preview.width/2,preview.height/2);
      c.rotate((p.angle||0)*Math.PI/180);c.translate(-x-w/2,-y-h/2);cut(c,image,p);
    }else{
      view=stageView(Math.max(1,right.host.clientWidth),Math.max(1,right.host.clientHeight));
      view.y=(view.height-940)/2;
      stage(preview,image,page,state,{frame,view,ghost:showFit()?p.id:null});
    }
    drawRightGuides();
  }
  function redraw(){drawLeft();drawRight()}
  function updateLabel(){
    q('.sb-piece-name small').textContent=[pieceKind(p),byId(page,p.owner)?.name].filter(Boolean).join(' · ');
    q('[data-do=rename] span').textContent=p.name||'未命名';
    for(const b of film.children){
      const item=byId(page,b.dataset.piece);
      b.hidden=mode==='layers'&&!wearable(item)&&!(sorting()&&item.kind==='person');
      b.title=item.name;b.setAttribute('aria-label',item.name);
      b.setAttribute('aria-pressed',String(item===p));
    }
  }
  function choose(item){
    if(points.length){tell('先闭合或取消描点。');return}
    if(left.active||right.active)return;
    select(item,mode!=='layers');
  }
  for(const item of page.pieces){
    const b=document.createElement('button');
    b.dataset.piece=item.id;b.append(document.createElement('canvas'));
    b.onclick=()=>choose(byId(page,b.dataset.piece));
    film.append(b);
  }
  function thumbs(){
    for(const b of film.children)tile(b.firstChild,image,byId(page,b.dataset.piece),4);
  }
  function focusPiece(){
    if(mode==='layers'){
      const body=byId(page,state.actor);
      left.reset(enlarge(body.box,body.box[3]*.045));
    }else left.reset(enlarge(p.box,55));
  }
  function showPane(side){
    dialog.dataset.side=side;
    press('left',side==='left');press('right',side==='right');
  }
  function select(item,refocus=true,actor=state.actor){
    if(mode==='layers'&&!wearable(item)&&!(sorting()&&item.kind==='person'&&page.pieces.some(part=>fitting(part,item.id)))){
      if(item.kind==='person')actor=item.id;
      const worn=byId(page,state.looks[actor]?.outfit);
      item=worn&&fitting(worn,actor)?worn:page.pieces.find(part=>fitting(part,actor))||page.pieces.find(wearable);
    }
    const switchPiece=p.id!==item.id,fromProp=movable(p),oldActor=state.actor;
    if(item!==p)mask=null;
    p=item;points=[];hover=active=anchor=brushHover=draft=null;addingTab=false;
    state=scene(page,state);state.props=[];
    if(p.kind!=='prop')applyPiece(page,state,wearAs(p,actor)||p,[0,0]);
    state.cast=[state.actor];
    delete state.looks[state.actor].hatAngle;
    if(p.kind==='person'&&switchPiece&&!sorting())state.looks[p.id]={};
    frame=layout(base,state.actor);
    if(tool==='ink'||tool==='brim'&&p.kind!=='head')tool='erase';
    if(switchPiece&&mode==='fit'&&viewport.matches)showPane('right');
    fillNotes();updateLabel();thumbs();toolbar();redraw();sync();
    // Keep the magnified hand in view when comparing clothes.
    if(refocus||oldActor!==state.actor||switchPiece&&mode!=='layers'){
      if(mode==='trim'||mode==='tab'||mode==='layers')focusPiece();
      else left.reset(null);
      right.reset(null);
    }else if(mode==='trim'||mode==='tab'||movable(p)||fromProp)right.reset(null);
    film.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function setMode(key){
    if(points.length){tell('先闭合或取消描点。');return}
    if(left.active||right.active)return;
    togglePan(false);mode=key;dialog.dataset.mode=mode;
    if(mode==='tab')tool='tab';
    else if(tool==='tab')tool='erase';
    showPane(mode==='trim'||mode==='tab'||mode==='layers'&&!sorting()||mode==='cover'?'left':'right');
    select(p);
  }
  for(const name of modes)action(name,()=>setMode(name));
  for(const [id,view] of [['left',left],['right',right]]){
    action(id,()=>showPane(id));
    action(id+'-in',()=>view.zoom(1.4));
    action(id+'-out',()=>view.zoom(1/1.4));
    action(id+'-fit',()=>view.reset(null));
  }
  action('focus',focusPiece);
  action('pan',()=>togglePan(!panTool));
  for(const [key,step] of [['prev',-1],['next',1]])action(key,()=>{
    const options=mode==='layers'?page.pieces.filter(part=>wearable(part)||sorting()&&part.kind==='person'):page.pieces;
    const n=options.length;choose(options[(options.indexOf(p)+step+n)%n]);
  });
  action('rename',()=>{setMode('notes');if(mode==='notes')q('[data-name]').focus()});
  action('revert',()=>{
    const before=snapshot();
    const item=revertedPiece(p,byId(base,p.id),mode);
    page.pieces[page.pieces.indexOf(p)]=item;select(item);record(before);
  });

  function toolbar(){
    for(const id of modes)press(id,id===mode);
    for(const el of all('[data-for]'))el.hidden=el.dataset.for!==mode;
    const layering=mode==='layers';
    dialog.toggleAttribute('data-sorting',sorting());
    q('.sb-order').hidden=!sorting();
    q('.sb-layers').hidden=!layering||sorting();
    q('[data-stack-tools]').hidden=!sorting();
    for(const el of all('[data-region-tools]'))el.hidden=sorting();
    if(layering)layers.refresh();
    const fit=mode==='fit',trim=mode==='trim',notes=mode==='notes',prop=movable(p);
    const multiple=wearable(p)&&people(page).length>1;
    q('[data-fitting]').hidden=!fit||!(multiple||prop||p.kind==='head');
    q('[data-tilt]').hidden=!(prop||p.kind==='head');
    q('[data-wearers]').hidden=button('unfit').hidden=!multiple;
    if(fit&&multiple)fitOptions();
    control('tilt').value=target().angle||0;control('tilt').nextElementSibling.value=(target().angle||0)+'°';
    button('brim').hidden=p.kind!=='head';
    button('clear-brim').hidden=p.kind!=='head'||!brim(p)||!!points.length;
    const covering=mode==='cover';
    if(covering)covers.refresh();
    const title={layers:'试穿效果',fit:prop?'布景道具':'试穿',trim:tool==='brim'?'帽檐试戴':'剪下效果',tab:'展开效果',cover:'遮盖预览',notes:'图注与归属',paper:'矫正预览'}[mode];
    q('.sb-fit h3').textContent=title;
    button('right').textContent=title;
    q('.sb-fit .sb-ed-zoom').hidden=right.host.hidden=notes;
    q('.sb-ed-notes').hidden=!notes;
    q('footer').hidden=mode==='paper'||covering;
    button('ghost').hidden=button('home').hidden=!fit||!wearable(p);
    button('light').hidden=!(trim||mode==='tab'||fit&&prop);
    button('pan').hidden=fit;
    button('revert').hidden=layering||covering;
    button('focus').hidden=mode==='paper'||layering||covering;
    button('left').textContent=layering?'底偶':'图版';
    right.host.classList.toggle('sb-isolated',trim||mode==='tab'||fit&&prop);
    press('ghost',ghost);
    q('.sb-source h3').textContent=layering?'底偶 · '+byId(page,state.actor).name:mode==='paper'?'扫描件':'图版';
    const pen=tool==='add'||tool==='erase'||paintingBrim();
    q('[data-brim-tools]').hidden=tool!=='brim';
    for(const side of ['line','front','back'])press('brim-'+side,brimMode===side);
    q('[data-pens]').hidden=!pen;
    q('[data-trace]').hidden=tool!=='ink';
    q('[data-drawing]').hidden=pen||tool==='ink';
    q('[data-delete]').hidden=active?.kind!=='holes';
    press('new-tab',addingTab||points.length>0);
    button('new-tab').disabled=!!points.length;
    button('cancel-tab').disabled=!addingTab&&!points.length;
    button('delete-tab').disabled=active?.kind!=='tabs';
    button('snap').hidden=tool!=='brim';press('snap',snap);
    button('finish').querySelector('span').textContent=tool==='brim'?'完成分片':'闭合';
    button('finish').disabled=tool==='brim'?!draft:points.length<3;
    button('apply-ink').disabled=!draft;
    for(const b of all('[data-trim] button'))press(b.dataset.do,b.dataset.do===tool);
    for(const id of ['angle','exposure','warmth','contrast','saturation']){
      const el=control(id);el.value=paper[id];el.nextElementSibling.value=el.value;
    }
    const hint={erase:'擦除 · Shift 拖出直线，Shift 单击接上一笔',add:'补回 · Shift 拖出直线，Shift 单击接上一笔',
      ink:'调低墨线保留淡色边缘，平滑可减轻锯齿',hole:'点回起点闭合，拖动已有镂空可调整位置',outline:'沿外缘点选，点回起点闭合',
      brim:paintingBrim()?'蓝色在头前，橙色在头后。按住 Shift 拉直线':'沿帽檐点选分界线，或用画笔涂前片、后片',
      tab:'点四角新增，前两点定折线。拖动折耳或角点调整'}[tool];
    q('.sb-source p').textContent={layers:'涂选手臂等局部。修改选区会同步到这位纸偶的所有衣装',fit:viewport.matches?'点选贴片试穿，双指缩放':'点击贴片，或拖到右边试穿',trim:hint,tab:hint,notes:'拖出图注框，拖角调整范围，拖框移动',paper:'拖动四角校正透视，保存后覆盖本页图版'}[mode];
    q('.sb-fit p').textContent={layers:'在下方换衣，单独设置每件衣装的遮挡关系',fit:prop?'设定初始角度，游戏中可自由摆放':wearable(p)?'拖动对位，方向键微调。位置按角色保存':'点选图版或下方的衣装试穿',
      trim:'滚轮或双指缩放，按住空格拖动画面',tab:'显示展开的折耳，选中后按 Delete 可删除',notes:'点下方贴片可继续校对',paper:'调色作用于整页，双击滑杆还原单项'}[mode];
    left.host.style.cursor=fit?'default':mode==='paper'?'grab':'crosshair';
    if(covering){
      q('.sb-source p').textContent='拖出遮盖框，拖动贴纸移动，拖角调整大小';
      q('.sb-fit p').textContent='文字自动换行、缩放。留空只遮图，原图保留';
    }
    if(sorting())q('.sb-fit p').textContent='点选试穿，拖动图层或用按钮排序。顺序只影响当前纸偶';
    right.host.style.cursor=sorting()?'grab':layering?'crosshair':fit&&wearable(p)?'grab':'default';
  }

  function fitOptions(){
    const host=q('[data-wearers]');
    host.replaceChildren('可穿戴');
    for(const doll of people(page)){
      const on=!!fitting(p,doll.id);
      const choice=document.createElement('button');
      choice.type='button';choice.dataset.wearer=doll.id;
      choice.textContent=(on?'':'＋ ')+doll.name;
      choice.title=on?'为'+doll.name+'调整位置':'允许'+doll.name+'穿戴并试穿';
      choice.setAttribute('aria-pressed',String(state.actor===doll.id));
      choice.onclick=()=>{
        const before=snapshot();
        setWearer(page,p,doll.id,true);select(p,false,doll.id);record(before);
      };
      host.append(choice);
    }
    button('unfit').disabled=wearers(page,p).length===1;
    button('unfit').title='取消'+byId(page,state.actor).name+'的穿戴资格';
  }
  action('unfit',()=>{
    const before=snapshot();
    setWearer(page,p,state.actor,false);
    select(p,false,wearers(page,p)[0].id);record(before);
  });

  // Fit the visible layers in a stable reference frame, independent of zoom.
  function resetPosition(){
    const initial=byId(base,p.id);
    const fit=fitting(initial,state.actor)?.fit||initialPosition(page,initial,state.actor);
    return [0,1].map(i=>fit[i]+p.box[i]-initial.box[i]);
  }
  function samePosition(){return resetPosition().every((v,i)=>target().fit[i]===v)}
  action('home',()=>{
    const before=snapshot();target().fit=[...resetPosition(),1,1];drawRight();record(before);
  });
  action('ghost',()=>{ghost=!ghost;press('ghost',ghost);drawRight()});
  action('light',()=>right.host.classList.toggle('sb-dark'));
  function hitOutfit([x,y]){
    if(mode!=='fit'||movable(p))return;
    const u=(x-view.x-380)/frame.scale+frame.center;
    const v=(y-view.y-878)/frame.scale+frame.baseline;
    const hit=hitLayer(ctx,page,byId(page,state.actor),state.looks[state.actor],u,v);
    if(wearable(hit))return hit;
  }
  function startRight(pos){
    if(sorting())return;
    if(mode==='layers')return layers.start(pos,([x,y])=>[
      (x-view.x-380)/frame.scale+frame.center,(y-view.y-878)/frame.scale+frame.baseline
    ]);
    const item=hitOutfit(pos);
    if(!item)return;
    if(p!==item)select(item,false);
    const before=snapshot(),initial=target().fit.slice();
    const move=at=>{
      moving=true;
      moveFit(p,frame,initial,clamp(at[0],0,preview.width)-pos[0],clamp(at[1],0,preview.height)-pos[1],state.actor);
      drawRight();
    };
    return {move,end(at){if(moving)move(at);moving=false;drawRight();record(before)},
      cancel(){target().fit=initial;moving=false;drawRight()}};
  }
  function fillNotes(){
    q('[data-name]').value=p.name;q('.sb-ed-notes textarea').value=p.caption;
    q('[data-belongs]').hidden=p.kind==='person';
    q('[data-unsure]').checked=!!p.inferred;
    const owners=q('.sb-owners');owners.replaceChildren();
    if(p.kind==='person')return;
    const list=people(page);if(!wearable(p))list.unshift(null);
    for(const doll of list){
      const id=doll?.id||null,b=document.createElement('button');
      b.textContent=doll?.name||'本页';
      b.setAttribute('aria-pressed',String(p.owner===id));
      if(doll){
        const c=document.createElement('canvas');tile(c,image,doll);b.prepend(c);
      }
      b.onclick=()=>{
        if(p.owner===id)return;
        const before=snapshot();
        reassign(page,p,id);select(p,false,id);record(before);
      };
      owners.append(b);
    }
  }
  for(const [selector,key] of [['[data-name]','name'],['.sb-ed-notes textarea','caption'],['[data-unsure]','inferred']]){
    q(selector).oninput=e=>{
      const before=snapshot();p[key]=key==='inferred'?e.target.checked:e.target.value;
      updateLabel();record(before,p.id+key);
    };
  }
  action('locate',()=>{showPane('left');left.reset(enlarge(p.note,55))});
  action('remove-note',()=>{
    const before=snapshot();p.note=null;redraw();record(before);
  });
  function noteHandle(pos,r){
    if(!p.note)return 'new';
    const index=corners(p.note).findIndex(pt=>near(pt,pos,r));
    return index>=0?index:inside(p.note,pos)?'move':'new';
  }
  function adjustNote(start,r){
    const before=snapshot(),initial=p.note,handle=noteHandle(start,r);
    function move(at){
      const box=noteBox(page,initial,handle,start,toPage(page,at));
      if(box[2]>2&&box[3]>2){p.note=box;redraw()}
    }
    return {move,end(at){move(at);record(before)},cancel(){p.note=initial;redraw()}};
  }

  // Local edits start from the current cut line. Automatic extraction is opt-in.
  function trace(){
    draft=structuredClone(p);
    try{recut(draft,inkPath(image,p,page.pieces,value('ink'),value('gap'),value('smooth')))}
    catch(error){draft=null;tell(error.message)}
    toolbar();redraw();right.reset(null);
  }
  function setTool(key){
    togglePan(false);tool=key;points=[];active=anchor=draft=null;addingTab=false;clearHover();
    if(tool==='ink')trace();
    else{toolbar();redraw();right.reset(null)}
    sync();
  }
  for(const b of all('[data-trim] button'))b.onclick=()=>{
    if(points.length){tell('先闭合或取消描点。');return}
    setTool(b.dataset.do);
  };
  action('snap',()=>{snap=!snap;updateLine()});
  for(const side of ['line','front','back'])action('brim-'+side,()=>{
    if(points.length){tell('请先完成分片或取消描点。');return}
    brimMode=side;anchor=brushHover=null;togglePan(false);toolbar();drawLeft();
  });
  function updateLine(){
    if(tool==='brim'){
      draft=null;
      if(points.length>=2){
        let light;
        if(snap){
          const [x,y,w,h]=p.box.map(Math.round);
          const data=image.getContext('2d').getImageData(x,y,w,h).data;
          light=(u,v)=>{
            const i=4*(clamp(Math.round(u)-x,0,w-1)+clamp(Math.round(v)-y,0,h-1)*w);
            return (data[i]+2*data[i+1]+data[i+2])/4;
          };
        }
        try{draft={...p,brim:brimPath(points,target().angle,light)}}
        catch(error){tell(error.message)}
      }
      drawRight();
    }
    drawLeft();toolbar();sync();
  }
  action('apply-ink',()=>{
    const before=snapshot();recut(p,draft.path);mask=null;setTool('erase');thumbs();record(before);
  });
  action('cancel',()=>setTool('erase'));
  action('new-tab',()=>{
    togglePan(false);addingTab=true;active=null;toolbar();drawLeft();
  });
  action('cancel-tab',()=>setTool('tab'));
  action('finish',finish);
  action('clear-brim',()=>{
    const before=snapshot();p.brim=null;setTool('erase');record(before);
  });
  function finish(){
    if(!points.length)return;
    const before=snapshot();
    if(tool==='brim'){
      if(!draft)return;
      p.brim=draft.brim;setTool('erase');record(before);
      return;
    }
    const [,,w,h]=bounds(points);
    if(points.length<(tool==='tab'?4:3)||!w||!h){tell('请标出有效范围。');return}
    try{
      const path='M'+points.flat().join(' ')+'Z';
      if(tool==='tab')p.tabs.push(points.flat());
      else if(tool==='hole')p.holes.push(path);
      else{recut(p,path);mask=null}
      setTool(mode==='tab'?'tab':'erase');thumbs();record(before);
    }catch(error){tell(error.message)}
  }
  function removeMark(){
    if(!active)return;
    const before=snapshot();
    p[active.kind].splice(active.index,1);active=null;
    toolbar();redraw();thumbs();record(before);
  }
  action('delete',removeMark);
  action('delete-tab',removeMark);
  function markAt(pos,r){
    if(points.length||addingTab)return;
    if(mode==='tab'){
      let hit;
      for(const [index,t] of p.tabs.entries()){
        for(let i=0;i<8;i+=2){
          const distance=Math.hypot(t[i]-pos[0],t[i+1]-pos[1]);
          if(distance<=r){hit={kind:'tabs',index,i};r=distance}
        }
        if(!hit&&ctx.isPointInPath(new Path2D('M'+t.join(' ')+'Z'),...pos))hit={kind:'tabs',index};
      }
      return hit;
    }
    if(mode==='trim'&&tool==='hole'){
      const index=p.holes.findIndex(h=>ctx.isPointInPath(new Path2D(h),...pos));
      if(index!==-1)return {kind:'holes',index};
    }
  }
  function adjustMark(start){
    const before=snapshot(),{kind,index,i}=active;
    const old=p[kind][index];
    function move(at){
      const [x,y]=toPage(page,at);
      if(kind==='tabs'){
        p.tabs[index]=old.map((v,n)=>{
          if(i!==undefined&&n!==i&&n!==i+1)return v;
          return n%2?clamp(v+y-start[1],0,page.height-1):clamp(v+x-start[0],0,page.width-1);
        });
      }else{
        let j=0;
        p.holes[index]=old.replace(/-?\d+(?:\.\d+)?/g,v=>String(Number(v)+(j++%2?y-start[1]:x-start[0])));
      }
      redraw();
    }
    return {move,end(){thumbs();record(before)},cancel(){p[kind][index]=old;redraw()}};
  }
  function previewLine(from,to,diameter){
    const ctx=left.guides;
    ctx.save();ctx.beginPath();ctx.lineWidth=diameter;ctx.lineCap='round';
    ctx.strokeStyle=paintingBrim()?(brimMode==='back'?'#ed851d99':'#3936a599'):tool==='erase'?'#bf334c99':'#007565a8';
    ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();ctx.restore();
  }
  function brush(start,event){
    const before=snapshot(),segment=brushSegment(start,anchor,left.scale,event.shiftKey);
    const diameter=value('size'),erase=tool==='erase';
    const trail=[];
    let line;
    function move(at,e){
      const pt=toPage(page,at),last=trail.at(-1);
      line=segment(pt,e.shiftKey);
      if(line){
        drawLeft();previewLine(...line,diameter);
      }else if(!last||!near(last,pt,0)){
        previewLine(last||pt,pt,diameter);
        trail.push(pt);
      }
    }
    brushHover=null;drawLeft();move(start,event);
    return {move,end(at,e){
      try{
        // Draw into the persistent bitmap only once. Changing direction or
        // pressing Shift midway must not leave earlier preview segments behind.
        move(at,e);
        const paint=brushMask(page,p,mask);
        for(const pt of line||trail)paint.stroke(pt,diameter,erase);
        const path=paint.finish();
        if(path){recut(p,path);mask=paint.draft;record(before);thumbs()}
        anchor=toPage(page,at);
      }
      catch(error){tell(error.message)}
      redraw();right.reset(null);
    },cancel:drawLeft};
  }
  function brushBrim(pt,event){
    const before=snapshot(),back=brimMode==='back',size=value('size');
    // A first back stroke subtracts from a whole hat. A first front stroke
    // selects the visible portion of a hat behind the head.
    const initial=brim(p)||(back?p.path:'');
    const segment=brushSegment(pt,anchor,left.scale,event.shiftKey);
    let paint=regionBrush(p,initial,true),frame,line;
    function previewStroke(){
      frame=0;
      const path=paint.trace();
      // A zero-area path keeps a fully hidden front distinct from no split.
      draft=path===initial?null:{...p,brim:path||'M0 0Z'};
      redraw();
    }
    function move(at,e){
      const point=toPage(page,at);
      line=segment(point,e.shiftKey);
      if(line){
        cancelAnimationFrame(frame);draft=null;redraw();previewLine(...line,size);
        return;
      }
      paint.stroke(point,size,back);
      if(!frame)frame=requestAnimationFrame(()=>{try{previewStroke()}catch{/* report at end */}});
    }
    function cancel(){cancelAnimationFrame(frame);draft=null;redraw()}
    brushHover=null;move(pt,event);
    return {move,cancel,end(at,e){
      move(at,e);cancelAnimationFrame(frame);
      try{
        if(line){
          paint=regionBrush(p,initial,true);
          for(const point of line)paint.stroke(point,size,back);
        }
        previewStroke();
        if(draft){p.brim=draft.brim;record(before)}
        anchor=toPage(page,at);
      }catch(error){tell(error.message)}
      draft=null;toolbar();redraw();
    }};
  }
  function startTrim(pt,r,e){
    if(tool==='ink')return;
    if(paintingBrim())return brushBrim(pt,e);
    if(tool==='erase'||tool==='add')return brush(pt,e);
    active=markAt(pt,r);toolbar();drawLeft();
    if(active)return adjustMark(pt);
    if(['hole','outline','tab','brim'].includes(tool)){
      return {end(at){
        const pos=toPage(page,at);
        if(tool!=='tab'&&tool!=='brim'&&points.length>=3&&near(points[0],pos,r)){finish();return}
        if(!points.length||!near(points.at(-1),pos,1))points.push(pos);
        if(tool==='tab'&&points.length===4){finish();return}
        updateLine();
      }};
    }
  }
  function hoverLeft(at,e,scale){
    const pt=toPage(page,at),r=10/scale;
    if(mode==='layers'){
      if(!panTool&&!sorting())layers.hover(left.guides,at,scale);
    }else if(mode==='fit'){
      const hit=inside([0,0,page.width,page.height],at)&&pick(ctx,page,...pt);
      if(hover!==hit){hover=hit;drawLeft()}
      left.host.style.cursor=hit?'pointer':'grab';
    }else if(mode==='tab'||mode==='trim'&&tool==='hole'){
      left.host.style.cursor=markAt(pt,r)?'move':'crosshair';
    }else if(mode==='trim'&&(paintingBrim()||['add','erase'].includes(tool))){
      drawLeft();
      brushHover=pt;
      if(e.shiftKey&&anchor)previewLine(anchor,pt,value('size'));
      const ctx=left.guides;
      ctx.save();ctx.beginPath();ctx.arc(...pt,value('size')/2,0,Math.PI*2);
      ctx.lineWidth=1/scale;ctx.strokeStyle=paintingBrim()?(brimMode==='back'?'#b85100':'#3936a5'):tool==='erase'?'#b73640':'#087767';ctx.stroke();ctx.restore();
    }else if(mode==='notes'||mode==='cover'){
      const handle=mode==='cover'?covers.handle(pt,r):noteHandle(pt,r);
      left.host.style.cursor=handle==='move'?'move':handle==='new'?'crosshair':handle%2?'nesw-resize':'nwse-resize';
    }else if(mode==='paper')left.host.style.cursor=paper.corners.some(v=>near(v,at,r))?'move':'grab';
  }
  function clearHover(){hover=brushHover=null;drawLeft()}
  function startLeft(at,e,scale){
    const r=(e.pointerType==='touch'?18:10)/scale;
    const pt=toPage(page,at);
    if(mode==='paper')return adjustCorner(at,r);
    if(sorting())return;
    if(mode==='layers')return layers.start(at,pt=>pt);
    if(!inside([0,0,page.width,page.height],at))return;
    if(mode==='notes')return adjustNote(pt,r);
    if(mode==='cover')return covers.start(pt,r);
    if(mode==='trim'||mode==='tab')return startTrim(pt,r,e);
    const hit=pick(ctx,page,...pt);
    if(!hit)return;
    // Dropping from the sheet tries the printed placement without editing it.
    // Moving a layer already on the doll is the deliberate calibration gesture.
    let floating;
    const cancel=()=>{floating?.remove();clearHover()};
    return {cancel,move(_,event){
      if(viewport.matches||!wearable(hit))return;
      if(!floating){
        if(Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)<5)return;
        floating=document.createElement('canvas');floating.className='sb-in-hand';
        tile(floating,image,hit,0);dialog.append(floating);
        floating.style.width=floating.width*scale+'px';
      }
      floating.style.left=event.clientX-(at[0]-hit.box[0])*scale+'px';
      floating.style.top=event.clientY-(at[1]-hit.box[1])*scale+'px';
    },end(_,event){
      cancel();
      if(floating&&event.clientX<right.host.getBoundingClientRect().left)return;
      if(hit!==p)select(hit,false);
      else showPane('right');
    }};
  }

  function correct(){
    try{
      image=JSON.stringify(paper)===JSON.stringify(plain())?input:corrected(page,input,paper);
      return true;
    }catch{tell('四角不能交叉，请重新拖动。');return false}
  }
  function adjustCorner(at,r){
    const i=paper.corners.findIndex(pt=>near(pt,at,r));
    if(i<0)return;
    const before=snapshot();
    function move(pos){paper.corners[i]=toPage(page,pos);drawLeft()}
    function cancel(){paper=before.paper;drawLeft()}
    return {move,cancel,end(){
      if(!correct()){cancel();return}
      drawRight();record(before);
    }};
  }
  function replace(scan){
    const before=snapshot();
    image=input=scan;paper=plain();toolbar();redraw();record(before);
  }
  action('file',()=>q('[type=file]').click());
  action('reset',()=>replace(original));
  q('[type=file]').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    e.target.value='';
    try{
      if(file.size>8388608||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error();
      const bmp=await createImageBitmap(file);
      if(dialog.open&&!busy&&mode==='paper')replace(sheetCanvas(page,bmp));
      bmp.close();
    }catch{tell('请选择 8 MB 以内可读取的图片。')}
  };
  for(const el of all('[data-control]')){
    const key=el.dataset.control;
    el.oninput=()=>{
      el.nextElementSibling.value=el.value;
      if(key==='tilt'){
        const before=snapshot();
        if(Number(el.value))target().angle=Number(el.value);else delete target().angle;
        el.nextElementSibling.value=el.value+'°';drawRight();record(before,p.id+'-tilt-'+state.actor);
      }else if(key in paper){
        const before=snapshot();paper[key]=Number(el.value);
        if(!correct())paper=before.paper;
        drawRight();record(before,key);
      }
    };
    if(key in paper)el.ondblclick=()=>{el.value=0;el.oninput()};
    if(['ink','gap','smooth'].includes(key))el.onchange=trace;
  }
  action('level',()=>{control('tilt').value=0;control('tilt').oninput()});

  function close(){
    if(busy)return;
    if(left.active||right.active){left.cancel();right.cancel();return}
    if(points.length||addingTab){setTool(mode==='tab'?'tab':'erase');return}
    if(!dirty||confirm('本页还有未保存的修改，确定放弃吗？'))dialog.close();
  }
  action('close',close);
  dialog.oncancel=e=>{e.preventDefault();close()};
  dialog.onclose=()=>{
    left.destroy();right.destroy();dialog.remove();clearTimeout(timer);
  };
  save.onclick=async()=>{
    if(save.disabled||left.active||right.active)return;
    try{
      busy=true;dialog.inert=true;sync();tell('正在保存…');
      const latest=await writePlate(api,checkedPage(base,page),image===original?null:image);
      await saved(latest);dialog.close();
    }catch(error){tell(error.message)}
    finally{busy=false;dialog.inert=false;sync()}
  };
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const pan=on=>{
    left.host.toggleAttribute('data-pan',panTool||on);right.host.toggleAttribute('data-pan',on||panTool&&mode==='layers');
  };
  dialog.onkeydown=e=>{
    if(busy||e.isComposing)return;
    const key=e.key.toLowerCase(),cmd=e.ctrlKey||e.metaKey;
    if(cmd&&key==='s'){e.preventDefault();save.click();return}
    if(e.target.matches('input:not([type=range]),textarea'))return;
    if(cmd&&(key==='z'||key==='y')){
      e.preventDefault();historyStep(key==='y'||e.shiftKey?'redo':'undo');return;
    }
    if(e.key===' '&&!e.target.closest('button')){e.preventDefault();pan(true)}
    if(left.active||right.active)return;
    if(key==='shift'&&!e.repeat&&anchor&&brushHover){
      drawLeft();previewLine(anchor,brushHover,value('size'));
    }
    if(e.key==='Enter'&&points.length){e.preventDefault();finish()}
    if(e.key==='Delete'&&active){e.preventDefault();removeMark()}
    if(e.key==='Delete'&&mode==='cover'){e.preventDefault();button('remove-cover').click()}
    if(arrows[e.key]&&!e.target.matches('input')&&mode==='fit'&&wearable(p)){
      e.preventDefault();
      const before=snapshot(),step=e.shiftKey?10:1;
      const [dx,dy]=arrows[e.key];
      const fit=target().fit;fit[0]+=dx*step;fit[1]+=dy*step;
      drawRight();record(before,p.id+'-nudge-'+state.actor);
    }
  };
  dialog.onkeyup=e=>{
    if(e.key===' ')pan(false);
    if(e.key==='Shift'&&!left.active&&brushHover)drawLeft();
  };
  dialog.addEventListener('focusout',()=>pan(false));
  document.body.append(dialog);dialog.showModal();
  setMode(page.contentWarning&&page.covers?.length?'cover':'fit');
}
