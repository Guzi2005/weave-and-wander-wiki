// node tools/sample-kaised.mjs E:/WW-NeDO/poses.json
import {readFileSync,writeFileSync} from 'node:fs';
import {GLTFLoader} from '../public/vendor/three/addons/loaders/GLTFLoader.js';
import {buildEstonianBlouse} from '../public/library/estonian-model.js';
import {moveShoulder} from '../public/library/shoulder-motion.js';

const data=readFileSync(new URL('../public/experience/profile-granddaughter.glb',import.meta.url));
const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
const shirt=buildEstonianBlouse();
scene.add(shirt);
const cloth=shirt.userData;
const frames=[];
for(let i=0;i<=15;i++){
  for(const side of ['L','R']){
    const arm=scene.getObjectByName('UpperArm'+side);
    arm.rotation.z=(side==='L'?-1:1)*(.21+i*Math.PI/60);
    moveShoulder(arm,scene.getObjectByName('Forearm'+side));
  }
  if(!i)cloth.bindCloth(scene);
  for(let j=0;j<(i?10:40);j++)cloth.advance(1/60);
  frames.push(cloth.clothSample().positions);
}
const {links,pinned}=cloth.clothSample();
console.log(frames.length,pinned.length,links.length/4);
writeFileSync(process.argv[2],JSON.stringify({frames,links,pinned}));
