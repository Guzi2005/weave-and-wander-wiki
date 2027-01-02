import {parseAtles,canvas,tile} from '../atles/fabric.js';
import {align,cuts,frameDims,flat} from '../atles/layout.js';
import {study} from '../atles/labels.js';

export function readClothStudy(state){
  const p=parseAtles(state.p),cut={},shift={};
  for(const [key,[,min,max]] of Object.entries({...cuts,...align})){
    const shape=Object.hasOwn(cuts,key),n=(shape?state.cut:state.shift)?.[key];
    if(!Number.isInteger(n)||n<min||n>max)throw Error('袷袢配方参数超出范围');
    (shape?cut:shift)[key]=n;
  }
  return {p,cut,shift};
}

// Share the same registered front/back cloth across paper, solver and fitted node.
// Only the most recent study is cached, never the supplied photographs.
let last,patches;
export function cutPatch(g,name){
  if(g.source?.collection!==study||!g.atles||typeof document==='undefined'||!/^[左右](前身|后身|前侧摆|后侧摆|袖)$/.test(name))return;
  const key=JSON.stringify(g.atles);
  if(key!==last){
    patches=makePatches(g.atles,tile(g.atles.p));
    last=key;
  }
  return patches.get(name);
}

function makePatches(state,cloth,registration){
  const {cut,p,shift}=state,d=frameDims(cut);
  const [front,back]=[false,true].map(b=>flat(p,b,cut,shift,1,cloth,registration));
  const patches=new Map();
  for(const s of [-1,1]){
    const side=s<0?'左':'右';
    for(const f of [true,false]){
      const src=f?front:back,dir=f?s:-s;
      for(const body of [true,false]){
        const left=body?0:160,right=body?160:d.edge,top=body?10:175;
        const target=canvas(right-left,d.hem-top),ctx=target.getContext('2d');
        if(!f){ctx.translate(target.width,0);ctx.scale(-1,1)}
        ctx.drawImage(src,-500-(dir<0?-right:left),-top);
        patches.set(side+(f?'前':'后')+(body?'身':'侧摆'),target);
      }
    }
    const sleeve=canvas(330,d.reach-160),ctx=sleeve.getContext('2d');
    ctx.translate(165,0);ctx.transform(0,s,-1,0,0,0);
    ctx.drawImage(front,-500-160*s,-10);ctx.scale(-1,-1);ctx.drawImage(back,160*s-500,-10);
    patches.set(side+'袖',sleeve);
  }
  return patches;
}

// The transform acts on cloth in paper coordinates, before clipping and binding.
// Convert through the registered photo frame for each mirrored or folded panel.
export function registeredCloth(paper){
  const {p,cut}=paper.atles;
  const {hem,edge,reach,gap}=frameDims(cut);
  const cloth=tile(p);
  const extra=p.key==='chapan'?{sleeve:tile(p,cloth.width,'sleeve'),cuff:tile(p,cloth.width,'cuff')}:{};
  let placements;
  function adjust(c,back,dir,kind){
    const side=back?-dir:dir;
    const name=(side<0?'左':'右')+(kind==='袖'?kind:(back?'后':'前')+kind);
    const v=placements.get(name);
    if(!v)return;
    const sleeve=kind==='袖',body=kind==='身',start=back?0:gap(1);
    const w=sleeve?330:body?160-start:edge-160;
    const h=sleeve?reach-160:hem-(body?10:175);
    const toPaper=sleeve?new DOMMatrix([0,1,back?1:-1,0,back?155:175,-160]):
      new DOMMatrix([side,0,0,1,body?(side<0?160:-start):(side<0?edge:-160),body?-10:-175]);
    const scale=v.scale/100;
    const t=toPaper.inverse().translate(w/2+5*v.x,h/2+5*v.y).rotate(v.angle)
      .scale(v.mirror?-scale:scale,scale).translate(-w/2,-h/2).multiply(toPaper);
    c.transform(t.a,t.b,t.c,t.d,t.e,t.f);
  }
  return parts=>{
    placements=new Map(paper.pieces.flatMap(({name},i)=>{
      const v=parts[i];
      return !v.cloth&&(v.x||v.y||v.angle||v.mirror||v.scale!==100)?[[name,v]]:[];
    }));
    return makePatches(paper.atles,cloth,{...extra,adjust});
  };
}
