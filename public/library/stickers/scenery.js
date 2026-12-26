// Original cut-paper scenery. The same backdrop is used on stage and in photos.
// Its centre 760 x 940 is the coordinate space of the saved stickers.
import {stage} from './paint.js';

const palettes={
  japan:['#92bbc9','#f9ebea','#d09481','#b4b8c6','#70908e','#3a6260','#86aaad'],
  spain:['#7cb6c5','#ffe4b9','#e8ab6b','#ceaa82','#9d9c66','#426458','#61969c'],
  scotland:['#849cb7','#f8e3d4','#d39369','#aba6b6','#748b77','#435f5a','#728d99'],
  egypt:['#73b4bc','#ffefc8','#efb878','#a9c6bb','#5c9390','#427564','#6b9081'],
  china:['#a3c6c2','#f9ead4','#f3c5ac','#a1beba','#6a9993','#365f5b','#739e94'],
  india:['#cca1a9','#ffebcb','#efa873','#d0a899','#9c797b','#56576a','#839c9d'],
  italy:['#78b2c6','#fff2cf','#f6c183','#b1bca0','#779476','#3b6655','#5d9da6']
};
export const roomSrc='/library/stickers/sewing-room.webp';
export async function loadRoom(){
  const room=new Image();
  room.src=roomSrc;
  try{await room.decode();return room}catch{return null}
}
export function backdrop(canvas,id,background='travel',room){
  canvas.width=1600;canvas.height=940;
  const c=canvas.getContext('2d');
  if(background==='room'&&room){
    c.drawImage(room,0,0,1600,940);
    return;
  }
  if(background==='paper'){
    c.fillStyle='#faf9f2';
    c.fillRect(0,0,1600,940);
    return;
  }
  const [sky,light,sand,far,near,leaf,water]=palettes[id];
  let seed=13;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const path=(d,fill,stroke,w=1)=>{
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
  };
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const oval=(x,y,w,h,color,angle=0)=>{
    c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fillStyle=color;c.fill();
  };
  const gradient=(y,h,...stops)=>{
    const g=c.createLinearGradient(0,y,0,y+h);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
  };
  const at=(x,y,scale,draw)=>{
    c.save();c.translate(x,y);c.scale(scale,Math.abs(scale));draw();c.restore();
  };
  const cloud=()=>path('M0 0 Q40 -18 72 -13 Q96 -60 136 -44 Q173 -115 225 -49 Q273 -60 294 -24 Q355 -20 380 0Z','#fff9e78c');
  const sail=()=>{
    path('M-85 0 Q-10 16 92 -5 L61 17 H-61Z','#724c43');
    rect(3,-131,4,139,'#81563c');
    path('M0 -127 Q-16 -64 -71 -13 L-2 -8Z M12 -99 Q25 -44 68 -14 L12 -6Z','#fff7dc','#ab865b',2);
    path('M8 -134 L43 -126 L8 -118Z','#b64b37');
    oval(0,24,90,3,'#fff3cfad');
  };
  const palm=()=>{
    path('M0 0 Q-14 -180 30 -352 L42 -352 Q11 -182 32 0Z','#77573f');
    for(let i=0;i<9;i++){
      c.save();c.translate(36,-346);c.rotate(-.7+i*.57);
      path('M0 0 Q62 -73 158 6 Q104 -17 75 -10 L90 -19 L60 -9 L65 -22 L47 -9 L47 -17 Q26 -4 0 0Z',i%2?leaf:near);
      c.restore();
    }
  };
  const cypress=()=>{
    rect(-5,-83,10,86,'#73533f');
    path('M0 -250 C-18 -216 -63 -37 -3 -39 C55 -40 19 -201 0 -250Z',leaf);
    path('M0 -238 Q-11 -190 -14 -71 Q-45 -99 0 -238Z',near);
  };
  const blossom=()=>{
    path('M-20 0 Q65 45 140 132 L290 206 L409 198 L300 217 L365 271 L277 217 L130 147 Q85 83 -20 51Z M150 148 L174 66 L185 25 L182 87 L166 152Z M290 207 L326 141 L303 207Z','#695148');
    for(const [x,y] of [[62,88],[145,136],[181,61],[242,185],[319,163],[347,244],[394,201],[102,97]]){
      for(let i=0;i<6;i++){
        const a=x+rand()*58-29,b=y+rand()*56-28;
        for(let j=0;j<5;j++)oval(a+10*Math.cos(j*1.26),b+10*Math.sin(j*1.26),9,9,i%2?'#d97d70':'#fff2df');
        oval(a,b,5,5,'#e9ad55');
      }
    }
  };
  c.lineJoin='round';c.lineCap='round';
  rect(0,0,1600,680,gradient(0,520,sky,light));
  oval(1140,229,99,99,'#fff4d482');oval(1140,229,83,83,'#fff4d8');
  at(120,197,.86,cloud);at(925,302,1.08,cloud);at(510,295,.46,cloud);at(1500,102,-.7,cloud);
  for(let i=0;i<4;i++)at(415+55*i,205-i*30+rand()*60,1-rand()*.6,()=>path('M-28 -10 Q-8 -13 0 3 Q3 -10 22 -16',null,'#4e6963',4));
  path('M0 312 Q212 372 350 440 Q482 367 672 473 Q902 512 1140 393 Q1366 287 1600 356 V657 H0Z',far);
  path('M0 450 Q116 381 337 472 Q570 420 712 554 Q846 479 1024 508 Q1318 337 1600 425 V645 H0Z',near);
  if(id==='egypt'){
    for(const [x,y,s] of [[1220,545,.65],[1080,560,1.05],[410,555,.95]])at(x,y,s,()=>{
      path('M-212 0 L0 -240 L238 0Z','#eab76b','#ba844e',2);
      path('M0 -240 L78 0 H238Z','#be8151');
      path('M-50 -184 L0 -240 L19 -184Z','#ffe0a0');
      for(let j=1;j<10;j++)rect(-j*17,-215+22*j,j*22,2,'#9f744933');
    });
    path('M0 473 Q270 560 441 521 Q833 588 1022 528 Q1241 481 1600 546 V643 H0Z',sand);
  }else if(id==='japan'){
    path('M0 490 Q305 359 442 204 L507 207 Q655 365 1004 489Z','#777e9b');
    path('M442 204 L507 207 Q554 262 629 303 L560 282 L576 314 L521 276 L494 332 L476 270 L403 344 L428 291 L318 326Z','#fff9f3');
    path('M0 450 Q193 358 360 465 Q575 411 833 508 Q1210 360 1600 442 V578 H0Z',near);
  }else if(id==='china'){
    for(const [x,y,s] of [[180,550,1.26],[319,540,1],[441,538,.73],[1310,543,.89],[1500,560,1.42]])at(x,y,s,()=>{
      path('M-151 0 Q-86 -66 -80 -188 Q-55 -315 -21 -271 Q3 -364 38 -291 Q76 -272 73 -139 Q103 -66 135 0Z',gradient(-289,296,near,light));
      path('M-74 -187 Q-56 -298 -22 -268 Q-40 -257 -74 -187Z M19 -309 Q61 -305 61 -166Z','#fff5d972');
    });
    path('M0 526 Q180 398 405 523 Q741 557 834 546 Q1171 450 1600 485 L1600 619 H0Z',near);
  }else if(id==='india'){
    for(const [x,y,s] of [[310,580,.76],[1080,562,1],[1270,573,.72],[1366,575,.91]])at(x,y,s,()=>{
      rect(-100,-124,200,141,'#f2c191');
      for(let i=-2;i<=2;i++)at(i*40,0,.8,()=>path('M-15 0 V-76 Q-15 -98 0 -109 Q15 -98 15 -76 V0Z','#a06861'));
      path('M-76 -135 C-111 -193 -17 -213 0 -257 C17 -213 111 -193 76 -135Z','#fae1b6');
      path('M0 -257 C19 -212 111 -193 76 -135 H32 Q70 -192 0 -257Z','#d59475');
      rect(-106,-137,212,15,'#a66355');rect(-3,-279,6,27,'#916859');oval(0,-281,6,6,'#f4cd7c');
    });
  }else if(id==='scotland'){
    path('M0 452L296 290L388 355L483 300L627 400L811 310L1296 532H0Z','#7b8096');
    path('M0 489Q312 344 628 479Q843 576 1170 441Q1350 376 1600 479V576H0Z',near);
    at(1195,487,1,()=>{
      rect(-173,-76,331,130,'#a78775');
      for(const [x,y] of [[-131,-120],[-39,-208],[24,-154],[117,-108]]){
        rect(x-33,y,66,42-y,'#d1ac87');
        path('M'+(x-44)+' '+y+'l44 -81 44 81Z','#4a5562');
        for(let j=y+19;j<-9;j+=42)rect(x-6,j,12,24,'#54454c');
      }
    });
    path('M0 510Q440 435 764 548Q1250 405 1600 485V585H0Z',leaf);
  }else if(id==='spain'){
    for(const [x,y,s] of [[350,492,1.14],[1220,470,.92]])at(x,y,s,()=>{
      rect(-130,-119,260,161,'#c97651');
      for(let i=-6;i<=6;i++)rect(i*20-6,-130,13,14,'#c97651');
      for(const x of [-106,106]){
        rect(x-29,-196,58,212,'#ebae70');
        for(let i=-1;i<=1;i++)rect(x+i*20-8,-210,15,19,'#ebae70');
        for(const dx of [-14,4])rect(x+dx,-172,10,23,'#925740');
      }
      path('M-34 30V-36Q-34 -62 0 -74Q34 -62 34 -36V30Z','#854535');
    });
    for(let i=0;i<32;i++)at(97+i*47,462+rand()*69,.65+rand()*.62,()=>{
      rect(-38,-24,76,85,'#fff2d4');
      path('M-46 -24L-26 -43H26L46 -24Z','#ad493a');
      for(const x of [-22,10])rect(x,-7,12,19,leaf);
    });
    path('M0 492 Q271 465 616 550 Q1124 449 1600 503V609H0Z',near);
  }else{
    for(let i=0;i<19;i++)at(920+i*38,440+rand()*111,.72+rand()*.65,()=>{
      rect(-36,-62,72,79,rand()>.5?'#ffe1a2':'#f2b886');
      path('M-47 -62 L0 -96 L48 -62Z','#ae5b42');
      for(const x of [-22,8])rect(x,-41,13,20,leaf);
    });
    path('M0 496 Q275 390 507 539 Q988 516 1180 533 Q1400 481 1600 500 V634 H0Z',near);
  }
  rect(0,561,1600,198,gradient(561,165,water,far));
  for(let i=0;i<136;i++)rect(rand()*1600,566+rand()*145,10+rand()*95,1+rand()*3,'#fff6da63');
  at(1146,629,.74,sail);at(415,593,.43,sail);
  if(id==='china'){at(132,39,1,blossom);at(1535,-14,-1.15,blossom)}
  if(id==='japan'){at(108,16,.83,blossom);at(1534,-46,-1.38,blossom)}
  if(id==='spain'){at(222,626,1.13,cypress);at(1271,597,.85,cypress);at(1358,610,1.32,cypress)}
  if(id==='egypt'){at(258,721,1.34,palm);at(1430,751,-1.14,palm)}
  if(id==='italy'){at(275,695,1.65,cypress);at(351,675,1.12,cypress);at(1322,730,1.38,cypress)}
  if(id==='india'){at(310,705,1.01,palm);at(1450,723,-.88,palm)}
  const flowers=id==='scotland'?['#ab7caa','#dbabd3']:['#e59868','#f5d087'];
  for(const x of [0,1600])at(x,0,x?-1:1,()=>{
    for(let i=0;i<24;i++){
      const xx=rand()*498;
      oval(xx,633+xx*.22+rand()*45,89,63,i%2?leaf:near);
    }
    for(let i=0;i<48;i++){
      const xx=rand()*482;
      oval(xx,617+xx*.24+rand()*75,6+rand()*7,7,rand()>.4?flowers[0]:flowers[1]);
    }
  });
  // Painted floorboards and a woven oval mat anchor the feet.
  rect(0,733,1600,207,gradient(733,207,'#bd8966','#f1cfa0','#d1a174'));
  for(let i=0;i<22;i++)path('M'+(i*80)+' 733 l'+((i-10)*53)+' 210',null,'#9e633f55',3);
  for(const y of [740,775,829,903])rect(0,y,1600,3,'#80543c61');
  for(let i=0;i<270;i++)rect(rand()*1600,740+rand()*200,rand()*110,2,'#ffe6b92e');
  for(const [size,color] of [[1,'#8a4537'],[.98,'#e1aa63'],[.955,'#984838'],[.9,'#f2cc90'],[.875,'#ae6047'],[.82,'#e7b777'],[.804,'#be7254']])oval(800,850,480*size,82*size,color);
  oval(800,867,191,17,'#582d292e');
  // Pleated velvet wings with gold trim.
  for(const x of [0,1600])at(x,0,x?-1:1,()=>{
    for(let i=0;i<5;i++)at(-170+i*45,0,1,()=>{
      path('M-35 -5 H234 Q178 233 60 523 Q119 665 151 912 Q81 937 -8 915Z',
        ['#462f35','#853e40','#b34e45','#733236','#a74942'][4-i],'#662d32',3);
      path('M218 0 Q160 239 48 522 Q92 647 137 918',null,i===4?'#eac178':'#d9694b',6);
    });
    path('M0 494 L89 509 L81 541 L0 534Z','#e4ad57','#905328',4);
    rect(79,537,8,79,'#ae642d');oval(83,609,13,13,'#f6cb76');
    path('M76 621 L59 686 Q87 696 104 684 L91 621Z','#edb55e','#945827',2);
  });
  // Fixed paper grain keeps the print still while the player moves a sticker.
  const pixels=c.getImageData(0,0,1600,940);
  for(let i=0;i<pixels.data.length;i+=4){
    const n=rand()*13-6;
    for(let k=0;k<3;k++)pixels.data[i+k]+=n;
  }
  c.putImageData(pixels,0,0);
}

export function photograph(canvas,background,img,page,state,view){
  const doll=document.createElement('canvas');
  // Earlier album entries use a fixed panorama. New ones keep the exact window,
  // including the space on either side of the original portrait area.
  if(!view||![view.width,view.height,view.x,view.y,view.landWidth,view.landLeft].every(Number.isFinite)||
     view.width<760||view.height<940||view.width>4096||view.height>4096)view=null;
  const w=canvas.width=view?.width||1600,h=canvas.height=view?.height||940;
  stage(doll,img,page,state,{view:view||{width:w,height:h,x:420,y:0}});
  const ctx=canvas.getContext('2d');
  if(view&&state.background==='room'){
    const scale=Math.max(w/background.width,h/background.height);
    const bw=background.width*scale,bh=background.height*scale;
    ctx.drawImage(background,(w-bw)*.5,(h-bh)*.87,bw,bh);
  }else ctx.drawImage(background,(view?.landLeft||0)*w,0,(view?.landWidth||1)*w,h);
  ctx.shadowColor='#46281752';ctx.shadowBlur=8;ctx.shadowOffsetY=5;
  ctx.drawImage(doll,0,0);
}
