// Shape coordinates use a single web reference repeat. The output is normalized
// to the same -100..100 design square as the other workshop motifs.
export const patterns={
  asanoha:['1076','麻之叶',110,[['weight','骨架线宽',1,6,2],['blossom','填花半径',0,8,0]]],
  ichimatsu:['927','大小市松',128,[['checks','格内细分',0,10,5]]],
  sayagata:['1465','纱绫形',128,[['band','折带宽度',50,140,100],['arm','折臂伸出',0,2,1]]],
  seigaiha:['1401','青海波',71,[['bars','竖条密度',0,20,12],['arc','弧宽 × 10',10,60,35]]],
  shippo:['1095','七宝',128,[['ratioX','圆环横轴',68,130,100],['dot','中心半径',0,24,17]]],
  fundo:['1699','分铜繋',128,[['radius','转弧半径',44,70,54],['inset','内线间距',4,13,10]]]
};
export const byStudy=Object.fromEntries(Object.entries(patterns).map(([k,[i]])=>[i,k]));
export const parameters=k=>Object.hasOwn(patterns,k)?patterns[k][3]:[];
export const warpFields=[['kasuri','絣边错位',0,24,0],['ribs','经线明暗',0,50,0],['ends','每幅经线',12,256,128]];
export function defaults(kind){return Object.fromEntries(parameters(kind).map(([k,,,,v])=>[k,v]))}
export function japaneseLayers(node){
  const {kind}=node,n={...defaults(kind),...node},h=patterns[kind][2];
  const list=[],pt=(x,y)=>[+(x*200/128-100).toFixed(4),+(y*200/h-100).toFixed(4)].join(' ');
  const poly=points=>'M'+points.map(([x,y])=>pt(x,y)).join('L')+'Z';
  function add(slot,path,clip){if(path)list.push({path,slot,...(clip?{clip}:{})})}
  function disk(x,y,r,rx=r){
    const a='A'+(rx*200/128)+' '+(r*200/h)+' 0 1 0 ';
    return 'M'+pt(x-rx,y)+a+pt(x+rx,y)+a+pt(x-rx,y)+'Z';
  }
  function rect(x,y,w,height){return poly([[x,y],[x+w,y],[x+w,y+height],[x,y+height]])}
  if(kind==='asanoha'){
    let sheet='',flowers='';
    function line(x,y,u,v){
      const r=n.weight/2/Math.hypot(u-x,v-y),dx=(v-y)*r,dy=(x-u)*r;
      sheet+=poly([[x+dx,y+dy],[u+dx,v+dy],[u-dx,v-dy],[x-dx,y-dy]]);
    }
    for(let j=0;j<=4;j++)for(let y=(j%2-2)*h/6;y<h+21;y+=h/3){
      const x=j*32;line(x,y,x,y+h/3);
      for(const sign of [-1,1]){
        const t=x+sign*32,m=x+sign*32/3,a=y+h/6;
        line(x,y,t,a);line(m,a,x,y);line(m,a,x,y+h/3);line(m,a,t,a);
      }
      if(n.blossom)for(let i=0;i<6;i++){
        const r=n.blossom;
        flowers+=disk(x+Math.cos(i*Math.PI/3)*r*.75,y+Math.sin(i*Math.PI/3)*r*.75,r*.38);
      }
    }
    add(1,sheet);add(2,flowers);
  }else if(kind==='ichimatsu'){
    for(const m of [0,64]){
      add(2,rect(m,m,64,64));
      const k=2*n.checks;let squares='';
      for(let i=0;i<k;i++)for(let j=0;j<k;j++)if((i+j)%2)squares+=rect(m+i*64/k,m+j*64/k,64/k,64/k);
      add(1,squares);
    }
  }else if(kind==='sayagata'){
    const r=n.band/200,project=(x,y)=>[(x-y)*6.4,(x+y)*3.2];
    let path='';
    function band(x,y,w,b){path+=poly([project(x,y),project(x+w,y),project(x+w,y+b),project(x,y+b)])}
    for(let j=-3;j<6;j++)for(let i=-3;i<5;i++){
      const x=i*10+j*5,y=j*5,[u,v]=project(x,y);
      if(u < -72||u>184||v < -60||v>148)continue;
      for(const d of [1.5,3.5])band(x+.5-r,y+d-r,6+2*r,2*r);
      band(x+8.5-r,y-1.5-r,2*r,6+2*r);
      for(const d of [1.5,5.5])for(const s of [1.5,3.5])band(x+d-r,y+s-r-(s<2?n.arm:0),2*r,2*r+n.arm);
    }
    add(1,path);
  }else if(kind==='seigaiha'){
    add(1,rect(0,0,128,h));let stripes='';
    if(n.bars)for(let j=-n.bars;j<=n.bars;j++)stripes+=rect(62+j*131.4/n.bars,0,3.6,71);
    add(0,stripes);
    for(const x of [0,128])for(let i=0;i<6;i++){
      const r=63-i*10.7;add(0,disk(x,63,r));add(i===0?2:i===5?3:1,disk(x,63,r-n.arc/10));
    }
    add(0,disk(64,98.5,63));add(4,disk(64,98.5,63-n.arc/10));add(0,disk(64,98.5,52.3));
    const inside=disk(64,98.5,52.3-n.arc/10);add(1,inside);add(0,stripes,inside);
  }else if(kind==='shippo'){
    const ratio=n.ratioX/100,oval=(x,y,r)=>disk(x,y,r,r*ratio);
    for(const [r,s] of [[79.4,1],[73.1,2]])add(s,oval(64,64,r));
    for(const [r,s] of [[66.8,3],[60.4,4]])for(const x of [0,128])for(const y of [0,128])add(s,oval(x,y,r),oval(64,64,r));
    if(n.dot){add(3,disk(64,64,n.dot));add(1,disk(64,64,n.dot*.62))}
  }else{
    // Two perpendicular families of alternating arcs. Each hourglass owns
    // its inset outline, while adjacent units share a centre line.
    const R=n.radius,T=Math.sqrt(R*R-1024);
    const wave=t=>{const d=Math.abs((t+128)%128-64)-32;
      return Math.sign(d)*(Math.sqrt(R*R-(32-Math.abs(d))**2)-T)};
    const strip=(turn,side,delta)=>{
      const pts=[];
      for(let i=0;i<=128;i+=2){
        const a=side<0?32:96,v=a+(turn?-side:side)*wave(i)+delta;
        pts.push(turn?[i+1.2,v+3.6]:[v+1.2,i+3.6]);
      }
      return pts;
    };
    for(let z=-1;z<=0;z++){
      for(const turn of [false,true]){
        const move=([x,y])=>turn?[x+128*z,y]:[x,y+128*z];
        const row=(a,b)=>poly([...a,...b.reverse()].map(move));
        const a=strip(turn,-1,0),b=strip(turn,1,0);
        list.push({slot:1,path:row(a,b),even:true});
      }
    }
    const [a,b,c,d]=list.splice(0);add(3,rect(0,0,128,128));list.push({slot:1,path:a.path+b.path+c.path+d.path,even:true});
    for(const turn of [false,true])for(const side of [-1,1])for(const z of [-1,0]){
      const tr=([x,y])=>turn?[x+128*z,y]:[x,y+128*z];
      add(0,poly([...strip(turn,side,-.95),...strip(turn,side,.95).reverse()].map(tr)));
    }
    // Follow each lobe from one corner to the next, clipping the inner
    // contour at the intersection with its perpendicular neighbour.
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const outline=d=>{
        const path=[],sign=(i+j)%2?1:-1;
        for(let k=0;k<4;k++){
          const s=sign*(k%2?-1:1),radius=R+s*d;
          const edge=(x,side)=>32+side*(T-Math.sqrt(Math.max(0,(R+side*d)**2-x*x)));
          let low=0,high=32;
          for(let step=0;step<14;step++){
            const x=(low+high)/2;
            if(x<edge(edge(x,s),-s))low=x;else high=x;
          }
          const end=(low+high)/2;
          for(let t=-16;t<=16;t++){
            const x=t*end/16,y=32+s*(T-Math.sqrt(Math.max(0,radius**2-x*x)));
            const [u,v]=[[x,-y],[y,x],[-x,y],[-y,-x]][k];
            path.push([i*64+1.2+u,j*64+3.6+v]);
          }
        }
        return poly(path);
      };
      list.push({slot:2,path:outline(n.inset-1.4)+outline(n.inset+1.4),even:true});
    }
  }
  return list;
}
