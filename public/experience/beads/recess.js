// Board space is shared by every layer. The SVG of each strand has its
// own origin and millimetre scale, so convert only after projection.
export function boardPoint(x,y,z,pitch){
  const sin=Math.sin(pitch),cos=Math.cos(pitch),m=1/(1-.18*y*sin/150);
  return {x:x*m,y:(y*cos-z*sin)*m,m,depth:y*sin+z*cos};
}

export function onTrack(point,radius,track,pitch,height){
  const u=point.x*radius*track.scale,v=point.y*radius*track.scale+track.dy;
  const p=boardPoint(u,v,height-11,pitch);
  return {x:p.x/track.scale,y:(p.y-track.dy)/track.scale,depth:p.depth,
    magnification:p.m,angle:point.angle,u,v,height};
}

export function hiddenCord(surface,p,pitch){
  if(!surface||p.height>=10||Math.abs(pitch)<.12)return false;
  const {w,h,k,height}=surface;
  const sin=Math.sin(pitch),cos=Math.cos(pitch),dir=Math.sign(sin);
  const center=boardPoint(p.u,p.v,p.height-11,pitch);
  for(let d=1;d<12/cos;d++){
    const y=p.v+d*dir,inv=1-.18*y*sin/150;
    const col=Math.round(center.x*inv*k+w/2),row=Math.round(y*k+h/2);
    if(col<0||col>=w||row<0||row>=h)break;
    const z=height[row*w+col];
    if(z>p.height-11&&dir*((y*cos-z*sin)/inv-center.y)<0)return true;
  }
  return false;
}

// Follow the actual baked channel/well profile towards the viewer. At each
// screen column, the first raised lip cuts off the lower part of the bead.
// Using local SVG coordinates clips pointer hits along with the artwork.
export function rimClip(surface,pitch,u,v,floor,height,span,units=1,shadow=false){
  const sin=Math.sin(pitch),cos=Math.cos(pitch),dir=Math.sign(sin);
  if(!surface||Math.abs(sin)<.12)return '';
  const {height:map,k,w,h}=surface;
  const center=boardPoint(u,v,floor+(shadow?0:height),pitch);
  const rx=span*center.m,ry=rx*(shadow?cos:1),count=Math.max(12,Math.min(64,Math.ceil(rx*1.7)));
  const sx=units,sy=units*(shadow?cos:1);
  const points=[],far=-dir*ry/sy;
  let cut=false;
  const pt=(x,y)=>points.push(x.toFixed(2)+' '+y.toFixed(2));
  pt(-rx/sx,far);
  for(let i=0;i<=count;i++){
    const dx=rx*(2*i/count-1),x=center.x+dx;
    let edge=ry;
    // Past the sphere's lower tangent only the raised foreground can occlude it.
    const start=shadow?0:Math.max((floor+height+1)*cos/Math.abs(sin),
      cos*Math.sqrt(Math.max(0,height*height-(dx/center.m)**2)));
    for(let d=start;d<=(ry/center.m+12)/cos;d+=1.3){
      const y=v+dir*d,inv=1-.18*y*sin/150;
      if(dir*(y*cos+sin)/inv-dir*center.y>edge)break;
      const col=Math.round(x*inv*k+w/2),row=Math.round(y*k+h/2);
      if(col<0||col>=w||row<0||row>=h)break;
      const z=map[row*w+col];
      if(z<=-20)break;
      if(z<=floor+.45)continue;
      const lip=dir*((y*cos-z*sin)/inv-center.y);
      if(!shadow){
        const depth=d*Math.abs(sin)+(z-floor-height)*cos;
        // A lip can overlap the back hemisphere in projection while the
        // near surface of the bead is still in front of it.
        if(depth<0||depth*depth+(dx*dx+lip*lip)/(center.m*center.m)<height*height)continue;
      }
      if(lip<edge){edge=lip;cut=true;}
    }
    pt(dx/sx,dir*Math.max(-ry,edge)/sy);
  }
  pt(rx/sx,far);
  return cut?'M'+points.join('L')+'Z':'';
}

export function clippedGroup(id,path,markup){
  if(!path)return '<g '+markup+'>';
  return `<g ${markup} clip-path="url(#${id})"><clipPath id="${id}"><path d="${path}"/></clipPath>`;
}

let nextId=0;
export function updatePose(node,shadow,pose){
  node.dataset.depth=pose.depth;
  node.setAttribute('transform',pose.transform);
  shadow.setAttribute('transform',pose.shadow);
  for(const [item,clip] of [[node,pose.clip],[shadow,pose.shade]]){
    if(!clip){item.removeAttribute('clip-path');continue;}
    let def=item.firstElementChild;
    if(def?.localName!=='clipPath'){
      def=document.createElementNS(item.namespaceURI,'clipPath');
      def.id='bead-lip-'+nextId++;
      def.append(document.createElementNS(item.namespaceURI,'path'));
      item.prepend(def);
    }
    def.firstElementChild.setAttribute('d',clip);
    item.setAttribute('clip-path','url(#'+def.id+')');
  }
}

export function trackClips(track,position,pitch,width){
  if(!track?.surface)return {};
  const {u,v,height}=position;
  const unit=position.scale*track.scale;
  const span=Math.max(height,unit*9/position.magnification)*Math.max(1,width)*1.32;
  return {
    clip:rimClip(track.surface,pitch,u,v,-11,height,span,track.scale),
    shade:rimClip(track.surface,pitch,u,v,-11,height,span*1.6,unit,true)
  };
}
