import {parameterAxis} from './parameter-axis.js';
import {seedFields,seedParams} from './seeds.js';

export function seedPanel(bead){
  const p=seedParams(bead);
  return `<div class="cz-panel seed-panel">
    <div class="cz-head">种子质感</div>
    ${Object.entries(seedFields).map(([key,[label,min,max]])=>
      parameterAxis({field:`data-seed-field="${key}"`,label,min,max,value:Math.round(p[key]*100)})
    ).join('')}
  </div>`;
}

export function seedInput(bead,input){
  const field=input?.dataset?.seedField;
  if(!field||!Object.hasOwn(seedFields,field))return bead;
  if(!input.validity?.valid||!Number.isFinite(input.valueAsNumber))return bead;
  const value=Math.round(Math.max(0,Math.min(100,input.valueAsNumber)))/100;
  const next={...bead,[field]:value};
  if(field==='gloss'){
    const finish=bead.finish?structuredClone(bead.finish):null;
    if(finish){
      const output=finish.nodes?.find(n=>n.type==='surface');
      if(output){
        if(!output.links?.roughness)output.values.roughness=Math.max(.04,1-value);
        next.finish=finish;
      }else if(finish.surface){
        finish.surface.roughness=Math.max(.04,1-value);
        next.finish=finish;
      }
    }
  }
  return next;
}

export function syncSeed(panel,bead){
  const p=seedParams(bead);
  for(const input of panel.querySelectorAll('[data-seed-field]')){
    const key=input.dataset.seedField;
    if(!Object.hasOwn(seedFields,key))continue;
    const pct=Math.round(p[key]*100);
    input.value=String(pct);
    const reading=input.closest('.bead-axis')?.querySelector('[data-axis-value]');
    if(reading&&reading.value!==String(pct))reading.value=String(pct);
  }
}
