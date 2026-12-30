export const clothBase='/assets/research/limis/lem-ad-7241-2-';
const book='https://www.lnkc.lt/eknygos/lt_kostiumas/';
export const vestPlates=[
  {id:'lem',name:'蓝地格花',source:'LEM AD 7241/2',size:[1152,864],cm:[6.96,5.16],
   url:'https://www.limis.lt/valuables/e/805307/1266187360?menuIndex=0&digitalObjectId=1313848354',
   note:'本件复原。蓝花隔行错半格，黄线在相邻花列间起伏。'},
  {id:'iv',name:'棕地青点',source:'女装 IV',size:[768,960],cm:[6.1,7.5],photo:'s06-011-04',
   note:'图鉴注明面料依据为 Šakiai 的 NČDM E 1611。棕地上平排黄绿色短点，点列两侧露出暗边。'},
  {id:'vi',name:'黄绿双行',source:'女装 VI',size:[768,1152],cm:[5.5,8.8],photo:'s04-011-17',
   note:'图鉴注明面料依据为 Opšrūtai 的 LDM LD 556。深色地上，每两行排成一组，麦黄与浅绿交替。'},
  {id:'i',name:'深蓝卷叶花',source:'女装 I',size:[1536,1344],cm:[19.5,18.5],photo:'s01-101-06',
   note:'按图版中的浅金大花、小花和成对卷叶概绘。LNM 4599 是图鉴列出的马甲依据，未单列面料号。'},
  {id:'x',name:'红地散花',source:'女装 X',size:[960,1344],cm:[10.4,15.2],photo:'s10-022-11',
   note:'按图版中的暗红底、浅色小花和斜短点概绘。NČDM E 1746 仅为剪裁依据，图鉴未列面料号。'}
].map(p=>p.photo?{...p,url:book+'HTML/Suvalkija/Moterys/Sm_'+p.id.toUpperCase()+'_kostiumas.htm',
  image:book+'Foto/Suvalkija/Moterys/'+p.photo+'.jpg'}:p);

function description(p){
  const link=(url,label)=>'<a href="'+url+'" target="_blank" rel="noreferrer">'+label+' ↗</a>';
  const cite=p.image?'<a href="#/asset/WW-BIB-JURKUVIENE-2006">《立陶宛民族服装》</a> '+link(p.url,p.source)+'　'+link(p.image,'图版原照'):link(p.url,p.source);
  return cite+'　'+p.note;
}

export function vestClothPanel(){
  return `<section class="lem-cloth" data-ai-section="WW-LIMIS-LEM-AD-7241-2:cloth-studies">
    <h2>面料对照</h2>
    <div role="group" aria-label="按出处切换纹样与配色">${vestPlates.map((p,i)=>`
      <button type="button" data-vest-cloth="${p.id}" aria-pressed="${!i}">
        <img src="${clothBase+p.id}-sample.webp" alt="" draggable="false">
        ${p.name}<small>${i?'图鉴 '+p.id.toUpperCase():'本件'}</small>
      </button>`).join('')}
    </div>
    <p class="lem-cloth-credit">${description(vestPlates[0])}</p>
    <small>图鉴款只在本件剪裁上试换面料，花距和颜色据图估计。叠合检验与 GLB 下载保留本件蓝地格花。</small>
    <span role="status"></span>
  </section>`;
}

// Keep GLTFLoader's UV orientation, sampler and colour space. The replacement
// needs a separate Source because a normal Three texture clone shares its image.
function replaceImage(original,image,cm){
  const map=original.clone();
  map.source=new original.source.constructor(image);
  map.repeat.set(vestPlates[0].cm[0]/cm[0],vestPlates[0].cm[1]/cm[1]);
  map.needsUpdate=true;
  return map;
}
async function loadImage(path){
  const img=new Image();
  img.src=path;
  await img.decode();
  return img;
}

export function mountVestCloth(root,invalidate){
  const panel=root.querySelector('.lem-cloth');
  const status=panel.querySelector('[role=status]');
  const buttons=panel.querySelectorAll('[data-vest-cloth]');
  const cache=new Map(),originals=new Map();
  let selected=vestPlates[0],revision=0,maps=[],activeModel;
  function restore(){
    for(const [mat,original] of originals)Object.assign(mat,original);
    for(const map of maps)map.dispose();
    maps=[];
  }
  function apply(){
    if(!originals.size)return;
    restore();
    if(selected.image){
      const [color,normal]=cache.get(selected.id);
      const base=originals.values().next().value;
      maps=[replaceImage(base.map,color,selected.cm),replaceImage(base.normalMap,normal,selected.cm)];
      for(const mat of originals.keys()){
        mat.map=maps[0];
        mat.normalMap=maps[1];
      }
    }
    invalidate();
  }
  function detach(){
    activeModel?.removeEventListener('removed',detach);
    activeModel=null;
    restore();
    originals.clear();
  }
  function prepare(model){
    detach();
    activeModel=model;
    model.addEventListener('removed',detach);
    model.traverse(({material:mat})=>{
      if(mat?.map&&mat.normalMap&&/^(Cotton and wool|Fold reverse)/.test(mat.name))
        originals.set(mat,{map:mat.map,normalMap:mat.normalMap});
    });
    apply();
  }
  async function choose(event){
    const button=event.target.closest('[data-vest-cloth]');
    if(!button)return;
    const p=vestPlates.find(p=>p.id===button.dataset.vestCloth),token=++revision;
    status.textContent='';
    buttons.forEach(b=>b.removeAttribute('aria-busy'));
    if(p===selected)return;
    if(p.image&&!cache.has(p.id)){
      button.setAttribute('aria-busy','true');
      status.textContent='正在载入'+p.name+'…';
      const path=clothBase+p.id;
      try{
        const pair=await Promise.all([loadImage(path+'.jpg'),loadImage(path+'-normal.jpg')]);
        if(token!==revision)return;
        cache.set(p.id,pair);
      }catch{
        if(token===revision)status.textContent='面料载入失败，请点选重试。';
        return;
      }finally{
        if(token===revision)button.removeAttribute('aria-busy');
      }
    }
    selected=p;
    apply();
    for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
    panel.querySelector('.lem-cloth-credit').innerHTML=description(p);
    status.textContent='';
  }
  panel.addEventListener('click',choose);
  return {prepare,dispose(){revision++;detach();cache.clear();panel.removeEventListener('click',choose);}};
}
