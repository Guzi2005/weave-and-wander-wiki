import {CatmullRomCurve3,Vector3} from '../../vendor/three/build/three.module.js';

// Dressed study, not a scan. E. Bolor figs 14–22 give the crown, two
// tiers of four and paired feet. Hidden turns are reconstructed.
export function sampin(s){
  const d=s.diameter,pi=Math.PI;
  const width=1+(s.ear-22)*.007;
  // Three half turns in latitude on each side, opposing arms joined at the crown.
  function lay(){
    const arm=[],r=1.1*width;
    for(let i=0;i<=60;i++){
      const t=i*pi/20,latitude=1.01*Math.cos(t);
      const a=t*.75-pi/4-.27,R=r-.56*Math.sin(2*t);
      arm.push(new Vector3(Math.cos(a)*R*Math.cos(latitude),R*Math.sin(latitude),Math.sin(a)*R*Math.cos(latitude)));
    }
    return arm;
  }
  const arm=lay();
  const tail=3.5;
  arm.push(new Vector3(.56,-2,0),new Vector3(.53,-tail,0));
  const pts=arm.slice().reverse().map(p=>new Vector3(-p.x,p.y,-p.z));
  pts.push(new Vector3(0,1.45,0),...arm);
  const curve=new CatmullRomCurve3(pts.map(p=>p.multiplyScalar(d)));
  return curve.getSpacedPoints(2*Math.round(curve.getLength()/(1.2*d)));
}
