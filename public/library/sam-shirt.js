// A plain try-on underlayer. No shirt is identified by ŠAM E–O 23/1-5.
// Use the same rings for the exported garment and each articulated form.
const {sin,cos,PI,max,min}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const ramp=t=>{t=max(0,min(t,1));return t*t*(3-2*t);};
function section(rows,t){
  let i=1;
  while(i<rows.length-1&&t>rows[i][0])i++;
  const a=rows[i-1],b=rows[i];
  return a.slice(1).map((x,k)=>mix(x,b[k+1],(t-a[0])/(b[0]-a[0])));
}
const block={W:.93,S:1.337,H:1.62,elbow:{x:.26,y:1.055,z:.022},wrist:{x:.308,y:.806,z:.069}};
export function samShirt(form=block){
  const {W,S,H,doll,shape,elbow,wrist}=form;
  const k=doll?1.58:H/1.62;
  const width=doll?1.19:shape?shape.S/.19:.97;
  const depth=doll?1.28:shape?shape.dims.bust/82:1;
  const z0=shape?.kind==='child'?.032:shape?.057:0;
  const pieces=[];
  function panel(name,build){
    const position=[],indices=[],color=[];
    function grid(n,m,sample,flip=false){
      const start=position.length/3;
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const [x,y,z,shade=1]=sample(i/n,j/m);
        position.push(x,y,z);color.push(.86*shade,.83*shade,.76*shade);
        if(i===n||j===m)continue;
        const a=start+j*(n+1)+i,b=a+n+1;
        indices.push(...(flip?[a,b,a+1,b,b+1,a+1]:[a,a+1,b,b,a+1,b+1]));
      }
    }
    build(grid);
    pieces.push({name,position,indices,color});
  }
  // Raised back neck, dropped front and a narrow self-fabric binding.
  const profile=[[0,.114,.082],[.26,.124,.092],[.58,.166,.131],[.76,.178,.113],[.91,.183,.089],[1,.182,.060]];
  function bodice(a,t){
    const [rx,rz]=section(profile,t),side=sin(a);
    const shoulder=S-k*(.052+(doll?.039:-.014)*side**2);
    const y=mix(W-.023*k,shoulder,t);
    const fold=.0022*k*(cos(13*a+1.3*t)+.51*sin(25*a))*sin(PI*t);
    const chest=cos(a),ease=ramp((t-.70)/.3);
    const lift=doll?.052:shape?.013:.009;
    const dz=(rz*depth+fold+lift*ease*max(0,chest)**2)*chest;
    return [(rx*width+fold)*side,y,dz*(1-.89*ease*side**2)+z0*(1-.8*t)];
  }
  function yoke(a,t){
    const [x,y,z]=bodice(a,1);
    const front=max(0,cos(a)),r=doll?.116:shape?.063*k:.055*k;
    return [mix(x,r*sin(a),t),mix(y,S+k*(.007-.015*front**2),t)+.006*k*sin(PI*t),
      mix(z,r*.94*cos(a)+k*.006+z0*.2,t)];
  }
  panel('Shirt_Body',grid=>{
    grid(96,32,(u,t)=>bodice(2*PI*u,t));
    grid(96,14,(u,t)=>yoke(2*PI*u,t));
    grid(96,6,(u,v)=>{
      const a=2*PI*u,[x,y,z]=yoke(a,1);
      return [x*(1-.04*v),y+k*.014*v,z-.002*k*v*cos(a),.91+.07*sin(PI*v)];
    });
  });
  for(const side of [-1,1]){
    // Round sleeve head, gentle fullness at the elbow, fine gathers drawn
    // into a fitted wristband. The section plane tilts with the forearm.
    const x0=doll?.208:shape?shape.S*1.11:.185;
    const y0=S-(doll?.107:.078)*k;
    const cuffY=wrist.y+(doll?.051:.009*k);
    const cuffX=wrist.x-(doll?-.004:.003*k);
    const rz=shape?.armRadius??.046*k;
    const cap=doll?.099:rz*1.32,band=doll?.087:.037*k;
    const blend=(a,b,c,t)=>{
      const u=2*t;
      const turn=u<.8?0:u>1.2?u-1:(u-.8)**2/.8;
      return a+(b-a)*u+(a-2*b+c)*turn;
    };
    const radii=[[0,cap],[.25,cap*1.01],[.52,.065*k],[.74,.069*k],
      [.843,.066*k],[.88,.057*k],[.91,band*.93],[1,band*.93]];
    function sleeve(a,t){
      const x=blend(x0,elbow.x-(doll?.017:0),cuffX,t),y=blend(y0,elbow.y,cuffY,t);
      const z=blend(z0*.3,elbow.z,wrist.z,t);
      const [r]=section(radii,t);
      const wave=.62*sin(13*a+2*t+side)+.29*cos(21*a-3*t)+.18*sin(7*a+7*t);
      const full=.047+.058*ramp((t-.5)/.35);
      const radius=r*(1+wave*full*(1-ramp((t-.86)/.05)));
      const dx=radius*sin(a);
      return [side*(x+dx),y+dx*(.30-.08*t-(doll?.7*(1-ramp(t/.39)):0)),z+radius*cos(a),1+.042*wave];
    }
    // Keep the gathered sleeve crown inside the vest's armscye.
    function head([x,y,z,c]){
      const inner=ramp((x0+.011*k-Math.abs(x))/(.05*k));
      const top=ramp((y-y0+.055*k)/(.082*k));
      return [x,y,z*(1-(doll?.14:.75)*inner*top),c];
    }
    panel('Shirt_Arm'+(side>0?'R':'L'),grid=>{
      grid(72,14,(u,v)=>{
        const a=2*PI*u,[x,y,z]=sleeve(a,0),f=cos(PI*v/2);
        return head([mix(x0*side,x,f),mix(y0,y,f)+.055*k*sin(PI*v/2),mix(z0*.3,z,f),1]);
      },side<0);
      grid(72,56,(u,t)=>head(sleeve(2*PI*u,t)),side>0);
      grid(72,12,(u,v)=>{
        const a=2*PI*u,t=.903+.10*v;
        const [x,y,z]=sleeve(a,t);
        const ridge=1+.055*cos(PI*v*2)**8;
        return [x+side*band*.11*ridge*sin(a),y,z+band*.11*ridge*cos(a),.92+.065*sin(PI*v)];
      },side>0);
    });
  }
  return pieces;
}
