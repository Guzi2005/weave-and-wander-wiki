import * as T from '../vendor/three/build/three.module.js';

export const simunaLook={
 top:'estonian',bottom:'estonian',shoes:'pastlad',sockLength:'knee',sockColor:'#faf9f5',
 waistKnot:'off',legWarmers:'none',estonianFabric:'simuna',estonianBelt:'kirivoo',
 estonianSleeve:'gathered',simunaShirt:'on',simunaApron:'on',simunaHat:'on',
 simunaBraid:'on',simunaRed:'on',simunaMulti:'on',hat:'none',headband:'none',
 jewelry:'none',braidStyle:'default',pendant:'none',estonianFlower:'#d21c43',
 estonianThread:'#f6dfbb',shoesColor:'#201f21'
};
export const simunaFabric={
 id:'simuna',label:'Simuna · 茜红橙条',repeat:14,grid:0,border:[],bands:[],
 stripes:[['#ac1e24',8],['#f69038',3],['#fae6ac',1],['#253653',3],['#972227',4],
 ['#e84624',8],['#552336',3],['#e4ad50',1],['#253d42',4],['#eecd9d',1],['#e95729',5]]
};
export const apronDefaults={apronColor:'#548cb8',apronWidth:1,apronLength:1,folds:6,tapeWidth:1};
export function buildSimunaApron(options={}){
 const {apronColor,apronWidth,apronLength,folds,tapeWidth}= {...apronDefaults,...options};
 const group=new T.Group();
 const w=112,h=44,positions=[],uv=[],indices=[];
 // The middle sector of the tape's lower selvedge is also the apron top.
 const band=(a,t)=>[(.252+.002*t)*Math.sin(a),1.53-.027*tapeWidth*t,(.203+.002*t)*Math.cos(a)];
 const stitch=(a,b,c,d)=>indices.push(a,c,b,b,c,d);
 const add=(q,u,v)=>{positions.push(...q);uv.push(u,v);return positions.length/3-1};
 const span=1.11*apronWidth;
 const n=w+96;
 for(let j=0;j<=1;j++)for(let i=0;i<n;i++){
   const angle=i<=w?span*(2*i/w-1):span+(2*Math.PI-2*span)*(i-w)/96;
   add(band(angle,j),i/n,1-j*.02);
   if(!j)stitch(i,(i+1)%n,i+n,(i+1)%n+n);
 }
 const mesh=new T.BufferGeometry();
 mesh.addGroup(0,indices.length,0);
 for(let j=1;j<=h;j++)for(let i=0;i<=w;i++){
   const u=i/w,v=j/h,t=2*u-1;
   const a=t*span*(1-.35*v**.65);
   const y=1.53-.027*tapeWidth-1.066*v*apronLength;
   const f=(1.521-y)/1.221;
   const spread=.077*(1-Math.exp(-7*f))+.199*f;
   const phase=2*Math.PI*(folds*u+.10*Math.sin(t*4+v)+.12*v);
   const depth=(.022-.008*v)*(Math.cos(phase)+.38*Math.sin(2*phase));
   const start=band(span*t,1),release=Math.min(1,v*18);
   const coord=[(.272+spread+depth)*Math.sin(a),y+.009*Math.sin(phase+.3)*v,
     (.24+.81*spread+depth)*Math.cos(a)+.018*v*t];
   const k=add(coord.map((val,l)=>l===1?val:T.MathUtils.lerp(start[l],val,release)),u,1-v);
   const above=j===1?n+i:k-w-1;
   if(i)stitch(above-1,above,k-1,k);
 }
 mesh.addGroup(n*6,indices.length-n*6,1);
 mesh.setIndex(indices);
 mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 mesh.computeVertexNormals();
 const linen=color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.96});
 const panel=new T.Mesh(mesh,[linen('#952736'),linen(apronColor)]);
 panel.name='SimunaApron';
 group.add(panel);
 return group;
}

export function brassClasp(scale=1){
 const button=new T.Group();
 button.name='SimunaClasp';
 const gold=new T.MeshStandardMaterial({color:'#d7a044',roughness:.39,metalness:.4});
 const dome=new T.Mesh(new T.SphereGeometry(.023,24,12),gold);
 dome.scale.z=.57;
 const rim=new T.Mesh(new T.TorusGeometry(.026,.003,8,32),gold);
 button.add(dome,rim);button.scale.setScalar(scale);
 return button;
}
