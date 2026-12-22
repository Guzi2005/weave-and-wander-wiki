import fs from 'node:fs';
import {buildTuft,tasselSpecs,tasselDefaults} from '../public/library/tassel-page.js';
import {buildHeroBand,heroOptions} from '../public/library/hero-band.js';
import {wearableGLB} from '../public/library/garment-patterns-model.js';
const dir='public/assets/node-styles/',file=dir+'manifest.json';
const db=JSON.parse(fs.readFileSync(file));
function save(id,label,model,parameters,group,generator,source={}){
  const recipe={schema:'ww-node-recipe-v1',id,label,model,generator,parameters};
  fs.writeFileSync(dir+id+'.json',JSON.stringify(recipe,null,2)+'\n');
  fs.writeFileSync('public/assets/models/'+model+'.glb',Buffer.from(wearableGLB(group,id,parameters)));
  let e=db.entries.find(e=>e.id===id);
  if(!e){e={id,label,model,group:'ethnic-accessories',image:'/assets/node-styles/'+id+'.webp',recipe:'/assets/node-styles/'+id+'.json'};db.entries.push(e);}
  Object.assign(e,{parameters},source);
}
save('yi-hero-band','英雄带','yi_hero_band',heroOptions(),buildHeroBand(),'public/library/hero-band.js:buildHeroBand');
for(const s of tasselSpecs)save(s.id,s.title,s.id.replace('-','_'),tasselDefaults(s),buildTuft(s).group,'public/library/tassel-page.js:buildTuft',
  {parent_style:s.host,...(s.id==='hero-tassel'?{record_id:'WW-HERO-003'}:{})});
// Keep hand-formatted entries elsewhere in the manifest intact.
const source=fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
const original=JSON.parse(source);
let output=source;
for(const e of db.entries){
  const old=original.entries.find(v=>v.id===e.id);
  if(JSON.stringify(old)===JSON.stringify(e))continue;
  const format=v=>JSON.stringify(v,null,2).replaceAll('\n','\n    ');
  if(old){
    if(!output.includes(format(old)))throw Error('Check manifest formatting: '+e.id);
    output=output.replace(format(old),format(e));
  }else{
    const end=output.lastIndexOf('\n  ]');
    if(end<0)throw Error('Missing entries array');
    output=output.slice(0,end)+',\n    '+format(e)+output.slice(end);
  }
}
fs.writeFileSync(file,output);
