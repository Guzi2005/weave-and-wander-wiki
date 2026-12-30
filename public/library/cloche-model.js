import * as T from '../vendor/three/build/three.module.js';
import {SCALP_CENTER} from './scalp-surface.js';
import {clocheParameters} from './cloche-settings.js';

const {sin,cos,PI,pow}=Math,rad=PI/180,tau=PI*2;
const vector=(x,y,z)=>new T.Vector3(x,y,z);
const spoke=(a,r,y)=>vector((8.53+r)*sin(a),y,(9.68+r)*cos(a));

// Construct in centimetres. Only the finished garment is converted to metres.
export function buildCloche(input={}){
  const p=clocheParameters(input),hat=new T.Group();
  hat.name='Cloche';hat.userData.parameters=p;hat.scale.setScalar(.01);
  const height=p.clocheHeight,angle=rad*p.clocheAngle,band=p.clocheBand;
  function part(name,geometry,color,roughness=.92,metalness=0){
    const material=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,
      vertexColors:!!geometry.attributes.color});
    const mesh=new T.Mesh(geometry,material);mesh.name=name;hat.add(mesh);return mesh;
  }

  // A closed seam in longitude, a shared vertex at each pole and no disk at the opening.
  function surface(name,rows,point,color,roughness,reverse=false,pole=false,columns=112){
    const pos=[],idx=[],tones=[];
    for(let i=0;i<=rows;i++){
      const cap=pole&&i===rows;
      for(let j=0;j<(cap?1:columns);j++){
        const [pt,light=1]=point(i/rows,j*tau/columns);
        pos.push(pt.x,pt.y,pt.z);tones.push(light,light,light);
        if(i===0)continue;
        const a=(i-1)*columns+j,b=(i-1)*columns+(j+1)%columns;
        idx.push(a,b,a+columns);
        if(!cap)idx.push(b,b+columns,a+columns);
      }
      if(cap)for(let j=0;j<columns;j++)idx.push((i-1)*columns+j,(i-1)*columns+(j+1)%columns,i*columns);
    }
    const g=new T.BufferGeometry();
    g.setIndex(reverse?idx.reverse():idx);
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(tones,3));
    g.computeVertexNormals();part(name,g,color,roughness);
  }
  function piping(name,path,r,color){
    const curve=new T.CatmullRomCurve3(Array.from({length:112},(_,i)=>path(i*tau/112)),true);
    part(name,new T.TubeGeometry(curve,168,r,7,true),color,.76);
  }
  // Nearly vertical lower crown, blending into an elliptical dome above the hatband.
  function lower(y){return -.24*sin(y/(height*.36)*PI/2)}
  function crown(t,a,inset){
    if(t<.36){
      const y=t*height;
      return spoke(a,lower(y)-inset,y);
    }
    const u=(t-.36)/.64*PI/2;
    return vector((8.29-inset)*sin(a)*cos(u),height*.36+(height*.64-inset)*sin(u),
      (9.44-inset)*cos(a)*cos(u));
  }
  for(const inside of [false,true]){
    surface(inside?'ClocheLining':'ClocheCrown',50,(t,a)=>{
      const shade=inside ? .42+.42*(1-t):1-.24*Math.exp(-Math.abs(height*t-band-.25)*4);
      return [crown(t,a,inside ? .23:0),shade];
    },inside?p.clocheInside:p.clocheFelt,.96,inside,true);
  }

  // Integrate along the brim, keeping the fabric width fixed as one side turns up.
  function brim(a,t,inset=0){
    const lift=p.clocheTurn*pow((1+cos(a-angle))*.5,6);
    const tilt=(p.clochePitch-5*cos(a))*rad;
    const slope=u=>tilt+(PI/2-tilt)*Math.exp(-u*8)-lift*1.92*u*u;
    let r=0,y=0;
    const length=t*p.clocheBrim/12;
    for(let i=0;i<12;i++){
      const v=slope(t*(i+.5)/12);r+=length*cos(v);y-=length*sin(v);
    }
    return spoke(a,r-inset*sin(slope(t)),y-inset*cos(slope(t)));
  }
  for(const inside of [false,true]){
    surface(inside?'ClocheBrimUnder':'ClocheBrim',20,(s,a)=>[
      brim(a,1-s,inside ? .23:0),(.82+.18*sin(PI*s))*(inside ? .79:1)
    ],p.clocheFelt,.94,inside);
  }
  piping('ClocheBinding',a=>brim(a,1,.115),.155,p.clocheEdge);
  // One continuous row of topstitching just inside the bound edge.
  const stitches=[],faces=[];
  const count=172;
  for(let i=0;i<count;i++){
    const a=i*tau/count,base=stitches.length/3,t=1-.34/p.clocheBrim;
    for(const end of [-1,1]){
      const angle=a+end*.012;
      for(const side of [-1,1]){
        const point=brim(angle,t+side*.024/p.clocheBrim,-.024);
        stitches.push(point.x,point.y,point.z);
      }
    }
    faces.push(base,base+1,base+2,base+1,base+3,base+2);
  }
  const thread=new T.BufferGeometry();
  thread.setAttribute('position',new T.Float32BufferAttribute(stitches,3));
  thread.setIndex(faces);thread.computeVertexNormals();
  part('ClocheTopstitch',thread,p.clocheEdge);
  const belt=(a,y,depth=0)=>spoke(a,lower(y)+.11+depth,y);
  surface('ClocheRibbon',16,(t,a)=>{
    const y=.24+t*band;
    return [belt(a,y,.045*sin(t*PI)),.79+.18*sin(t*PI)+.035*cos(t*PI*16)];
  },p.clocheRibbon,.53);
  for(const [name,y] of [['Lower',.24],['Upper',band+.24]]){
    piping('ClocheWelt'+name,a=>belt(a,y,-.03),.091,p.clocheRibbon);
  }
  surface('ClocheSweatband',5,(t,a)=>[spoke(a,lower(t*1.8)-.27,t*1.8),.72],p.clocheRibbon,.71,true);
  piping('ClocheInsideEdge',a=>spoke(a,-.25,.04),.069,p.clocheRibbon);

  if(p.clocheBow>0){
    // Each wing doubles back to its pinched centre. A second, shorter fold sits above it.
    const k=p.clocheBow,cy=.24+band*.56;
    const ribbonPoint=(x,y,z)=>{
      const a=angle+x*k/9,h=cy+y*k;
      return belt(a,h,.12+z*k);
    };
    for(const side of [-1,1])for(const layer of [0,1]){
      surface('ClocheFold'+(side<0?'Left':'Right')+layer,16,(t,u)=>{
        const s=(1-cos(u))*.5,v=2*t-1;
        const spread=layer?3.42:4.48;
        const x=side*(.12+spread*s+.17*v*s);
        const y=s*(layer ? .82:.2)+v*(.54+s*(layer ? .7:1.03))+.17*side*s;
        const pinch=Math.min(1,s*4);
        const z=.72+layer*(.35+.42*pinch)+.31*sin(u)+.14*s+.16*cos(PI*v*1.6)*(1-s);
        return [ribbonPoint(x,y,z),.78+.18*sin(u)+.06*cos(v*PI*1.6)];
      },p.clocheRibbon,.49,false,false,64);
    }
    // Folded central wrap with a stepped, enamel-set pin.
    surface('ClocheKnot',12,(t,u)=>[ribbonPoint(.71*sin(u),(2*t-1)*.85,
        1.05+1.05*cos(u)+.065*sin(PI*t)),.92],p.clocheRibbon,.52,false,false,36);
    for(const side of [-1,1]){
      surface(side<0?'KnotBottom':'KnotTop',3,(t,u)=>[
        ribbonPoint(.71*sin(u)*(1-t),side*(.85+.08*t),1.05+1.05*cos(u)*(1-t)),.8
      ],p.clocheRibbon,.55,side<0,true,36);
    }
    const pin=new T.Group();pin.name='ClochePin';hat.add(pin);
    pin.position.copy(ribbonPoint(0,0,2.16));pin.rotation.y=angle;pin.scale.setScalar(k);
    for(let j=0;j<3;j++){
      const mesh=part('ClocheDiamond'+j,new T.BoxGeometry(1-j*.29,1-j*.29,.09),
        j===1?p.clocheRibbon:p.clochePin,.32,j===1?0:.42);
      pin.add(mesh);mesh.rotation.z=PI/4;mesh.position.z=.08*j;
    }
  }
  return hat;
}

export function wornCloche(input={}){
  const hat=buildCloche(input),p=hat.userData.parameters;
  hat.scale.set(.0394,.0305,.0358);
  hat.position.copy(SCALP_CENTER);
  // The avatar has a short forehead. Raise the front of the brim above the eyes.
  hat.rotation.x=-.105;
  hat.position.y+=.124+Math.max(0,p.clocheBrim*sin(p.clochePitch*rad)-2.45)*.032;
  return hat;
}
