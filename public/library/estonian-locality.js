export const estoniaHref='#/region/world-233';
export const parishPrefix='world-233-parish-';
export const parishHref=key=>'#/region/'+parishPrefix+key;
export const simunaHref=parishHref('simuna');
export const simunaParts=['simuna-hat','simuna-braid','simuna-beads','kaised','kirivoo','simuna-apron','estonian-skirt'];

export function estonianTags(simuna){
  return `<a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="${estoniaHref}">爱沙尼亚</a>`+
    (simuna?`<a class="ap-bookmark-tag ap-community-tag" data-primary-tag href="${simunaHref}">Simuna 教区</a>`:'');
}

export function estonianLocator(simuna){
  const label=simuna?'Simuna 教区在爱沙尼亚的位置':'爱沙尼亚历史教区';
  return `<template data-source-site><div class="rm-toc-site"><small>${label}</small>
    <a href="${simuna?simunaHref:estoniaHref+'?layer=parishes'}">
      <img style="display:block;width:100%;height:auto" width="380" height="250" src="/library/estonia-parishes.svg${simuna?'#simuna':''}" alt="${label}（1917 年以前）">
    </a></div></template>`;
}
