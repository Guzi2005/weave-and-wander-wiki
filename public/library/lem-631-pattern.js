import rows from './lt-op-grid.json' with {type:'json'};

// Interpretive draft, not a historical thread count. X runs along the warp.
// Keep the type-03 study independent of the surrounding diamond and satellites.
const flower=rows.find(([key])=>key==='lt-10-03')[2];
export const repeat=28,across=43;
const fold=n=>Math.abs(((n%repeat)+42)%repeat-14);
export function bandCell(col,row){
  let x=fold(col),y=fold(row);
  if(x+y>14){x=14-x;y=14-y}
  if(x+y>=13)return 'frame';
  if(Math.abs(x-8)+y<=1||Math.abs(y-8)+x<=1)return 'dot';
  if(x<=6&&y<=6&&flower[6+y][6+x]==='1')return 'flower';
  return '';
}

export function bandChart(){
  const paint=(reverse,offset)=>{
    let path='';
    for(let y=-21;y<=21;y++)for(let x=-28;x<=28;x++){
      if(Boolean(bandCell(x,y))!==reverse)path+='M'+(x+28)+' '+(y+21)+'h1v1h-1z';
    }
    return '<g transform="translate('+offset+' 0) scale(1 .78)"><rect width="57" height="43" fill="#f8e8d6"/><path d="'+path+'" fill="#bb2926"/></g>';
  };
  return '<svg width="100%" viewBox="0 0 117 33.54" role="img" aria-label="左为浅地红花，右为红地浅花，花心和菱格一一对应">'+paint(false,0)+paint(true,60)+'</svg>';
}
