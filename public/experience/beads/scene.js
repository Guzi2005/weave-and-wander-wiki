import {cordPoint,strandLayout,projectKnot,layerViewBox,strandLayers} from './model.js';
import {galleryStrand} from './gallery.js';
import {beadSupport,renderPixels} from './render.js';
import {beadWidth} from './mesh.js';
import {cordGeometry,cordRaster,cordSwatch} from './cord-volume.js';
import {defaultCord} from './cord.js';

const tau=Math.PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));

export function renderThumbnail({material,preset,width,height,density}){
  if(material)return cordSwatch(material,width,height);
  const strand=galleryStrand(preset);
  const mode=strand.mode??'bracelet';
  const layers=strandLayers(strand);
  const scales=layers.map(layer=>strandLayout(layer,{pitch:0,mode}).pixelsPerMm);
  const common=Math.min(...scales);
  const unit=density?density/common:height/Math.max(388,Number(layerViewBox(layers,0,mode).split(' ')[3]));
  return renderScene({width,height,cx:width/2,cy:height/2,unit,
    layers:layers.map((layer,i)=>({strand:layer,dx:0,dy:0,scale:common/scales[i]})),stock:[],mode,view:{},pitch:0,environment:'studio'});
}

// Curved runs between bore centres are sampled by arc length. The thread's
// normal plane follows both the tangent and changes of height in the groove.
export function sweepStrand(layer,view,layout,raster){
  const {positions,radius,pixelsPerMm}=layout,{mode,track,pitch}=view;
  const cord=layer.cord??defaultCord;
  const size=cord.diameter*pixelsPerMm,scale=track?.scale??1;
  const stops=positions.length?positions:[{phase:0,height:track?size*scale/2:0}];
  const sin=Math.sin(pitch),cos=Math.cos(pitch),length=layer.length*10*pixelsPerMm;
  const {unit,cx,cy}=raster;
  function at(t,side,up){
    const phase=stops[0].phase+tau*(t-Math.floor(t));
    const p=cordPoint(phase,0,mode);
    let lo=0,hi=stops.length;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(stops[mid].phase<=phase)lo=mid;else hi=mid;
    }
    const a=stops[lo],b=stops[hi%stops.length];
    const delta=b.phase-a.phase+(hi===stops.length?tau:0);
    const rise=b.height-a.height;
    const grade=rise/(delta/tau*length*scale);
    const offset=up/Math.sqrt(1+grade*grade);
    const x=scale*(p.x*radius-side*Math.sin(p.angle)-offset*grade*Math.cos(p.angle));
    const y=scale*(p.y*radius+side*Math.cos(p.angle)-offset*grade*Math.sin(p.angle))+(track?.dy??0);
    const z=a.height-(track?11:0)+rise*(phase-a.phase)/delta+offset*scale;
    const m=1/(1-.18*y*sin/(track?150:radius*(mode==='necklace'?1.34:1)));
    return {x:cx+x*m*unit/scale,y:cy+((y*cos-z*sin)*m-(track?.dy??0))*unit/scale,
      z:(y*sin+z*cos)*unit/scale,m};
  }
  const detail=size*unit;
  cordGeometry(cord.material,length,size,at,(a,b,r)=>{
    raster.segment(a,b,r*unit*(a.m+b.m)*.5);
  },true,detail<1.4?.2:detail>18?2:1);
}

// The colour buffer is transparent over the already shaded board. Depth is
// expressed in camera pixels for every strand, the loose stock and the tray.
// Resolve mixed silhouette pixels before depth composition. Only the exterior
// gets colour from a neighbour, never the facets or the texture inside a bead.
export function smoothOutline(colors,front,width,height){
  const mix=(k,j,amount)=>{
    const offset=4*k,source=4*j;
    colors[offset]=colors[source];colors[offset+1]=colors[source+1];colors[offset+2]=colors[source+2];
    colors[offset+3]=amount;
    front[k]=front[j];
  };
  // Keep the original mask immutable so coverage cannot spread on subsequent rows.
  const coverage=new Uint8Array(width*height);
  for(let i=0;i<coverage.length;i++)coverage[i]=colors[4*i+3];
  for(let y=1;y<height-1;y++)for(let x=1,i=y*width+1;x<width-1;x++,i++){
    const left=coverage[i-1],right=coverage[i+1],up=coverage[i-width],down=coverage[i+width];
    if(left===right||up===down)continue;
    const total=left+right+up+down;
    if(coverage[i])colors[4*i+3]=Math.round((coverage[i]*8+total)/12);
    else if(total)mix(i,left?i-1:right?i+1:up?i-width:i+width,Math.floor(total/12));
  }
}

export function renderScene(frame,board){
  const {width:w,height:h,layers,pitch,mode,environment,stock,view}=frame;
  const depth=new Float32Array(w*h).fill(-Infinity);
  const rgba=new Uint8ClampedArray(w*h*4);
  const {unit,cx,cy}=frame;
  let floor=0,reach=0;
  if(board){
    const {W,H,halfW,halfH}=board;
    for(let y=0;y<h;y++){
      const v=Math.floor(((y+.5-cy)/unit/halfH+1)*H*.5);
      if(v<0||v>=H)continue;
      for(let x=0;x<w;x++){
        const u=Math.floor(((x+.5-cx)/unit/halfW+1)*W*.5);
        if(u>=0&&u<W)depth[y*w+x]=board.depth[v*W+u]*unit;
      }
    }
  }
  // Floating layers are independent strands. Preserve their painter order
  // across layers while resolving actual bead/cord intersections within each.
  // The tray instead has one continuous physical depth field.
  const owners=!board&&layers.length>1?new Uint8Array(w*h):null;
  function put(i,z,src,k,opacity=1,rank=0){
    if(owners&&owners[i]!==rank?owners[i]>rank:z<=depth[i])return;
    const a=src[k+3]/255*opacity;
    if(a<=0)return;
    const j=i*4,b=rgba[j+3]/255*(1-a),alpha=a+b;
    for(let c=0;c<3;c++)rgba[j+c]=(src[k+c]*a+rgba[j+c]*b)/alpha;
    rgba[j+3]=alpha*255;
    depth[i]=z;
    if(owners)owners[i]=rank;
  }
  const objects=[];
  for(const [rank,layer] of layers.entries()){
    const {track,scale,dx,dy,strand}=layer;
    const pose={...view,mode,pitch,track};
    const layout=strandLayout(strand,pose);
    reach=Math.max(reach,layout.radius*scale*(mode==='necklace'?1.34:1));
    const cord=strand.cord??defaultCord;
    floor=Math.max(floor,cord.diameter*layout.pixelsPerMm*scale/2);
    const knots=strand.beads.some(b=>b.knot)?cordRaster(w,h,'waxed'):null;
    if(cord.opacity>0){
      const tile=cordRaster(w,h,cord.material,environment==='strong');
      sweepStrand(strand,pose,layout,{...tile,unit:unit*scale,cx:cx+dx*unit,cy:cy+dy*unit});
      for(let i=0;i<depth.length;i++)if(tile.depth[i]!==-Infinity)put(i,tile.depth[i],tile.rgba,4*i,cord.opacity,rank);
    }
    for(const [i,p] of layout.positions.entries()){
      const bead=strand.beads[i];
      const z=track?p.depth:p.depth*layout.radius*scale;
      const size=p.scale*scale;
      floor=Math.max(floor,beadSupport(bead)*bead.size*layout.pixelsPerMm*scale/2);
      const x=dx+p.x*scale,y=dy+p.y*scale;
      objects.push({bead,x,y,z,size,angle:p.angle,rank});
      if(!bead.knot)continue;
      const mm=size*18/bead.size;
      const pixel=a=>({x:cx+(x+a.x)*unit,y:cy+(y+a.y)*unit,z:(z+a.z)*unit});
      for(const part of projectKnot(bead,p,pitch,mm)){
        if(part.from)knots.segment(pixel(part.from),pixel(part.to),mm*.53*unit);
        else objects.push({rank,bead:part.bead,x:x+part.x,y:y+part.y,z:z+part.z,size:part.bead.size*mm/18,angle:part.angle});
      }
    }
    if(knots)for(let i=0;i<depth.length;i++)if(knots.depth[i]!==-Infinity)put(i,knots.depth[i],knots.rgba,4*i,1,rank);
  }
  for(const p of stock){
    const sin=Math.sin(pitch),cos=Math.cos(pitch),m=1/(1-.18*p.y*sin/150);
    objects.push({bead:p.bead,x:p.x*m,y:(p.y*cos-(p.height-9)*sin)*m,
      z:p.y*sin+(p.height-9)*cos,size:p.scale*m,angle:p.angle});
  }
  objects.sort((a,b)=>(owners?a.rank-b.rank:0)||a.z-b.z);
  // Only share identical views within this frame. Pitch, camera and lighting
  // stay constant here, while roll, seed and view tangent belong in the key.
  const stamps=frame.preview&&owners?new Map():null;
  for(const {bead,x,y,z,size,angle,rank} of objects){
    const scale=unit*size,X=cx+x*unit,Y=cy+y*unit;
    const radius=scale*11.5*Math.max(1,beadWidth(bead),bead.form?.depth??1);
    const left=Math.max(0,Math.floor(X-radius)),top=Math.max(0,Math.floor(Y-radius));
    const width=Math.min(w,Math.ceil(X+radius))-left,height=Math.min(h,Math.ceil(Y+radius))-top;
    if(width<=0||height<=0)continue;
    const n=18*scale;
    const key=stamps&&JSON.stringify([bead,angle,size.toFixed(7),width,height,(X-left).toFixed(4),(Y-top).toFixed(4)]);
    let stamp=stamps?.get(key);
    if(!stamp){
      const capture={};
      const colors=renderPixels(bead,angle,pitch,environment,n,18,{width,height,capture,preview:frame.preview,
        panX:(X-left-width/2)/n,panY:(Y-top-height/2)/n,perspective:Math.min(.009,size/835)});
      if(frame.smooth)smoothOutline(colors,capture.front,width,height);
      stamp={colors,capture};
      if(stamps&&stamps.size<160)stamps.set(key,stamp);
    }
    const {colors,capture}=stamp;
    for(let v=0;v<height;v++)for(let u=0;u<width;u++){
      const k=v*width+u,i=(v+top)*w+u+left;
      if(colors[4*k+3])put(i,z*unit+capture.front[k]*scale,colors,k*4,1,rank);
    }
  }
  lightPass(rgba,depth,frame,board,floor*unit,reach*unit);
  return rgba;
}

// Trace in camera space towards a key fixed above the work surface. Keep
// occluder opacity immutable so a shadow can never cast another shadow.
function lightPass(rgba,depth,frame,board,floor,extent){
  const {width:w,height:h,pitch,cy,unit,environment}=frame;
  const strong=environment==='strong',cos=Math.cos(pitch),sin=Math.sin(pitch);
  const radius=Math.min(24,Math.max(1,Math.round(unit*(strong?.6:2.25))));
  const reach=Math.min(210,Math.ceil(unit*48)),stride=Math.max(1,reach/(frame.preview?15:34));
  const dx=strong?.67:.45,dy=(strong?.78:.42)*cos+sin,dz=cos-(strong?.78:.42)*sin;
  const alpha=new Uint8Array(w*h),shadows=new Uint8Array(w*h);
  const xSteps=[],ySteps=[],offsets=[],zSteps=[],softness=[];
  for(let d=1;d<=reach;d+=stride*(.45+d/reach)){
    const x=Math.round(dx*d),y=Math.round(dy*d);
    xSteps.push(x);ySteps.push(y);offsets.push(y*w+x);zSteps.push(dz*d+.9);
    softness.push(1/Math.max(1.5,d*(strong?.16:.46)));
  }
  // Only trace receivers in tiles downstream of geometry.
  const cols=Math.ceil(w/16),rows=Math.ceil(h/16);
  const solid=new Uint8Array(cols*rows),lit=new Uint8Array(cols*rows);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    alpha[i]=rgba[4*i+3];
    if(alpha[i])solid[(y>>4)*cols+(x>>4)]=1;
  }
  for(let i=0;i<solid.length;i++)if(solid[i]){
    for(let d=0;d<=reach+8;d+=8){
      const col=i%cols+Math.floor(dx*d/16),row=Math.floor(i/cols)+Math.floor(dy*d/16);
      for(let y=Math.max(0,row);y<=Math.min(rows-1,row+1);y++)
        for(let x=col;x<=Math.min(cols-1,col+1);x++)lit[y*cols+x]=1;
    }
  }
  for(let y=0;y<h;y++){
    const screenY=y+.5-cy;
    const ground=(screenY-floor*sin)*sin/Math.max(.01,cos+.18*screenY*sin/(extent||1))-floor*cos;
    for(let x=0;x<w;x++){
      if(!lit[(y>>4)*cols+(x>>4)]){x|=15;continue;}
      const i=y*w+x,z=alpha[i]||board?depth[i]:ground;
      if(z===-Infinity)continue;
      let shade=0;
      for(let j=0;j<offsets.length;j++){
        if(x<xSteps[j]||y<ySteps[j]||y-ySteps[j]>=h)break;
        const k=i-offsets[j];
        if(!alpha[k])continue;
        const gap=depth[k]-z-zSteps[j];
        if(gap>0)shade=Math.max(shade,clamp(gap*softness[j])*alpha[k]);
        if(shade===255)break;
      }
      if(alpha[i]){
        const factor=1-shade*(strong?.36:.18)/255;
        for(let c=0;c<3;c++)rgba[4*i+c]*=factor;
        // Continue the projected shadow under the occluder itself, so the
        // area-light filter does not average in a bright fringe at contact.
        if(!board&&z>ground)shadows[i]=alpha[i]*clamp((z-ground)/(2*radius));
      }else shadows[i]=shade;
    }
  }
  // Integrate the area light over the receiving surface, keeping silhouettes
  // and the actual material colours out of the filter.
  const seam=Math.max(6,unit*3);
  const pass=(src,dest,count,length,step,advance)=>{
    for(let i=0,start=0;i<count;i++,start+=advance){
      for(let lo=0;lo<length;){
        // A foreground lip cannot receive a blurred shadow from the well
        // behind it. Limit the filter to a continuous depth interval.
        let hi=length,sum=0;
        if(board)for(let j=lo+1,k=start+j*step;j<length;j++,k+=step){
          if(Math.abs(depth[k]-depth[k-step])>seam){hi=j;break;}
        }
        for(let j=lo;j<Math.min(lo+radius,hi);j++)sum+=src[start+j*step];
        for(let j=lo,k=start+lo*step;j<hi;j++,k+=step){
          if(j+radius<hi)sum+=src[k+radius*step];
          if(j>lo+radius)sum-=src[k-(radius+1)*step];
          dest[k]=sum/(2*radius+1);
        }
        lo=hi;
      }
    }
  };
  const tmp=new Uint8Array(w*h);
  for(let i=0;i<2;i++){
    pass(shadows,tmp,h,w,1,w);
    pass(tmp,shadows,w,h,w,1);
  }
  for(let i=0;i<shadows.length;i++)if(shadows[i]&&!alpha[i]&&(!board||depth[i]!==-Infinity)){
    rgba[i*4]=37;rgba[i*4+1]=28;rgba[i*4+2]=24;rgba[i*4+3]=shadows[i]*(strong?.44:.28);
  }
}
