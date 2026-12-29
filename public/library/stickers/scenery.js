// Public-domain paper scenery. The same backdrop is used on stage and in photos.
// Its centre 760 x 940 is the coordinate space of the saved stickers.
import {stage} from './paint.js';
import {sets} from './backdrops.js';

const palettes={
  japan:['#92bbc9','#f9ebea','#d09481','#b4b8c6','#70908e','#3a6260','#86aaad'],
  spain:['#7cb6c5','#ffe4b9','#e8ab6b','#ceaa82','#9d9c66','#426458','#61969c'],
  scotland:['#849cb7','#f8e3d4','#d39369','#aba6b6','#748b77','#435f5a','#728d99'],
  egypt:['#73b4bc','#ffefc8','#efb878','#a9c6bb','#5c9390','#427564','#6b9081'],
  china:['#a3c6c2','#f9ead4','#f3c5ac','#a1beba','#6a9993','#365f5b','#739e94'],
  india:['#cca1a9','#ffebcb','#efa873','#d0a899','#9c797b','#56576a','#839c9d'],
  italy:['#78b2c6','#fff2cf','#f6c183','#b1bca0','#779476','#3b6655','#5d9da6'],
  tyrol:['#9fc1cf','#f7efe2','#d8c7ad','#a7b7c4','#6e8a76','#345b50','#78a4af'],
  france:['#9fc3cc','#f9edda','#e1c5a3','#a9b9bc','#84a18a','#496b59','#83aeb1'],
  holland:['#a8c7d0','#f9eed9','#d9c0a1','#a8b9ab','#7e9d7d','#476750','#7aa8ae'],
  ireland:['#9ebec7','#f3eee0','#c9bfa8','#9aafb1','#7f9d72','#3f6350','#7aa1a7'],
  christmas:['#8fa6bd','#e9dfd1','#e6e4e0','#99a8b9','#6e8378','#3a514b','#8aa7b2']
};
// Keep the travel renderer for older photographs.
const path=(set,preview=false)=>'/library/stickers/'+(preview?'previews/':'')+set.file+'.webp';
export const roomSrc=path(sets.find(s=>s.id==='room'));
// One cache per open book. Only the selected room blocks a page turn.
export function roomLibrary(){
  const images=new Map(),previews=new Map(),pending=new Map();
  function load(id,preview=false){
    const set=sets.find(s=>s.id===id);
    const cache=preview?previews:images;
    if(!set||cache.has(id))return Promise.resolve(cache.get(id));
    const src=path(set,preview);
    if(!pending.has(src)){
      const image=new Image();
      image.src=src;
      pending.set(src,image.decode().then(()=>{
        cache.set(id,image);
        return image;
      },()=>null).finally(()=>pending.delete(src)));
    }
    return pending.get(src);
  }
  return {images,previews,load};
}
export function backdrop(canvas,id,background='travel',room,thumbnail=false){
  canvas.width=1600;canvas.height=940;
  const c=canvas.getContext('2d');
  const print=room?.images.get(background)||(thumbnail&&room?.previews.get(background));
  if(print){
    canvas.width=thumbnail?320:print.naturalWidth;
    canvas.height=Math.round(canvas.width*print.naturalHeight/print.naturalWidth);
    c.drawImage(print,0,0,canvas.width,canvas.height);
    c.fillStyle='rgba(255,247,223,.36)';
    c.fillRect(0,0,canvas.width,canvas.height);
    return;
  }
  if(background!=='travel'||!palettes[id]){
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
  }else if(id==='tyrol'){
    path('M0 486 L88 344 L150 394 L228 258 L296 328 L378 176 L506 424 L588 540 H0Z',far);
    path('M378 176 L506 424 L444 410 L396 348 L380 280 L402 244 L350 252Z','#95a8b8');
    path('M228 258 L296 328 L270 400 L182 420 L150 394Z','#95a8b8');
    path('M378 176 L424 252 L400 238 L382 278 L358 234 L332 252Z','#faf7ef');
    path('M228 258 L270 318 L250 306 L236 334 L214 300 L194 314Z','#faf7ef');
    path('M88 344 L130 396 L112 386 L96 412 L76 382 L58 396Z','#faf7ef');
    path('M1004 540 L1090 400 L1150 446 L1218 226 L1298 322 L1354 270 L1470 444 L1600 412 V540Z',far);
    path('M1218 226 L1364 500 L1288 462 L1246 348 L1224 288 L1260 264 L1188 268Z','#95a8b8');
    path('M1354 270 L1470 444 L1414 428 L1378 350 L1364 306 L1386 284 L1332 296Z','#95a8b8');
    path('M1218 226 L1272 306 L1242 292 L1224 334 L1198 288 L1168 306Z','#faf7ef');
    path('M1354 270 L1396 334 L1372 320 L1356 352 L1334 314 L1312 332Z','#faf7ef');
    path('M1090 400 L1134 444 L1114 434 L1100 462 L1080 430 L1062 444Z','#faf7ef');
    path('M0 496 Q168 444 334 488 Q438 466 558 498 V542 H0Z',near);
    path('M1038 498 Q1180 458 1326 488 Q1460 450 1600 494 V542 H1038Z',near);
    const pine=(x,y,s)=>at(x,y,s,()=>{
      rect(-5,-32,10,36,'#6b5343');
      for(let j=0;j<4;j++){
        const yy=-30-j*37,w=50-j*9;
        path('M0 '+(yy-56)+' L'+w+' '+yy+' H'+(-w)+'Z',j%2?leaf:near);
        path('M0 '+(yy-56)+' L'+(w*.55)+' '+(yy-19)+' L'+(w*.2)+' '+(yy-28)+' L0 '+(yy-19)+' L'+(-w*.22)+' '+(yy-30)+' L'+(-w*.55)+' '+(yy-18)+'Z','#f4f1e8');
      }
    });
    const chalet=()=>{
      rect(-86,-94,172,94,'#eadcc3');
      rect(-86,-124,172,30,'#8b624b');
      for(const y of [-110,-92,-70,-40])rect(-86,y,172,6,'#76503c');
      for(const x of [-82,-38,4,46,72])rect(x,-124,5,94,'#76503c');
      rect(-16,-58,32,58,'#6b4a38');rect(-10,-50,20,18,'#d4a868');oval(2,-16,4,4,'#e9c887');
      for(const x of [-65,33]){
        rect(x,-86,32,32,'#6d4c38');rect(x+4,-82,24,24,'#f2c777');
        rect(x+15,-82,2,24,'#8b5f45');rect(x+4,-71,24,2,'#8b5f45');
        rect(x-3,-54,38,7,'#7d5742');
        for(const dx of [2,12,22,32])oval(x+dx,-49,4,4,'#c86f63');
      }
      rect(-98,-70,196,9,'#7a5541');
      for(let i=-8;i<=8;i++)rect(i*11-1,-62,3,16,'#7a5541');
      path('M-114 -122 L0 -190 L114 -122Z','#7b5342');
      path('M-122 -124 L0 -198 L122 -124 L102 -121 L0 -178 L-102 -121Z','#f4f1e8');
      path('M-114 -122 H114 L106 -112 H-106Z','#6d4a3a');
      rect(44,-188,18,48,'#8a6b58');rect(40,-194,26,9,'#f4f1e8');
    };
    pine(286,532,1.06);pine(352,536,.8);pine(418,532,.94);pine(474,538,.64);
    pine(1338,534,.78);
    at(1218,532,.94,chalet);
  }else if(id==='france'){
    const timber=()=>{
      rect(-92,-126,184,126,'#eddfc6');
      rect(-92,-34,184,34,'#cbb08f');
      for(const y of [-124,-92,-62,-36])rect(-92,y,184,7,'#6b4938');
      for(const x of [-90,-48,-2,44,86])rect(x,-126,7,94,'#6b4938');
      path('M-48 -92 L-2 -62 M-2 -92 L44 -62 M44 -92 L90 -62 M-48 -62 L-2 -92 M44 -62 L90 -92',null,'#6b4938',5);
      path('M-120 -126 L0 -194 L120 -126Z','#9a5f4e');
      path('M-116 -126 H116 L110 -116 H-110Z','#73493b');
      path('M-112 -130 L0 -190 L112 -130 L98 -128 L0 -178 L-98 -128Z','#bd8367');
      for(const x of [-64,28]){
        rect(x,-94,38,42,'#614a3c');
        rect(x+4,-90,30,34,'#f4d28a');
        rect(x+4,-73,14,17,'#a7b3b3');
        rect(x-10,-94,9,42,'#7c9a86');rect(x+39,-94,9,42,'#7c9a86');
        rect(x+2,-56,46,7,'#7a553f');
        for(const dx of [8,20,32])oval(x+dx,-51,4,4,'#d88272');
      }
      rect(-14,-58,30,58,'#7a523e');rect(-6,-52,12,24,'#caa06a');oval(6,-20,3,3,'#e9c887');
      rect(-52,-140,16,26,'#9b7b64');
    };
    const belfry=()=>{
      rect(-34,-128,68,128,'#d8c4a8');
      rect(-38,-138,76,12,'#a18b73');
      path('M-48 -138 L0 -190 L48 -138Z','#86594a');
      rect(-12,-168,24,20,'#6c5646');
      path('M-8 -166 Q0 -158 8 -166 L6 -154 H-6Z','#d5aa62');
      oval(0,-150,12,12,'#5b493b');oval(0,-150,7,7,'#f5e8c6');
      rect(-8,-92,16,26,'#8e7b67');
      rect(-6,-200,4,16,'#7b6452');rect(0,-196,14,8,'#c9a15c');
      path('M-22 -106 L0 -122 L22 -106Z','#a68c74');
    };
    at(332,530,.92,timber);
    at(468,530,.66,belfry);
    at(1228,534,.98,timber);
  }else if(id==='holland'){
    const mill=()=>{
      path('M-56 0 L-34 -152 L34 -152 L56 0Z','#b29175');
      path('M-44 -52 L-28 -148 L-4 -148 L-8 0 L-44 0Z','#d3b99b');
      for(let i=0;i<5;i++)rect(-45+i*2,-28-i*27,84-i*3,2,'#8f705755');
      rect(-62,-58,124,10,'#6e5441');
      for(let i=-4;i<=4;i++)rect(i*13-1,-58,2,21,'#6e544177');
      rect(-58,-38,116,4,'#6e5441');
      path('M-42 -152 Q0 -192 42 -152Z','#5b665d');
      path('M-14 0 V-32 Q-14 -47 0 -52 Q14 -47 14 -32 V0Z','#6f5542');
      for(const [x,y] of [[-20,-92],[-24,-124],[12,-122]])rect(x,y,9,13,'#f4d189');
      for(let i=0;i<4;i++){
        c.save();c.translate(0,-160);c.rotate(i*Math.PI/2);
        rect(-3,-3,6,131,'#775a45');
        path('M4 6 L32 12 L30 122 L4 128Z','#f4ebd5','#b9a17d',2);
        for(let j=1;j<5;j++)rect(4,6+j*24,27,2,'#b9a17d');
        for(let j=1;j<5;j++)rect(16,6+j*24-12,2,24,'#b9a17d');
        c.restore();
      }
      oval(0,-160,11,11,'#6b503e');
    };
    const canalHouse=(roof,wall)=>{
      rect(-42,-110,84,110,wall);
      path('M-46 -110 V-128 H-30 V-144 H-14 V-160 H14 V-144 H30 V-128 H46 V-110Z',roof);
      rect(-42,-110,84,7,roof);
      rect(-36,-96,26,34,'#5f4d40');rect(-32,-92,18,26,'#f3cf86');
      rect(10,-96,26,34,'#5f4d40');rect(14,-92,18,26,'#f3cf86');
      rect(-14,-52,28,52,'#6f5542');rect(-9,-44,18,22,'#c79a64');
      oval(-34,-56,16,5,'#d88272aa');oval(24,-56,16,5,'#d88272aa');
      rect(-46,-112,92,4,'#6f5542');
    };
    at(316,530,1,mill);
    at(1210,530,.86,()=>canalHouse('#8a5c4d','#d9c1a3'));
    at(1324,532,.74,()=>canalHouse('#6f7a72','#b8c2b6'));
  }else if(id==='ireland'){
    path('M0 438 Q132 356 272 404 Q382 362 524 438 V530 H0Z','#6f8f66');
    path('M0 480 Q150 422 294 462 Q402 436 524 480 V530 H0Z','#5d7e5a');
    for(const [x,y,s] of [[292,470,1],[366,458,.76],[452,486,.84]]){
      at(x,y,s,()=>{
        rect(-4,-34,8,36,'#6b5744');
        oval(0,-58,26,23,leaf);oval(-15,-38,19,17,near);oval(16,-38,18,16,near);
      });
    }
    const keep=()=>{
      rect(-78,-178,156,178,'#9fa29b');
      path('M-84 -178 H-54 V-166 H-34 V-178 H-10 V-166 H10 V-178 H34 V-166 H54 V-178 H84 V0 H-84Z','#8f938d');
      for(let r=0;r<6;r++)for(let col=0;col<5;col++){
        const x=-66+col*29+(r%2?12:0),y=-162+r*27;
        if(x>-68&&x<62)rect(x,y,22,2,'#7d817b55');
      }
      rect(-94,-156,32,156,'#8b8f89');oval(-78,-156,16,16,'#8b8f89');
      for(let i=-3;i<=3;i++)rect(i*24-10,-192,20,18,'#949890');
      for(const [x,y] of [[-46,-128],[-8,-142],[34,-118],[-24,-86],[24,-72]]){
        path('M'+(x-6)+' '+y+' V'+(y-16)+' Q'+x+' '+(y-25)+' '+(x+6)+' '+(y-16)+' V'+y+'Z','#4f5856');
      }
      path('M-16 0 V-38 Q-16 -56 0 -62 Q16 -56 16 -38 V0Z','#515b58');
      oval(-64,-70,18,10,'#7e9277a8');oval(48,-96,20,9,'#7e9277a8');
      rect(28,-232,3,42,'#6b5a4c');
      path('M31 -232 L62 -222 L31 -212Z','#b8786a');
    };
    at(1226,532,.96,keep);
  }else if(id==='christmas'){
    const star=(x,y,r,color)=>{
      oval(x,y,r*2.1,r*2.1,'#f7d38e2e');
      path('M'+x+' '+(y-r)+' Q'+(x+r*.22)+' '+(y-r*.22)+' '+(x+r)+' '+y+' Q'+(x+r*.22)+' '+(y+r*.22)+' '+x+' '+(y+r)+' Q'+(x-r*.22)+' '+(y+r*.22)+' '+(x-r)+' '+y+' Q'+(x-r*.22)+' '+(y-r*.22)+' '+x+' '+(y-r)+'Z',color);
    };
    for(let i=0;i<22;i++){
      const x=i%2?252+rand()*238:1108+rand()*244;
      oval(x,38+rand()*208,1+rand()*1.6,1+rand()*1.6,rand()>.5?'#fff4d6cc':'#f6d690aa');
    }
    path('M244 92 Q366 178 492 108',null,'#5c6472',2);
    for(const [x,y] of [[270,120],[318,144],[366,150],[414,140],[456,120]]){
      path('M'+x+' '+(y+2)+' V'+(y-10),null,'#5c6472',2);star(x,y-14,6,'#f8d892');
    }
    path('M1108 108 Q1230 184 1356 96',null,'#5c6472',2);
    for(const [x,y] of [[1130,132],[1178,154],[1226,156],[1274,146],[1318,124]]){
      path('M'+x+' '+(y+2)+' V'+(y-10),null,'#5c6472',2);star(x,y-14,6,'#f8d892');
    }
    const snowHouse=()=>{
      rect(-82,-102,164,102,'#cbb7a1');
      for(let i=0;i<5;i++)rect(-82,-80+i*17,164,2,'#a9927c55');
      path('M-104 -102 L0 -164 L104 -102Z','#7d665d');
      path('M-112 -102 Q-56 -138 0 -168 Q56 -138 112 -102 L94 -102 Q48 -138 0 -154 Q-48 -138 -94 -102Z','#f6f3ec');
      path('M-106 -102 H106 L98 -94 H-98Z','#e3e8ec');
      rect(42,-156,18,48,'#8a6a5a');rect(38,-162,26,9,'#f6f3ec');
      for(const x of [-62,26]){
        oval(x+18,-58,36,32,'#f5cd7a2e');
        rect(x,-80,36,34,'#6f5647');rect(x+4,-76,28,26,'#f6cf82');
        rect(x+17,-76,2,26,'#8a6a4f');rect(x+4,-64,28,2,'#8a6a4f');
        rect(x-4,-45,44,6,'#f4f1e9');
        rect(x-2,-86,40,6,'#725849');
      }
      rect(-16,-48,32,48,'#6e5143');rect(-11,-43,22,20,'#d9b477');oval(6,-10,3,3,'#e5c17d');
      rect(-30,-10,60,4,'#f6f3ec');
    };
    const cedar=()=>{
      rect(-5,-30,10,34,'#6d5545');
      for(let j=0;j<4;j++){
        const yy=-26-j*34,w=48-j*8;
        path('M0 '+(yy-56)+' L'+w+' '+yy+' Q0 '+(yy+8)+' '+(-w)+' '+yy+'Z',j%2?leaf:'#48665c');
        path('M0 '+(yy-56)+' L'+(w*.58)+' '+(yy-18)+' Q'+(w*.28)+' '+(yy-8)+' 0 '+(yy-16)+' Q'+(-w*.28)+' '+(yy-8)+' '+(-w*.58)+' '+(yy-18)+'Z','#f4f1e9');
      }
    };
    at(354,530,.88,snowHouse);
    at(464,534,.78,cedar);
    at(1238,532,.92,snowHouse);
    at(1128,534,.74,cedar);
    at(1338,536,.66,cedar);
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
  if(id==='tyrol'){
    path('M0 528 Q210 512 430 524 Q690 508 860 522 Q1060 506 1250 524 Q1440 512 1600 528 V733 H0Z',gradient(512,221,'#f1f2ec','#dde2da','#c6d0c6'));
    oval(330,604,170,20,'#e3e9e4');oval(1280,618,190,24,'#e3e9e4');
    oval(420,684,120,14,'#cbd6cf');oval(1180,694,150,16,'#cbd6cf');
    for(let i=0;i<18;i++){
      const x=rand()>.5?250+rand()*230:1110+rand()*230;
      oval(x,556+rand()*130,10+rand()*26,3+rand()*4,'#fbfaf4aa');
    }
  }
  if(id==='france'){
    path('M0 528 Q210 514 440 526 Q700 512 900 524 Q1120 510 1330 524 Q1470 514 1600 528 V733 H0Z',gradient(512,221,'#d7c6a8','#c3af90','#ac977a'));
    for(let i=0;i<34;i++){
      const x=i<17?250+rand()*230:1110+rand()*230;
      oval(x,560+rand()*132,10+rand()*12,4+rand()*4,'#8f7a6055');
    }
  }
  if(id==='holland'){
    path('M0 528 Q228 514 472 530 V733 H0Z',gradient(514,219,'#86a27f','#55745a'));
    path('M1218 530 Q1404 518 1600 528 V733 H1218Z',gradient(518,215,'#86a27f','#55745a'));
    path('M464 530 Q468 630 470 733',null,'#6c7e68',5);
    path('M1222 530 Q1218 630 1216 733',null,'#6c7e68',5);
    const tulips=(x0,x1,y0)=>{
      const colors=['#d78278','#f0c56e','#e7a6aa','#f4e8d4','#c86e6d'];
      for(let row=0;row<3;row++){
        for(let x=x0;x<x1;x+=27){
          const y=y0+row*23+rand()*6;
          rect(x-1,y-25,2,26,'#4d7255');
          path('M'+(x-9)+' '+(y-13)+' Q'+x+' '+(y-27)+' '+(x+9)+' '+(y-13)+' Q'+x+' '+(y-3)+' '+(x-9)+' '+(y-13)+'Z','#4d7255');
          oval(x,y-33,6,9,colors[(row+Math.floor(x/27))%colors.length]);
        }
      }
    };
    tulips(246,456,572);
    tulips(1226,1358,572);
  }
  if(id==='ireland'){
    path('M0 528 Q210 510 440 524 Q690 512 860 524 Q1060 508 1250 522 Q1450 512 1600 528 V733 H0Z',gradient(510,223,'#8daa7b','#76956c','#5a7c5b'));
    for(let i=0;i<22;i++){
      const x=i<11?250+rand()*230:1110+rand()*230;
      oval(x,556+rand()*140,26+rand()*36,5+rand()*5,'#a6bf9055');
    }
    for(let i=0;i<12;i++){
      const x=rand()>.5?250+rand()*230:1110+rand()*230;
      oval(x,564+rand()*110,3,3,'#f5edd2aa');
    }
  }
  if(id==='christmas'){
    path('M0 528 Q200 510 420 522 Q680 506 860 522 Q1060 506 1240 522 Q1440 510 1600 528 V733 H0Z',gradient(510,223,'#eef1f0','#d5dee3','#bfcdd6'));
    oval(1225,576,150,16,'#f4cf8433');oval(345,578,130,14,'#f4cf8426');
    for(let i=0;i<26;i++){
      const x=i%2?250+rand()*230:1110+rand()*230;
      oval(x,556+rand()*132,14+rand()*32,4+rand()*5,'#f8f7f2aa');
    }
    oval(1240,664,190,22,'#c8d6de88');oval(330,682,160,20,'#c8d6de88');
  }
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
  if(state.folded){ctx.fillStyle="#eee8da";ctx.fillRect(0,0,w,h);ctx.drawImage(background,0,0,w,h)}
  else if(view&&sets.find(set=>set.id===state.background)?.fold){
    const scale=Math.min(w/background.width,h/background.height);
    const bw=background.width*scale,bh=background.height*scale;
    ctx.fillStyle='#eee8da';ctx.fillRect(0,0,w,h);
    ctx.drawImage(background,view.x+380-bw/2,(h-bh)/2,bw,bh);
  }else if(view&&sets.some(set=>set.id===state.background)){
    const scale=Math.max(w/background.width,h/background.height);
    const bw=background.width*scale,bh=background.height*scale;
    ctx.drawImage(background,(w-bw)*.5,(h-bh)*.87,bw,bh);
  }else ctx.drawImage(background,(view?.landLeft||0)*w,0,(view?.landWidth||1)*w,h);
  ctx.shadowColor='#46281752';ctx.shadowBlur=8;ctx.shadowOffsetY=5;
  ctx.drawImage(doll,0,0);
}
