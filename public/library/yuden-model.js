import * as T from '../vendor/three/build/three.module.js';

const {sin,cos,PI,abs}=Math;
const {smoothstep,clamp,lerp}=T.MathUtils;
const modes=['chin','open','rolled','front','back','neck'];
const slices=96, crownRows=16, rows=36;
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const xAxis=v(1,0,0);
const up=v(0,1,0);
const indexAt=(i,j)=>j*(slices+1)+i;

// A swept, indexed tube. Updating the centreline keeps the trim, cords and
// tassel ends attached to exactly the same vertices throughout a fold.
function piping(root,name,material,count,radius,sides=6){
  const geometry=new T.BufferGeometry(),indices=[];
  const position=new T.BufferAttribute(new Float32Array(count*sides*3),3);
  for(let i=1;i<count;i++)for(let j=0;j<sides;j++){
    const a=(i-1)*sides+j,b=(i-1)*sides+(j+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  geometry.setAttribute('position',position);geometry.setIndex(indices);
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;mesh.frustumCulled=false;root.add(mesh);
  const axis=v(),across=v(),normal=v(),point=v();
  return points=>{
    across.copy(xAxis);
    for(let i=0;i<count;i++){
      axis.subVectors(points[Math.min(count-1,i+1)],points[Math.max(0,i-1)]).normalize();
      if(abs(axis.dot(across))>.998)across.copy(abs(axis.y)<.9?up:xAxis);
      across.addScaledVector(axis,-axis.dot(across)).normalize();
      normal.crossVectors(axis,across);
      for(let j=0;j<sides;j++){
        const a=2*PI*j/sides;
        point.copy(points[i]).addScaledVector(across,radius*cos(a)).addScaledVector(normal,radius*sin(a));
        position.setXYZ(i*sides+j,point.x,point.y,point.z);
      }
    }
    position.needsUpdate=true;geometry.computeVertexNormals();
  };
}

function cloth(root,p){
  const geometry=new T.BufferGeometry(),indices=[],uv=[];
  const points=Array.from({length:(slices+1)*(rows+1)},()=>v());
  const position=new T.BufferAttribute(new Float32Array(points.length*3),3);
  for(let j=0;j<=rows;j++)for(let i=0;i<=slices;i++){
    uv.push(i/slices,1-j/rows);
    if(j<rows&&i<slices){
      const n=indexAt(i,j);
      if(j>0)indices.push(n,n+slices+1,n+1);
      indices.push(n+1,n+slices+1,n+slices+2);
    }
  }
  geometry.setIndex(indices);geometry.setAttribute('position',position);
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const roughness={wool:.89,felt:1,leather:.43}[p.fabric]??.89;
  const outside=new T.MeshStandardMaterial({color:p.color,roughness});
  const inside=new T.MeshStandardMaterial({color:p.lining,roughness:.91,side:T.BackSide});
  for(const [name,material] of [['YudenShell',outside],['YudenLining',inside]]){
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;mesh.frustumCulled=false;root.add(mesh);
  }
  const edge=new T.MeshStandardMaterial({color:p.trim,roughness:.57,side:T.DoubleSide});
  const hem=piping(root,'YudenBinding',edge,slices+1,.0045*p.edge);
  const seam=piping(root,'YudenCentreSeam',edge,2*rows+1,.0023*p.edge);
  const hemPoints=points.slice(indexAt(0,rows));
  const seamPoints=Array.from({length:2*rows+1},(_,i)=>points[indexAt(i<rows?0:slices/2,abs(rows-i))]);
  // Two mirrored curved panels, joined along the brow-to-nape seam. The
  // upper part is fitted. Below the break, the arc length differs at each
  // meridian, giving the two rounded ears and the scooped facial opening.
  const directions=Array.from({length:slices+1},(_,i)=>{
    const angle=2*PI*i/slices,theta=Math.min(angle,2*PI-angle);
    const ear=Math.pow(sin(theta),2.6),rear=smoothstep(theta,1.1,2.8);
    const depth=.032*p.brim+.245*p.backBrim*rear+ear*(.42*p.flap-.245*rear);
    return {theta,side:angle<=PI?1:-1,ear,rear,depth};
  });
  function update({chin,front,back,rolled,neck},sway){
    const folded=front+back+rolled;
    const tilt=-neck*2.69;
    const turn=new T.Quaternion().setFromAxisAngle(xAxis,tilt);
    const base=.334*clamp(1+(p.width-1)*.5,.955,1.25);
    const peak=.452*clamp(p.height,.75,1.5);
    for(let i=0;i<=slices;i++){
      const {theta,side,ear,rear,depth}=directions[i];
      const crease=.478-.053*ear-.075*rear;
      const extra=.021*(1-rear)*(1-ear)*(p.brim-1);
      const rim=base+extra+.008*cos(4*theta);
      for(let j=0;j<=rows;j++){
        const point=points[indexAt(i,j)];
        let y,r,a=theta,shift=0;
        if(j<=crownRows){
          const u=j/crownRows;
          y=lerp(.478+peak,crease,u);
          r=rim*Math.pow(u,.78);
          shift=-.06*(1-u);
        }else{
          const t=(j-crownRows)/(rows-crownRows),distance=t*depth;
          // Roll around a moving horizontal crease. The free edge must swing
          // outside the temple before it can travel up against the crown.
          const curl=folded*smoothstep(t,.025,.25+.16*ear);
          const sweep=PI*curl;
          const lift=smoothstep(t,.10,1);
          const spread=.095*(1-chin)*ear*sin(t*1.94);
          const openRadius=rim+spread+.014*t;
          const tuck=chin*lift;
          const raised=crease+distance*(.62+.04*rolled)-.046;
          const cone=rim*Math.pow(clamp(1-(raised-crease)/peak,.15,1),.78);
          const foldRadius=cone+.026+.028*sin(PI*t)+.006*ear;
          const relaxed=crease-distance;
          y=lerp(relaxed,raised,curl)-.018*sin(PI*t)*folded;
          r=lerp(openRadius,foldRadius,curl)+distance*.33*sin(sweep);
          // Gather towards the chin or either end of the centre seam without
          // letting the two sides swap places across that seam.
          const wrap=(front-back)*lift+chin*smoothstep(t,.57,1)*smoothstep(ear,.38,1);
          a-=wrap*1.44*sin(theta);
          a+=rolled*.66*lift*sin(theta);
          r-=tuck*(.098*ear+.04*rear);
          y-=.034*tuck*ear;
          if(rolled){
            const roll=PI*1.65*t;
            y+=rolled*depth*(.065*sin(roll)-.055*t);
            r+=rolled*(.022*sin(roll)+.05*t);
          }
          r+=.009*sin(7*theta+2*t)*ear*t;
        }
        point.set(side*r*sin(a),y,(r+.018*j/rows)*cos(a)+shift-.012);
        if(neck){
          // Swing backward about the skull before settling against the back.
          point.y-=.29;point.applyQuaternion(turn);
          point.y+=.29-.42*neck;
          point.z=lerp(point.z,point.z*.27-.32,neck)-.13*sin(PI*neck);
          point.y=lerp(point.y,point.y*.67-.055,neck);
          // Bring the cloth at the nape forward to contact the collar.
          const collar=neck*rear*(j/rows)**3;
          point.z+=neck*ear*.12*(j/rows)**3+collar*.10;
          point.y+=collar*.13;
          point.x*=1-.23*neck;
        }
        const below=Math.max(0,(j-crownRows)/(rows-crownRows));
        point.x+=sway*below*below*.045;
        point.x+=side*.038*chin*ear*sin(PI*below);
        // Keep every point outside the head during folds and reversals.
        const dy=point.y-.29,dz=point.z+.013;
        const radial=Math.hypot(point.x/.317,dy/.347,dz/.341);
        if(radial<1&&radial>0){
          point.x/=radial;point.y=.29+dy/radial;point.z=dz/radial-.013;
        }
        position.setXYZ(indexAt(i,j),point.x,point.y,point.z);
      }
    }
    position.needsUpdate=true;geometry.computeVertexNormals();
    hem(hemPoints);seam(seamPoints);
  }
  return {points,update};
}

function decoration(root,p,points,side,thread){
  const center=side>0?slices/4:3*slices/4;
  const angle=p.motifRotation*PI/180;
  function sample(x,y){
    const col=center+side*clamp((x*cos(angle)-y*sin(angle))*p.motifScale*4+p.motifX*5,-7,7);
    const row=rows-6+clamp((x*sin(angle)+y*cos(angle))*p.motifScale*4+p.motifY*5,-7,5);
    const i=Math.floor(col),j=Math.floor(row);
    const a=points[indexAt(i,j)],b=points[indexAt(i+1,j)];
    const c=points[indexAt(i,j+1)],d=points[indexAt(i+1,j+1)];
    const normal=c.clone().sub(a).cross(b.clone().sub(a)).normalize();
    return a.clone().lerp(b,col-i).lerp(c.clone().lerp(d,col-i),row-j).addScaledVector(normal,.003);
  }
  if(p.motifTexture){
    const geometry=new T.PlaneGeometry(1,1,10,10);
    const material=new T.MeshBasicMaterial({map:p.motifTexture,transparent:true,side:T.DoubleSide,depthWrite:false});
    const patch=new T.Mesh(geometry,material);
    patch.name='YudenMotif';patch.frustumCulled=false;root.add(patch);
    return ()=>{
      const pos=geometry.attributes.position;
      for(let j=0;j<=10;j++)for(let i=0;i<=10;i++){
        const point=sample(i/5-1,j/5-1);
        pos.setXYZ(j*11+i,point.x,point.y,point.z);
      }
      pos.needsUpdate=true;
    };
  }
  const lines=[[[0,1],[0,-1]],[[-.3,-.55],[0,-1],[.3,-.55]]];
  for(const y of [.42,.64,.86])lines.push([[-.27,y+.18],[0,y],[.27,y+.18]]);
  const strokes=lines.map(line=>{
    const stitch=piping(root,'YudenArrow',thread,line.length,.0026,4);
    return ()=>stitch(line.map(([x,y])=>sample(x,y)));
  });
  return ()=>strokes.forEach(draw=>draw());
}

function makeTie(root,p,side,anchor,thread){
  const draw=piping(root,'YudenTie',thread,49,.005,6);
  const fringe=Array.from({length:p.tassel?9:0},()=>piping(root,'YudenFringe',thread,3,.0016,4));
  const down=v(),radial=v();
  return ({chin,front,back,rolled,neck},sway,gravity)=>{
    down.copy(gravity);
    down.x+=sway*.32;
    down.normalize();
    // Each tie follows its own ear. Pull the tips together only after the
    // flaps arrive, then cross and double back through the loop.
    const tension=smoothstep(chin+front+back,.68,1);
    const depth=front+chin-back;
    const center=v(0,anchor.y,anchor.z+.024*depth);
    // Opposite over/under lanes keep the two cords apart at each crossing.
    const tied=(x,y,z,lane=1)=>center.clone().add(v(x*side,y,(z+side*lane*.0065)*depth));
    const knots=[anchor,tied(.006,.009,.008),tied(-.032,.033,.016),
      tied(-.073,.026,.025),tied(-.054,.005,.03,-1),tied(.008,-.002,.026,-1),
      tied(.022,.011,.035,-1),tied(.008,.017,.044),tied(-.013,-.008,.041),
      tied(-.025,-.025,.041)];
    const curve=new T.CatmullRomCurve3(knots);
    // Feed the free end around the loop progressively. Preserve the
    // remaining cord as a hanging tail until the second crossing closes.
    const fed=smoothstep(tension,0,.96);
    const knotEnd=32*fed;
    const exit=curve.getPointAt(fed);
    const path=[anchor];
    const looseLength=lerp(.37,.107,fed)*p.cordLength;
    // March down from the last secured point. On a folded crown the
    // string slides along the fabric until it clears the brim.
    const folded=front+back+rolled;
    function drop(origin,step){
      const point=origin.clone().addScaledVector(down,step);
      if(folded>.001){
        radial.set(point.x,0,point.z+.012);
        const r=radial.length();
        const height=clamp((point.y-.414)/(.452*p.height),0,1);
        const clearance=(.352*(1+(p.width-1)*.5)*Math.pow(1-height,.78)+.066)*folded;
        if(r>0&&r<clearance){
          point.addScaledVector(radial,(clearance-r)/r);
          point.sub(origin).setLength(step).add(origin);
        }
      }
      return point;
    }
    for(let i=1;i<=48;i++){
      if(i<=knotEnd){
        path.push(curve.getPointAt(i/32));
        continue;
      }
      const origin=i-1<knotEnd?exit:path[i-1];
      const step=looseLength*Math.min(1,i-knotEnd)/(48-knotEnd);
      path.push(drop(origin,step));
    }
    draw(path);
    const tip=path.at(-1);
    if(!fringe.length)return;
    const middle=drop(tip,.024);
    const end=drop(middle,.04);
    fringe.forEach((render,i)=>{
      const a=i*2*PI/fringe.length;
      render([tip,middle.clone().add(v(.005*sin(a),0,.005*cos(a))),
        end.clone().addScaledVector(down,.006*cos(3*a)).add(v(.013*sin(a),0,.014*cos(a)))]);
    });
  };
}

export const yudenDefaults={color:'#171b26',trim:'#343d51',lining:'#272a35',cord:'#2b3853',fabric:'wool',
    height:1,width:1,flap:1,brim:1,backBrim:1,edge:1,cordLength:1,stiffness:1,
    motifScale:1,motifRotation:0,motifX:0,motifY:0,mirror:true};
export function buildYuden(params={}){
  const p={...yudenDefaults,...params};
  const group=new T.Group();group.name='BuryatYuden';
  const sheet=cloth(group,p);
  const thread=new T.MeshStandardMaterial({color:p.cord,side:T.DoubleSide,roughness:.68});
  const details=[];
  for(const side of [1,-1]){
    const anchor=sheet.points[indexAt(side===1?slices/4:3*slices/4,rows)];
    details.push(makeTie(group,p,side,anchor,thread));
    if(p.embroidery&&(p.mirror||side===1))details.push(decoration(group,p,sheet.points,side,thread));
  }
  const target=modes.includes(p.mode)?p.mode:'chin';
  const weights=Object.fromEntries(modes.map(mode=>[mode,Number(mode===target)]));
  let desired=target,sway=0,speed=0;
  const guide={...weights};
  const gravity=v(0,-1,0),direction=gravity.clone(),velocity=v(),orientation=new T.Quaternion();
  function draw(){
    sheet.update(weights,sway);
    for(const update of details)update(weights,sway,direction);
  }
  group.userData.setMode=mode=>{
    if(modes.includes(mode))desired=mode;
  };
  group.userData.ownsClothMotion=true;
  group.userData.advance=(dt,yaw=0,spin=0,motion={})=>{
    const h=clamp(dt,0,.08);
    // Transform world gravity into the head frame, including roll and
    // pitch. A damped pendulum follows changes instead of snapping.
    group.getWorldQuaternion(orientation);
    gravity.set(0,-1,0).applyQuaternion(orientation.invert());
    const moving=direction.distanceToSquared(gravity)+velocity.lengthSq()>1e-10;
    if(weights[desired]===1&&!spin&&!speed&&!sway&&!moving)return false;
    if(motion.reset){
      direction.copy(gravity);
      velocity.setScalar(0);
    }
    // Unroll the current fold before crossing to a different knot. Stored
    // weights are retained on interruption, so even a reversal is continuous.
    const unfolding=modes.some(mode=>mode!=='open'&&mode!==desired&&weights[mode]>.035);
    const next=unfolding?'open':desired;
    // Two successive relaxation steps keep velocity continuous when a
    // user reverses direction or requests a third pose midway through.
    const rate=next==='neck'||weights.neck>.04?6.8:11;
    const blend=1-Math.exp(-h*rate);
    for(const key of modes){
      guide[key]=lerp(guide[key],Number(key===next),blend);
      weights[key]=lerp(weights[key],guide[key],blend);
    }
    if(weights[desired]>.9998){
      for(const key of modes)weights[key]=guide[key]=Number(key===desired);
    }
    const k=55*clamp(p.stiffness,.4,2);
    speed-=clamp(spin,-.3,.3)*3;
    for(let remaining=h;remaining>1e-6;){
      const step=Math.min(1/120,remaining);
      velocity.addScaledVector(gravity,step*36/p.cordLength)
        .addScaledVector(direction,-step*36/p.cordLength).multiplyScalar(Math.exp(-5*step));
      direction.addScaledVector(velocity,step).normalize();
      velocity.addScaledVector(direction,-velocity.dot(direction));
      speed-=(k*sway+1.3*Math.sqrt(k)*speed)*step;
      sway=clamp(sway+speed*step,-.75,.75);remaining-=step;
    }
    if(abs(sway)+abs(speed)<.0001)speed=sway=0;
    draw();return true;
  };
  draw();return group;
}
