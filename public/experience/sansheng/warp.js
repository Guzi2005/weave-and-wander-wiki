// Work in repeat units. Every row on a given warp thread shares one phase.
// Split at the vertical seam and wrap the displaced part into the same column.
export function warpBands({kasuri=0,ribs=0,ends=128,seed=0,bundle=4,drift=25},width,height){
  const noise=i=>{const a=Math.sin(84.31*(i+23+seed*317))*35489;return a-Math.floor(a)-.5};
  const bars=[];
  for(let i=0;i<ends;i++){
    const shared=drift/50;
    const phase=(noise(i)*(2-shared)+noise(Math.floor(i/bundle))*shared)*kasuri/256;
    bars.push({x:i*width/ends,right:(i+1)*width/ends,dy:phase*height,tint:ribs*noise(i+124)/100});
  }
  return bars;
}
export const active=f=>Boolean(f?.kasuri||f?.ribs);
export function warpCanvas(canvas,source,f){
  const {width:w,height:h}=source,ctx=canvas.getContext('2d');
  for(const b of warpBands(f,w,h)){
    const x=Math.round(b.x),width=Math.round(b.right)-x,y=Math.round(b.dy);
    if(!width)continue;
    for(const top of y?[y,y+(y<0?h:-h)]:[0])ctx.drawImage(source,x,0,width,h,x,top,width,h);
    if(b.tint){
      ctx.globalCompositeOperation='source-atop';
      ctx.fillStyle=b.tint<0?'black':'white';ctx.globalAlpha=Math.abs(b.tint);
      ctx.fillRect(x,0,width,h);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    }
  }
}
export function warpSvg({width,height,fabric},id,original,standalone,transparent){
  const bands=warpBands(fabric,width,height).map(({x,right,dy,tint})=>{
    const rect='x="'+x+'" width="'+(right-x)+'" height="'+height+'"';
    // The source is a periodic paint server. Translating its paint origin
    // keeps the upper and lower edges continuous without copying path data.
    return '<rect '+rect+' y="'+(-dy)+'" transform="translate(0 '+dy+')" fill="url(#'+id+'base)"/>'+
      (tint&&!transparent?'<rect '+rect+' fill="'+(tint>0?'white':'black')+'" opacity="'+Math.abs(tint)+'"/>':'');
  }).join('');
  return original+(standalone?bands:'<defs><pattern id="'+id+'" width="'+width+'" height="'+height+'" patternUnits="userSpaceOnUse">'+bands+'</pattern></defs>');
}
