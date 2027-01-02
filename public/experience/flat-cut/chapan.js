import {recipe} from '../atles/fabric.js';
import {baseCut,frameDims,baseAlign} from '../atles/layout.js';
import {specimen,study} from '../atles/labels.js';

// Working scale for the editor only, 5 photo pixels per paper unit.
// Front/back and outer/inner share the same seams, with opposite underarm
// edges joined to make a tube. The narrow open fronts are not joined.
export function chapanRecipe({cut=baseCut,p=recipe(),shift=baseAlign}={}){
  const {hem,edge,reach,depth,gap,trim}=frameDims(cut);
  const length=(hem-10)/5,arm=33,side=(edge-160)/5,sleeve=(reach-160)/5,cuff=depth/5;
  const pieces=[],seams=[];
  let x=0,y=0,row=0;
  function add(name,pts,place,pos,color){
    const w=Math.max(...pts.map(p=>p[0])),h=Math.max(...pts.map(p=>p[1]));
    if(x+w>208){x=0;y+=row+6;row=0}
    const points=pts.map(([a,b])=>[x+a,y+b]);x+=w+6;row=Math.max(row,h);
    return pieces.push({name,points,place,x:pos,y:0,color})-1;
  }
  function join(a,i,b,j,flip=false){seams.push({a:[a,i],b:[b,j],flip})}
  const back=[],outer=[];
  for(const lining of [false,true]){
    const fabric=lining?'#54252a':'#a54b35',suffix=lining?'里布':'';
    for(const s of [-1,1]){
      const label=s<0?'左':'右';
      const panels=[],gores=[];
      for(const front of [true,false]){
        const place=front?'front':'back',name=label+(front?'前':'后');
        const neck=gap(0)/5,opening=front?gap(1)/5:0;
        const outline=[[front?neck:0,0],...(!front?[[neck,0]]:[]),[32,0],[32,arm],[32,length],[opening,length]];
        const mirror=(pts,w)=>pts.map(([a,b])=>[s<0?w-a:a,b]);
        const panel=add(name+'身'+suffix,mirror(outline,32),place,s*16,fabric);
        const gore=add(name+'侧摆'+suffix,mirror([[0,0],[side,length-arm-3],[0,length-arm]],side),place,s*(32+side/2),fabric);
        pieces[gore].y=arm;
        join(panel,front?2:3,gore,2,true);
        panels.push(panel);gores.push(gore);
        if(!front)back.push(panel);
      }
      const [f,b]=panels;
      join(f,0,b,1);join(gores[0],0,gores[1],0);
      const place=s<0?'L':'R',armPiece=add(label+'袖'+suffix,[[0,0],[arm,0],[2*arm,0],[arm+cuff,sleeve],[arm-cuff,sleeve]],place,0,fabric);
      join(f,1,armPiece,0,true);join(b,2,armPiece,1);join(armPiece,2,armPiece,4,true);
      if(!lining){
        const shell={f,b,gores};outer.push(shell);
        const band=trim/5;
        const strip=(title,w,place,pos)=>add(label+title,[[0,0],[w,0],[w,band],[0,band]],place,pos,'#432c26');
        const wrist=strip('袖缘',2*cuff,place,0);pieces[wrist].y=sleeve;shell.wrist=wrist;
        join(armPiece,3,wrist,0,true);join(wrist,1,wrist,3,true);
        const height=Math.hypot(length,(gap(0)-gap(1))/5);
        const facing=add(label+'襟缘',[[0,0],[band,0],[band,height],[0,height]],'front',s*gap(0)/5,'#432c26');
        shell.facing=facing;join(f,4,facing,1,true);
      }else{
        const shell=outer[s<0?0:1];
        join(f,3,shell.f,3);join(b,4,shell.b,4);
        gores.forEach((g,i)=>join(g,1,shell.gores[i],1));
        join(f,4,shell.facing,3);join(armPiece,3,shell.wrist,2);
      }
    }
  }
  join(back[0],5,back[1],5);join(back[2],5,back[3],5);
  return {name:specimen,pieces,seams,atles:{p,shift,cut},source:{collection:study,group:'维吾尔族',fabric:'艾德莱斯',
    note:'图 16、17 比例试拟。纸样以 5 像素折算一个工作单位，尺寸和裁片分缝均非实测。'}};
}
