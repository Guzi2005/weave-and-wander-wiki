// Crop coordinates are measured at colour boundaries in the original files.
// Green has 210 ends but its 2/2 weave closes only after two repeats.
const commons='https://commons.wikimedia.org/wiki/File:MacLeod_tartan_';
export const references={
  'macleod-lewis-2640':{file:'lewis',start:407,size:408,author:'Celtus',url:commons+'(Vestiarium_Scoticum).png'},
  'macleod-green-2629':{file:'green',start:0,size:839,author:'Sg647112c',url:commons+'(Logan_%26_Smibert).png'},
  'shepherds-check-black-1959':{
    file:'sh',url:'https://www2.cs.arizona.edu/patterns/weaving/monographs/bme_tart.pdf#page=12',
    // Fifteen complete white/blue repeats, omitting partial selvages.
    x:[331,347,364,380,398,413,431,446,464,479,497,513,530,546,564,579,598,613,631,647,665,680,698,714,732,747,765,781,799,814,833],
    y:[340,503,521,538,551,569,585,604,618,637,652,669,684,701,719,737,756,905]
  }
};

export function comparisonImage(id,img,detail=false){
  const ref=references[id];
  if(!ref)return img;
  const layers=img+'<canvas width="840" height="840" aria-hidden="true"></canvas>';
  if(!detail)return `<span class="sett-compare" data-comparison="${id}">${layers}</span>`;
  const credit=ref.author
    ?`<a href="${ref.url}" target="_blank" rel="noopener">参考图　${ref.author}</a>　<a href="https://creativecommons.org/licenses/by-sa/2.5/" target="_blank" rel="noopener">CC BY-SA 2.5</a>（截取循环）`
    :`<a href="${ref.url}" target="_blank" rel="noopener">原书第 12 页</a>（按色带校准）`;
  return `<div><button type="button" class="sett-compare" data-comparison="${id}" aria-label="对照原图，点击固定或取消" aria-pressed="false">${layers}</button>
    <small class="sett-credit">悬停对照，点击固定<br>${credit}</small></div>`;
}

export function segments(ref,axis){
  if(!ref[axis])return [[ref.start,ref.size,0,1]];
  const edges=ref[axis];
  let start=0;
  return edges.slice(1).map((edge,i)=>{
    const width=axis==='y'&&(i===0||i===edges.length-2)?30:4;
    const part=[edges[i],edge-edges[i],start/120,width/120];
    start+=width;
    return part;
  });
}

export function mountComparisons(root){
  for(const el of root.querySelectorAll('[data-comparison]')){
    const ref=references[el.dataset.comparison],canvas=el.querySelector('canvas');
    const detail=el.matches('button'),target=detail?el:el.closest('a');
    let pending=false;
    async function load(){
      if(pending||el.classList.contains('is-ready'))return;
      pending=true;
      const image=new Image();
      image.src='/assets/patterns/tartan/references/'+ref.file+'.png';
      try{await image.decode()}catch{pending=false;return}
      if(!el.isConnected)return;
      const ctx=canvas.getContext('2d'),n=canvas.width;
      const cols=segments(ref,'x'),rows=segments(ref,'y');
      for(const [y,h,v,dh] of rows)for(const [x,w,u,dw] of cols){
        ctx.drawImage(image,x,y,w,h,Math.round(n*u),Math.round(n*v),Math.round(n*dw),Math.round(n*dh));
      }
      el.classList.add('is-ready');
    }
    target.addEventListener('pointerenter',load);
    target.addEventListener('focus',load);
    if(detail){
      load();
      el.onclick=()=>{
        load();
        el.setAttribute('aria-pressed',String(el.getAttribute('aria-pressed')!=='true'));
      };
      el.onkeydown=e=>{if(e.key==='Escape')el.setAttribute('aria-pressed','false')};
    }
  }
}
