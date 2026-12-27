import * as T from '../vendor/three/build/three.module.js';
import {armSectionAt} from './garment-patterns-model.js';
import {bonnetMotion} from './sarafan-motion.js';
const {sin,cos,PI}=Math, tau=2*PI, mix=T.MathUtils.lerp;
const selected='#f3ca85';

export function makeRubakha(surface,p,active){
  const tint=key=>active===key?selected:p.shirt;
  function panel(name,key,profile,from=-PI,arc=tau){
    const rows=profile.length-1;
    surface(name,tint(key),arc===tau?64:32,rows,(u,t)=>{
      const [y,x,z,w,d,fold=0]=profile[Math.round(t*rows)],a=from+arc*u;
      const ripple=fold*(sin(12*a+.7*t)+.35*cos(19*a));
      return [x+(w+ripple)*sin(a),y,z+(d+ripple)*cos(a)];
    });
  }
  const torso=[[1.937,0,0,.111,.097,.002],[1.913,0,0,.136,.114,.004],[1.864,0,0,.171,.129,.005],
    [1.806,0,0,.193,.14,.003],[1.738,0,0,.202,.146,.003],[1.65,0,0,.201,.147,.003],[1.56,0,0,.203,.146,.003]];
  panel('Rubakha','chest',torso,-PI/2,PI);
  panel('RubakhaBack','spine',torso,PI/2,PI);
  panel('RubakhaNeck','neck',[[1.954,0,0,.11,.098,.002],[1.933,0,0,.116,.104,.003],[1.92,0,0,.134,.115,.003]]);
  panel('RubakhaSkirt','skirt',[torso.at(-1),[1.49,0,.005,.208,.148,.004],[1.35,0,.011,.22,.155,.005],
    [1.19,0,.025,.263,.18,.006],[1.11,0,.032,.289,.192,.006],[1.04,0,.033,.295,.192,.006],[.84-(p.skirtLength-57)*.012,0,.03,.303,.196,.007]]);
  for(const sign of [-1,1]){
    const wrist=1.214+(56-p.sleeve)*.009;
    const rows=[[1.926,sign*.106,0,.012,.038],[1.905,sign*.114,0,.03,.057,.003],
      [1.875,sign*.134,0,.038,.072,.005],[1.837,sign*.155,0,.05,.083,.006]];
    for(let i=0;i<=22;i++){
      const t=i/22,y=mix(1.8,wrist+.015+p.cuff*.0065,t),[,x,z,w,d]=armSectionAt(y);
      const ease=.021+.006*t-.014*t**16+(p.sleeveWidth-44)*.0014*sin(PI*t);
      rows.push([y,sign*x,z,w+ease+.004,d+ease,.004+.003*t]);
    }
    const [,x,z,w,d]=armSectionAt(wrist);
    rows.push([wrist+p.cuff*.0065,sign*x,z,w+.008,d+.008,.002]);
    panel('SarafanSleeve','sleeve',rows);
    panel('SarafanCuff','cuff',[rows.at(-1),[wrist,sign*x,z,w+.008,d+.008]]);
    // A small diamond under each sleeve links the gathered upper section to the side.
    surface('SarafanSleeveGusset',tint('gusset'),10,12,(u,t)=>{
      const a=(u-.5)*PI,extent=sin(PI*t);
      return [sign*(.171-.025*cos(a)*extent),1.756-.185*t,.003+.099*extent*sin(a)];
    });
  }
}

// Both widths of a seam evaluate the same path. Ribbons sample the panel itself.
export function makeBrocade(surface,p,pattern,active){
  const yoke=1.747,height=(p.length-18)*.0157;
  const tint=key=>active===key?selected:p.color;
  const width=t=>pattern.top+12*t*p.sweep;
  const angle=(cm,t)=>tau*cm/width(t);
  function skirt(a,t,offset=0){
    const spread=(width(t)-pattern.top)*.00049;
    // A gathered back fans out from the narrow yoke. Use one periodic field across seams.
    const rear=(1-cos(a))*.5;
    const phase=a+.055*sin(4*a+.5*t)+.023*sin(7*a-t)+.11*(1-t)*sin(a);
    const folds=.62*cos(15*phase)+.26*sin(21*phase+.7*t)+.18*sin(9*phase-.7);
    const wave=p.fold*.00065*(.36+.8*rear)*(.06+.94*t**.68)*folds;
    const ease=.03*(1-(1-t)**5);
    const rx=.211+ease+spread+wave,rz=.171+ease+.825*spread+wave;
    // Keep the side folds inside the two sleeves and release them below the hands.
    const y=yoke-height*t+.26*t*t*wave;
    const side=T.MathUtils.smoothstep(.15-Math.abs(rz*cos(a)),0,.105);
    const limit=.146+.37*(yoke-y);
    const gather=(p.collision?side:0)*T.MathUtils.smoothstep(y,1.04,1.31);
    const x=(mix(rx,Math.min(rx,limit),gather)+offset)*sin(a);
    // The front/back of the blouse must stay inside the dress at the gathered side.
    const clearance=(.162+offset)*Math.sqrt(Math.max(0,1-(x/.22)**2));
    const expansion=Math.max(0,clearance-Math.abs((rz+offset)*cos(a)));
    const spreadZ=expansion*T.MathUtils.smoothstep(Math.abs(cos(a)),0,.39)*T.MathUtils.smoothstep(y,1.34,1.68);
    return [x,y,.006+(rz+offset)*cos(a)+Math.sign(cos(a))*spreadZ];
  }
  const frontAngle=angle(p.front,0);
  const halfStrap=p.shoulder*.005;
  // Front and back halves share their entire shoulder seam, not just its centre.
  function bodice(sign,rear,u,v,offset=0){
    const a=rear?PI-(PI-frontAngle)*u:frontAngle*u;
    const foot=skirt(a,0,offset),rim=.116+halfStrap;
    const side=rear?-1:1;
    const topX=mix(.116-halfStrap,rim,u);
    const throat=rear?.80:.48;
    const upper=Math.max(0,(v-throat)/(1-throat));
    const bend=upper*PI/2;
    const edge=rear?.05:.143;
    const rise=Math.min(1,v/throat);
    const baseX=mix(foot[0],u*edge,rear?1-(1-rise)**1.7:rise);
    const x=mix(baseX,topX,rear?sin(bend)**2:Math.min(1,upper*11)**.5);
    const depth=rear?.163:.16;
    const z=mix(foot[2],.006+side*(depth+offset-(rear?.005:.012)*u*u),rear?1-(1-rise)**3:rise);
    const y=mix(yoke,rear?1.909:1.855,rise);
    return [sign*x,mix(y,1.937+offset-.026*(u-.5),sin(bend)),.006+(z-.006)*cos(bend)];
  }
  for(const sign of [-1,1]){
    for(const rear of [false,true]){
      const key=rear?'back':'front';
      const at=(u,v,offset)=>bodice(sign,rear,u,v,offset);
      surface(key,tint(key),40,50,(u,v)=>at(u,v,0));
      surface('ArmholeBraid',p.trimColor,12,50,(u,v)=>{
        const w=mix(rear?.49:.32,1,T.MathUtils.smoothstep(v,rear?.8:.48,rear?.95:.54));
        return at(1-w*u,v,.0025);
      });
      surface('ArmholeEdge',p.edge,2,50,(u,v)=>at(1-.02*u,v,.003));
      surface(key,tint(key),36,56,(u,t)=>skirt(sign*angle(rear?width(t)/2-u*p.back/2:u*p.front,t),t));
    }
    for(let i=0;i<6;i++){
      surface('wedge',tint('wedge'),14,56,(u,t)=>skirt(sign*angle(p.front+(i+u)*p.sweep*t,t),t));
    }
  }
  // Placket continues up the chest to the square neck. Keep the button spacing uniform in height.
  const bib=.108,hem=7/(p.length-18);
  function front(cm,t,offset){
    if(t>=0)return skirt(angle(cm,t),t,offset);
    const reach=.48*(-t/bib);
    const q=Math.min(1,-t/bib);
    const u=mix(angle(cm,0)/frontAngle,cm*.010/.145,q);
    return bodice(1,false,u,reach,offset);
  }
  for(const side of [-1,1]){
    surface('Placket',p.trimColor,12,80,(u,v)=>front(side*(1.05+p.trim*u),mix(-bib,.99-hem,v),.004));
    for(const edge of [1.05,1.05+p.trim]){
      surface('PlacketEdge',p.edge,2,80,(u,v)=>front(side*(edge+.25*u),mix(-bib,.99-hem,v),.005));
    }
  }

  for(const [name,color,start,end] of [['GoldHem',p.trimColor,.99-hem,.99],['HemEdge',p.edge,.99-hem,.995-hem]]){
    surface(name,color,288,5,(u,t)=>skirt(tau*u,mix(start,end,t),.004));
  }
  for(let i=0;i<p.buttons;i++){
    const [x,y,z]=front(0,mix(-bib+.008,.98-hem,i/(p.buttons-1)),.007);
    surface('Button'+i,'#764126',16,10,(u,v)=>{
      const a=tau*u,b=PI*v;
      return [x+.011*cos(a)*sin(b),y+.011*cos(b),z+.011*sin(a)*sin(b)];
    });
  }
}

// The crown tilts towards the nape. Its elliptical velvet top is edged in braid.
export function buildPovoynik(color='#8d1e36',p={}){
  const cap=new T.Group();
  cap.name='Povoynik';
  cap.position.set(0,2.30,.012);
  cap.rotation.x=-(p.tilt??37)*PI/180;
  const rise=(p.rise??7)/7;
  cap.scale.y=1+.48*(rise-1);
  const gold=p.gold??'#d3af72',linen=p.ribbon??'#f3e4c4';
  function add(name,g,color,x,y,z){
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
    m.name=name;m.position.set(x,y,z);cap.add(m);return m;
  }
  const profile=[[.249,.124],[.313,.124],[.317,.153],[.31,.252],[.299,.302],[.287,.315],[.244,.324],[.16,.332],[0,.339]];
  const band=(name,color,rows,start=0,arc=tau)=>{
    const g=new T.LatheGeometry(rows.map(v=>new T.Vector2(...v)),80,start,arc);
    g.scale(1,1,1.085);add(name,g,color,0,0,0);
  };
  band('Velvet',color,profile);
  band('Braid',gold,[[.318,.139],[.321,.169],[.314,.246],[.31,.271]],PI+.39,tau-.78);
  band('Piping',linen,[[.302,.299],[.299,.31],[.289,.318]]);
  // Three coloured glass settings and a simplified radiating floral spray.
  function oval(x,z,a,w,h,tone){
    const m=add('Embroidery',new T.SphereGeometry(1,14,8),tone,x,.344-.31*(x*x+z*z),z);
    m.scale.set(w,.008,h);m.rotation.y=a;return m;
  }
  for(const [x,z,gem] of [[0,.122,'#333448'],[-.144,.043,'#a9672d'],[.144,.043,'#af3831']]){
    for(let i=0;i<10;i++){
      const a=tau*i/10;
      oval(x+.05*sin(a),z+.05*cos(a),a,.012,.031,gold);
    }
    oval(x,z,0,.034,.034,linen);oval(x,z,0,.021,.021,gem).position.y+=.007;
  }
  for(const sign of [-1,1]){
    for(let i=0;i<5;i++)oval(sign*(.03+.021*i),-.17+.033*i,sign*.93,.014,.05,gold);
    for(let i=0;i<4;i++)oval(sign*(.145+.022*i),-.11+.041*i,sign*.47,.012,.035,linen);
    const tie=new T.CatmullRomCurve3([[.007,.18,-.367],[.042,.121,-.355],[.077,.03,-.37],[.071,-.038,-.353]].map(([x,y,z])=>new T.Vector3(sign*x,y,z)));
    const g=new T.PlaneGeometry(.072,1,6,18),pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const q=tie.getPoint(.5-pos.getY(i)),dx=pos.getX(i);
      pos.setXYZ(i,q.x+dx,.18+(q.y-.18)*(p.tie??12)/12,q.z+dx*dx*5);
    }
    g.computeVertexNormals();add('Ribbon',g,linen,0,0,0);
  }
  add('Knot',new T.SphereGeometry(.042,20,12),linen,0,.18,-.365);
  return bonnetMotion(cap,p);
}
