export const kinds={paperDoll:'纸偶',paperClothes:'换装贴片',paperProp:'布景道具',style:'节点样式',image:'影像',ichElement:'非遗项目',ichCountry:'国家',ichConcept:'概念',ensemble:'套装',component:'部件',record:'资料',book:'图书',pattern:'纹样',topic:'专题',ethnic:'民族',region:'地域',category:'服饰类别',institutions:'人文机构',exhibitions:'展览',websites:'站点',calendar:'节日',
  paperToy:'玩偶',paperPet:'宠物',stamp:'邮票',stampSeries:'邮票系列与套票',
  chinaIch:'国家级非遗项目',chinaCategory:'官方类别',chinaGroup:'服饰相关领域',chinaYear:'公布年份',chinaProject:'项目编号',
  ethnoRegion:'民族志区域',division:'行政区划',directory:'研究栏目',worldMap:'世界地图'};

const groups={hats:'帽子',headbands:'头带等',braids:'发辫',flowers:'装饰花',knots:'绳结',eyewear:'眼镜',
  'garment-patterns':'服装版型','modern-accessories':'现代配饰','ethnic-pendants':'民族挂件',
  'ethnic-accessories':'民族配饰',footwear:'鞋履',aprons:'围裙',tops:'上衣',skirts:'裙装','waist-presets':'腰带'};
export const styleGroup=id=>groups[id];

const tau=2*Math.PI;
// Work in angular order, including a band that crosses the -π / π seam.
export function groupArcs(sector,root,pitch){
  const {members}=sector;
  if(!members.length||!pitch)return [];
  const arcs=[];
  for(const band of sector.bands||[sector]){
    const {inner,outer,start,span}=band;
    const slots=[];
    for(const n of members){
      const x=n.x-root.x,y=n.y-root.y,r=Math.hypot(x,y);
      const offset=((Math.atan2(y,x)-start)%tau+tau)%tau;
      if(r>=inner-.01&&r<=outer+.01&&offset<=span+.001)slots.push({n,offset});
    }
    if(!slots.length)continue;
    const kind=slots[0].n.kind;
    const uniform=slots.every(({n})=>n.kind===kind);
    const style=slots.every(({n})=>n.href?.startsWith('#/asset/node-')&&n.kind!=='ensemble');
    const common=slots[0].n.groupTitle;
    const title=style?kinds.style:common&&slots.every(({n})=>n.groupTitle===common)?common:uniform?kinds[kind]:sector.label;
    if(!title)continue;
    arcs.push({title,start,span,r:inner+12,level:0});
    if(outer-inner>pitch*1.1)continue;
    slots.sort((a,b)=>a.offset-b.offset);
    const names=slots.map(({n})=>uniform?n.subgroup:kinds[n.kind]);
    if(!names.some(Boolean))continue;
    let from=0;
    for(let i=1;i<=slots.length;i++){
      if(i<slots.length&&names[i]===names[i-1])continue;
      const to=i===slots.length?span:(slots[i-1].offset+slots[i].offset)/2;
      const sub=names[i-1];
      if(sub&&sub!==title)arcs.push({title:sub,start:start+from,span:to-from,r:outer-22,level:1,inner,outer});
      from=to;
    }
  }
  return arcs;
}

// Reverse the path on the lower semicircle, keeping the lettering upright.
export function arcPath({r,start,span},turn=0,vertical=false){
  const mid=start+span/2+turn;
  const reverse=vertical?Math.cos(mid)<0:Math.sin(mid)>0;
  // A single SVG arc with identical endpoints disappears.
  span=Math.min(span,tau-.00001);
  const point=t=>[r*Math.cos(t),r*Math.sin(t)].join(' ');
  return 'M'+point(reverse?start+span:start)+'A'+r+' '+r+' 0 '+Number(span>Math.PI)+' '+Number(!reverse)+' '+point(reverse?start:start+span);
}

let pathId=0;
export function annotateSector(svg,layer,sector,root,pitch,color){
  const arcs=groupArcs(sector,root,pitch).filter(a=>a.level===1);
  if(!arcs.length)return;
  const group=svg('g');
  group.style.color=color;
  layer.append(group);
  let labelsIndex=0;
  const labels=arcs.map(arc=>{
    const {title,r,span}=arc;
    const id='kg-arc-'+(++pathId);
    const path=svg('path',{id,fill:'none'});
    const text=svg('text',{'text-anchor':'middle',dy:'0'});
    const name=svg('textPath',{href:'#'+id,startOffset:'50%'});
    name.textContent=title;
    text.append(name);
    const mark=svg('path',{fill:'none',class:'kg-sub-arc'});
    {
      const tint=svg('path',{class:'kg-group-tint',stroke:'currentColor',fill:'none',
        'stroke-width':arc.outer-arc.inner-10,opacity:labelsIndex%2?'.025':'.075',
        d:arcPath({...arc,r:(arc.inner+arc.outer)/2,start:arc.start+.008,span:arc.span-.016})});
      group.prepend(tint);
      mark.style.opacity=labelsIndex++%2?'.55':'.95';
    }
    group.append(path,mark,text);
    const trim=Math.min(.12*span,6/r);
    mark.setAttribute('d',arcPath({...arc,r:arc.outer-4,start:arc.start+trim,span:span-2*trim}));
    return {arc,path,text};
  });
  let priorScale,priorTurn;
  return (x,y,turn,scale)=>{
    group.setAttribute('transform','translate('+x+' '+y+') rotate('+turn*180/Math.PI+')');
    if(scale===priorScale&&turn===priorTurn)return;
    for(const {arc,path,text} of labels){
      const vertical=Math.abs(Math.cos(arc.start+arc.span/2+turn))>.76&&/^[\p{Script=Han}]+$/u.test(arc.title);
      path.setAttribute('d',arcPath(arc,turn,vertical));
      const mid=arc.start+arc.span/2+turn;
      text.setAttribute('rotate',vertical?String(-90-Math.atan(Math.tan(mid))*180/Math.PI):'0');
      const size=10/scale;
      text.style.fontSize=size+'px';
      text.style.display=arc.span*arc.r<size*(arc.title.length+1.4)?'none':'';
    }
    priorTurn=turn;priorScale=scale;
  };
}
