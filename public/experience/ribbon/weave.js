// Indexed rows keep the original cell map independent of its drawing scale.
// Index 0 is the ground. The column gap is additional space in cell units.
export function weavePaths({rows,palette,gap=0,join='open',pitchX=1+gap},stamp=false){
  const unit=pitchX/(1+gap),half=(pitchX-unit)/2;
  const w=rows[0]?.length,h=rows.length;
  if(!w||!Number.isFinite(pitchX)||pitchX<=0||!["open","tip"].includes(join)||!Number.isFinite(gap)||gap<0||gap>1||palette.length<2||palette.length>32||
     palette.some(c=>!/^#[0-9a-f]{6}$/i.test(c))||
     rows.some(r=>r.length!==w||!(Array.isArray(r)||/^\d+$/.test(r))||[...r].some(c=>!Number.isInteger(+c)||+c<0||+c>=palette.length)))
    throw Error('织纹色格、列距或调色板无效');
  const paths=palette.map(()=>'');
  const round=x=>+x.toFixed(6);
  // Stamp coordinates span -100..100. The placement node restores the aspect.
  const sx=stamp?200/(w*pitchX):1,sy=stamp?200/h:1,origin=stamp?-100:0;
  const at=(x,y)=>+rows[(y+h)%h][(x+w)%w];
  for(let x=0;x<w;x++){
    for(let y=0,end;y<h;y=end){
      const k=+rows[y][x];
      end=y+1;
      while(end<h&&+rows[end][x]===k)end++;
      if(!k)continue;
      const left=round((x*pitchX+half)*sx+origin),width=round(unit*sx);
      // Only extend isolated diagonals, including those across the repeat seam.
      if(gap&&join==='tip')for(const dx of [-1,1])for(const dy of [-1,1]){
        const row=dy<0?y:end-1;
        if(at(x+dx,row+dy)!==k||at(x+dx,row)||at(x,row+dy))continue;
        const edge=round(left+(dx>0?width:0)),cy=round((dy<0?y:end)*sy+origin);
        paths[k]+='M'+edge+' '+cy+'h'+round(dx*half*sx)+'l'+round(-dx*half*sx)+' '+round(-dy*gap*sy)+'Z';
      }
      paths[k]+='M'+left+' '+round(y*sy+origin)+'h'+width+'v'+round((end-y)*sy)+'h-'+width+'Z';
    }
  }
  return {width:round(w*pitchX),height:h,paths};
}

export function weaveSvg(chart,count=1,vertical=count){
  const {width,height,paths}=weavePaths(chart);
  const layers=paths.map((d,i)=>d?'<path fill="'+chart.palette[i]+'" d="'+d+'"/>':'').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(width*24*count)+'" height="'+(height*24*vertical)+'" viewBox="0 0 '+width*count+' '+height*vertical+'">'+
    '<defs><pattern id="tile" width="'+width+'" height="'+height+'" patternUnits="userSpaceOnUse">'+layers+'</pattern></defs>'+
    '<rect width="100%" height="100%" fill="'+chart.palette[0]+'"/><rect width="100%" height="100%" fill="url(#tile)"/></svg>';
}
