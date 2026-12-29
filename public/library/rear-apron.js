import * as T from '../vendor/three/build/three.module.js';

export const rearPresets={
  'rear-apron-blue':{title:'竹叶暗纹蓝地屁股帘',image:'blue',length:.30,width:.27,band:.069,color:'#10468d',top:'#c4d4c9',fabric:'cotton',
    source:'用户提供的「古时风物」图版 4。原图未列尺寸、年代和产地。',
    note:'按图中实物的比例估算，浅色宽裙头约占全长四分之一，两侧接浅绿色细带。蓝地上可见同色枝叶暗纹。模型以 30 厘米作试穿长度，纹样依照片拟绘。'},
  'rear-apron-anhui':{title:'安徽水绿地婴儿屁股帘',image:'anhui',length:.30,width:.275,band:.021,color:'#69bdb4',top:'#ead8c7',fabric:'silk',
    source:'安徽，婴儿使用。收集者为小红书号 1835876151。照片、尺寸和收集信息由用户提供。',
    note:'原尺寸 30 cm × 27.5 cm。按含裙头的总长和最大展开宽度建模，另计系带。窄裙头下接水绿色裙身，裙身上部可见一道圆底长缝线和几处横向折痕。光泽按照片模拟，纤维成分未核实。'}
};
const {sin,cos,exp,abs}=Math,soft=T.MathUtils.smoothstep;
function pattern(blue){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');
  c.fillStyle='white';c.fillRect(0,0,1024,1024);
  c.strokeStyle='#24274210';c.lineWidth=1;
  for(let i=0;i<1024;i+=3){c.beginPath();c.moveTo(i,0);c.lineTo(i,1024);c.moveTo(0,i);c.lineTo(1024,i);c.stroke()}
  if(blue){
    c.fillStyle=c.strokeStyle='#47648c27';
    for(let row=0;row<4;row++)for(let col=0;col<5;col++){
      c.save();c.translate(col*254-90* (row%2),row*288+180);c.rotate(.48*sin(row*7+col*11));
      c.lineWidth=3;c.beginPath();c.moveTo(-73,78);c.quadraticCurveTo(5,-13,76,-94);c.stroke();
      for(let k=0;k<5;k++){
        c.save();c.translate(k*27-47,51-k*31);c.rotate(k%2?.33:-1.38);
        for(let j=0;j<3;j++){
          c.rotate(.52);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(29,-31,82,-24);c.quadraticCurveTo(25,-15,0,0);c.fill();
        }
        c.restore();
      }
      c.restore();
    }
  }
  c.strokeStyle=blue?'#39364a65':'#684d4099';c.lineWidth=2;c.setLineDash([8,4]);
  c.strokeRect(11,9,1002,1004);
  if(!blue){
    c.beginPath();c.moveTo(440,0);c.bezierCurveTo(494,145,325,346,469,352);
    c.bezierCurveTo(624,357,505,177,569,0);c.stroke();
    c.beginPath();c.moveTo(0,519);c.lineTo(1024,525);c.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

// Both back panels share the front apron support sampler, reflected in Z.
export function rearApron(root,opt,form,support,waist){
  const ref=rearPresets[opt.apronStyle],blue=ref.image==='blue',scale=(form?.H??2.4)/.86;
  const length=ref.length*scale*opt.apronLength,width=ref.width*scale*opt.apronWidth;
  const band=ref.band*scale*opt.apronLength;
  const rowAt=y=>form?.profile[T.MathUtils.clamp(Math.round(y/form.H*100),0,100)];
  const waistRow=rowAt(waist),rx=(waistRow?.rx??.23)+.005*scale,rz=(waistRow?.rz??.17)+.005*scale;
  const half=Math.min(1.64,width*(blue?.51:.405)/rx);
  root.name=opt.apronStyle;
  let swing=0;
  const panels=[];
  function panel(name,w,h,color,point,map=null){
    const g=new T.PlaneGeometry(1,1,w,h);
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,map,
      roughness:map&&opt.apronFabric==='silk'?.34:.88}));
    m.name='RearApron'+name;m.frustumCulled=false;root.add(m);
    panels.push(()=>{
      const p=g.attributes.position;
      for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)p.setXYZ(j*(w+1)+i,...point(i/w,j/h));
      p.needsUpdate=true;g.computeVertexNormals();g.boundingSphere=null;g.boundingBox=null;
    });
  }
  function around(a,y,offset=0){
    if(opt.flat)return [a/half*width*(blue?.51:.405),y,-offset];
    const row=rowAt(y),x=(Math.max(rx,row?.rx||0)+offset)*sin(a);
    const z=(row?.z??0)-(Math.max(rz,row?.rz||0)+offset)*cos(a);
    return [x,y,cos(a)>0?Math.min(z,-support.front(x,y)-.004*scale):z];
  }
  panel('Waist',64,12,ref.top,(u,v)=>around((u*2-1)*half,waist+band*(.48-v),.002*scale));
  const edge=(u,v)=>{
    const t=u*2-1,release=soft(v,0,.27),spread=soft(v,0,.86);
    const y=waist-.5*band-(length-band)*v+(blue?.009:.004)*scale*v**4*(t*t+.1*sin(17*t));
    const a=t*half*(blue?.92:.85),start=around(a,y),row=rowAt(y);
    const x=opt.flat?width*t*.5*(blue?.943+.057*v:.68+.32*v):T.MathUtils.lerp(start[0],width*t*.5,spread)+swing*v*v*scale;
    const b=(row?.rz??.20)*Math.sqrt(Math.max(0,1-(x/(row?.rx??.30))**2))-(row?.z??0);
    const ripples=blue?.0023*cos(t*7+v):.004*sin(13*t+4*v+sin(11*v))+.0025*sin(28*v+9*t+sin(12*t-11*v))+.0018*sin(59*v-6*t+sin(12*t+18*v))+.0008*cos(24*t+sin(39*v)+6*sin(v*4));
    if(opt.flat)return [x,y,-release*ripples*scale];
    const depth=T.MathUtils.lerp(-start[2],rz+.029*scale+v*.024*scale,release)+release*ripples*scale;
    return [x,y,-Math.max(depth,b+.004*scale,support.front(x,y)+.005*scale)];
  };
  panel('Panel',80,98,opt.apronColor,edge,pattern(blue));
  for(const side of [-1,1]){
    const reach=(Math.PI-half+.08)/.79;
    panel('Tie'+(side<0?'L':'R'),64,3,blue?'#9fc1b0':ref.top,(u,v)=>{
      if(opt.flat){
        const start=width*(blue?.51:.405);
        const x=start+scale*(blue?.058*(1-exp(-12*u))+.008*sin(16*u)*u:.062*u);
        const dy=blue?.25*u*u:.011*sin(u*4+side*.5);
        return [side*(x+scale*(v-.5)*.008*u),waist+scale*((v-.5)*.009*(1-u*.93)-dy),-.003*scale*sin(15*u)];
      }
      const end=soft(u,.77,1),a=side*(half+Math.min(.79,u)*reach);
      const [x,y,z]=around(a,waist+scale*((v-.5)*(blue?.009:.004)+.003*sin(u*10)-end*(blue?.083:.029)),(.001+.005*soft(u,0,.12))*scale);
      return [x+end*.022*scale*side,y,z+end*scale*(.017+.004*sin(34*u))];
    });
  }
  function refresh(){support.scan();for(const update of panels)update()}
  function reset(){swing=0;refresh()}
  let dirty=false;
  Object.assign(root.userData,{bindCloth(){},stiffness(){},reset,wake(){dirty=true},
    support(parts,space){support.set(parts,space);reset()},
    advance(dt,turn=0,restart=false){
      if(restart){reset();return true}
      if(!dirty&&abs(turn)<1e-6&&abs(swing)<1e-5)return false;
      swing=T.MathUtils.clamp(swing*exp(-7*dt)+turn*.05,-.018,.018);
      dirty=false;refresh();return true;
    }});
  reset();return root;
}
