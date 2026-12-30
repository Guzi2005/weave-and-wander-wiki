import {wardrobe} from './wear-closet.js';

const aliases={
  kaised:['top','estonian'],'estonian-skirt':['bottom','estonian'],'pleated-skirt':['bottom','pleated'],
  'ukrainian-shirt':['top','ukrainian'],kirivoo:['estonianBelt','kirivoo'],
  'ainu-necklace':['jewelry','ainu-necklace'],sylianka:['jewelry','sylianka'],
  ...Object.fromEntries(['toga','rubakha','sarafan','aoqun','chaobu','qipao'].map(k=>[k,['top',k]]))
};
export function mountNodeFitting(root,key){
  // Dedicated full-body stages mount their rail directly.
  if(root.querySelector('[data-apron-stage],[data-hero-stage],[data-yi-stage]')||key==='kraika')return;
  const row=wardrobe.find(([,slot,k])=>k===key);
  const recipe=aliases[key]||row?.slice(1,3);
  const heading=root.querySelector('h1');
  if(!recipe||!heading||root.querySelector('.wear-node-start'))return;
  const [slot,value]=recipe;
  const button=document.createElement('button');
  button.className='wear-node-start';button.type='button';button.title='穿搭层次';
  button.setAttribute('aria-label','穿搭层次');
  button.innerHTML='<img src="/library/icons/tabler/hanger.svg" alt="">';
  heading.after(button);
  const state=slot==='jewelry'?{jewelry:'necklace',necklacePreset:value==='ainu-necklace'?'ainu':value}:{[slot]:value};
  button.onclick=async()=>{
    if(button.disabled)return;
    button.disabled=true;
    const dialog=document.createElement('dialog');
    dialog.className='wear-room';
    dialog.innerHTML='<div class="wear-room-stage"><div class="ap-stage"></div></div><aside class="outfit-fields"></aside><button type="button" aria-label="关闭试穿"><img src="/library/icons/tabler/arrow-left.svg" alt=""></button>';
    root.append(dialog);dialog.showModal();
    let viewer,rig,rail;
    const host=dialog.firstChild,fields=host.nextSibling;
    dialog.lastChild.onclick=()=>dialog.close();
    const dispose=()=>{
      observer.disconnect();rail?.dispose();rig?.dispose();viewer?.cleanup();
      dialog.remove();button.disabled=false;
    };
    const observer=new MutationObserver(()=>{if(!dialog.isConnected)dispose()});
    observer.observe(root,{childList:true});
    dialog.addEventListener('close',dispose,{once:true});
    try{
      const [{mountViewer},{createProfileModelRig,OUTFIT_CHOICES},{fittingRail},T]=await Promise.all([
        import('../viewer.js'),import('./profile-wardrobe.js'),import('./fitting-rail.js'),import('../vendor/three/build/three.module.js')]);
      if(!dialog.isConnected)return;
      for(const el of root.querySelectorAll('.outfit-fields [name]')){
        if(!/^(ua|shirt|estonian|atayal|bark)[A-Z]/.test(el.name))continue;
        state[el.name]=el.type==='range'?el.valueAsNumber:el.value;
      }
      let active=slot;
      function refresh(id){
        if(id)active=id;
        rig?.apply(state);rail.render(state,active);viewer?.invalidate();
      }
      rail=fittingRail({host,fields,choices:OUTFIT_CHOICES,parts:()=>rig?.layerParts(),primary:slot,
        select(id){active=id;rail.render(state,id)},change:refresh});
      refresh();host.querySelector('.wear-hanger').click();
      viewer=mountViewer(host.firstChild,{root:host.firstChild,staticPose:true,allowStatic:true,
        initialYaw:0,portraitHeight:3,portraitMinWidth:1.6,target:new T.Vector3(0,1.22,0),
        prepareModel(model){rig=createProfileModelRig(model,{invalidate:()=>viewer?.invalidate()});refresh()},
        onFrame(dt,yaw,turn,motion){return rig?.tickIdle(dt,true,turn,motion.reset)}});
    }catch{fields.textContent='未能加载试穿，关闭后可重试。'}
  };
}
