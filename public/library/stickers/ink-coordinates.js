// Each loop stores absolute points (~x,y;) and single-character steps
// within four pixels. Restore the editor's exact, unsmoothed SVG coordinates.
export function unpackPath(ink){
  return ink.split('|').map(loop=>{
    const points=[];
    let x=0,y=0;
    for(let i=0;i<loop.length;i++){
      if(loop[i]==='~'){
        const end=loop.indexOf(';',i+1);
        if(end<0)throw Error('纸偶轮廓缺少坐标');
        [x,y]=loop.slice(i+1,end).split(',').map(Number);
        i=end;
      }else{
        const step=loop.charCodeAt(i)-35;
        x+=Math.floor(step/9)-4;
        y+=step%9-4;
      }
      points.push(x,y);
    }
    return 'M'+points.join(' ')+'Z';
  }).join('');
}
