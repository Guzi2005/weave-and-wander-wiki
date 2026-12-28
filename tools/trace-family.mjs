// Regenerate the 35 magazine sheets from the same-origin Wiki development server.
// PLAYWRIGHT_PACKAGE can point at the package.json of a local playwright-core install.
// Coordinates in family-guides.json use a 510 px reference width. The tracing
// operation itself always reads the original-resolution, uncorrected scan.
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {unpackPath} from '../public/library/stickers/ink-coordinates.js';

const require=createRequire(process.env.PLAYWRIGHT_PACKAGE||import.meta.url);
const {chromium}=require('playwright-core');
const url=new URL(process.env.WORKSHOP_URL||'http://127.0.0.1:4318/');
if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('仅使用本地 Wiki');
const rows=JSON.parse(await readFile(new URL('./family-guides.json',import.meta.url),'utf8'));
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
  const tab=await browser.newPage();
  await tab.goto(new URL('/library/stickers/betty-room.jpg',url).href);
  const sheets=[];
  for(const row of rows)sheets.push(await tab.evaluate(extract,row));
  await writeFile(new URL('../public/library/stickers/family-art.js',import.meta.url),saveArt(sheets));
}finally{await browser.close()}

async function extract(row){
  const {inkPath,sheetCanvas}=await import('/library/stickers/editor-tools.js');
  const img=new Image();
  img.src='/assets/research/paper-dolls/'+row.file;
  await img.decode();
  if(img.width!==row.width||img.height!==row.height)throw Error(row.file+' 尺寸变化');
  const image=sheetCanvas(row,img),s=row.width/510;
  const scale=v=>Math.round(v*s*100)/100;
  const xy=a=>a?.map(scale)??null;
  const poly=nums=>'M'+nums.join(' ')+'Z';
  const rect=([x,y,w,h])=>[x,y,x+w,y,x+w,y+h,x,y+h];
  function box(path){
    const pts=path.match(/[-\d.]+/g).map(Number);
    const x=pts.filter((_,i)=>!(i%2)),y=pts.filter((_,i)=>i%2);
    const l=Math.min(...x),t=Math.min(...y);
    return [l,t,Math.max(...x)-l,Math.max(...y)-t];
  }
  // Use the editor's narrower search band for faint edges on closely traced
  // pieces. Sampling along the guide does not change its geometry.
  function detailPoints(pts){
    const out=[];
    for(let i=0;i<pts.length;i+=2){
      const x=pts[i],y=pts[i+1],dx=pts[(i+2)%pts.length]-x,dy=pts[(i+3)%pts.length]-y;
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4));
      for(let j=0;j<n;j++)out.push(x+dx*j/n,y+dy*j/n);
    }
    return out;
  }
  const guides=row.pieces.map(p=>{
    const path=poly(xy(p.detail?detailPoints(p.guide):p.guide));
    return {id:p.id,path,box:box(path),note:xy(p.note),tabs:p.tabs.map(xy)};
  });
  const pieces=row.pieces.map(({guide,detail,shift,center,depth,keep,...p},i)=>{
    const g=guides[i];
    p.note=g.note;p.tabs=g.tabs;p.holes=p.holes.map(v=>poly(xy(v)));
    try{p.path=inkPath(image,g,guides,20,0,0)}
    catch(e){throw Error(row.id+' '+p.id+' '+String(e))}
    p.box=box(p.path);
    if(keep)p.keep=keep.map(r=>poly(xy(rect(r)))).join(' ');
    if(p.neck){p.neck=scale(p.neck);p.legs=scale(p.legs)}
    if(shift)p.fit=[p.box[0]+scale(shift[0]),p.box[1]+scale(shift[1]),1,1];
    if(center){
      const [l,t,w,h]=p.box,X=l+w/2,Y=t+h/2;
      p.fit=[scale(center[0])-w/2,scale(center[1])-h/2,1,1];
      // The brim crosses the forehead in the actor's coordinates. Rotate the
      // clipping region back into the scan so it follows the hat when tilted.
      const ang=-p.angle*Math.PI/180,c=Math.cos(ang),si=Math.sin(ang),z=scale(depth);
      const front=[[-w-h,-h-w],[w+h,-h-w],[w+h,z+8],[w*.32,z+8],[0,z-4],[-w*.32,z+8],[-w-h,z+8]];
      p.front=poly(front.flatMap(([x,y])=>[Math.round(X+c*x-si*y),Math.round(Y+si*x+c*y)]));
    }
    return p;
  });
  return {...row,pieces,instructionNote:xy(row.instruction)};
}

// Zero smoothing produces integer coordinate pairs. Store common short
// displacements as a single printable character. Each new loop starts at 0,0.
function packPath(path){
  return path.slice(1,-1).split('ZM').map(loop=>{
    const coords=loop.split(' ').map(Number);
    let x=0,y=0,text='';
    for(let i=0;i<coords.length;i+=2){
      const dx=coords[i]-x,dy=coords[i+1]-y;
      x=coords[i];y=coords[i+1];
      text+=Math.max(Math.abs(dx),Math.abs(dy))<=4
        ?String.fromCharCode(35+9*(dx+4)+dy+4)
        :'~'+x+','+y+';';
    }
    return text;
  }).join('|');
}

function saveArt(rows){
  let text='// Generated from the original scans by tools/trace-family.mjs.\nexport const sheets=[\n';
  for(const {id,background,width,height,instructionNote,notice,noticeLabel,looks,pieces} of rows){
    text+='  '+JSON.stringify({id,background,width,height,instructionNote,notice:notice?.map(v=>Math.round(v*width/510*100)/100),noticeLabel,looks}).slice(0,-1)+',"pieces":[\n';
    for(const {path,...piece} of pieces){
      const ink=packPath(path);
      if(unpackPath(ink)!==path)throw Error(id+' '+piece.id+' changed in encoding');
      text+='    '+JSON.stringify({...piece,ink})+',\n';
    }
    text+='  ]},\n';
  }
  return text+'];\n';
}
