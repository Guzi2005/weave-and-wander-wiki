// Crop coordinates are measured at colour boundaries in the original files.
// Green has 210 ends but its 2/2 weave closes only after two repeats.
const commons='https://commons.wikimedia.org/wiki/File:MacLeod_tartan_';
// Registration knots are [thread in the repeating sett, pixel in the scan].
// A plate can start midway through a repeat and end before its next edge.
function plate(page,phase,x,y){
  return {file:'black-'+page,page,phase,x,y,url:'https://www2.cs.arizona.edu/patterns/weaving/monographs/bme_tart.pdf#page='+page};
}
export const references={
  'menzies-black-1959':plate(15,3,
    [[-12,21],[0,55],[18,108],[40,174],[112,387],[134,451],[152,505],[164,541]],
    [[24,43],[40,91],[112,301],[134,364],[152,415],[176,482],[194,534],[200,551]]),
  'buchanan-black-1959':plate(22,1,
    [[0,113],[38,222],[82,344],[120,454],[156,553]],
    [[0,117],[38,228],[82,346],[120,448],[156,542]]),
  'menzies-2-black-1959':plate(25,1,
    [[24,19],[64,81],[128,179],[192,278],[256,377],[320,478],[360,541]],
    [[24,28],[64,90],[128,188],[192,287],[256,385],[320,483],[360,545]]),
  'menzies-3-black-1959':plate(27,3,
    [[0,15],[10,38],[20,60],[30,81],[32,87],[46,117],[50,125],[52,131],[82,197],[104,248],[134,314],[156,364],[186,431],[188,438],[192,446],[206,476],[208,482],[238,548]],
    [[0,13],[30,79],[52,130],[82,197],[104,248],[134,313],[156,366],[186,436],[208,486],[238,554]]),
  'macleod-dress-black-1959':plate(29,2,
    [[10,19],[25,76],[50,173],[102,372],[127,467],[146,540]],
    [[10,27],[25,79],[50,159],[102,333],[127,422],[146,489]]),
  'johnstone-black-1959':plate(33,3,
    [[150,17],[186,98],[196,121],[206,144],[254,253],[323,411],[382,541]],
    [[150,14],[186,88],[196,108],[206,128],[254,229],[323,378],[382,500]]),
  'johnstone-reduced-black-1959':plate(35,2,
    [[-14,13],[0,56],[30,145],[36,163],[40,175],[46,193],[76,282],[100,352],[104,366],[108,377],[112,388],[116,400],[120,413],[144,486],[164,546]],
    [[18,17],[38,74],[76,185],[100,254],[110,281],[120,309],[144,376],[182,486],[196,526]]),
  'macpherson-black-1959':plate(37,0,
    [[42,17],[65,57],[130,169],[195,282],[260,395],[325,509],[346,546]],
    [[14,18],[65,103],[130,212],[195,317],[260,432],[318,530]]),
  'mackintosh-black-1959':plate(40,1,
    [[12,16],[18,29],[66,152],[78,182],[84,197],[117,282],[150,368],[168,415],[216,538],[220,547]],
    [[12,18],[18,33],[66,159],[78,189],[84,204],[117,286],[150,368],[168,410],[216,534],[220,544]]),
  'dress-stewart-black-1959':plate(44,0,
    [[16,15],[62,75],[124,157],[175,223],[226,287],[288,371],[350,454],[401,518],[420,543]],
    [[172,12],[175,16],[226,81],[288,162],[350,244],[401,313],[452,380],[514,463],[576,545]]),
  'macleod-lewis-2640':{file:'lewis',start:407,size:408,author:'Celtus',url:commons+'(Vestiarium_Scoticum).png'},
  'macleod-green-2629':{file:'green',start:0,size:839,author:'Sg647112c',url:commons+'(Logan_%26_Smibert).png'},
  'shepherds-check-black-1959':{
    page:12,file:'sh',url:'https://www2.cs.arizona.edu/patterns/weaving/monographs/bme_tart.pdf#page=12',
    // Fifteen complete white/blue repeats, omitting partial selvages.
    x:[331,347,364,380,398,413,431,446,464,479,497,513,530,546,564,579,598,613,631,647,665,680,698,714,732,747,765,781,799,814,833],
    y:[340,503,521,538,551,569,585,604,618,637,652,669,684,701,719,737,756,905]
  }
};

export function comparisonImage(id,img,detail=false,ref=references[id]){
  if(!ref)return img;
  const source=ref.scan?` data-scan="${ref.scan}" data-crop="${ref.crop.join(',')}"`:'';
  const layers=img+'<canvas width="840" height="840" aria-hidden="true"></canvas>';
  if(!detail)return `<span class="sett-compare" data-comparison="${id}"${source}>${layers}</span>`;
  const credit=ref.scan?'':ref.author
    ?`参考图　${ref.author}　<a href="https://creativecommons.org/licenses/by-sa/2.5/" target="_blank" rel="noopener">CC BY-SA 2.5</a>（截取循环）`
    :`<a href="${ref.url}" target="_blank" rel="noopener">原书 PDF 第 ${ref.page} 页</a>（按色带校准）`;
  return `<div><button type="button" class="sett-compare" data-comparison="${id}"${source} aria-label="对照原图，点击固定或取消" aria-pressed="false">${layers}</button>
    <small class="sett-credit">悬停对照，点击固定${credit?'<br>'+credit:''}</small></div>`;
}

export function segments(ref,axis){
  if(!ref[axis])return [[ref.start,ref.size,0,1]];
  const edges=ref[axis];
  if(Array.isArray(edges[0])){
    const first=edges[0][0],length=edges.at(-1)[0]-first;
    return edges.slice(1).map(([end,pixel],i)=>{
      const [start,left]=edges[i];
      return [left,pixel-left,(start-first)/length,(end-start)/length];
    });
  }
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
      image.src=el.dataset.scan||'/assets/patterns/tartan/references/'+ref.file+'.png';
      try{await image.decode()}catch{pending=false;return}
      if(!el.isConnected)return;
      const ctx=canvas.getContext('2d'),n=canvas.width;
      if(el.dataset.scan){
        // The generated swatch follows the skew of the cloth. Use the original
        // pixels without straightening the scan a second time.
        const [left,top,side]=el.dataset.crop.split(',').map(Number);
        const dx=image.naturalWidth/315,dy=image.naturalHeight/315;
        ctx.drawImage(image,left*dx,top*dy,side*dx,side*dy,0,0,n,n);
        el.classList.add('is-ready');
        return;
      }
      const cols=segments(ref,'x'),rows=segments(ref,'y');
      for(const [y,h,v,dh] of rows)for(const [x,w,u,dw] of cols){
        ctx.drawImage(image,x,y,w,h,Math.round(n*u),Math.round(n*v),Math.round(n*(u+dw))-Math.round(n*u),Math.round(n*(v+dh))-Math.round(n*v));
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
