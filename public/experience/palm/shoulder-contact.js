const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

// Fit the seat to the visible top of the person's shoulder, starting at the
// anatomical estimate. Only accept a locally consistent edge near the joint.
export function fitShoulderSurface(seat,mask,videoWidth,videoHeight,width,height,mirror,previous,hand) {
  if (!seat) return null;
  const d=seat.diameter;
  const prior=previous?.hand===seat.hand?previous.surfaceOffset??0:0;
  let offset=prior;
  if (mask && !(hand && gap(hand,seat)<2.3*Math.max(d,hand.diameter))) {
    const values=mask.getAsFloat32Array();
    const scale=Math.max(width/videoWidth,height/videoHeight);
    const w=scale*videoWidth,h=scale*videoHeight;
    const my=y=>((y-(height-h)/2)/h)*mask.height-.5;
    const offsets=[];
    for (const lateral of [-.32,-.16,0,.16,.32]) {
      const u=(seat.x+lateral*d-(width-w)/2)/w;
      const col=Math.floor((mirror?1-u:u)*mask.width);
      if (col<0 || col>=mask.width) continue;
      const expected=seat.y+lateral*d*seat.normal.x/seat.normal.y;
      const bottom=Math.min(mask.height-1,Math.ceil(my(expected+d*.8)));
      const top=Math.max(1,Math.floor(my(expected-d*.85)));
      if (bottom<=top || values[bottom*mask.width+col]<.65) continue;
      for (let row=bottom;row>=top;row--) {
        const inside=values[row*mask.width+col],outside=values[(row-1)*mask.width+col];
        if (inside<.5 || outside>=.5) continue;
        const edge=(row+.5-(inside-.5)/(inside-outside))/mask.height*h+(height-h)/2;
        offsets.push((edge-expected)/d); break;
      }
    }
    if (offsets.length>=3) {
      offsets.sort((a,b)=>a-b);
      const median=offsets[Math.floor(offsets.length/2)];
      if (Math.abs(median)<.80 && offsets.filter(v=>Math.abs(v-median)<.24).length>=3) {
        offset=previous?.hand===seat.hand?prior+.65*(median-prior):median;
      }
    }
  }
  return {...seat,surfaceOffset:offset,y:seat.y+(offset+.025)*d};
}

export function createSupportSelector() {
  let candidate=null,since=0,last=0,nearHold=false;
  return (hand,shoulder,active,preferShoulder,now)=>{
    if (active?.kind!=='shoulder' || !hand) {
      if (active?.kind!=='shoulder' || now-last>160) candidate=null;
      if (hand?.kind==='heart') return hand;
      return preferShoulder?(shoulder??hand):(hand??shoulder);
    }
    const occupied=shoulder?.hand===active.hand?shoulder:active;
    const radius=Math.max(occupied.diameter,Math.min(hand.diameter,occupied.diameter*1.5));
    const near=gap(hand,occupied)<radius*(candidate && !nearHold?2.15:2.65);
    if (hand.kind!=='heart' && preferShoulder && shoulder) {
      candidate=null;
      return shoulder;
    }
    // A deliberate palm away from the seat, or a held heart even beside
    // the shoulder, can take over. A hand passing through cannot.
    const hold=near && hand.kind==='palm';
    const relative={...hand,x:hand.x-occupied.x,y:hand.y-occupied.y};
    if (!candidate || now-last>200 || nearHold!==hold || candidate.kind!==hand.kind || candidate.hand!==hand.hand ||
        gap(candidate,relative)>radius*(hold?.24:.85)) {
      candidate=relative; nearHold=hold; since=now;
    }
    last=now;
    return now-since>=(hold?1350:hand.kind==='heart'?390:320)?hand:shoulder;
  };
}
