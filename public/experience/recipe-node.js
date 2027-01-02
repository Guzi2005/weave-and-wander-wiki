import {parseUnit} from './pattern/unit.js';
import {parseRibbon} from './ribbon/model.js';
import {parsePattern} from './sansheng/recipe.js';
import {parseColorSet} from './swatches.js';
import {parsePalette} from './skirt-model.js';
import {parseBead} from './beads/recipe.js';
import {validateProject} from './plaid/weave.js';

// Only these portable editors can be invoked by a workshop node. A package
// carries data, never a URL, a script or an entry in the cultural catalogue.
import {parseWeave} from './beads/weave-model.js';
import {readCloth} from './sansheng/masi.js';
import {buttonParams} from './beads/button.js';
import {parseAtles} from './atles/fabric.js';
import {readLayout} from './fabric-layout/model.js';
const recipes=new Map([
  ['ww-fabric-layout',['fabric-layout','drawing',readLayout]],
  ['ww-atles',['atles','drawing',parseAtles]],
  ['ww-button',['material-lab','drawing',buttonParams]],
  ['ww-cloth',['sansheng','drawing',readCloth]],
  ['ww-motif',['pattern','drawing',parseUnit]],
  ['ww-ribbon',['ribbon','drawing',parseRibbon]],
  ['ww-bead-weave',['beads','drawing',parseWeave]],
  ['ww-color-set',['swatches','palette',parseColorSet]],
  ['ww-stripe-palette',['palette','palette',parsePalette]],
  ['ww-tessellation',['sansheng','drawing',parsePattern]],
  ['ww-plaid',['plaid','drawing',p=>({schema:p.schema,version:1,project:validateProject(p.project)})]],
  ['ww-bead-material',['material-lab','drawing',p=>({schema:p.schema,version:1,bead:parseBead(p.bead)})]]
]);
export const recipeEditor=payload=>recipes.get(payload?.schema)?.[0];

export function readRecipe(payload){
  const spec=recipes.get(payload?.schema);
  if(!spec||payload.version!==1)throw Error('不支持的工坊配方或版本。');
  const [editor,kind,parse]=spec;
  return {editor,kind,payload:parse(payload)};
}
export function packRecipe(row){
  const {editor,payload}=readRecipe(row.payload);
  return {schema:'ww-node-recipe-v1',id:'workshop-'+editor,label:row.name,model:'workshop',parameters:payload};
}
export function unpackRecipe(node){
  if(node?.schema!=='ww-node-recipe-v1'||node.model!=='workshop'||typeof node.label!=='string'||!node.label.trim())
    throw Error('请导入工坊配方节点。');
  const {editor,kind,payload}=readRecipe(node.parameters);
  if(node.id!=='workshop-'+editor)throw Error('节点与配方类型不一致。');
  return {name:node.label.trim().slice(0,100),kind,payload};
}
