// Dimensions are percentages of the column and of the vertical repeat.
// Only geometry is stored in the recipe. Reference photographs stay off-site.
export const arrowDefaults={shaft:10.81,slant:9.8,phase:26.96,spread:100,shift:50};
export const sleeveDefaults={shaft:0,slant:25,phase:25,spread:52,shift:74};
// Figure 5 /Image32 in the Jissen exhibition flyer. Use the lightest
// and darkest fifths of the sleeve separately. The cord is not a motif ink.
export const school={
  source:'JISSEN-1988',name:'实践女学校 · 校衣袖部明暗',
  url:'https://www.jissen.ac.jp/kosetsu/exhibits/archive/rfi34u0000004trj-att/20250627L.pdf#page=1',
  crop:[61,126,48,34],palette:['#a89b8b','#382b1b']
};
export const sleeve={
  source:'M.2021.232.185',url:'https://collections.lacma.org/object/270885',
  name:'大正单衣 · 左侧袖部取色',
  // 2054 × 2560 primary WebP, 13 × 13 sRGB channel medians, zero-based.
  samples:[[429,648,'#655b5e'],[358,441,'#463e43'],[358,648,'#a79f99']],
  crop:[306,341,256,512]
};
// One local override can change either side of a single shaft without
// breaking the others' link to the master. Wrap by clipping the repeated bands.
export function arrowLayers(node){
  const cloth=node.sleeve===true;
  const n={...(cloth?sleeveDefaults:arrowDefaults),...node};
  const count=cloth?2:4,pitch=200/count;
  const parts=[1,cloth?1:2,cloth?2:3,cloth?2:4].map(slot=>({slot,path:''}));
  const pt=(x,y)=>[x,y].map(v=>+v.toFixed(5)).join(' ');
  for(let i=0;i<count;i++){
    const p={...n,...n.feathers?.[i]},x=-100+pitch*(i+.5);
    const half=pitch*p.spread/200,axis=half*p.shaft/100;
    const y=2*((p.phase+(i%2)*n.shift)%100)-100;
    const slope=2*p.slant*(cloth&&i%2===0?1:-1)*(p.invert?-1:1);
    function strip(part,a,b,ya,yb,length){
      if(a===b)return;
      for(const offset of [-200,0,200]){
        if(Math.min(ya,yb)+offset>=100||Math.max(ya,yb)+length+offset<=-100)continue;
        parts[part].path+='M'+pt(a,ya+offset)+'L'+pt(b,yb+offset)+'L'+pt(b,yb+length+offset)+'L'+pt(a,ya+length+offset)+'Z';
      }
    }
    if(cloth)strip(i%2,x-half,x+half,-100,-100,200);
    else strip(i%2,x-axis,x+axis,y,y,100);
    const start=cloth?y:y-100;
    strip(2,x-half,x-axis,start+slope,start,100);
    strip(3,x+axis,x+half,start,start+slope,100);
  }
  return parts.filter((p,i)=>p.path&&(n.part===undefined||i===n.part));
}
