import {websiteCode} from './website-code.js';
// Catalog entries live below their section, alongside its category pages.
export const researchEntryHref = ({kind,id}) =>
  '#/research/'+kind+'/entries/'+encodeURIComponent(id);

export function researchCode({kind,id}){
  if(kind==='websites')return websiteCode(id);
  if(/^WW-/i.test(id))return id.toUpperCase();
  const key=id.toUpperCase().replace(/[^A-Z0-9]+/g,'-').replace(/^-|-$/g,'');
  return key?'WW-R-'+key:'';
}
