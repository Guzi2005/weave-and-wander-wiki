import {empty,piece,sew,readGraph,linenRigidity} from './graph.js';
import {sarafanRecipe} from '../../library/sarafan-model.js';

// Dimensions are net centimetres. Layout offsets only separate pieces on the paper.
export function russianBlock(id,input={}){
  const {parameters:p,rubakha}=sarafanRecipe(input);
  const shirt=id==='rubakha',g=empty();
  g.name=shirt?'鲁巴哈':p.museum?'萨拉凡 · 红地金缘':'萨拉凡 · 斜楔式';
  g.rigidity=shirt?linenRigidity:.38;
  let left=0,top=0,height=0;
  function add(name,points,place,x=0,y=0){
    const width=Math.max(...points.map(v=>v[0]));
    if(left+width>220){left=0;top+=height+9;height=0}
    const outline=points.map(([u,v])=>[u+left,v+top]);
    left+=width+6;height=Math.max(height,...points.map(v=>v[1]));
    return g.pieces.push(piece(outline,name,place,x,y,shirt?p.shirt:p.color))-1;
  }
  const join=(i,a,j,b,flip=true)=>sew(g,[i,a],[j,b],flip);
  if(shirt){
    const spec=Object.fromEntries(rubakha.panels.map(r=>[r.key,r]));
    const {width:w,length:l}=spec.sleeve,t=spec.gusset.width;
    const upper=(k,place)=>{
      const {width:b,length:h,label}=spec[k];
      const y=h-t;
      return add(label,[[0,0],[10,0],[b-10,0],[b,0],[b,y],[b,h],[b/2,h],[0,h],[0,y]],place);
    };
    const f=upper('chest','front'),b=upper('spine','back');
    const band=add('领条',[[0,0],[80,0],[80,7],[40,7],[0,7]],'front',0,-7);
    join(band,3,f,1);join(band,2,b,1,false);join(band,1,band,4);
    for(const sign of [-1,1]){
      const right=sign>0,label=right?'右':'左',side=right?'R':'L';
      const arm=add(label+'袖',[[0,0],[w/2,0],[w,0],[w,t],[w,l],[0,l],[0,t]],side);
      const cuff=add(label+'袖口',[[0,0],[w,0],[w,p.cuff],[0,p.cuff]],side,0,l);
      const q=add(label+'腋片',[[0,0],[t,0],[t,8],[8,t],[0,t]],'front',sign*20,18);
      join(f,right?2:0,b,right?2:0,false);
      join(f,right?3:8,arm,0,right);join(b,right?3:8,arm,1,!right);
      join(arm,3,arm,5);join(arm,4,cuff,0);join(cuff,1,cuff,3);
      join(f,right?4:7,q,0,!right);join(b,right?4:7,q,1,right);
      join(arm,2,q,3,false);join(arm,6,q,4,false);
    }
    const {width:m,length:h}=spec.skirt;
    const skirts=[];
    for(const [i,upper] of [f,b].entries()){
      const pair=[];
      for(const sign of [-1,1]){
        const a=add((i?'后':'前')+(sign>0?'右':'左')+'下幅',[[0,0],[m,0],[m,h],[0,h]],i?'back':'front',sign*m/2,i?32:28);
        join(upper,sign>0?5:6,a,0);pair.push(a);
      }
      join(pair[0],1,pair[1],3);skirts.push(pair);
    }
    for(const e of [1,3])join(skirts[0][e===1?1:0],e,skirts[1][e===1?1:0],e,false);
  }else{
    const {museum,front:w,back:b,length:h,shoulder:s,band:d}=p;
    const r=museum?h-18:h;
    const back=add('后幅',museum?[[0,18],[b/2-5-s,0],[b/2-5,0],[b/2+5,0],[b/2+5+s,0],[b,18],[b,h],[0,h]]:
      [[0,0],[b/2-d,0],[b/2,0],[b/2+d,0],[b,0],[b,h],[0,h]],'back',0,museum?0:p.strap/2);
    let previous;
    for(const sign of [-1,1]){
      const right=sign>0,label=right?'右':'左';
      const mirror=points=>points.map(([x,y])=>[right?x:w-x,y]);
      const f=add(label+'前幅',mirror(museum?[[0,4],[9,0],[9+s,0],[w,18],[w,h],[0,h]]:
        [[0,0],[9,0],[9+d,0],[w,0],[w,h],[0,h]]),'front',sign*w/2,museum?0:p.strap/2);
      if(previous!==undefined)join(previous,5,f,5,false);
      previous=f;
      if(museum)join(f,1,back,right?3:1,!right);
      else{
        const a=add(label+'肩带',[[0,0],[d,0],[d,p.strap],[0,p.strap]],'front',sign*10,-p.strap/2);
        join(f,1,a,2,right);join(a,0,back,right?2:1,!right);
      }
      const arcs=museum?Array(6).fill(p.sweep):[p.fore,p.rear];
      let edge=[f,3];
      for(const [i,arc] of arcs.entries()){
        const a=arc/r;
        const pts=[[0,0],...Array.from({length:9},(_,n)=>[r*Math.sin(a*n/8),r*Math.cos(a*n/8)])];
        const index=add(label+'楔 '+(i+1),pts,i<arcs.length/2?'front':'back',sign*(28+i),h-r+(museum?0:p.strap/2));
        sew(g,edge,[index,0],i>0);edge=[index,9];
      }
      sew(g,edge,[back,(museum?5:4)+(right?0:2)],right);
    }
  }
  return readGraph(g);
}
