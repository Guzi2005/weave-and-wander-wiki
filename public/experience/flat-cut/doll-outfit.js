// Doll wardrobe adapters for the flat-cut preview. Each piece reuses the
// profile-page builders and is returned as a world-space group the caller
// adds to the scene as a sibling of the doll GLB (never under the model).
import * as T from '../../vendor/three/build/three.module.js';
import {buildAduHat,aduOptions} from '../../library/adu-hat.js';
import {wornWarmHat} from '../../library/warm-hat-model.js';
import {buildFez,fezLooks} from '../../library/fez-model.js';
import {buildPovoynik} from '../../library/sarafan-ensemble.js';
import {buildBeret,beretDefaults,updateHatPhysics} from '../../library/beret-model.js';
import {buildBraidAssembly} from '../../library/braid-assembly.js';
import {braidMaterial,matchBraidHair} from '../../library/avatar-flat.js';
import {createBraidMotion} from '../../library/braid-motion.js';
import {hairContact} from '../../library/hair-contact.js';
import {wardrobeBraid} from '../../library/profile-wardrobe-nodes.js';
import {uaDress,beltId,settings as uaSettings} from '../../library/ua-dress.js';
import {buildNmp} from '../../library/nmp-model.js';
import {estonianOutfit,fitPastlad} from '../../library/estonian-model.js';

const HAIR_NAME=/^(LowBun\d*|_MeshInstance3D_8)$/;
const baseHairCache=new WeakMap();
function baseHair(model){
  let list=baseHairCache.get(model);
  if(!list){
    list=[];
    model.traverse(n=>{if(n.isMesh&&HAIR_NAME.test(n.name))list.push({mesh:n,visible:n.visible})});
    baseHairCache.set(model,list);
  }
  return list;
}

function restoreBaseHair(model){
  for(const h of baseHair(model))h.mesh.visible=h.visible;
}

// Called by the preview after every visibility change. A non-null group is a
// visible, worn adapter group; null means the slot is empty. A hat or a braid
// that replaces the base style hides the doll's own buns; the cap stays.
export function syncDollHead(model,hatGroup,hairGroup){
  if(!model)return;
  const hide=Boolean(hatGroup)||Boolean(hairGroup?.userData.replacesHair);
  for(const h of baseHair(model))h.mesh.visible=h.visible&&!hide;
}

function disposeSubtree(node){
  if(!node)return;
  node.removeFromParent();
  const geos=new Set(),mats=new Set(),texs=new Set();
  node.traverse(child=>{
    if(!child.isMesh&&!child.isLine)return;
    if(child.isInstancedMesh)child.dispose();
    if(child.geometry)geos.add(child.geometry);
    for(const m of [].concat(child.material||[])){
      if(!m)continue;
      for(const val of Object.values(m))if(val?.isTexture)texs.add(val);
      mats.add(m);
    }
  });
  for(const g of geos)g.dispose();
  for(const m of mats)m.dispose();
  for(const t of texs)t.dispose();
}


export const formHats=new Set(['fez','beret']);
function buildHat(style){
  if(style==='yi-adu-hat')return buildAduHat(aduOptions({}));
  if(style==='beret'){
    const mesh=buildBeret({...beretDefaults});
    mesh.scale.setScalar(.975);
    mesh.position.set(-.06,-.034,-.023);
    return mesh;
  }
  if(style==='fez')return buildFez({...fezLooks.red,tassel:true});
  if(style==='povoynik'){
    const hat=buildPovoynik();
    hat.position.sub(new T.Vector3(0,2.004,.035));
    return hat;
  }
  if(['manchu-warm','mongol-warm','jobawi'].includes(style))return wornWarmHat(style,{color:'',knotColor:''});
  return null;
}

export function dollPiece(model,slot,style){
  if(!model||!style)return null;
  const group=new T.Group();
  group.name='DollOutfit:'+slot+':'+style;
  const head=slot==='hat'||slot==='braidStyle'?model.getObjectByName('Head'):null;
  const lastHead=new T.Matrix4();
  let inner=null,restore=()=>{};

  if(head){
    restore=()=>restoreBaseHair(model);
    const followHead=()=>{
      head.updateWorldMatrix(true,false);
      if(head.matrixWorld.equals(lastHead))return false;
      lastHead.copy(head.matrixWorld);
      head.matrixWorld.decompose(group.position,group.quaternion,group.scale);
      return true;
    };
    followHead();
    if(slot==='hat'){
      const hat=buildHat(style);
      if(!hat){restoreBaseHair(model);return null}
      // These hat builders use the doll's head pivot. Map that frame to
      // the measured crown and temple line of the fixed dress form.
      const form=model.userData.form;
      if(form){
        const seat=new T.Group(),eye=head.getObjectByName('Sclera').position;
        const male=form.kind==='male';
        seat.scale.set(male?.337:.313,.361,male?.41:.382);
        seat.position.set(0,eye.y+.044-.415*seat.scale.y,eye.z-(male?.066:.062));
        seat.add(hat);group.add(seat);
      }else group.add(hat);
      inner=(dt,turn,reset)=>{
        let moved=followHead();
        if(hat.userData.advance?.(dt,0,turn,{reset}))moved=true;
        if(updateHatPhysics(hat,dt,turn))moved=true;
        return moved;
      };
    }else{
      group.userData.replacesHair=style!=='default';
      if(style!=='default'&&style!=='none'){
        const variant=wardrobeBraid(style);
        if(!variant){restoreBaseHair(model);return null}
        const p={...variant.parameters};
        const cap=model.getObjectByName('HairCap');
        const painted=[].concat(cap?.material||[]).filter(m=>m.isMeshBasicMaterial).map(m=>[m,'#'+m.color.getHexString()]);
        if(p['发色'])matchBraidHair(model,p['发色']);
        restore=()=>{
          for(const [m,hex] of painted)m.color.set(hex);
          restoreBaseHair(model);
        };
        const geo=buildBraidAssembly(p);
        const mesh=new T.Mesh(geo,braidMaterial());
        mesh.name=p.style==='crown'?'WardrobeCrownBraid':'WardrobeFamilyBraid';
        group.add(mesh);
        const motion=createBraidMotion(geo,p);
        const contact=geo.userData.hairMotionRanges?.length||geo.userData.ribbonMotion?.length
          ?{matrix:new T.Matrix4(),twist:()=>0}:null;
        let env,lastYaw;
        const matrix=new T.Matrix4();
        inner=(dt,turn,reset)=>{
          let hairTurn=turn;
          const yaw=head.rotation.y,delta=yaw-(lastYaw??yaw);
          if(!reset)hairTurn+=Math.atan2(Math.sin(delta),Math.cos(delta));
          lastYaw=yaw;
          let moved=followHead();
          if(contact){
            env??=hairContact(model,head,model.getObjectByName('Spine'),true);
            env.update();
            group.updateMatrixWorld(true);
            matrix.copy(model.matrixWorld).invert().multiply(mesh.matrixWorld);
            if(contact.environment!==env||!contact.matrix.equals(matrix)){
              contact.environment=env;
              contact.matrix.copy(matrix);
              motion.setContact(contact);
            }
            contact.headYaw=yaw;
          }
          if(motion.advance(dt,hairTurn,{reset}))moved=true;
          return moved;
        };
      }else inner=()=>followHead();
    }
  }else if(slot==='shoes'){
    if(style!=='pastlad')return null;
    const outfit=estonianOutfit({shoes:'pastlad',sockLength:'none'});
    fitPastlad(outfit,model);
    group.add(outfit);
    inner=(dt,turn,reset)=>outfit.userData.advance?.(dt,turn,reset)||false;
  }else if(slot==='kraika'){
    if(!['woven-belt',beltId].includes(style))return null;
    const piece=style==='woven-belt'?uaDress('woven-belt',uaSettings({}),'wrapped'):uaDress(beltId,uaSettings({}),4);
    piece.userData.cloth?.setSkirt?.(true);
    group.add(piece);
    inner=(dt,turn,reset)=>piece.userData.advance?.(dt,turn,reset)||false;
  }else if(slot==='barkBelt'){
    if(style!=='bark-belt')return null;
    group.add(buildNmp('bark-belt',{}));
  }else return null;

  let alive=true;
  return {group,advance(dt,turn,reset){
    if(!alive)return false;
    return inner?.(dt,turn,reset)||false;
  },dispose(){
    if(!alive)return;
    alive=false;
    restore();
    disposeSubtree(group);
  }};
}
