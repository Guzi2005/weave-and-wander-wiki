import {icon,appNames} from '../experience/app-icons.js';

export function patternHeading(heading,actions){
  return `<div class="ap-detail-heading by-heading">${heading}
    <nav class="by-actions" aria-label="纹样操作">${actions}</nav>
  </div>`;
}

export function patternTool(id,preset,label=appNames[id]){
  return `<a class="by-tool" href="#/experience/${id}?preset=${preset}" aria-label="${label}" title="${label}">${icon(id)}</a>`;
}

export function plaidTool(preset,sample){
  const label='在格纹编辑器打开';
  if(!sample)return patternTool('plaid',preset,label);
  return `<details class="ap-download-menu">
    <summary class="by-tool" aria-label="${label}" title="${label}">${icon('plaid')}</summary>
    <div class="ap-download-options">
      <a href="#/experience/plaid?preset=${sample}">三段织样</a>
      <a href="#/experience/plaid?preset=${preset}">中心格纹</a>
    </div>
  </details>`;
}
