import {mountNodeFitting} from './node-fitting.js';
import {applyLimisPictures} from './limis-pictures.js';
import {mountToolMaps} from './limis-tool-place.js';
import {applyCardPictures} from './card-catalog.js';
import {applyStampPictures} from './stamps/pictures.js';
import {withResearchPresets} from './research-presets.js';
import {decorateArchive} from './archive-badge.js';
import {authority,routeMapping} from './authority.js';
import {mountAuthority,mountSubjects} from './authority-view.js';
import {renderManagedTags} from './tag-rules.js';
import {joinBookmarks,addBookmarkMaps} from './bookmark-tags.js';
import {tagRows} from './entry-tags.js';
import {ethnicBranches} from './ethnic-branches.js';
import {readPageJSON} from './read-page-json.js';
import {geographicId,geography,recordHref} from './geography.js';
import {researchEntryHref} from './research-routes.js';
import {mountRelationEntry} from './relation-entry.js';
import {topicRoute,routeTopic} from './library-store.js';
import {createProjectPersistence} from './project-persistence.js';
import {createLibraryStore} from './library-store.js';
import {createLibraryModule} from './library-module.js';
import {LIBRARY_TAGS} from './tag-vocabulary.js';
import {createAssetPreview} from './asset-preview.js';
import {mountRegionMap} from './region-map.js';
import {createArticleToc} from './article-toc.js';
import {loadKnowledgeBase,readTagRoute,tagHref} from './knowledge-base.js';
// Old tabs can receive links from newer website records. Only a missing
// asset triggers a version check. Preserve the hash and never loop on a 404.
export async function recoverMissingAsset(node,hash,stillCurrent,win=window){
  const version=win.document.querySelector('meta[name="ww-library-version"]')?.content;
  if(!version)return;
  const status=node.querySelector('[role=status]');
  const fallback=status.textContent;
  status.textContent='正在核对图鉴版本…';
  try{
    const res=await win.fetch('/library-version.json',{cache:'no-store',signal:AbortSignal.timeout(5000)});
    const next=res.ok&&(await res.json()).version;
    if(!next||next===version||!/^library-wiki-[a-f0-9]{20}$/.test(next))return;
    if(!stillCurrent()||!node.isConnected||win.location.hash!==hash)return;
    const key='ww:asset-retry';
    const marker=JSON.stringify([hash,next]);
    if(win.sessionStorage.getItem(key)===marker)return;
    win.sessionStorage.setItem(key,marker);
    win.location.reload();
  }catch{
    status.textContent='暂时无法核对版本，请稍后刷新。';
    return;
  }finally{
    if(node.isConnected&&status.textContent==='正在核对图鉴版本…')status.textContent=fallback;
  }
}

export function createProjectLibrary(view,{readOnly=false,canEditTags=false,canEditPictures=canEditTags}={}){
 let instance=null,initPromise=null,host=null,latest=0,lastId=null,attached=false;
 async function initialize(){
  const [persistence,knowledge,covers]=await Promise.all([createProjectPersistence({readOnly}),loadKnowledgeBase(),readPageJSON('/api/section-edits',{cache:'no-store'},3500).catch(()=>[])]);
  applyStampPictures(covers);
  applyCardPictures(covers);
  applyLimisPictures(covers);
  // 和研究资料页一样保留动态导入，避免打包器把联想词库内联成独立副本。
  // 直达图像页时身份确认可能晚于资料加载，沿用同一内容权限的异步结果。
  void Promise.resolve(canEditPictures).then(async allowed=>{
    if(!allowed)return;
    const {catalogData}=await import('./catalog-options.js');
    const {catalogTargets}=await import('./catalog-targets.js');
    const {records,researchResources}=persistence.data,resources=withResearchPresets(researchResources);
    catalogData(records,resources,catalogTargets(records,resources,knowledge));
  }).catch(console.error);
  const store=createLibraryStore(persistence.data,{tags:LIBRARY_TAGS,readFiles:persistence.readFiles,storage:persistence.storage,entryTags:tagRows(covers),coverRows:covers});
  // The permission may resolve after a direct link to an asset starts loading.
  canEditTags=await Promise.resolve(canEditTags).catch(()=>false);
  Object.assign(store,{canEditTags,persistence:persistence.storage,readFiles:persistence.readFiles,saveFiles:persistence.saveFiles,onSave:persistence.onSave});await store.ready();
  const assets=createAssetPreview(store.data,{canEditTags,canEditPictures,sections:covers}),libraryView=createLibraryModule(store.data,knowledge,store),toc=createArticleToc(store.data.researchResources);
  return {persistence,store,assets,libraryView,toc,knowledge};
 }
 function idFor(hash){const path=hash.split('?')[0];if(/^#\/region\/world-[0-9]{3}\/adm1\/[a-z]{2}-[a-z0-9]+$/.test(path))return path.split('/')[2]+'-'+path.split('/').pop();const geo=geographicId(path);if(geo)return 'asset:'+geo;if(path==='#/contribute/library')return'contribute';if(['#/archive','#/assets'].includes(path))return'assets';if(path.startsWith('#/culture/'))return'culture:'+decodeURIComponent(path.slice(10));const match=/^#\/(?:asset|record)\/([^/]+)$/.exec(path);return match?'asset:'+decodeURIComponent(match[1]):readTagRoute(path);}
 async function render(hash,{switchView=false}={}){
  const token=++latest;attached=true;if(!instance&&!switchView)view.innerHTML='<p class="rm-note" role="status">正在加载资料库…</p>';
  try{
   instance=await(initPromise??=initialize());if(token!==latest||!attached)return;
   if(!host){host=document.createElement('div');host.id='region-module';}
   if(host.parentNode!==view)view.replaceChildren(host);
   if(!instance.mapReady){instance.mapReady=mountRegionMap(host,{nodes:instance.store.data.nodes,records:instance.store.data.records,knowledge:instance.knowledge,renderExtraArticle:id=>{const params=new URLSearchParams(location.hash.split('?')[1]);const content=instance.libraryView.render(id),asset=instance.assets.render(id,params.get('type'),params);return content??asset;},onArticleRendered:(id,root)=>{
     const mountArticleDetails=()=>{
       instance.libraryView.mount(id,root);
       mountAuthority(root,authority(id.replace(/^culture:/,'culture-')));
       renderManagedTags(root,location.hash,instance.store);
       const canonicalRecord=id.startsWith('asset:') && id.slice(6).replace(/^(?:images-|drawing-)/,'');
       if(canonicalRecord && instance.store.data.records.some(r=>r.id===canonicalRecord && r.record_type==='ensemble')){
         const anchor=document.createComment('ensemble links');
         root.append(anchor);
         mountEnsembleLinks(anchor,canonicalRecord,instance.store,instance.knowledge);
       }
       if(canonicalRecord && instance.store.data.records.some(r=>r.id===canonicalRecord)){
         const query=new URLSearchParams(location.hash.split('?')[1]);
         const href=id.startsWith('asset:images-')?'#/asset/'+id.slice(6):recordHref(canonicalRecord);
         const detail=query.has('no')&&query.has('slot')?{no:query.get('no'),slot:query.get('slot')}:
           query.has('media')?{media:query.get('media')}:null;
         mountRelationEntry(root,href+(detail?'?'+new URLSearchParams(detail):''));
       } else if(canonicalRecord && canonicalRecord.startsWith('node-')){
         const preset=new URLSearchParams(location.hash.split('?')[1]).get('preset');
         const href='#/asset/'+canonicalRecord;
         mountRelationEntry(root,canonicalRecord==='node-waist-band'&&preset==='kirivoo'?'#/asset/node-kirivoo':href+(preset?'?preset='+encodeURIComponent(preset):''));
       } else if(id.startsWith('culture:')){
         mountRelationEntry(root,topicRoute(routeTopic(id)));
       } else if(instance.knowledge.ethnicMap.has(id)||ethnicBranches.some(b=>b.id===id)||instance.knowledge.provinceMap.has(id)||/^#\/(region|ethnic)\//.test(location.hash)){
         mountRelationEntry(root,location.hash.split('?')[0]);
       }
       decorateArchive(root,location.hash);
       if(id.startsWith('asset:')||id==='assets')mountSubjects(root,routeMapping(location.hash));
       joinBookmarks(root,instance.store.snapshot.nodes);
       if(id.startsWith('asset:'))addBookmarkMaps(root);
       instance.toc.mount(id,root);
       mountToolMaps(root);
     };
     // World and ethnographic pages bypass renderExtraArticle, so release the previous editor.
     if(id==='assets'||id.startsWith('asset:'))instance.assets.mount(root,{onContentChanged:mountArticleDetails});
     else instance.assets.cleanup();
     mountArticleDetails();
     if(id.startsWith('asset:node-'))mountNodeFitting(root,id.slice(11).split('?')[0]);
   },getContextRegions:id=>instance.libraryView.regions(id),onNavigate:id=>location.hash=tagHref(id)}).then(map=>{
    instance.map=map;
    instance.store.subscribe(({origin})=>{if(!attached||!host.isConnected)return;if(idFor(location.hash)==='contribute')return;const y=scrollY;instance.map.select(idFor(location.hash));scrollTo({top:y,behavior:'instant'});});
    window.addEventListener('ww-project-refresh',()=>{instance.store.changedExternal?.();});
   }).catch(error=>{instance.mapReady=null;throw error;});}
   await instance.mapReady;
   if(token!==latest||!attached)return;
   const old=hash.match(/^#\/asset\/(WW-NM-(\d+))(?:\?|$)/);
   if(old){
     const canonical=instance.store.data.records.find(r=>r.museumObject?.variants?.some(v=>v.id===old[1])&&r.id!==old[1]);
     if(canonical){
       hash='#/asset/'+canonical.id+'?specimen='+old[2];
       history.replaceState(history.state,'',hash);
     }
   }
   const id=idFor(hash),geo=id.startsWith('asset:')&&geography(id.slice(6));
   if(geo && hash.split('?')[0]!==geo.href){
     hash=geo.href+hash.slice(hash.split('?')[0].length);
     history.replaceState(history.state,'',hash);
   }
   const y=scrollY,sameTopic=id.startsWith('culture:')&&id===lastId;
   await instance.map.select(id);
   if(token!==latest||!attached)return;
   lastId=id;
   const title=host.querySelector('h1 [data-entry-title]')||host.querySelector('h1');
   const titleCopy=title?.cloneNode(true);
   titleCopy?.querySelectorAll('rt').forEach(note=>note.remove());
   document.title=(titleCopy?.textContent||(host.querySelector('.ap-directory')?'服饰图鉴':'资料库'))+' · W&W Wiki';
   const asset=id.startsWith('asset:');
   const missing=asset&&host.querySelector('[data-asset-missing]');
   if(missing)void recoverMissingAsset(missing,hash,()=>token===latest&&attached);
   const hasTrail=asset||host.querySelector('.stamp-album');
   const trail=hasTrail?[...host.querySelectorAll('.rm-breadcrumb a')].map(link=>link.hash):[];
   const activeNav=id==='contribute'?'contribute':id.startsWith('culture:')||trail.includes('#/research')?'research':'atlas';
   document.querySelectorAll('.site-nav [data-nav]').forEach(link=>{if(link.dataset.nav===activeNav)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
   window.dispatchEvent(new CustomEvent('wiki-library-navigation',{detail:{hash,section:hasTrail?trail.find(href=>href.startsWith('#/assets?type=')||href.startsWith('#/research/'))||trail.find(href=>href==='#/assets'):null}}));
   const requestedPlate=asset && host.querySelector('[data-selected-illustration]');
   if(requestedPlate)requestedPlate.scrollIntoView({block:'center',behavior:'instant'});
   else scrollTo({top:sameTopic?y:0,behavior:'instant'});
  }catch(error){if(token!==latest)return;initPromise=null;throw error;}
 }
 function leave(){attached=false;latest++;instance?.assets.cleanup();instance?.libraryView.cleanup();instance?.toc.cleanup();}
 function updatesWorldMap(hash){
   return attached && host?.isConnected && (lastId==='abroad'||lastId?.startsWith('world-'))
     && /^#\/region\/(?:abroad|world-[a-z0-9-]+)(?:\?|$)/.test(hash);
 }
 async function bookReviewEntries(){
   const library=await(initPromise??=initialize());
   return library.assets.bookReviewEntries();
 }
 function updateResearch(resource){
   if(!instance)return;
   const data=instance.store.data;
   data.researchResources=[...(data.researchResources||[]).filter(row=>row.id!==resource.id),resource];
 }
 return {render,leave,updatesWorldMap,bookReviewEntries,updateResearch};
}

async function mountEnsembleLinks(anchorNode,recordId,store,knowledge){
  const {atlasNodes,atlasRecords}=await import('/atlas.js');
  const records=atlasRecords({data:store.data,state:{trees:store.snapshot.nodes,records:store.snapshot.edits}});
  const links=atlasNodes(records,store.snapshot.topics,knowledge)
    .filter(node=>node.recordIds.includes(recordId));
  try {
    const response=await fetch('/api/research');
    if(response.ok){
      const {resources}=await response.json();
      for(const item of resources.filter(row=>row.ensembleIds.includes(recordId))){
        links.push({href:researchEntryHref(item),label:item.title});
      }
    }
  } catch { /* The atlas links are available even if research data is offline. */ }
  if(!anchorNode.isConnected||!links.length)return;
  const nav=document.createElement('nav');
  nav.className='lr-topics';
  nav.setAttribute('aria-label','关联图鉴与研究资料');
  for(const {label,href} of links){
    const anchor=document.createElement('a');
    anchor.href=href;
    anchor.textContent=label;
    nav.append(anchor);
  }
  anchorNode.replaceWith(nav);
}
