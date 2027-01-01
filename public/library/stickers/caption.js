import {drawScan} from './covers.js';
// Original printed captions are always cropped live from the page image.
// p.noteParts joins pieces of one clipped caption onto the same strip; p.note
// stays the locating box. A separate instructionNote is its own strip.

const validBox=box=>Array.isArray(box)&&box.length===4&&box.every(Number.isFinite)&&box[2]>0&&box[3]>0;

function sameBoxes(a,b){
  return a.length===b.length&&a.every((box,i)=>box.every((value,j)=>value===b[i][j]));
}

export function pieceNoteStrips(piece){
  if(!piece)return [];
  const parts=Array.isArray(piece.noteParts)?piece.noteParts.filter(validBox):[];
  const noteBoxes=parts.length?parts:(validBox(piece.note)?[piece.note]:[]);
  const strips=[];
  if(noteBoxes.length)strips.push({kind:'note',label:'原图注',boxes:noteBoxes});
  if(validBox(piece.instructionNote)){
    const instruction=[piece.instructionNote];
    if(!noteBoxes.length||!sameBoxes(noteBoxes,instruction))
      strips.push({kind:'instruction',label:'原图剪贴说明',boxes:instruction});
  }
  return strips;
}

export function pageInstructionStrip(page){
  return validBox(page?.instructionNote)?{kind:'page',label:'整页剪贴说明',boxes:[page.instructionNote]}:null;
}

export function noteSize(boxes){
  const width=boxes.reduce((sum,box)=>sum+box[2],0);
  const height=boxes.reduce((max,box)=>Math.max(max,box[3]),0);
  return {width,height};
}

// Enlarge small printed scraps to a readable display size while the CSS caps
// keep long notes inside narrow phones and popovers.
export function captionScale(width,height,{max=3,minHeight=34,minWidth=160}={}){
  if(!(width>0)||!(height>0))return 1;
  let scale=Math.max(1,minHeight/height);
  if(width*scale<minWidth)scale=Math.max(scale,Math.min(max,minWidth/width));
  return Math.min(max,scale);
}

export function drawCaption(canvas,img,boxes,{scale,max=3,minHeight=34,minWidth=160}={}){
  if(!canvas||!img||!Array.isArray(boxes))return null;
  const usable=boxes.filter(validBox);
  if(!usable.length)return null;
  const {width:totalWidth,height:totalHeight}=noteSize(usable);
  const factor=Number.isFinite(scale)&&scale>0?scale:captionScale(totalWidth,totalHeight,{max,minHeight,minWidth});
  const width=Math.max(1,Math.round(totalWidth*factor));
  const height=Math.max(1,Math.round(totalHeight*factor));
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  let x=0;
  for(const [sx,sy,sw,sh] of usable){
    const dw=sw*factor,dh=sh*factor;
    drawScan(ctx,img,sx,sy,sw,sh,x,(height-dh)/2,dw,dh);
    x+=dw;
  }
  canvas.style.aspectRatio=width+'/'+height;
  return {width,height,scale:factor,sourceWidth:totalWidth,sourceHeight:totalHeight};
}

export function renderCaptions(container,img,strips){
  if(!container)return;
  container.replaceChildren();
  for(const strip of strips||[]){
    const canvas=document.createElement('canvas');
    canvas.className='sb-caption-canvas';
    canvas.setAttribute('aria-label',strip.label||'原图注');
    canvas.dataset.kind=strip.kind;
    if(drawCaption(canvas,img,strip.boxes))container.append(canvas);
  }
}
