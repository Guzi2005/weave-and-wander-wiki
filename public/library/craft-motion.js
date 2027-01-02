import * as T from '../vendor/three/build/three.module.js';

// glTF coordinates are metres. At the bottom of the dip the rod is at
// 836 mm, the bath at 712 mm. Leave a narrow, feathered wet edge.
export function dyeFraction(localY,passes){
  return T.MathUtils.smoothstep(-localY,.105,.143)*(1-Math.pow(.19,passes));
}

// Reuse the rigid tracks in the downloadable file. Deliberately keep the
// drive and the band clocks separate so disengaging never rewinds a reel.
function clipsFor(model,animations){
  return new Map(animations.map(clip=>{
    const tracks=clip.tracks.map(track=>{
      const [name,property]=track.name.split('.');
      return {name,target:model.getObjectByName(name)[property],curve:track.createInterpolant()};
    });
    return [clip.name,(fraction,include=()=>true)=>{
      for(const t of tracks)if(include(t.name))t.target.fromArray(t.curve.evaluate(fraction*clip.duration));
    }];
  }));
}

// Preserve buffer views, authored origin and clips. Only change the variant
// scales in the JSON chunk, so the selected assembly is portable to Godot.
export function configureWheel(buffer,choices){
  const bytes=new DataView(buffer),length=bytes.getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)));
  for(const n of doc.nodes){
    for(const [group,number] of Object.entries(choices)){
      if(!n.name.startsWith(group))continue;
      n.scale=Array(3).fill(n.name===group+number?1:0);
    }
  }
  doc.nodes[0].extras.selected=choices;
  const json=new TextEncoder().encode(JSON.stringify(doc));
  const pad=(4-json.length%4)%4;
  const header=buffer.slice(0,20),view=new DataView(header);
  view.setUint32(8,buffer.byteLength-length+json.length+pad,true);
  view.setUint32(12,json.length+pad,true);
  return new Blob([header,json,new Uint8Array(pad).fill(32),buffer.slice(20+length)],{type:'model/gltf-binary'});
}

export function bindCraft(asset,{model,animations,canvas,camera,orbit,pair,draw}){
  if(!pair?.querySelector('[data-craft]'))return;
  const events=new AbortController(),{signal}=events,panel=pair.querySelector('.prop-actions');
  const get=name=>model.getObjectByName(name),buttons=new Map([...panel.querySelectorAll('[data-craft]')].map(el=>[el.dataset.craft,el]));
  const button=k=>buttons.get(k),out=panel.querySelector('output');
  const variants=[...panel.querySelectorAll('[data-variant]')],shaft=panel.querySelector('[data-shaft]');
  const wheel=asset.craft==='wheel',loom=asset.craft==='loom',yard=asset.craft==='yard';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clips=clipsFor(model,animations);
  const loops=animations.filter(c=>c.name.endsWith('Band'));
  const duration=animations.find(c=>c.name===(loom?'Weave':'Spin'))?.duration;
  const cloth=get('Cloth'),fabric=cloth?.geometry.attributes.color;
  const initial=fabric?.array.slice();
  let frame=0,last=0,playing=false,slow=false,belts=true,elapsed=0,engaged=0;
  const vat=panel.querySelector('[data-vat]');
  let operation='',progress=0,dips=0,layer=0,bay=true,savedCamera;
  const selectedVat=()=>Number(vat?.value||1);
  function showLayer(next){
    if(!layer&&next)savedCamera={target:orbit.target.clone(),position:camera.position.clone()};
    layer=next;
    if(layer){
      orbit.target.set(0,layer===1 ? .94 : .46,0);
      camera.position.setFromSphericalCoords(layer===1?8.1:6.8,layer===1?1.28:1.05,.21).add(orbit.target);
    }else if(savedCamera){
      orbit.target.copy(savedCamera.target);
      camera.position.copy(savedCamera.position);
      savedCamera=null;
    }
    orbit.update();
  }
  let linkURL,source,revision=0;
  const link=pair.closest('article')?.querySelector('.ap-download-menu a[download]');
  const lids=new Map();
  for(const c of animations)if(/^(Uncover|Vent)/.test(c.name))lids.set(c.name,{value:0,target:0});
  function updateParts(){
    const selection={};
    for(const el of variants){
      const type=el.dataset.variant;
      selection[type]=el.value;
      for(const option of el.options){
        const obj=get(type+option.value);
        obj.visible=el.value===option.value;
        obj.scale.setScalar(obj.visible?1:0);
      }
    }
    if(!link||!wheel)return;
    const current=++revision;
    if(linkURL)URL.revokeObjectURL(linkURL);
    linkURL=null;
    link.href=asset.model;link.download='';
    if(variants.every(v=>v.value==='4969'))return;
    link.removeAttribute('href');
    source??=fetch(asset.model,{signal}).then(res=>{
      if(!res.ok)throw Error('GLB '+res.status);
      return res.arrayBuffer();
    });
    source.then(buffer=>{
      if(signal.aborted||current!==revision)return;
      linkURL=URL.createObjectURL(configureWheel(buffer,selection));
      link.href=linkURL;
      link.download='LNM-EM-4969-'+Object.values(selection).join('-')+'.glb';
    }).catch(()=>{
      if(signal.aborted||current!==revision)return;
      source=null;out.textContent='换件文件生成失败，请重新选择部件';
    });
  }
  function tint(depth=0){
    const base=new T.Color('#234673');
    if(yard&&operation==='Dip')base.lerp(new T.Color('#47786e'),
      (1-T.MathUtils.smoothstep(progress,.68,.97))*depth/(dips+1));
    const pos=cloth.geometry.attributes.position;
    for(let i=0;i<fabric.count;i++){
      const f=dyeFraction(pos.getY(i),dips+depth);
      fabric.setXYZ(i,initial[3*i]*(1-f)+base.r*f,initial[3*i+1]*(1-f)+base.g*f,initial[3*i+2]*(1-f)+base.b*f);
    }
    fabric.needsUpdate=true;
  }
  function motion(){
    if(wheel){
      clips.get('Spin')(elapsed/duration%1,n=>n!=='Bobbin'&&n!=='Flyer'&&!n.endsWith('Joint'));
      clips.get('Spin')(engaged/duration%1,n=>n==='Bobbin'||n==='Flyer');
      for(const c of loops){
        get(c.name).visible=get(c.name+'Joint').visible=belts;
        clips.get(c.name)(engaged/c.duration%1);
      }
      button('bands').textContent=belts?'卸下带绳':'装上带绳';
      out.textContent=belts?'大轮 1 圈　纺翼 8 圈　线轴 9 圈':'传动已断开';
    }else if(loom){
      const f=elapsed/duration%1;
      clips.get('Weave')(f);
      const pick=Math.floor(f*10),t=f*10-pick;
      shaft.value=String(1+Math.floor(pick/2));
      out.textContent=(t<.17?(pick%2?'交替地综':'选综'):t<.38?(pick%2?'地综开口':'提花综'):t<.68?'投梭':t<.82?'回综':'打纬')+'　'+(pick+1)+' / 10';
    }else{
      const target=selectedVat();
      for(const [name,state] of lids){
        const k=name==='Vent'?'vent':'lid'+name.at(-1);
        clips.get(name)(state.value);
        if(yard&&k!=='vent')continue;
        button(k).setAttribute('aria-pressed',!!state.target);
        if(name==='Vent')button(k).textContent=state.target?'合上火床':'打开火床';
        if(!yard)button(k).textContent=state.target?'合盖':'开盖';
        if(name==='Uncover1')button(k).disabled=!!operation;
      }
      if(yard){
        const underground=layer===2;
        get('FrontBank').visible=get('FloorTools').visible=layer===0;
        get('CutFace').visible=layer===1;
        get('WindowBay').visible=bay&&!underground;
        for(const name of ['RammedEarth','DyeRack','Paddle','DipRod','Lid1','Lid2','Lid3','Lid4']){
          get(name).visible=!underground;
        }
        get('FireCover').visible=!underground||lids.get('Vent').value<1;
        button('bay').disabled=underground;
        button('earth').disabled=!!operation;
        button('bay').textContent=bay?'收起窗架':'展开窗架';
        button('earth').textContent=['查看剖面','查看地下','恢复地面'][layer];
        button('cover').textContent=lids.get('Uncover'+target).target?'合盖':'开盖';
        vat.disabled=button('cover').disabled=!!operation;
      }
      const suffix=target===1?'':String(target);
      clips.get('Dip'+suffix)(operation==='Dip'?progress:0);
      clips.get('Stir'+suffix)?.(operation==='Stir'?progress:0);
      if(operation==='Dip')tint(T.MathUtils.smoothstep(progress,.45,.81));
      if(yard){
        const active=T.MathUtils.smoothstep(progress,.32,.45)*(1-T.MathUtils.smoothstep(progress,.64,.84));
        for(let n=1;n<=4;n++){
          const water=get('Indigo'+n),wave=n===target?active:0;
          water.position.y=.701+wave*(.004+.003*Math.sin(progress*65));
          water.rotation.x=.012*wave*Math.sin(progress*41);
          get('Bloom'+n).rotation.y=n===target&&operation==='Stir'?4*Math.PI*T.MathUtils.smoothstep(progress,.35,.65):0;
        }
      }else if(operation==='Stir')get('Indigo1').rotation.y=progress*4*Math.PI;
      for(const k of ['wash','stir','dip'])if(button(k))button(k).disabled=!!operation;
      out.textContent=operation==='Stir'?'搅动中':operation==='Dip'?(progress<.43?'入缸':progress<.57?'浸染':yard&&progress>.76?'显色':'提布'):'浸染 '+dips+' 次';
    }
    if(button('play')){
      button('play').textContent=playing?'暂停':wheel?'踏动':'织造';
      button('play').setAttribute('aria-pressed',playing);
      button('slow').setAttribute('aria-pressed',slow);
    }
    draw();
  }
  function advance(dt){
    elapsed+=dt;
    if(belts)engaged+=dt;
  }
  function tick(now){
    frame=0;
    const dt=T.MathUtils.clamp((now-last)/1000,0,.09);
    last=now;
    if(playing)advance(dt*(slow ? .22 : 1));
    let more=playing;
    for(const state of lids.values()){
      state.value+=T.MathUtils.clamp(state.target-state.value,-dt*1.5,dt*1.5);
      if(Math.abs(state.target-state.value)<1e-6)state.value=state.target;
      else more=true;
    }
    if(operation){
      if([...lids.values()].every(state=>state.value===state.target))progress+=dt/(operation==='Dip'?4:5);
      if(progress>=1){
        if(operation==='Dip'){dips++;tint();}
        progress=0;operation='';
      }else more=true;
    }
    motion();
    if(more)frame=requestAnimationFrame(tick);
  }
  function start(){
    if(!frame){last=performance.now();frame=requestAnimationFrame(tick);}
  }
  function command(key){
    if(!button(key)||button(key).disabled)return;
    if(key==='play')playing=!playing;
    if(key==='step'){
      playing=false;
      if(wheel)advance(duration/8);
      else{
        const u=elapsed/duration*10,pos=Math.floor(u);
        const f=[.17,.38,.54,.68,.86,1].find(v=>v>u-pos+1e-6)??1.17;
        elapsed=(pos+f)*duration/10;
      }
    }
    if(key==='slow')slow=!slow;
    if(key==='bands')belts=!belts;
    if(key==='earth')showLayer((layer+1)%3);
    if(layer===2&&['cover','stir','dip'].includes(key))showLayer(0);
    if(key==='bay')bay=!bay;
    if(key==='wash'){dips=0;tint();}
    if(key==='dip'||key==='stir'){
      operation=key==='dip'?'Dip':'Stir';progress=0;
      lids.get('Uncover'+selectedVat()).target=1;
    }
    if(key==='cover')key='lid'+selectedVat();
    if(key==='vent'||key.startsWith('lid')){
      const state=lids.get(key==='vent'?'Vent':'Uncover'+key.at(-1));
      state.target=1-state.target;
    }
    if(reduced)for(const s of lids.values())s.value=s.target;
    motion();start();
  }
  for(const [k,b] of buttons)b.addEventListener('click',()=>command(k),{signal});
  vat?.addEventListener('change',motion,{signal});
  for(const el of variants)el.addEventListener('change',()=>{updateParts();motion();},{signal});
  shaft?.addEventListener('change',()=>{
    playing=false;elapsed=(Number(shaft.value)-1+.2)*duration/5;motion();
  },{signal});
  const ray=new T.Raycaster();
  let down;
  canvas.addEventListener('pointerdown',e=>{
    down=e.button===0&&e.isPrimary?[e.clientX,e.clientY,e.pointerId]:null;
  },{signal});
  canvas.addEventListener('pointerup',e=>{
    if(!down||down[2]!==e.pointerId||Math.hypot(down[0]-e.clientX,down[1]-e.clientY)>4)return;
    down=null;
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    const hit=ray.intersectObject(model,true).find(h=>{
      for(let o=h.object;o;o=o.parent)if(!o.visible)return false;
      return true;
    });
    if(!hit)return;
    for(let o=hit.object;o;o=o.parent){
      if(wheel&&/^(Treadle|Flywheel|Pitman|Bobbin|Flyer|Crank)$/.test(o.name))return command('play');
      if(loom&&/^(AxleTreadle|GroundPedal|HookBeam|Shuttle|Batten|Pattern)/.test(o.name))return command('step');
      if(/^(Jar|Lid|Indigo|Bloom)\d$/.test(o.name)){
        if(!yard)return command('lid1');
        if(operation)return;
        vat.value=o.name.at(-1);
        return command(o.name.startsWith('Lid')?'cover':'dip');
      }
      if(o.name==='FireCover'||o.name==='Hearth')return command('vent');
      if(o.name==='Paddle')return command('stir');
      if(o.name==='Cloth'||o.name==='DipRod')return command('dip');
    }
  },{signal});
  function pose(){
    cancelAnimationFrame(frame);frame=0;playing=slow=false;belts=bay=true;
    layer=0;savedCamera=null;
    if(vat)vat.selectedIndex=0;
    engaged=elapsed=dips=progress=0;operation='';
    for(const el of variants)el.selectedIndex=0;
    updateParts();
    for(const [key,s] of lids)s.value=s.target=yard&&['Uncover1','Uncover4'].includes(key)?1:0;
    if(cloth)tint();
    motion();
  }
  panel.hidden=false;
  pose();
  return {pose,dispose(){
    events.abort();cancelAnimationFrame(frame);
    if(linkURL)URL.revokeObjectURL(linkURL);
  }};
}
