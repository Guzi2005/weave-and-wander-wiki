// Render a separate study of the three garments in the V-2823 / Tk-557 display.
// No museum photography is embedded in this schematic.
const {chromium}=require('playwright-core');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({channel:process.env.WIKI_BROWSER||'msedge'});
  try{
    const page=await browser.newPage();
    const data=await page.evaluate(()=>{
      const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
      canvas.width=1200;canvas.height=1800;
      c.scale(2,2);
      function draw(path,fill,line,width=1){
        const p=new Path2D(path);
        if(fill){c.fillStyle=fill;c.fill(p)}
        if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p)}
        return p;
      }
      function dot(x,y,r,col){
        c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();
      }
      function gradient(x,w,colors){
        const g=c.createLinearGradient(x,0,x+w,0);
        colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
        return g;
      }
      function flower(x,y,size,colors){
        c.save();c.translate(x,y);c.scale(size,size);
        for(let i=0;i<7;i++){
          c.rotate(2*Math.PI/7);
          draw('M0 0 Q-6 -9 0 -10 Q6 -9 0 0',colors[i%2]);
        }
        dot(0,0,2.4,colors[2]);c.restore();
      }
      const gilt=['#ead79f','#ba935a','#806047'];
      const silk=['#fff9e9','#e4bbac','#774035'];
      const metal=gradient(225,150,['#7b6247','#c5ae83','#e9d6aa','#b89d6e','#866749']);
      const crown=draw('M232 77 C247 14 353 14 368 77 L343 150 Q300 131 257 150Z',gradient(229,142,['#553224','#834b37','#ad604e','#824133','#4b2e23']),metal,5);
      c.save();c.clip(crown);
      for(let i=-2;i<=2;i++){
        c.save();c.translate(300+32*i,78+i*i*4);c.rotate(i*.15);
        draw('M0 -20 C20 -29 23 15 0 16 C-24 16 -22 -17 0 -8 C19 -1 4 15 -3 6',null,metal,3);
        flower(0,-21,.9,gilt);flower(0,26,.8,gilt);c.restore();
      }
      c.restore();
      draw('M247 112 Q300 90 353 112 L343 150 Q300 132 257 150Z',metal);
      for(let i=-4;i<=4;i++)flower(300+11*i,120+i*i*.42,.52,gilt);
      const linen=gradient(95,410,['#c6b89f','#fffbed','#d6c9b3','#fff9e7','#efe0c8','#fffcf2','#c4b69e']);
      draw('M88 293 Q116 190 234 184 Q300 231 366 184 Q484 190 512 293 Q491 328 434 332 L395 286 L395 437 L205 437 L205 286 L166 332 Q109 328 88 293',linen,'#bfb29e');
      for(const side of [-1,1]){
        c.save();c.translate(300,0);c.scale(side,1);
        for(let i=0;i<5;i++){
          c.save();c.translate(109+i*12,193+i*6);c.rotate(-.32-i*.08);
          draw('M0 0 Q31 46 21 106 Q39 35 0 0','#94846755');
          c.restore();
        }
        for(let i=0;i<8;i++)draw('M'+(i*9+3)+' '+(205-i*2)+' q-2 30 14 90 q-4 -50 -14 -90','#98867355');
        draw('M68 187 L81 187 L98 263 L88 273Z','#894832','#b39262',2);
        c.restore();
      }
      draw('M234 184 Q300 231 366 184',null,'#c2b18f',4);
      const skirt=draw('M201 262 Q300 244 399 262 Q438 481 510 828 Q300 882 90 828 Q162 481 201 262',gradient(100,400,['#4d2422','#a24c38','#813524','#bc6046','#a74e38','#c47454','#94432d','#62291d']));
      c.save();c.clip(skirt);
      for(let row=0;row<5;row++)for(let j=-2;j<=2;j++){
        c.save();c.translate(300+j*144+(row%2?46:-26),290+row*136);c.rotate(j*.12+row*.08);
        draw('M-62 29 C-84 -17 -9 -5 -33 37 Q-62 90 -9 96 Q32 98 47 42',null,'#e9cba9',3);
        for(let n=0;n<20;n++){
          const a=n*.22;
          dot(-52+19*Math.cos(a),22-25*Math.sin(a),2.5,'#f7dbc5');
        }
        for(const [x,y,s] of [[7,0,1.3],[32,12,1],[10,23,.74],[-7,-17,.9],[49,-9,.8],[48,74,.7],[17,90,.65]]){
          draw('M'+x+' '+y+' q-22 -1 -28 -20 q16 -1 28 20','#455041');
          draw('M'+x+' '+y+' q13 -19 27 -13 q-7 13 -27 13','#6e6948');
          flower(x,y,s,silk);
        }
        for(let i=0;i<7;i++)flower(-37+i*7,56+4*Math.sin(i*.7),.4,silk);
        c.restore();
      }
      for(const x of [130,185,243,327,380,435]){
        const a=300+.53*(x-300);
        draw('M'+a+' 261 L'+(x-35)+' 862 L'+x+' 862Z','#441c1c36');
        draw('M'+a+' 261 L'+x+' 862 L'+(x+22)+' 862Z','#f1c7a125');
      }
      c.restore();
      draw('M201 262 Q300 244 399 262 M300 253 L300 854',null,'#68412e',5);
      draw('M201 261 Q300 243 399 261 M303 253 L303 854',null,'#d0a766',1.5);
      for(let y=257;y<846;y+=21){
        dot(298,y,4.6,'#472924');dot(297,y-1,3.3,'#a88651');dot(296,y-2,1.4,'#ebd59c');
      }
      return canvas.toDataURL('image/webp',.96).split(',')[1];
    });
    fs.writeFileSync('public/assets/research/sarafan/v-2823-tk-557.webp',Buffer.from(data,'base64'));
  }finally{await browser.close()}
})();
