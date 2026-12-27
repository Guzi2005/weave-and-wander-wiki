import * as T from '../vendor/three/build/three.module.js';
import {bonnetMotion} from './sarafan-motion.js';

const {sin,cos,PI,hypot}=Math,tau=2*PI;
export const capDefaults={rise:7,tilt:37,tie:10,stitch:100,relief:100,sequins:100,
  velvet:'#9b161a',gold:'#dbc298',ribbon:'#795d79',braid:'#bda989'};
export const capSpecs=[['rise','帽高',6,9,.5],['tilt','后倾',20,48,1,'°'],['tie','系带长',6,21,1]];
export const embroiderySpecs=[['stitch','绣线宽度',65,120,1,'%'],['relief','绣面起伏',40,160,1,'%'],['sequins','亮片密度',0,100,5,'%']];

// A shared profile keeps the couching, glass settings and sequins on the velvet.
const dome=r=>.34-.022*r*r-.005*r**6;
function surface(name,tint){
  const pos=[],rgb=[],idx=[];
  const row=(nu,nv,vertex)=>{
    const begin=pos.length/3;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const [x,y,z,value]=vertex(i/nu,j/nv);
      pos.push(x,y,z);
      rgb.push(value,value,value);
      if(i&&j){
        const k=begin+j*(nu+1)+i;
        idx.push(k-nu-2,k-1,k,k-nu-2,k,k-nu-1);
      }
    }
  };
  function mesh(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color:tint,vertexColors:true,side:T.DoubleSide}));
    m.name=name;
    return m;
  }
  return {row,mesh};
}

// Registration of the crown in the museum's oblique view of В-2990.
// The rosette at the nape sits below a lattice-filled central leaf.
function embroider(cap,p){
  const thread=surface('Goldwork',p.gold),spangles=surface('Sequins',p.gold);
  const weight=p.stitch/100,height=p.relief/100;
  function point(x,y,h,shade){
    const u=(x-516)/500,v=(y-465)/465;
    const a=.907*u+.52*v,b=-.52*u+.907*v;
    const r=hypot(a,b),s=r>.88?(.88+.115*Math.tanh((r-.88)/.115))/r:1;
    return [-.286*a*s,dome(r*s)+.00065+h*.00058*height,-.31*b*s,shade];
  }
  // Curved padded satin stitch, with a narrow shadow at each selvage.
  function leaf(x,y,c,d,X,Y,w,level=0,steps=12){
    thread.row(steps,6,(t,v)=>{
      const a=1-t,u=v*2-1,dx=a*(c-x)+t*(X-c),dy=a*(d-y)+t*(Y-d);
      const radius=(.07+.93*sin(PI*t)**.52)*w*weight;
      const k=u*radius/Math.max(.1,hypot(dx,dy));
      const pile=Math.sqrt(1-u*u);
      return point(a*a*x+2*t*a*c+t*t*X-dy*k,a*a*y+2*t*a*d+t*t*Y+dx*k,
        level+radius*.52*pile,.18+.8*pile-.17*u+.17*cos(PI*t*steps)+.08*sin(t*5));
    });
  }
  function rim(layer,x,y,r,w,z,n=28){
    layer.row(n,4,(t,v)=>{
      const a=t*tau,rad=r+(v-.5)*w;
      return point(x+rad*cos(a),y+rad*sin(a),z+sin(PI*v)*w*.3,.46+.4*sin(v*PI)+.18*cos(a*3)+.11*sin(a*n*.43));
    });
  }
  function flower(x,y,r,count,offset,glass){
    for(let i=0;i<count;i++){
      const a=offset+tau*i/count,dx=cos(a),dy=sin(a),len=r*(1+.05*sin(i*17));
      const base=glass ? .38 : .14;
      leaf(x+dx*r*base,y+dy*r*base,x+(.82*dx-.11*dy)*len,y+(.82*dy+.11*dx)*len,
        x+dx*len,y+dy*len,3.28*r/count,glass?4:2,glass?14:8);
    }
    if(!glass){
      rim(thread,x,y,.165*r,.21*r,7,12);
      return;
    }
    rim(thread,x,y,r*.44,11,9,54);
    rim(thread,x,y,r*.335,9,11,46);
    const stone=surface('Glass',glass);
    stone.row(18,5,(u,v)=>{
      const a=tau*u,rad=r*.31*v;
      return point(x+rad*cos(a),y+rad*sin(a),11+(1-v*v)*16,.48+.5*(1-v*v)+.28*v*cos(a+2)+.13*cos(6*a));
    });
    cap.add(stone.mesh());
  }
  for(const path of [
    [232,720,272,473,159,300,12],[424,714,564,552,840,537,18],
    [277,593,283,398,385,301,8],[418,481,529,368,608,283,10],
    [464,459,538,354,653,361,7],[350,425,287,328,252,298,7],
    [510,630,590,535,649,460,8],[259,494,270,316,115,329,10],
    [481,455,450,339,444,260,9],[475,467,534,511,629,424,11]
  ])leaf(...path);
  for(let i=0;i<6;i++){
    leaf(247,663-i*40,218,505-i*42,62+i*25,538-i*42,14);
    leaf(379,704+i*11,656-i*31,612+i*14,769-i*50,750+i*19,16);
    leaf(429,669+i*11,625,502+i*20,912-i*83,480+i*54,15);
    leaf(457,440,439+i*23,338+i*19,361+i*53,312+15*i,10);
  }
  for(let i=0;i<4;i++){
    leaf(284,655,288-i*36,462-i*12,478,438,17,4);
    leaf(398,709,471+i*53,543,474,442,17,4);
  }
  for(let i=-4;i<=4;i++){
    const s=Math.sqrt(1-(i/4.6)**2);
    leaf(408+19*i+46*s,560+8*i-100*s,404+19*i,560+8*i,408+19*i-46*s,560+8*i+100*s,13,5);
    leaf(406+9*i-92*s,563-22*i-34*s,402+9*i,567-22*i,406+9*i+92*s,563-22*i+34*s,5,12);
  }
  const small=[[440,849,66],[617,793,64],[795,663,64],[875,554,64],[910,438,65],[917,315,61],
    [846,216,63],[775,146,61],[679,91,56],[575,95,62],[451,102,65],[329,128,58],
    [233,225,62],[155,327,60],[112,425,57],[110,599,44],[145,747,52],
    [691,793,34],[535,864,31],[169,670,24],[847,706,42],[920,565,27],[875,641,31],[734,760,27],[301,392,23],[360,391,23],[515,170,27],[763,255,30],[695,494,22],[641,508,19]];
  small.forEach(([x,y,r],i)=>flower(x,y,r,r>46?8:6,i*1.3));
  flower(377,250,110,15,.4,'#b67a24');
  flower(615,220,108,15,.15,'#252342');
  flower(753,380,113,15,.2,'#aba6a0');
  flower(305,756,149,21,.1,'#928575');
  cap.add(thread.mesh());
  const spots=[[390,92],[509,66],[580,178],[286,154],[284,311],[181,266],[107,262],[104,367],[203,308],
    [244,490],[138,664],[281,649],[201,695],[162,764],[478,895],[594,882],[704,747],[800,740],[844,636],
    [946,520],[956,378],[994,415],[891,363],[875,165],[751,202],[771,296],[490,287],[527,326],
    [426,371],[500,243],[646,454],[655,534],[733,497],[733,644],[724,818],[607,704],[675,833]];
  if(p.sequins>0){
    spots.forEach(([x,y],i)=>{if((i*37)%100<p.sequins)rim(spangles,x,y,7,6,3,12)});
    cap.add(spangles.mesh());
  }
}

export function buildPovoynik(color=capDefaults.velvet,input={}){
  const p={...capDefaults,...input};
  const cap=new T.Group();
  cap.name='Povoynik';
  cap.position.set(0,2.30,.012);
  cap.rotation.x=-p.tilt*PI/180;
  cap.scale.y=1+.48*(p.rise/7-1);
  const base=surface('Velvet',color);
  base.row(100,20,(u,v)=>{
    const a=tau*u;
    return [.286*v*sin(a),dome(v),.31*v*cos(a),.78+.13*cos(a*2)*v+.12*sin(7*a)*v*v+.07*sin(101*u+45*v)];
  });
  base.row(128,36,(u,v)=>{
    const a=tau*u,back=Math.max(0,-cos(a))**6;
    const pleat=sin(v*PI*7+cos(a*5)*.7)*back;
    const r=.286+(.027+.009*pleat)*sin(PI*v)**.45+.01*v;
    return [r*sin(a),.313-.193*v,1.084*r*cos(a),.8+.2*pleat+.12*cos(3*a)-.14*v];
  });
  cap.add(base.mesh());
  const trim=surface('Braid',p.braid);
  trim.row(140,14,(u,v)=>{
    const a=4.92*(u-.5),r=.302+.026*sin(PI*(.24+.76*v))**.52;
    return [r*sin(a),.268-.151*v,r*1.084*cos(a),.76+.16*cos(2*a)+.06*cos(PI*v*9)+.035*cos(128*PI*u+PI*v)];
  });
  cap.add(trim.mesh());
  embroider(cap,p);
  const add=(name,g)=>{
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color:p.ribbon,side:T.DoubleSide}));
    m.name=name;cap.add(m);return m;
  };
  for(const sign of [-1,1]){
    const tie=new T.CatmullRomCurve3([[.003,.18,-.361],[.024,.121,-.362],[.047,.064,-.37],[.048,-.038,-.359]].map(([x,y,z])=>new T.Vector3(sign*x,y,z)));
    const g=new T.PlaneGeometry(.033,1,6,18),pos=g.attributes.position;
    for(let i=0;i<pos.count;i++){
      const q=tie.getPoint(.5-pos.getY(i)),dx=pos.getX(i);
      pos.setXYZ(i,q.x+dx,.18+(q.y-.18)*p.tie/12,q.z+dx*dx*5);
    }
    g.computeVertexNormals();add('Ribbon',g);
  }
  add('Knot',new T.SphereGeometry(.026,20,12)).position.set(0,.18,-.356);
  return bonnetMotion(cap,p);
}
