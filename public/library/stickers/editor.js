import {people,byId,editKey,wearable} from './plates.js';
import {scene,applyPiece,checkedPage,clamp} from './model.js';
import {stage,geometry} from './paint.js';
import {rectify} from './rectify.js';
import {reviewCutout} from './cutout-dialog.js';

function sheetCanvas(page,source){
  const c=document.createElement('canvas');c.width=page.width;c.height=page.height;
  c.getContext('2d').drawImage(source,0,0,c.width,c.height);
  return c;
}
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
  const changes=[[0,'plate',JSON.stringify({src,pieces:page.pieces})]];
  const result=await write('/api/admin/section-edits','PUT',{id:editKey(page),revision:page.revision,changes});
  return {...page,revision:result.revision,src};
}
const control=(id,label,min,max,step=1,value=0)=>'<label>'+label+'<input type="range" data-control="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output>'+value+'</output></label>';
export function editPlate(base,source,selected,api,saved){
  const page=structuredClone(base);
  const dialog=document.createElement('dialog');dialog.className='sb-editor';
  const q=sel=>dialog.querySelector(sel),button=(id,label)=>'<button type="button" data-do="'+id+'">'+label+'</button>';
  const action=(id,fn)=>{q('[data-do="'+id+'"]').onclick=fn};
  dialog.innerHTML='<header><h2>'+base.title+'篇 · 贴纸书整理台</h2>'+button('close','关闭')+'</header>'+
    '<div class="sb-work"><div class="sb-source"><canvas aria-label="在图版点击标注"></canvas></div>'+
    '<div class="sb-tuning"><select aria-label="贴片"></select><div class="sb-edit-fields">'+
    '<label>名称<input data-name maxlength="60"></label><label>归属<select data-owner></select></label>'+
    '<label><input type="checkbox" data-unsure> 归属为推定</label><label>图注原文<textarea rows="2" maxlength="800"></textarea></label></div>'+
    '<details open><summary>勾勒与定位</summary><div class="sb-actions">'+button('cutout','沿墨线抠图')+button('outline','重描外轮廓')+button('hole','新增镂空')+button('tab','新增折耳')+button('label','框选图注')+'</div>'+
    '<p data-tip>在图版上选择贴片，右侧预览穿戴效果。</p>'+
    '<div class="sb-actions">'+button('finish','完成描点')+button('undo','撤销一点')+button('cancel','取消描点')+button('holes','清除镂空')+button('tabs','清除折耳')+button('original','撤销本片修改')+'</div></details>'+
    '<details data-adjust open><summary>穿戴校准</summary><label><input type="checkbox" data-ghost checked> 半透明对位与参考线</label><div class="sb-adjust"></div></details>'+
    '<details data-paper><summary>图版矫正</summary><p>依次点击左上、右上、右下、左下。矫正结果覆盖当前图版，保存前请核对轮廓。</p><label>更换扫描件<input type="file" accept="image/jpeg,image/png,image/webp"></label>'+
    control('exposure','曝光',-1,1,.01)+control('warmth','色温',-30,30)+control('angle','旋转',-12,12,.1)+
    '<div class="sb-actions">'+button('corners','标记四角')+button('apply','预览矫正')+button('reset','撤销矫正')+'</div></details></div>'+
    '<div class="sb-fit"><canvas aria-label="实时试穿"></canvas></div></div>'+
    '<footer><output role="status"></output><button type="button" class="sb-primary">保存本页</button></footer>';
  const c=q('.sb-source canvas'),preview=q('.sb-fit canvas'),picker=q('select'),owner=q('[data-owner]'),status=q('[role=status]');
  const original=sheetCanvas(page,source);
  let input=original,image=original,p=byId(page,selected.id),mode='',pts=[],corners;
  const resetCorners=()=>{corners=[[0,0],[page.width-1,0],[page.width-1,page.height-1],[0,page.height-1]]};
  resetCorners();
  for(const item of page.pieces)picker.add(new Option(item.name,item.id));
  function redraw(){
    c.width=page.width;c.height=page.height;
    const ctx=c.getContext('2d');ctx.drawImage(mode==='corners'?input:image,0,0);
    ctx.lineWidth=4;ctx.strokeStyle='#b7361b';ctx.fillStyle='#fabe3c30';
    if(mode!=='corners'){
      const outline=geometry(p);
      ctx.fill(outline,'evenodd');ctx.stroke(outline);
      ctx.strokeStyle='#238676';if(p.note)ctx.strokeRect(...p.note);
      for(const [x,y,x2,y2] of p.tabs){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
    }
    if(pts.length){
      ctx.beginPath();for(const [x,y] of pts)ctx.lineTo(x,y);ctx.strokeStyle='#195ab2';ctx.stroke();
      for(const [x,y] of pts){ctx.beginPath();ctx.arc(x,y,8,0,Math.PI*2);ctx.fillStyle='#195ab2';ctx.fill()}
    }
    const state=scene(page);
    applyPiece(page,state,p,p.kind==='prop'?[350,540]:undefined);
    const show=wearable(p)&&q('[data-ghost]').checked;
    stage(preview,image,page,state,{ghost:show?p.id:null,guides:show});
  }
  function begin(key=''){
    mode=key;pts=[];
    q('[data-tip]').textContent=({tab:'顺序点四角，前两点为折线的两端。',label:'点击图注框的两个对角。',outline:'沿外缘依序点击，最后完成描点。',hole:'沿镂空处依序点击，最后完成描点。',corners:'请依次点击左上、右上、右下、左下。'})[key]||'点击图版选择贴片。';
    redraw();
  }
  function show(){
    picker.value=p.id;q('[data-name]').value=p.name;q('textarea').value=p.caption;
    owner.replaceChildren();
    if(!wearable(p))owner.add(new Option('本页', ''));
    for(const doll of people(page))owner.add(new Option(doll.name,doll.id));
    owner.value=p.owner||'';owner.disabled=p.kind==='person';
    q('[data-unsure]').checked=!!p.inferred;
    q('[data-adjust]').hidden=!wearable(p);
    const panel=q('.sb-adjust');panel.replaceChildren();
    if(wearable(p)){
      p.warp??=[0,0,0,0];
      const config=[['横移',-300,1380],['纵移',-300,1750],['宽度',.6,1.5,.005],['高度',.6,1.5,.005],['上缘横移',-90,90],['上缘纵移',-90,90],['下缘横移',-90,90],['下缘纵移',-90,90]];
      panel.innerHTML=config.map(([label,lo,hi,step],i)=>control('fit'+i,label,lo,hi,step,i<4?p.fit[i]:p.warp[i-4])).join('');
      panel.querySelectorAll('input').forEach((el,i)=>el.oninput=()=>{
        el.nextSibling.textContent=el.value;
        if(i<4)p.fit[i]=Number(el.value);else p.warp[i-4]=Number(el.value);
        redraw();
      });
    }
    begin();
  }
  picker.onchange=()=>{p=byId(page,picker.value);show()};
  q('[data-ghost]').onchange=redraw;
  q('[data-name]').oninput=e=>{p.name=e.target.value;picker.selectedOptions[0].textContent=p.name};
  q('textarea').oninput=e=>p.caption=e.target.value;
  owner.onchange=()=>{p.owner=owner.value||null;redraw()};
  q('[data-unsure]').onchange=e=>p.inferred=e.target.checked;
  for(const key of ['outline','hole','tab','label','corners'])action(key,()=>begin(key));
  action('cutout',()=>{
    if(mode){status.textContent='请先完成或取消描点。';return}
    try{
      reviewCutout(image,p,page.pieces,path=>{
        p.path=path;status.textContent='已采用新轮廓，保存本页后生效。';redraw();
      });
    }catch(error){status.textContent=error.message}
  });
  action('cancel',()=>begin());
  action('original',()=>{p=page.pieces[page.pieces.indexOf(p)]=structuredClone(byId(base,p.id));picker.selectedOptions[0].textContent=p.name;show()});
  action('undo',()=>{pts.pop();redraw()});
  for(const key of ['holes','tabs'])action(key,()=>{p[key]=[];begin()});
  function finish(){
    if(!mode)return;
    const count={tab:4,corners:4,label:2}[mode];
    if(count?pts.length!==count:pts.length<3){status.textContent='请完成所需的描点';return}
    const xs=pts.map(t=>t[0]),ys=pts.map(t=>t[1]);
    const x=Math.min(...xs),y=Math.min(...ys),box=[x,y,Math.max(...xs)-x,Math.max(...ys)-y];
    if(!box[2]||!box[3]){status.textContent='请标出有效范围';return}
    const path='M'+pts.flat().join(' ')+'Z';
    if(mode==='corners'){corners=pts;if(!correct()){pts=[];return}}
    if(mode==='tab')p.tabs.push(pts.flat());
    if(mode==='label')p.note=box;
    if(mode==='hole')p.holes.push(path);
    if(mode==='outline'){
      if(p.fit){p.fit[0]+=(box[0]-p.box[0])*p.fit[2];p.fit[1]+=(box[1]-p.box[1])*p.fit[3]}
      p.path=path;p.box=box;
    }
    status.textContent='已更新预览';show();
  }
  action('finish',finish);
  c.onclick=e=>{
    const r=c.getBoundingClientRect();
    const x=clamp(Math.round((e.clientX-r.x)*page.width/r.width),0,page.width-1);
    const y=clamp(Math.round((e.clientY-r.y)*page.height/r.height),0,page.height-1);
    if(!mode){
      const hit=page.pieces.find(i=>c.getContext('2d').isPointInPath(geometry(i),x,y,'evenodd'));
      if(hit){p=hit;show()}return;
    }
    pts.push([x,y]);redraw();
    if(pts.length===({tab:4,label:2,corners:4})[mode])finish();
  };
  const paper=q('[data-paper]');
  for(const el of paper.querySelectorAll('[data-control]'))el.oninput=()=>{el.nextSibling.textContent=el.value};
  function correct(){
    try{
      const {width:w,height:h}=page;
      const values=Object.fromEntries([...paper.querySelectorAll('[data-control]')].map(el=>[el.dataset.control,Number(el.value)]));
      const buffer=input.getContext('2d').getImageData(0,0,w,h);
      const data=rectify(buffer.data,w,h,corners,values);
      const tmp=sheetCanvas(page,input);tmp.getContext('2d').putImageData(new ImageData(data,w,h),0,0);
      image=sheetCanvas(page,tmp);
      if(values.angle){
        const ctx=image.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
        ctx.translate(w/2,h/2);ctx.rotate(values.angle*Math.PI/180);ctx.drawImage(tmp,-w/2,-h/2);ctx.resetTransform();
      }
      begin();return true;
    }catch{status.textContent='无法矫正。请从左上角顺时针标记四角。';return false}
  }
  action('apply',correct);
  function reset(){
    input=image=original;resetCorners();
    for(const el of paper.querySelectorAll('[data-control]')){el.value=0;el.nextSibling.textContent=0}
    begin();
  }
  action('reset',reset);
  q('[type=file]').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>8388608||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error();
      const bmp=await createImageBitmap(file);
      reset();input=image=sheetCanvas(page,bmp);bmp.close();begin();
    }catch{status.textContent='请选择 8 MB 以内可读取的图片。'}
    e.target.value='';
  };
  const save=q('.sb-primary');
  save.onclick=async()=>{
    if(mode){status.textContent='请先完成或取消描点。';return}
    try{
      save.disabled=true;status.textContent='正在保存…';
      const latest=await writePlate(api,checkedPage(base,page),image===original?null:image);
      await saved(latest);dialog.close();
    }catch(error){status.textContent=error.message}
    finally{save.disabled=false}
  };
  action('close',()=>dialog.close());
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);dialog.showModal();show();
}
