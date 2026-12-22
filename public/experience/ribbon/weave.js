// Indexed rows keep the original cell map independent of its drawing scale.
// Index 0 is the ground. The column gap is additional space in cell units.
// Bounds in local cell coordinates. A measured opening keeps its own centre.
export function cellBounds(layout,i){
  const [l,t,r,b]=layout.boxes?.[i]??[0,0,1,1];
  const margin=layout.fullCells?.[i]?0:(r-l)*(layout.gap??0)/(2*(1+(layout.gap??0)));
  return [l+margin,t,r-margin,b];
}

function measuredPaths(chart,paths,sx,sy,origin){
  const {rows,pitchX,columnEdges,rowEdges}=chart,w=rows[0].length;
  const X=i=>(columnEdges?.[i]??i)*pitchX,Y=i=>rowEdges?.[i]??i;
  const coord=(a,v,b,s)=>+(((1-v)*a+v*b)*s+origin).toFixed(6);
  for(let x=0;x<w;x++){
    let run;
    const flush=()=>{
      if(!run)return;
      paths[run.k]+='M'+run.start+' '+run.top+run.rightSide+'H'+run.left+run.leftSide+'Z';
      run=null;
    };
    for(let y=0;y<rows.length;y++){
      const k=+rows[y][x];
      if(!k){flush();continue}
      const [l,t,r,b]=cellBounds(chart,y*w+x);
      const left=coord(X(x),l,X(x+1),sx),right=coord(X(x),r,X(x+1),sx);
      const top=coord(Y(y),t,Y(y+1),sy),bottom=coord(Y(y),b,Y(y+1),sy);
      // Keep stepped cross arms in the same polygon as their stems.
      if(run?.k!==k||run.bottom!==top){
        flush();
        run={k,start:left,left,top,rightSide:'H'+right,leftSide:''};
      }else{
        run.rightSide+='H'+right;
        run.leftSide='V'+top+'H'+run.left+run.leftSide;
      }
      run.rightSide+='V'+bottom;
      run.bottom=bottom;
      run.left=left;
    }
    flush();
  }
}

export function weavePaths(chart,stamp=false){
  const {rows,rowEdges,palette,gap=0,join='open',pitchX=1+gap}=chart;
  const unit=pitchX/(1+gap),half=(pitchX-unit)/2;
  const w=rows[0]?.length,h=rows.length;
  if(!w||!Number.isFinite(pitchX)||pitchX<=0||!["open","tip"].includes(join)||!Number.isFinite(gap)||gap<0||gap>1||palette.length<2||palette.length>32||
     palette.some(c=>!/^#[0-9a-f]{6}$/i.test(c))||
     rows.some(r=>r.length!==w||!(Array.isArray(r)||/^\d+$/.test(r))||[...r].some(c=>!Number.isInteger(+c)||+c<0||+c>=palette.length)))
    throw Error('织纹色格、列距或调色板无效');
  const paths=palette.map(()=>'');
  const round=x=>+x.toFixed(6);
  // Stamp coordinates span -100..100. The placement node restores the aspect.
  const edgeY=i=>rowEdges?.[i]??i;
  const sx=stamp?200/(w*pitchX):1,sy=stamp?200/h:1,origin=stamp?-100:0;
  if(chart.boxes||chart.fullCells||chart.columnEdges){
    measuredPaths({...chart,pitchX},paths,sx,sy,origin);
    return {width:round(w*pitchX),height:h,paths};
  }
  const at=(x,y)=>+rows[(y+h)%h][(x+w)%w];
  for(let x=0;x<w;x++){
    for(let y=0,end;y<h;y=end){
      const k=+rows[y][x];
      end=y+1;
      while(end<h&&+rows[end][x]===k)end++;
      if(!k)continue;
      // At zero gap, emit one rectangle for adjacent identical color runs.
      // Shared edges of separately rounded columns can otherwise show through.
      if(!gap){
        const matches=col=>{
          if((y>0&&+rows[y-1][col]===k)||(end<h&&+rows[end][col]===k))return false;
          for(let row=y;row<end;row++)if(+rows[row][col]!==k)return false;
          return true;
        };
        if(x>0&&matches(x-1))continue;
        let right=x+1;
        while(right<w&&matches(right))right++;
        const x1=round(x*pitchX*sx+origin),x2=round(right*pitchX*sx+origin);
        paths[k]+='M'+x1+' '+round(edgeY(y)*sy+origin)+'H'+x2+'V'+round(edgeY(end)*sy+origin)+'H'+x1+'Z';
        continue;
      }
      const left=round((x*pitchX+half)*sx+origin),width=round(unit*sx);
      // Only extend isolated diagonals, including those across the repeat seam.
      if(join==='tip')for(const dx of [-1,1])for(const dy of [-1,1]){
        const row=dy<0?y:end-1;
        if(at(x+dx,row+dy)!==k||at(x+dx,row)||at(x,row+dy))continue;
        const edge=round(left+(dx>0?width:0)),cy=round(edgeY(dy<0?y:end)*sy+origin);
        paths[k]+='M'+edge+' '+cy+'h'+round(dx*half*sx)+'l'+round(-dx*half*sx)+' '+round(-dy*gap*sy)+'Z';
      }
      paths[k]+='M'+left+' '+round(edgeY(y)*sy+origin)+'h'+width+'v'+round((edgeY(end)-edgeY(y))*sy)+'h-'+width+'Z';
    }
  }
  return {width:round(w*pitchX),height:h,paths};
}

export function weaveSvg(chart,count=1,vertical=count){
  const {width,height,paths}=weavePaths(chart);
  const edges=chart.gap===0?' shape-rendering="crispEdges"':'';
  const layers=paths.map((d,i)=>d?'<path'+edges+' fill="'+chart.palette[i]+'" d="'+d+'"/>':'').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(width*24*count)+'" height="'+(height*24*vertical)+'" viewBox="0 0 '+width*count+' '+height*vertical+'">'+
    '<defs><pattern id="tile" width="'+width+'" height="'+height+'" patternUnits="userSpaceOnUse">'+layers+'</pattern></defs>'+
    '<rect width="100%" height="100%" fill="'+chart.palette[0]+'"/><rect width="100%" height="100%" fill="url(#tile)"/></svg>';
}
