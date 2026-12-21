// Indexed rows keep the original cell map independent of its drawing scale.
// Index 0 is the ground. The column gap is additional space in cell units.
export function weavePaths({rows,palette,gap=0,join='open'}){
  const pitchX=1+gap;
  const w=rows[0]?.length,h=rows.length;
  if(!w||!["open","tip"].includes(join)||!Number.isFinite(gap)||gap<0||gap>1||palette.length<2||palette.length>10||
     palette.some(c=>!/^#[0-9a-f]{6}$/i.test(c))||
     rows.some(r=>r.length!==w||!/^\d+$/.test(r)||[...r].some(c=>+c>=palette.length)))
    throw Error('织纹色格、列距或调色板无效');
  const paths=palette.map(()=>'');
  const round=x=>+x.toFixed(6);
  const at=(x,y)=>+rows[(y+h)%h][(x+w)%w];
  for(let x=0;x<w;x++){
    for(let y=0,end;y<h;y=end){
      const k=+rows[y][x];
      end=y+1;
      while(end<h&&+rows[end][x]===k)end++;
      if(!k)continue;
      const left=round(x*pitchX+gap/2),width=1;
      // Only extend isolated diagonals, including those across the repeat seam.
      if(gap&&join==='tip')for(const dx of [-1,1])for(const dy of [-1,1]){
        const row=dy<0?y:end-1;
        if(at(x+dx,row+dy)!==k||at(x+dx,row)||at(x,row+dy))continue;
        const edge=round(left+(dx>0?1:0)),cy=dy<0?y:end;
        paths[k]+='M'+edge+' '+cy+'h'+(dx*gap/2)+'l'+(-dx*gap/2)+' '+(-dy*gap)+'Z';
      }
      paths[k]+='M'+left+' '+y+'h'+width+'v'+(end-y)+'h-'+width+'Z';
    }
  }
  return {width:round(w*pitchX),height:h,paths};
}

export function weaveSvg(chart,count=1){
  const {width,height,paths}=weavePaths(chart);
  const layers=paths.map((d,i)=>d?'<path fill="'+chart.palette[i]+'" d="'+d+'"/>':'').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(width*24*count)+'" height="'+(height*24*count)+'" viewBox="0 0 '+width*count+' '+height*count+'">'+
    '<defs><pattern id="tile" width="'+width+'" height="'+height+'" patternUnits="userSpaceOnUse">'+layers+'</pattern></defs>'+
    '<rect width="100%" height="100%" fill="'+chart.palette[0]+'"/><rect width="100%" height="100%" fill="url(#tile)"/></svg>';
}
