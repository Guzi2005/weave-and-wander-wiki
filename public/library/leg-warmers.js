import {recipeMenu,bindRecipe} from './asset-detail-ui.js';
import * as T from '../vendor/three/build/three.module.js';
import {breadcrumbHTML} from './breadcrumb.js';

const palette=[
  ['底布','#24232b'],['红带','#9e3947'],['蓝带','#477e91'],
  ['绿带','#476343'],['亮边','#e6d7bf'],['细金线','#bd9350']
];
const controls=[
  ['length','长度',8,53,1,47,'cm'],['upper','上端高度',25,70,1,66,'cm'],
  ['lower','下端高度',17,62,1,19,'cm'],['thickness','厚度',1,12,1,4,'mm'],
  ['flare','下摆外扩比',1,1.35,.01,1.07,'×']
];

export const legWarmerDefaults = {
  ...Object.fromEntries(controls.map(([key,,,,,value])=>[key,value])),
  colors: palette.map(([,color])=>color),
};

export function buildLegWarmers({color='', ...input}={}){
  const params={...legWarmerDefaults, ...input};
  const colors=[...(Array.isArray(input.colors)&&input.colors.length===6 ? input.colors : legWarmerDefaults.colors)];
  if(/^#[0-9a-f]{6}$/i.test(color))colors[0]=color;
  const material=new T.MeshBasicMaterial({map:stripeTexture(colors),side:T.DoubleSide});
  const group=new T.Group();
  group.name='LegWarmers';
  for(const side of [-1,1]){
    const mesh=new T.Mesh(sleeveGeometry(params,side),material);
    mesh.userData.side=side;
    group.add(mesh);
  }
  return group;
}

export function legWarmersPage(){
  const sliders=controls.map(([key,name,min,max,step,value,unit])=>
    `<label>${name}<input type="range" data-leg="${key}" min="${min}" max="${max}" step="${step}" value="${value}"><output>${value} ${unit}</output></label>`).join('');
  const colors=palette.map(([name,color],i)=>`<label>${name}<input type="color" data-leg-color="${i}" value="${color}"></label>`).join('');
  return `<article>${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],'腿套')}<header class="ap-detail-heading"><h1>腿套</h1>${recipeMenu()}</header>
    <div class="shell-band-editor"><div class="ap-stage" data-leg-stage></div><div><fieldset><legend>腿套尺寸</legend>${sliders}</fieldset>
    <fieldset><legend>条带色卡</legend>${colors}</fieldset></div></div></article>`;
}

// Cross sections measured from smooth VolumeDoll Calf + PreviewThigh in the rest pose.
const sections=[
  [.15,.150,.045,.053,.060],[.24,.150,.045,.057,.065],[.45,.150,.045,.074,.081],
  [.61,.150,.045,.081,.085],[.70,.150,.045,.075,.079]
];
function crossSection(y){
  let hi=1;
  while(hi<sections.length-1&&sections[hi][0]<y)hi++;
  const a=sections[hi-1],b=sections[hi],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
  return a.slice(1).map((v,i)=>T.MathUtils.lerp(v,b[i+1],t));
}

function sleeveGeometry(p,side){
  const pos=[],uv=[],indices=[],n=64,rows=30,low=p.lower/100,high=p.upper/100;
  function ring(y,t,inner){
    const [center,z,rx,rz]=crossSection(y);
    const clearance=.003+(inner?0:p.thickness/1000);
    const flare=1+(p.flare-1)*Math.pow(1-t,3);
    for(let j=0;j<=n;j++){
      const a=2*Math.PI*j/n;
      pos.push(side*center+(rx*flare+clearance)*Math.sin(a),y,z+(rz*flare+clearance)*Math.cos(a));
      uv.push(j/n,t);
    }
  }
  for(let i=0;i<=rows;i++)ring(T.MathUtils.lerp(low,high,i/rows),i/rows,false);
  for(let i=rows;i>=0;i--)ring(T.MathUtils.lerp(low,high,i/rows),i/rows,true);
  const count=2*(rows+1);
  for(let r=0;r<count;r++)for(let j=0;j<n;j++){
    const a=r*(n+1)+j,b=((r+1)%count)*(n+1)+j;
    indices.push(a,a+1,b,b,a+1,b+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

function stripeTexture(colors){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=colors[0];ctx.fillRect(0,0,256,512);
  const bands=[[.02,.012,4],[.034,.018,1],[.12,.045,1],[.17,.013,4],[.25,.055,2],[.312,.009,4],
    [.40,.07,1],[.49,.014,4],[.56,.055,3],[.623,.01,5],[.67,.016,1],[.72,.024,2],[.86,.022,4],[.955,.012,2]];
  for(const [start,width,color] of bands){
    ctx.fillStyle=colors[color];ctx.fillRect(0,512*start,256,512*width);
  }
  for(const y of [73,141,446])for(let x=0;x<256;x+=16){
    ctx.fillStyle=colors[y===141?0:1];ctx.beginPath();ctx.moveTo(x,y);
    ctx.lineTo(x+4,y-4);ctx.lineTo(x+8,y);ctx.lineTo(x+4,y+4);ctx.fill();
  }
  ctx.fillStyle='rgba(255,255,255,.09)';
  for(let y=0;y<512;y+=3)ctx.fillRect(0,y,256,1);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=T.RepeatWrapping;texture.repeat.x=2;return texture;
}

export async function mountLegWarmers(root,signal){
  const stage=root.querySelector('[data-leg-stage]');
  const params=Object.fromEntries(controls.map(([key,,,,,value])=>[key,value]));
  const colors=palette.map(([,color])=>color);
  bindRecipe(root,signal,()=>({id:'leg-warmers',parameters:{...params,colors}}));
  const sleeves=new T.Group();let viewer,material;
  function reshape(){
    for(const mesh of sleeves.children){mesh.geometry.dispose();mesh.geometry=sleeveGeometry(params,mesh.userData.side);}
    viewer?.invalidate();
  }
  function sync(key,value){
    params[key]=value;
    if(key==='length'){
      params.lower=Math.min(params.lower,70-value);params.upper=params.lower+value;
    }else if(key==='upper')params.lower=Math.min(params.lower,value-8);
    else if(key==='lower')params.upper=Math.max(params.upper,value+8);
    params.length=params.upper-params.lower;
    for(const [id,,,,,,unit] of controls){
      const input=root.querySelector('[data-leg="'+id+'"]');
      input.value=params[id];input.nextElementSibling.value=params[id]+' '+unit;
    }
    reshape();
  }
  root.addEventListener('input',({target})=>{
    if(target.dataset.leg)sync(target.dataset.leg,target.valueAsNumber);
    else if(target.hasAttribute('data-leg-color')){
      colors[Number(target.dataset.legColor)]=target.value;
      if(material){material.map.dispose();material.map=stripeTexture(colors);viewer?.invalidate();}
    }
  },{signal});
  try{
    const {mountViewer}=await import('../viewer.js');if(signal.aborted)return;
    viewer=mountViewer(stage,{root:stage,modelUrl:'/experience/profile-granddaughter.glb',staticPose:true,initialYaw:12,
      target:new T.Vector3(0,.44,.04),portraitHeight:.94,prepareModel(model){
        model.traverse(mesh=>{if(mesh.isMesh && !/^(LegMannequin|Calf|PreviewThigh|FlatSole|ShoeUpper)\d*$/.test(mesh.name))mesh.visible=false;});
        material=new T.MeshBasicMaterial({map:stripeTexture(colors),side:T.DoubleSide});
        for(const side of [-1,1]){
          const mesh=new T.Mesh(sleeveGeometry(params,side),material);mesh.userData.side=side;sleeves.add(mesh);
        }
        model.add(sleeves);
      },onError:error=>{stage.textContent='预览加载失败：'+error.message;}
    });
    signal.addEventListener('abort',()=>viewer.cleanup(),{once:true});
  }catch(error){if(!signal.aborted)stage.textContent='预览加载失败：'+error.message;}
}

