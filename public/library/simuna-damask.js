// Sandra Urvak, Eesti Rahvarõivad IIIF 31027.tif, region 2160,410,1440,1540.
// Hand-traced on an 820 × 877 grid. Only the visible side is documented.
// Values describe thread coverage, never the colour or direction of the light.
import * as T from '../vendor/three/build/three.module.js';

export function drawDamask(ctx) {
  ctx.save();
  ctx.scale(ctx.canvas.width/820,ctx.canvas.height/877);
  ctx.fillStyle='#000';
  ctx.fillRect(0,0,820,877);
  ctx.lineJoin=ctx.lineCap='round';
  function line(d,width=2,value=230,dash=[]){
    ctx.strokeStyle='rgb('+[value,value,value]+')';
    ctx.lineWidth=width;
    ctx.setLineDash(dash);
    ctx.stroke(new Path2D(d));
  }
  function place(x,y,angle,scale,draw){
    ctx.save();
    ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
    draw();ctx.restore();
  }
  function boteh(outline,inner,vein) {
    line(outline,15,145,[1,6]);
    line(outline,7,35);
    line(outline,2.5);
    line(inner,10,110);
    line(inner,6,220,[1,3]);
    line(inner,2,18);
    line(vein,3);
  }
  function frond(){
    line('M0 0 Q-15 -115 -84 -110 C-123 -105 -98 -54 -74 -77 Q-62 -93 -82 -92 C-42 -105 -14 -43 0 0',6,131);
    line('M0 0 Q-16 -108 -83 -107 C-112 -105 -96 -67 -78 -80 Q-72 -87 -85 -89 C-51 -104 -19 -54 0 0');
    line('M-8 -38 Q-24 -124 -88 -118 Q-67 -136 -42 -116 L-46 -133 Q-13 -110 -8 -38',4);
    line('M-8 -46 Q-19 -102 -60 -116',9,158,[1,4]);
  }
  function floret() {
    for(let i=0;i<6;i++)place(0,0,i*Math.PI/3,1,()=>{
      line('M0 -4 C-21 -24 0 -32 0 -23 C9 -35 19 -22 0 -4 Z',2.6,187);
      line('M0 -7 L-1 -18');
    });
  }
  function stem(){
    frond();
    ctx.save();ctx.scale(-1,1);place(0,-12,.15,.92,frond);ctx.restore();
    place(-107,-106,0,.55,floret);
    place(113,-93,0,.6,floret);
    line('M0 0 Q-8 -120 12 -162 Q32 -198 50 -164 Q38 -182 25 -157 Q4 -127 0 0',3);
    line('M-5 -21 Q-12 -74 -52 -56 Q-74 -42 -59 -29 Q-37 -24 -49 -41 Q-21 -55 -5 -21',3);
  }
  boteh('M531 294 C559 214 384 139 319 160 C255 178 267 252 343 248 C414 245 492 201 531 294Z',
    'M512 239 C471 202 357 153 312 178 C259 215 323 254 404 224 Q478 202 512 239Z',
    'M461 210 C373 188 302 162 308 204 C322 245 429 205 461 210 C354 196 315 219 326 199 Q334 190 348 204');
  boteh('M518 413 C520 346 404 373 439 461 C468 539 551 635 596 584 C636 516 532 490 495 452 C456 404 509 397 489 426 Q511 447 518 413Z',
    'M490 390 C412 388 469 499 522 559 C580 619 626 539 552 506 C501 479 439 405 490 390Z',
    'M474 463 C495 525 580 599 580 554 C579 521 521 504 474 463 Q553 565 562 558 C575 550 539 526 545 547');
  place(555,459,-.15,1.06,stem);
  place(587,600,2.92,1.02,stem);
  place(251,282,-.32,.87,stem);
  place(398,430,-.65,.75,stem);
  place(430,159,-.22,.94,stem);
  place(218,564,-.6,1.25,stem);
  for(const [x,y,s] of [[304,289,.85],[234,319,.7],[345,357,.82],[645,429,.78],[620,479,.63],[650,541,.7],[616,762,.85],[260,117,.92],[117,315,.73],[481,693,1.2],[704,287,.7]])place(x,y,x,s,floret);
  line('M151 161 Q245 201 217 268 C192 345 365 292 387 415 M643 409 Q565 511 654 568 Q742 640 608 777',5,156,[2,5]);
  ctx.restore();
}

// No RGB print on the cloth. The figured weft has a different roughness,
// specular tint and sheen. Three computes its highlight from light and view.
export function brocadeMaterial(color){
  let mask=null;
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas');
    canvas.width=1536;canvas.height=1644;
    const ctx=canvas.getContext('2d');
    if(ctx){
      drawDamask(ctx);
      mask=new T.CanvasTexture(canvas);
      mask.name='Simuna 31027 · weft';
      mask.anisotropy=4;
    }
  }
  const mat=new T.MeshPhysicalMaterial({color,side:T.DoubleSide,
    roughness:.48,roughnessMap:mask,sheen:.32,sheenColor:'#385782',sheenRoughness:.45});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float threadCoverage=0.0;
      #ifdef USE_ROUGHNESSMAP
        threadCoverage=texture2D(roughnessMap,vRoughnessMapUv).g
          *(1.0-smoothstep(.87,.99,vRoughnessMapUv.x))
          *(1.0-smoothstep(.90,1.0,vRoughnessMapUv.y));
      #endif
      float roughnessFactor=mix(roughness,0.28,threadCoverage);
    `).replace('#include <lights_physical_fragment>',`
      #include <lights_physical_fragment>
      material.specularColor=mix(material.specularColor,vec3(0.55,0.34,0.15),threadCoverage);
      material.diffuseColor*=1.0-0.24*threadCoverage;
      #ifdef USE_SHEEN
        material.sheenColor=mix(material.sheenColor,vec3(.19,.10,.045),threadCoverage);
      #endif
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        // Secondary broad lobe of the floating weft. Both the half vector
        // and normal are in view space, so the glint follows a moving light.
        vec3 eye=normalize(vViewPosition);
        for(int l=0;l<NUM_DIR_LIGHTS;l++){
          vec3 L=directionalLights[l].direction;
          float gloss=pow(max(dot(normal,normalize(L+eye)),0.0),14.0);
          reflectedLight.directSpecular+=vec3(.27,.16,.061)*threadCoverage
            *gloss*max(dot(normal,L),0.0)*directionalLights[l].color;
        }
      #endif
    `);
  };
  mat.name='SimunaBrocade';
  mat.userData={hatColor:color,weave:'brocade'};
  return mat;
}
