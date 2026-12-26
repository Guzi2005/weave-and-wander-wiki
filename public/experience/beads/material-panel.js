import {MATERIALS} from './recipe.js';
import {TYPES,SURFACE} from './graph.js';
import {stamp} from './controls.js';
import {materialStyles,applyMaterialStyle} from './material-styles.js';
import {escapeText as esc} from './library.js';

// Only expose controls that feed the current output. A wired input belongs to
// the graph: changing a slider must never disconnect a user-authored link.
export function materialFields(bead){
  const {nodes}=bead.finish,output=nodes.find(n=>n.type==='surface');
  const seen=new Set(),colors=[],textures=[],surface=[];
  let hasBase=false;
  function walk(node){
    if(seen.has(node))return;
    seen.add(node);
    const type=TYPES[node.type],controls=[];
    for(const [key,f] of Object.entries(type.fields)){
      if(node.links[key]){
        walk(nodes.find(n=>n.id===node.links[key]));
        continue;
      }
      const value=node.values[key],id=node.id+':'+key;
      if(f.color){
        if(value==='base'){
          if(!hasBase)colors.unshift({id,label:'主色',value:bead.color});
          hasBase=true;
        }else{
          const mask=nodes.find(n=>n.id===node.links.factor);
          const label=mask?TYPES[mask.type].name:node.type==='surface'?'主色':f.name;
          colors.push({id,label,value});
        }
      }else if(node===output){
        if(SURFACE[key]||key==='strength'&&node.links.bump){
          if(['metal','nacre','glow'].includes(key)&&!value&&
            !(key==='metal'&&bead.material==='metal')&&!(key==='nacre'&&['pearl','resin'].includes(bead.material))&&
            !(key==='glow'&&bead.material==='plastic'))continue;
          surface.push({id,label:SURFACE[key]??f.name,value});
        }
      }else if(type.group==='texture')controls.push({id,label:f.name,value});
    }
    if(controls.length)textures.push({label:type.name,controls});
  }
  walk(output);
  return {colors,surface,textures};
}

function slider({id,label,value}){
  const scale=id.endsWith(':scale'),max=scale?24:id.endsWith(':transmit')?150:100;
  const v=Number((value*(scale?1:100)).toFixed(2));
  return `<label class="ml-slider"><span>${label}</span>
    <input data-material-field="${id}" type="range" aria-label="${label}" min="${scale?.5:0}" max="${max}" step="${scale?.1:Number.isInteger(v)?1:.01}" value="${v}">
    <output>${v}${scale?'×':'%'}</output></label>`;
}
export function materialSettings(bead){
  const {colors,surface,textures}=materialFields(bead);
  return `<div class="ml-tints">${colors.map(({id,label,value})=>
    `<label><input type="color" aria-label="${label}" data-material-field="${id}" value="${value}"><span>${label}</span></label>`).join('')}</div>
    ${surface.map(slider).join('')}
    ${textures.map(group=>`<fieldset><legend>${group.label}</legend>${group.controls.map(slider).join('')}</fieldset>`).join('')}`;
}

export function materialPanel(bead,current,original){
  const material=bead.material;
  const styles=materialStyles[material];
  const choices=original?[{id:'original',name:'原样',bead:original},...styles]:styles;
  return `<div class="ml-blocks" role="group" aria-label="材质类别">${Object.entries(MATERIALS).map(([key,name])=>
    `<button data-material="${key}" aria-pressed="${key===material}">${name}</button>`).join('')}</div>
    <div class="ml-finishes" role="group" aria-label="${MATERIALS[material]}样式">${choices.map(s=>
      `<button data-style="${s.id}" aria-pressed="${current===s.id}" title="${esc(s.name)}">
        ${stamp({...s.bead,shape:'round',form:undefined,angle:0},'finish-'+s.id,1.31)}
        <span>${esc(s.name)}</span></button>`).join('')}</div>
    <div class="ml-settings">${materialSettings(bead)}</div>`;
}

// Keep edits local to this workpiece. Moving between materials restores the
// last finish, but the shape and dimensions always come from the current bead.
export function materialRack(){
  const drafts=new Map(),last=new Map(),originals=new Map();
  let current;
  return {
    reset(bead,source){
      drafts.clear();last.clear();originals.clear();
      const row=materialStyles[bead.material].find(s=>s.id===source?.id);
      current=row?.id??'original';
      if(!row)originals.set(bead.material,structuredClone(bead));
    },
    panel(bead){return materialPanel(bead,current,originals.get(bead.material));},
    select(state,material,id){
      const {bead}=state,previous=bead.material;
      id??=last.get(material)??materialStyles[material][0].id;
      if(previous===material&&current===id)return state;
      drafts.set(previous+'/'+current,{...state,bead:structuredClone(bead)});
      last.set(previous,current);
      const sample=drafts.get(material+'/'+id)??materialStyles[material].find(s=>s.id===id);
      current=id;
      return {bead:applyMaterialStyle(bead,sample),source:sample.source??null,name:sample.name};
    }
  };
}
