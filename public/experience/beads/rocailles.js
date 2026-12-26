// PRECIOSA ORNELA · https://www.preciosa-ornela.com/rocailles
// 孔形、切面和白芯依 Special variants 示意图重建，厚径比为图示估计。
// 样珠直径按 APRIL 2025《Seed Beads - Rocailles》p. 6。配色用于展示形制。
export const rocailles={
  rocailleRH:{name:'圆孔米珠',original:'Rocailles-RH',width:.51,size:2.3,grade:'10/0',color:'#557ab4'},
  rocailleSH:{name:'方孔米珠',original:'Rocailles-SH',width:.52,size:2.3,grade:'10/0',color:'#33847c'},
  rocailleCut:{name:'切面米珠',original:'Cut Rocailles-RH',width:.52,size:2.9,grade:'8/0',color:'#8c5996',cut:true},
  charlotte:{name:'夏洛特米珠',original:'Charlottes',width:.45,size:1.7,grade:'13/0',color:'#775044',cut:true},
  cornelian:{name:'白芯米珠',original:'Cornelian',width:.53,size:2.6,grade:'9/0',color:'#c43238'}
};
export const isRocaille=shape=>Object.hasOwn(rocailles,shape);
export const rocailleNames=Object.fromEntries(Object.entries(rocailles).map(([k,v])=>[k,v.name]));
export const rocailleWidths=Object.fromEntries(Object.entries(rocailles).map(([k,v])=>[k,v.width]));
export const rocaillePresets=Object.entries(rocailles).map(([shape,{original,grade,size,color}])=>({
  id:'preciosa-'+shape,kind:'preset',name:original+' '+grade,
  bead:{shape,size,color,material:'glass',clarity:.62,transmit:shape==='cornelian'?.13:.35,gloss:.9,
    speckle:0,marrow:0,sparkle:0}
}));

// Cut two shallow flats into the rounded rim. The shader uses the same planes.
const limit=.96;
const cutHeight=(y,z)=>-.6*y+.8*z;
export const onRocailleFacet=([,y,z])=>Math.abs(Math.abs(cutHeight(y,z))-9*limit)<1e-6;

// Closed sleeve, local X along the thread. Walk the outer surface, return through the bore.
// Keep a low-resolution version for instancing thousands of beads on a garment.
export function rocailleMesh(shape,segments=48){
  const {width,cut}=rocailles[shape],square=shape==='rocailleSH';
  const vertices=[],faces=[];
  const shoulder=shape==='cornelian'?-.95:-1;
  const half=segments<=16?[[-.9,0],[-1,.09],[shoulder,.43],[-.91,.72],[-.68,.94],[-.35,1]]:
    [[-.91,0],[-.97,.018],[-1,.07],[-1,.26],[shoulder,.43],[-.94,.57],[-.89,.7],
      [-.815,.81],[-.73,.90],[-.59,.965],[-.44,.995],[-.31,1]];
  const profile=[...half,[0,1],...half.slice().reverse().map(([x,r])=>[-x,r])];
  for(let i=0;i<segments;i++){
    const angle=2*Math.PI*i/segments,c=Math.cos(angle),s=Math.sin(angle);
    const bore=square?.31/Math.max(Math.abs(c),Math.abs(s)):.34;
    for(const [t,u] of profile){
      const r=.34+.66*u+(bore-.34)*Math.max(0,1-u/.26);
      let y=r*c,z=r*s;
      if(cut){
        const h=cutHeight(y,z),excess=h-Math.max(-limit,Math.min(limit,h));
        y+=.6*excess;z-=.8*excess;
      }
      vertices.push([9*width*t,9*y,9*z]);
    }
  }
  const n=profile.length;
  for(let i=0;i<segments;i++){
    const a=i*n,b=(i+1)%segments*n;
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      faces.push([a+j,b+j,b+k,a+k]);
    }
  }
  return {vertices,faces};
}
