import {clothRecipe,clothSvg,cloths,readCloth,vocabulary} from './masi.js';
import {packRecipe} from '../recipe-node.js';

export function mountCloth({root,frame,shelf,signal,notice,download},initial){
 let r=readCloth(initial);
 const combos=(list,selected)=>list.map(([v,name])=>'<option value="'+v+'" '+(selected===v?'selected':'')+'>'+name+'</option>').join('');
 const options=cloths.map(c=>[c.id,c.name]);
 const label=id=>cloths.find(c=>c.id===id).name;
 frame(`<div class="ss-editor fabric-plan"><main class="ss-stage"><div class="fabric-preview"></div></main>
 <aside class="ss-side"><header><h2>布幅</h2><a href="#/asset/WW-PAT-MASI">馆图对照</a></header><div class="ss-body"></div></aside>
 <footer class="ss-foot"><a href="#/experience/sansheng">连续纹样</a><button data-do="json">配方 JSON</button><button data-do="svg">SVG</button><button data-do="save">存入抽屉</button></footer></div>`);
 const host=root.querySelector('.fabric-plan'),body=host.querySelector('.ss-body');
 function render(){
  const selector=(k,t,list)=>'<label>'+t+'<select name="'+k+'">'+combos(list,r[k])+'</select></label>';
  const numeric=(k,t,a,b,s)=>'<label>'+t+'<input type="range" name="'+k+'" min="'+a+'" max="'+b+'" step="'+s+'" value="'+r[k]+'"><input type="number" name="'+k+'" min="'+a+'" max="'+b+'" step="'+s+'" value="'+r[k]+'"></label>';
  const motifs=Object.entries(vocabulary).map(([k,[name]])=>[k,name]);
  body.innerHTML=selector('id','主幅',options)+numeric('w','长 cm',5,600,.1)+numeric('h','宽 cm',5,600,.1)+
   '<hr>'+selector('edge','围边',motifs)+numeric('border','边宽比例',.2,2,.01)+selector('motif','主花',motifs)+numeric('count','重复密度',.4,3,.1)+
   '<label>配色'+r.colors.map((c,i)=>'<input type="color" aria-label="'+['布底','墨色','红土'][i]+'" name="color'+i+'" value="'+c+'">').join('')+'</label><hr>'+
   selector('axis','拼接',[['h','横向'],['v','纵向'],['d','斜接']])+
   r.panels.slice(1).map((id,i)=>'<label>第 '+(i+2)+' 幅<select name="piece'+i+'">'+combos(options,id)+'</select><button data-remove="'+i+'">移除</button></label>').join('')+
   (r.panels.length>1?numeric('join','接缝 cm',0,1,.05):'')+
   (r.panels.length<8?'<button data-do="add">拼入一幅</button>':'')+' <button data-do="reset">恢复原配方</button>';
  paint();
 }
 function paint(){host.querySelector('.fabric-preview').innerHTML=clothSvg(r)}
 host.addEventListener('input',e=>{
  const {name:k,value:v,type}=e.target;
  if(!k||v==='')return;
  if(k==='id'){r=clothRecipe(v);return render()}
  if(k.startsWith('color'))r.colors[+k.slice(-1)]=v;
  else if(k.startsWith('piece'))r.panels[1+Number(k.slice(-1))]=v;
  else r[k]=['range','number'].includes(type)?Number(v):v;
  r=readCloth(r);
  if(type==='range'||type==='number')for(const el of body.querySelectorAll('[name="'+k+'"]'))if(el!==e.target)el.value=r[k];
  paint();
 },{signal});
 host.addEventListener('change',e=>{if(e.target.type==='number')e.target.value=r[e.target.name]},{signal});
 host.addEventListener('click',e=>{
  const {do:cmd,remove}=e.target.dataset;
  const name=label(r.id)+' · '+r.w+' × '+r.h+' cm';
  if(remove!==undefined)r.panels.splice(+remove+1,1);
  else if(cmd==='add')r.panels.push(r.id);
  else if(cmd==='reset')r=clothRecipe(r.id);
  else if(cmd==='save'){shelf.put({name,kind:'drawing',payload:structuredClone(r)});return notice('已存入抽屉')}
  else if(cmd==='svg')return download(name+'.svg',clothSvg(r),'image/svg+xml');
  else if(cmd==='json')return download(name+'.node.json',packRecipe({name,payload:r}));
  else return;
  render();
 },{signal});
 render();
}
