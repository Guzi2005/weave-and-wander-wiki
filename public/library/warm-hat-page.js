import * as T from '../vendor/three/build/three.module.js';
import {hats,parts,wornWarmHat,buildWarmHat} from './warm-hat-model.js';
import {nodeDownloads,nodeActions,editorButton} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {wearableGLB} from './garment-patterns-model.js';
const notes={
  'manchu-warm':['10','满族','参照清宫黑貂便帽的平顶、红绒结、珠花和双飘带。文献称顶结为纽扣结，这里选用双线法示范，原件内部绳路仍待核实。','国立故宫博物院 · 黑貂便帽','https://digitalarchive.npm.gov.tw/Collection/Detail/67614?dep=U'],
  'mongol-warm':['02','蒙古族','帽沿分作四瓣，翻起后围住帽胎。顶上装的是布条包芯制成的 сампин。后方飘带的长度与配色为示意。','Монгол хэлний их тайлбар толь · жанжин малгай','https://mongoltoli.mn/dictionary/detail/55736'],
  jobawi:['09','朝鲜族','帽顶留空，帽侧下垂护耳。一串珠子跨过顶口，连接前后的结与穗。这里选用前五穗、后三穗的组合，可以替换两端的结式。','韩国国立民俗博物馆 · 조바위','https://folkency.nfm.go.kr/topic/detail/7180']
};
function editor(id){
  const {title,parts:enabled,color,knot}=hats[id],[code,ethnic,desc,source,url]=notes[id];
  const defaults={color,knotColor:'#b51e35',knotScale:1,flower:false,...Object.fromEntries(Object.keys(parts).map(k=>[k,enabled.includes(k)]))};
  function page(){
    return `<article class="shell-band-page">${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['帽子','#/asset/node-hats'],title)}
    <header class="ap-detail-heading"><h1>${title}</h1>${nodeActions(editorButton('knots?preset='+knot,'data-pattern'),nodeDownloads('data-warm-download'))}</header>
    <div class="mp-asset-links"><a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="#/ethnic/ethnic-${code}">${ethnic}</a></div>
    <div class="shell-band-editor outfit-editor"><div class="ap-stage" data-warm></div>
    <div class="outfit-fields"><fieldset><legend>组合</legend>
    ${Object.entries(parts).filter(([k])=>enabled.includes(k)||k==='fringe'&&id!=='jobawi').map(([k,name])=>`<label><input type="checkbox" name="${k}">${name}</label>`).join('')}
    </fieldset><label>帽色<input type="color" name="color"></label>
    <fieldset data-knot><legend>结饰</legend>
    ${id==='jobawi'?'<label><input type="checkbox" name="flower">改用菊花结</label>':''}
    <label>绳色<input type="color" name="knotColor"></label>
    <label>结体比例<input name="knotScale" type="range" min=".65" max="1.4" step=".05"><output></output></label>
    </fieldset><button type="button">还原</button><span role="status"></span></div></div>
    <section data-ai-section="node-${id}:assembly"><h2>帽饰组合</h2><p>${desc}</p>
    <a href="#/research/techniques/entries/hat-knots">帽饰结艺图解</a></section>
    <section data-ai-section="node-${id}:reference"><h2>参考资料</h2><a class="kn-source-card" href="${url}" rel="noopener" target="_blank">${source}</a></section></article>`;
  }
  async function mount(root,signal){
    const {mountViewer}=await import('../viewer.js');
    if(signal.aborted)return;
    const stage=root.querySelector('[data-warm]'),fields=root.querySelector('.outfit-fields');
    let params={...defaults},head,hat,viewer;
    function draw(){
      for(const el of fields.querySelectorAll('input')){
        if(el.type==='checkbox')el.checked=params[el.name];
        else el.value=params[el.name];
      }
      fields.querySelector('[data-knot]').hidden=!params.knot;
      fields.querySelector('output').value=params.knotScale;
      root.querySelector('[data-pattern]').hidden=!params.knot;
      root.querySelector('[data-pattern]').href='#/experience/knots?preset='+(params.flower?'gukhwa':knot);
      if(!head)return;
      hat?.removeFromParent();hat?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
      hat=wornWarmHat(id,params);head.add(hat);viewer?.invalidate();
    }
    fields.oninput=({target:e})=>{
      params[e.name]=e.type==='checkbox'?e.checked:e.type==='range'?+e.value:e.value;draw();
    };
    fields.querySelector('button').onclick=()=>{params={...defaults};draw();viewer.resetView();};
    for(const link of root.querySelectorAll('[data-warm-download]'))link.onclick=e=>{
      e.preventDefault();
      const ext=link.dataset.warmDownload,obj=buildWarmHat(id,params);
      for(const part of [...obj.children])if(!part.visible)part.removeFromParent();
      const data=ext==='glb'?wearableGLB(obj,id,params):JSON.stringify({schema:'ww-node-recipe-v1',id,parameters:params},null,2);
      const a=document.createElement('a');a.download=id+'.'+ext;a.href=URL.createObjectURL(new Blob([data]));a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    };
    draw();
    viewer=mountViewer(stage,{root:stage,staticPose:true,allowStatic:true,initialYaw:-18,
      portraitHeight:1.22,portraitMinWidth:1.23,target:new T.Vector3(0,2.4,0),
      prepareModel(model){
        model.traverse(m=>{if(/LowBun\d*|_MeshInstance3D_8/.test(m.name))m.visible=false;});
        const sun=new T.DirectionalLight(0xffeddf,2);sun.position.set(1.2,4,2.2);
        model.add(new T.HemisphereLight(0xfff7ef,0x847b76,1.75),sun);
        head=model.getObjectByName('Head');queueMicrotask(()=>{if(!signal.aborted)draw();});
      },
      onFrame(dt,yaw,turn){return hat?.userData.advance(dt,yaw,turn);},
      onError(){fields.querySelector('[role=status]').textContent='模特加载失败，请刷新重试。';}
    });
    signal.addEventListener('abort',()=>viewer.cleanup(),{once:true});
  }
  return {page,mount};
}
export const warmEditors=Object.keys(hats).map(id=>[id,editor(id)]);
