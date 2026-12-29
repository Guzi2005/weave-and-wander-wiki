import {drawCovers} from './covers.js';
import {corners,noteBox} from './editor-model.js';
import {toPage} from './editor-tools.js';

export function coverEditor({page,q,button,action,snapshot,record,redraw,tell,begin}){
  const picker=q('[data-cover-picker]'),field=q('[data-cover-text]');
  let index=page.covers?.length?0:-1;
  const selected=()=>page.covers?.[index];
  function refresh(next=index){
    const count=page.covers?.length||0;
    index=Math.min(next,count-1);
    picker.replaceChildren(new Option('新建遮盖','-1'));
    for(let i=0;i<count;i++)picker.add(new Option('遮盖 '+(i+1),i));
    picker.value=String(index);
    field.value=selected()?.text||'';
    field.disabled=button('remove-cover').disabled=!selected();
  }
  picker.onchange=()=>{begin();refresh(Number(picker.value));redraw()};
  field.oninput=()=>{
    if(!selected())return;
    const before=snapshot();
    selected().text=field.value;redraw();record(before,'cover-text-'+index);
  };
  action('remove-cover',()=>{
    if(!selected())return;
    const before=snapshot();
    page.covers.splice(index,1);
    refresh();redraw();record(before);
  });
  function draw(ctx,scale){
    drawCovers(ctx,page.covers);
    if(!scale||!selected())return;
    const {box}=selected(),r=4/scale;
    ctx.save();ctx.lineWidth=1.6/scale;ctx.strokeStyle='#3936a5';ctx.fillStyle='#fff';
    ctx.strokeRect(...box);
    for(const [x,y] of corners(box)){
      ctx.fillRect(x-r,y-r,r*2,r*2);ctx.strokeRect(x-r,y-r,r*2,r*2);
    }
    ctx.restore();
  }
  function hit([x,y],radius){
    if(index<0)return {id:-1,handle:'new'};
    if(selected()){
      const handle=corners(selected().box).findIndex(([u,v])=>Math.hypot(u-x,v-y)<=radius);
      if(handle>=0)return {id:index,handle};
    }
    const id=page.covers?.findLastIndex(({box:[u,v,w,h]})=>x>=u&&y>=v&&x<=u+w&&y<=v+h)??-1;
    return {id,handle:id<0?'new':'move'};
  }
  function start(point,radius){
    const {id,handle}=hit(point,radius);
    if(id<0&&page.covers?.length>=64){tell('每页最多添加 64 张遮盖贴纸');return}
    const before=snapshot();
    if(id>=0){refresh(id);redraw()}
    const initial=id<0?null:selected().box;
    let created=false;
    const corner=typeof handle==='number'?corners(initial)[handle]:null;
    function move(at){
      const pos=corner?at.map((v,i)=>v+corner[i]-point[i]):at;
      const box=noteBox(page,initial,handle,point,toPage(page,pos));
      if(box[2]<3||box[3]<3)return;
      if(id<0&&!created){
        (page.covers??=[]).push({box,text:''});
        created=true;
        refresh(page.covers.length-1);
      }else selected().box=box;
      redraw();
    }
    return {move,end(at){move(at);record(before)},cancel(){
      page.covers=before.covers;refresh(before.coverIndex);redraw();
    }};
  }
  return {draw,start,refresh,index:()=>index,handle:(pos,r)=>hit(pos,r).handle};
}
