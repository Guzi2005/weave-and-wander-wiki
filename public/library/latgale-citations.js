import {paragraphNote} from './web-reference.js';
import {garmentPlace} from './latgale-places.js';
import {textileIntro} from './latgale-museums.js';
import {esc} from './region-entry-cards.js';

export function garmentEvidence(record){
  const {id,museumObject:o}=record;
  const n=o.nmkk;
  const ref={...record.source,section:'馆藏号、年代、地点与材料 · '+o.objectId+' · 修订 '+o.sourceRevision};
  const row=(key,value,source,html=esc(value))=>'<p>'+html+paragraphNote(id+'-'+key,source,value)+'</p>';
  const parts=[];
  if(n){
    const entry=record.citations.find(c=>c.url===n.url);
    const refFor=section=>({...entry,section});
    const fields=[];
    if(n.maker)fields.push('作者栏著录 '+n.maker);
    if(n.manufacture)fields.push('制作地为 '+n.manufacture);
    if(n.years)fields.push('制作时间为 '+n.years.at(-1));
    if(n.dimensions)fields.push(n.dimensions);
    if(n.materials)fields.push('另记材料'+n.materials.join('、'));
    let metadata='';
    if(fields.length){
      const text=fields.join('，')+'。';
      const place=garmentPlace(n.map);
      const html=place?esc(text).replace(esc(n.manufacture),'<a href="'+esc(place.href)+'" title="'+esc(place.label)+'">'+esc(n.manufacture)+'</a>'):esc(text);
      metadata=row('nmkk-facts',text,refFor('作者、制作、材料与尺寸栏'),html);
    }
    const conflict=n.years&&n.years.includes('1950年')?row('date','Textilebase 将这件裙装的制作年代记作'+o.textileDate+'，与馆方记录不同，断代待考。',ref):'';
    parts.push('<section class="ap-detail-section" data-ai-section="'+id+':museum" data-origin-url="'+esc(n.url)+'" data-content-origin="translation"><h2>馆藏目录摘译</h2>'+
      '<blockquote class="entry-original" lang="lv">'+esc(n.original)+'</blockquote>'+row('translation',n.translation,entry)+'</section>');
    if(metadata||n.note)parts.push('<section class="ap-detail-section" data-ai-section="'+id+':catalogue" data-origin-url="'+esc(n.url)+'"><h2>馆方著录</h2>'+
      metadata+conflict+(n.note?row('notes',n.note,entry):'')+'</section>');
  }
  const skirt=o.group==='Q234';
  const group=skirt?'Skirts':'Shirts';
  const quote=skirt?'They represent festive wear of the local female peasants.':'They represent both festive and daily wear of the local female and male peasants.';
  const translation=skirt?'该组裙装为当地农家女性的节庆服饰。':'这组衬衫包括当地农家男女节庆和日常穿着的衣物。';
  const groupRef={author:'Textilebase',title:'Linked Open Datasets on Garments from the Latgale Region',section:group+' · 第 1 段',url:textileIntro+'#'+group,accessed:record.source.accessed};
  const detail=o.originalPlaces.join(' / ')+' · '+o.textileDate;
  const text=esc(o.originalPlaces.join(' / '))+' · '+esc(o.textileDate);
  parts.push('<section class="ap-detail-section" data-ai-section="'+id+':dataset" data-content-origin="translation" data-origin-url="'+esc(groupRef.url)+'"><h2>分集说明</h2>'+
    '<blockquote class="entry-original" lang="en">'+quote+'</blockquote>'+row('group',translation,groupRef)+
    row('record',detail,ref,'<a href="'+esc(ref.url)+'" target="_blank" rel="noopener noreferrer">'+esc(o.objectId)+'</a>　'+text)+'</section>');
  return parts.join('');
}
