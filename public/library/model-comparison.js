import {proofPair} from './lem-proof.js';

// Visual landmarks on photographs and dressed avatars. Coordinates in each
// tuple are x, y and crop span, all in percent of that image's *width*.
// Keep aspect ratio intact. The stylised body is not a metric reconstruction.
const details={
 'WW-UKR-001':['领口与系带',[49,43,28],[49,41,28]],
 'WW-UKR-001-C01':['胸前系结',[49,45,20],[48.8,43.4,19]],
 'WW-UKR-001-C02':['裙摆条纹',[28,108,23],[32,93,24]],
 'WW-UKR-001-C03':['围裙下摆',[60,112,38],[50,105,59]],
 'WW-UKR-001-C04':['腰带与垂穗',[52,74,40],[48,61,103]],
 'WW-UKR-001-C05':['颈部珠串',[47,38,14],[50,62,100]],
 'WW-UKR-001-C06':['搭带鞋',[47,142,25],[50,63,99]],
 'WW-MOS-001':['头饰与衣领',[53,43,52],[49,35,55]],
 'WW-MOS-001-C01':['彩线头饰',[53,28,39],[50,18,55]],
 'WW-MOS-001-C02':['领襟',[51,59,31],[49,30,62]],
 'WW-MOS-001-C03':['横向红线',[54,155,34],[50,84,58]],
 'WW-MOS-001-P01':['手中鞋垫',[52,82,27],[50,63,132]],
 'node-simuna':['上衣与腰带',[48,54,49],[50,47,45]],
 'node-simuna-hat':['帽身',[51,23,39],[41,24,55],'31027.webp'],
 'node-simuna-beads':['项链',[54,57,37],[50,50,74],'31027.webp'],
 'node-kaised':['上衣横向绣带',[34,26,60],[45,47,50],'31031.webp'],
 'node-kirivoo':['织带纹样',[33,60,80],[50,47,86],'31031.webp'],
 'node-simuna-apron':['围裙褶根',[49,69,35],[50,16,56],'31025.webp'],
 'node-estonian-skirt':['条纹与裙摆',[24,35,21],[50,79,61],'dancers.jpg'],
 'lhasa-bola':['交叠领襟',[48,72,25],[49,51,31],'lhasa-reference-p2.png'],
 'lhasa-shirt':['衬衣翻领',[48,72,18],[50,20,42],'lhasa-reference-p2.png'],
 'lhasa-skirt':['外裙领口',[48,74,20],[50,22,39],'lhasa-reference-p2.png'],
 'WW-LIMIS-LEM-AD-1138':['三组绣线',[48,91,42],[50,95,44]],
 'WW-LIMIS-LEM-AD-1246':['下摆三道黑带',[51,119,50],[50,78,34]],
 'WW-LIMIS-LEM-AD-1045':['黑带末端',[25,54,31],[29,71,30]],
 'WW-LIMIS-LEM-AD-1065':['格纹与缎带',[51,51,40],[50,71,41]],
 'WW-DIMU-BM78875':['竖条与裙摆',[51,89,47],[50,96,42]]
};

export function comparison(item,parent){
 const study=proofPair(item.record);
 const row=details[item.id];
 if(!study&&!row)return '';
 const [name,photo,render,file]=row||[];
 const media=[...(item.record?.media||[]),...(parent?.media||[])];
 const source=media.find(m=>file?m.path?.endsWith('/'+file):m.role==='source')?.path;
 if(!study&&(!source||!item.cover))return '';
 const {label,photo:a,model:b}=study||{label:name,photo:[source,...photo],model:[item.cover,...render]};
 if(![a,b].every(([url])=>/^\/assets\/[a-z0-9_./-]+(?:\?v=[a-z0-9_-]+)?$/i.test(url)))return '';
 const img=([url,...anchor])=>`<img alt="" draggable="false" data-src="${url}" data-anchor="${anchor.join(',')}">`;
 return `<span class="mc-frame" data-units="${study?'px':'%'}" aria-label="${label}，左右移动指针或用方向键调整叠合">
  ${img(a)}${img(b)}<span>${label}${study?'':' · 近似对位'}</span><small></small></span>`;
}

export function mountComparisons(root,signal){
 let activeTouch;
 root.addEventListener('pointerdown',e=>{
   if(!activeTouch?.closest('a').contains(e.target))activeTouch?.classList.remove('swiping');
 },{signal});
 for(const frame of root.querySelectorAll('.mc-frame')){
   const card=frame.closest('a'),images=[...frame.querySelectorAll('img')];
   let opacity=50,loading=false;
   function mix(n){
     opacity=Math.round(Math.max(0,Math.min(100,n)));
     images[1].style.opacity=opacity/100;
     frame.querySelector('small').textContent='原图 '+(100-opacity)+'%　复刻 '+opacity+'%';
   }
   async function show(){
     if(loading)return;
     loading=true;
     mix(50);
     try{
       await Promise.all(images.map(async img=>{
         img.src=img.dataset.src;
         await img.decode();
         if(signal.aborted)return;
         const [x,y,w]=img.dataset.anchor.split(',').map(Number);
         const width=frame.dataset.units==='px'?img.naturalWidth:100;
         img.style.width=100*width/w+'%';
         img.style.left=50-100*x/w+'%';
         img.style.transform='translateY('+(-100*y/width*img.naturalWidth/img.naturalHeight)+'%)';
         if(img.dataset.src.split('?')[0].endsWith('mosuo_insole_001-cover.png'))img.style.transform+=' rotate(-49deg)';
       }));
       if(!signal.aborted)frame.classList.add('ready');
     }catch{loading=false} // Leave the working model link and its cover in place.
   }
   card.addEventListener('pointerenter',show,{signal});
   // Touch retains normal link activation. A horizontal swipe reveals
   // the comparison and consumes only the click following that swipe.
   let touch,swiped=false;
   card.style.touchAction='pan-y pinch-zoom';
   card.addEventListener('pointerdown',e=>{
     swiped=false;
     touch=e.pointerType==='touch'?e.clientX:null;
   },{signal});
   card.addEventListener('pointercancel',()=>{touch=null;frame.classList.remove('swiping')},{signal});
   card.addEventListener('click',e=>{
     if(swiped&&e.detail){e.preventDefault();swiped=false}
   },{signal});
   card.addEventListener('focus',show,{signal});
   card.addEventListener('pointermove',e=>{
     if(e.pointerType==='touch'&&touch!=null&&Math.abs(e.clientX-touch)>9){
       swiped=true;activeTouch=frame;frame.classList.add('swiping');
     }
     const rect=frame.getBoundingClientRect();
     mix(100*(e.clientX-rect.left)/rect.width);
   },{signal});
   card.addEventListener('pointerleave',()=>{touch=null},{signal});
   card.addEventListener('keydown',e=>{
     if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
     e.preventDefault();
     mix(opacity+(e.key==='ArrowLeft'?-10:10));
   },{signal});
 }
}
