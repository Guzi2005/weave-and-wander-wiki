import {skinStaticArmMeshesToHost} from './umbrella-hold.js';

// The five Blender exports use the game's neutral pose but omit its skeleton.
// Keep the original GLBs intact and attach only complete outfits in the viewer.
export function rigLhasa(model,donor){
 const root=donor.getObjectByName('Root');
 const pieces=model.children.slice();
 for(const piece of pieces){
   if(/^LhasaShirtSleeve/.test(piece.name)){
     // Multi-material cuffs are groups of separately exported primitives.
     piece.traverse(m=>{if(m.isMesh&&m!==piece)m.name=piece.name+'-'+m.name});
   }
 }
 skinStaticArmMeshesToHost(model,donor);
 model.add(root);
 for(const piece of pieces){
   const name=piece.name.replace(/00[2-5]$/,'');
   if(name==='LhasaSkirtWrap'){piece.name=name;continue}
   if(/^LhasaShirtSleeve/.test(name))continue;
   const side=name.endsWith('2')?'R':'L';
   const bone=/^Mitten/.test(name)?'Hand'+side
     :/^PreviewThigh/.test(name)?'Thigh'+side
     :/^Calf/.test(name)?'Shin'+side
     :/^(ShoeUpper|FlatSole)/.test(name)?'Foot'+side
     :/^(Neck|Lhasa(Shirt|Sash|Neck|Skirt))/.test(name)?'Spine':'Head';
   root.getObjectByName(bone).attach(piece);
 }
}
