// Repeat units are complete. Only the garment surface determines which portion is visible.
export const woven=[
 ['连环菱','23',['...rrr...','..r...r..','.r..r..r.','r..r.r..r','.r..r..r.','..r...r..']],
 ['袖缘对花','25',['...wgw...','..wwyww..','...wgw...','....w....','..p.w.p..','...pwp...','....w....','...pwp...','..p.w.p..','....w....']],
 ['多色菱心','30',['g..www..g','.gwbrbwg.','wwbyrybww','wbyrrrybw','wwbyrybww','.gwbrbwg.','g..www..g']],
 ['对角小花','32',['gwwgggwwg','w..w.w..w','..o.w.o..','.oyo.oyo.','..o.w.o..','w..w.w..w','gwwgggwwg']],
 ['双耳方花','34',['yyrryrryy','gypyyypyg','gygpppgyg','gygggggyg','gygpppgyg','gypyyypyg','yyrryrryy']],
 ['交枝菱花','36',['ggg...ggg','...gwg...','..gwrwg..','ggwryrwgg','..gwrwg..','...gwg...','ggg...ggg']],
 ['白瓣黄心','46',['wwbbbbbww','rww...wwr','rrw.y.wrr','rr.yyy.rr','rrw.y.wrr','rww...wwr','wwbbbbbww']],
 ['连排小菱','48',['yyrrrrryy','ypprrrppy','pppgwgppp','ypprrrppy','yyrrrrryy']],
 ['白花间柱','50',['w...w...w','p.w.w.w.p','wwwwwwwww','p.w.w.w.p','w...w...w']],
 ['橙绿十字','52',['o..ggg..o','.o.gwg.o.','..owwwo..','.o.gwg.o.','o..ggg..o']]
];
const inks={r:'#bd182e',w:'#fff3df',g:'#638642',o:'#f88138',b:'#26689c',p:'#f4839a',y:'#ffd345','.':'#201724'};
export function weaveTile(i){
 const lines=woven[i][2],bg=i===0?'w':i===2?'r':'.';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 '+lines.length+'">'+lines.map((s,y)=>[...s].map((c,x)=>'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+inks[c==='.'?bg:c]+'"/>').join('')).join('')+'</svg>';
}
function yarn(ctx,index,y,h,count){
 const lines=woven[index][2],bg=index===0?'r':index===2?'r':'.';
 lines.forEach((s,j)=>[...s].forEach((c,x)=>{
  ctx.fillStyle=inks[index===0&&c==='r'?'w':c==='.'?bg:c];const dx=1024/count/9;
  for(let i=0;i<count;i++)ctx.fillRect((9*i+x)*dx,y+j*h/lines.length,dx+.6,h/lines.length+.6);
 }));
}
export function fabricCanvas(type){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const ctx=canvas.getContext('2d'),band=(c,y,h)=>{ctx.fillStyle=c;ctx.fillRect(0,y,1024,h)};
 const dark='#292023',cream='#f0dcbc',red='#763734';
 band('#ba142c',0,1024);
 if(type==='body'){
  yarn(ctx,0,0,201,30);
  [6,2,3,7,4,8,9,5].forEach((id,j)=>{
   const y=208+j*101;
   for(const d of [0,52]){
    band(dark,y+d,6);band('#dd6c39',y+d+6,3);band(cream,y+d+9,2);
   }
   yarn(ctx,id,y+16,30,32);
  });
  ctx.fillStyle='#110e14';ctx.fillRect(510,0,4,1024);
  for(const x of [0,1016]){ctx.fillRect(x,0,8,1024);for(let y=0;y<1024;y+=9){ctx.fillStyle=cream;ctx.fillRect(x+3,y,2,4)}ctx.fillStyle=dark}
 }else if(type==='sleeve'){
  for(let j=0;j<7;j++)yarn(ctx,0,153+j*76,77,14);
  for(const y of [19,96,710,785,945])for(const [i,c] of [dark,'#ef763b',cream,dark,'#c82c3d'].entries())band(c,y+6*i,6);
  yarn(ctx,1,823,108,10);band(dark,981,43);
 }
 for(let i=0;i<1024;i+=3){band('#28101521',i,1);ctx.fillStyle='#ffeadc16';ctx.fillRect(i,0,1,1024)}
 return canvas;
}
