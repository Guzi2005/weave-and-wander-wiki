import {researchEntryHref} from '../public/library/research-routes.js';

export function contributionList(ledger,records,researchResources=[]) {
  function entries(kind) {
    return (ledger?.[kind] || []).flatMap(({id,resource})=>{
      const research=resource==='research';
      const record=(research?researchResources:records).find(row=>row.id===id);
      if (!record) return [];
      return [{title:record.title,href:research?researchEntryHref(record):'#/record/'+encodeURIComponent(id)}];
    });
  }
  return {created:entries('created'),revised:entries('revised')};
}
