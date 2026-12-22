import {lineIcon} from './line-icons.js';
import * as T from '../vendor/three/build/three.module.js';
import {buildAigalaTassel} from '../experience/aigala/mesh.js';
import {makeAigalaPreset} from '../experience/aigala/model.js';
import {longTassel,yarnGuide,flexYarn,flareMotion} from './tassel-model.js';
import {wearableGLB} from './garment-patterns-model.js';
import {nodeDownloads} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';

const fan=makeAigalaPreset(0).tails.branches[0].nodes.find(n=>n.type==='tassel');
export const tasselSpecs=[
  {id:'hero-tassel',title:'束头长穗',host:'yi-hero-band',label:'英雄带',length:[.14,.67,.01,.44],spread:[.3,2,.05,1],color:'#c5122e'},
  {id:'aigala-tassel',title:'艾格拉散穗',host:'deang-aigala',label:'艾格拉',length:[2,11,.1,fan.length],spread:[.15,.9,.01,fan.spread],color:fan.capColor}
];
export function tasselDefaults(spec){
  return {length:spec.length[3],spread:spec.spread[3],color:spec.color,swing:1,gauge:1,damping:7,bend:.22,
    ...(spec.id==='hero-tassel'?{strands:56,wraps:14}:{strands:fan.strandCount,...Object.fromEntries(fan.colors.slice(1).map((c,i)=>['thread'+i,c]))})};
}
export function buildTuft(spec,p=tasselDefaults(spec)){
  p={...tasselDefaults(spec),...p};
  if(spec.id==='hero-tassel')return longTassel(p.length,p.color,p.spread,p.swing,p);
  const {group,strands}=buildAigalaTassel({...fan,capColor:p.color,colors:[p.color,p.thread0,p.thread1,p.thread2,p.thread3],length:p.length,strandCount:p.strands,gauge:p.gauge,segments:16});
  const guides=strands.map((_,i)=>yarnGuide(p.length*.01,16,p.damping*(1+.08*Math.sin(i)),p.bend)),updateFlare=flareMotion(),q=new T.Quaternion(),origin=new T.Vector3();
  function tick(dt,turn,reset){
    group.getWorldQuaternion(q);group.getWorldPosition(origin);
    const flare=updateFlare(dt,turn,p.swing,reset);
    let moved=reset||flare>.0001;
    for(const [i,{az,mesh,radialWeight:r}] of strands.entries()){
      const guide=guides[i];
      moved=guide.advance(dt,q,origin,p.swing,reset)||moved;
      mesh.position.set(Math.cos(az)*.0022*r,-.0025,Math.sin(az)*.0022*r);
      const tilt=Math.min(1.05,p.spread*(.38+1.45*flare))*r;
      flexYarn(mesh,guide,tilt*Math.cos(az),tilt*Math.sin(az));
    }
    return moved;
  }
  tick(0,0,true);
  return {group,tick};
}
function editor(spec){
  const long=spec.id==='hero-tassel';
  const controls=[['length',long?'穗长':'穗长 / cm',...spec.length],['spread','穗幅',...spec.spread],['strands','股数',long?24:8,long?96:40,1,long?56:fan.strandCount],
    ['gauge','线粗',.55,1.6,.05,1],...(long?[['wraps','绕线圈数',8,26,1,14]]:[]),
    ['swing','摆动',0,2,.05,1],['damping','阻尼',2,14,.5,7],['bend','抗弯',.05,.45,.01,.22]];
  function page(){
    return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['民族配饰','#/asset/node-ethnic-accessories'],['流苏','#/asset/node-tassels'],spec.title)}
      <header class="ap-detail-heading"><h1>${spec.title}</h1>${nodeDownloads('data-tuft-download')}</header>
      <div class="mp-asset-links"><a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="#/ethnic/ethnic-${long?'07':'46'}">${long?'彝族':'德昂族'}</a></div>
      <template data-source-site><div class="rm-toc-site"><small>使用此流苏的节点样式</small><a class="org-reference" href="#/asset/node-${spec.host}"><img src="/assets/node-styles/${spec.host}.webp" alt="">${spec.label}</a></div></template>
      <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-tuft-stage></div><div class="outfit-fields">
      <div class="modern-acc-actions"><button type="button" data-restore class="node-reset-icon" aria-label="还原" title="还原">${lineIcon('arrow-back-up')}</button></div>
      <fieldset><legend>流苏</legend>${controls.map(([key,label,min,max,step,value])=>`<label>${label}<input type="range" name="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value}</output></label>`).join('')}
      <label>${long?'穗色':'束头与主线'}<input name="color" type="color" value="${spec.color}"></label>
      ${long?'':fan.colors.slice(1).map((c,i)=>`<label>配线 ${i+2}<input name="thread${i}" type="color" value="${c}"></label>`).join('')}</fieldset></div></div>
      <section data-ai-section="node-${spec.id}:notes"><h2>构造与来源</h2><p>${long?'参照朱昱铭拍摄的英雄带，珠坠下接红色束头，绕线下方垂长穗。长度以站内模特比例拟合。':'从本站艾格拉的三台山预设拆出。短束头下的五色线分内外两圈散开，默认尺寸与股数沿用编辑器配方。'}</p></section></article>`;
  }
  async function mount(root,signal){
    const {mountViewer}=await import('../viewer.js');
    if(signal.aborted)return;
    const stage=root.querySelector('[data-tuft-stage]'),holder=new T.Group();
    let p=tasselDefaults(spec),tuft,velocity=0,angle=0,spin=0,viewer;
    function rebuild(){
      if(tuft){
        holder.remove(tuft.group);
        tuft.group.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});
      }
      tuft=buildTuft(spec,p);
      holder.add(tuft.group);
      for(const el of root.querySelectorAll('.outfit-fields input[name]')){
        el.value=p[el.name];
        if(el.nextElementSibling)el.nextElementSibling.value=el.value;
      }
      const size=long?p.length*1.05+.075:p.length*.01+.009;
      viewer?.setPortraitFrame(size*1.22,new T.Vector3(0,-size*.47,0),undefined,{minWidth:size*.6});
      viewer?.invalidate();
    }
    rebuild();
    const height=long ? .66 : .072;
    viewer=mountViewer(stage,{root:stage,createModel:()=>new T.Group(),prepareModel:model=>{
      const key=new T.DirectionalLight(0xfff4df,2.1);
      key.position.set(-3,4,3);
      model.add(holder,key,new T.HemisphereLight(0xffffff,0xbac6e5,1.8));
    },staticPose:true,allowStatic:true,portraitHeight:height,portraitMinWidth:height*.48,target:new T.Vector3(0,-height*.44,0),
      onFrame(dt,yaw,turn,motion){
        if(motion.reset||!p.swing)angle=velocity=spin=0;
        else {
          const speed=T.MathUtils.clamp(turn/Math.max(dt,.001),-8,8);
          const length=long?p.length+.061:p.length*.01+.003;
          const h=Math.min(.06,dt)/8;
          for(let k=0;k<8;k++){
            const accel=(speed-spin)*12;
            spin+=accel*h;
            velocity+=h*(accel*.32*p.swing-19.62*Math.sin(angle)/length-p.damping*.8*velocity);
            angle=T.MathUtils.clamp(angle+h*velocity,-.78,.78);
          }
        }
        tuft.group.rotation.z=angle;
        return tuft.tick(dt,turn,motion.reset)||Math.abs(velocity)+Math.abs(angle)+Math.abs(spin)>.0001;
      }});
    root.querySelector('[data-restore]').onclick=()=>{p=tasselDefaults(spec);angle=velocity=spin=0;rebuild();viewer.resetView();};
    root.querySelector('.outfit-fields').oninput=({target:t})=>{
      p[t.name]=t.type==='color'?t.value:t.valueAsNumber;rebuild();
    };
    for(const link of root.querySelectorAll('[data-tuft-download]'))link.onclick=e=>{
      e.preventDefault();
      const ext=link.dataset.tuftDownload,model=spec.id.replace('-','_');
      const data=ext==='glb'?wearableGLB(buildTuft(spec,p).group,spec.id,p):JSON.stringify({schema:'ww-node-recipe-v1',id:spec.id,model,parameters:p},null,2);
      const a=document.createElement('a');a.download=spec.id+'.'+ext;a.href=URL.createObjectURL(new Blob([data]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    };
    signal.addEventListener('abort',()=>viewer.cleanup(),{once:true});
  }
  return {mount,page};
}
export const tasselEditors=new Map(tasselSpecs.map(s=>[s.id,editor(s)]));
