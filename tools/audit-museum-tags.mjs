// Read-only audit against the local Wiki. Use the real renderer and stylesheet,
// keeping large images and the individual records out of the report.
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE||'playwright-core');
const port=Number(process.argv[2]||4318);
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge'});
try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  await page.goto('http://127.0.0.1:'+port+'/#/assets?type=images',{waitUntil:'domcontentloaded'});
  const count=await page.evaluate(async()=>{
    const mod=name=>import('/library/'+name+'.js');
    const [{createProjectPersistence},{createLibraryStore},{LIBRARY_TAGS},{loadKnowledgeBase},
      {createLibraryReading},{createAssetPreview},{joinBookmarks},{limisImages},{limisEntry},
      {hasSourceImages,isBookRecord},{museumPaths},{photoLocation}]=await Promise.all([
      'project-persistence','library-store','tag-vocabulary','knowledge-base','library-reading',
      'asset-preview','bookmark-tags','limis-images','limis-image-pages','image-library',
      'museum-place-tags','limis-photo-place'
    ].map(mod));
    const [p,k]=await Promise.all([createProjectPersistence({readOnly:true}),loadKnowledgeBase()]);
    const store=createLibraryStore(p.data,{tags:LIBRARY_TAGS,readFiles:p.readFiles,
      storage:p.storage,entryTags:new Map(),coverRows:[]});
    await store.ready();
    await document.fonts.ready;
    const reading=createLibraryReading(store,k);
    const preview=createAssetPreview(store.data,{sections:[]});
    // Region articles and books have their own headers, even when illustrated.
    const records=store.data.records.filter(r=>r.media?.length&&r.category!=='地区'&&!isBookRecord(r)&&(r.museumObject||hasSourceImages(r)));
    const box=document.createElement('div'),template=document.createElement('template');
    box.id='view';
    box.style='position:absolute;left:-4000px;top:0;width:860px';
    document.body.append(box);
    const colors=new Set(['rgb(230, 220, 242)','rgb(215, 200, 233)','rgb(238, 230, 246)']);
    const nodes=store.snapshot.nodes;
    window.auditImage=i=>{
      const limis=i>=records.length;
      const row=limis?limisImages[i-records.length]:records[i];
      const id=limis?row.href:row.id;
      const group=limis?'LIMIS':row.collection_id;
      const failed=error=>({id,group,error});
      try{
        const route='asset:'+id;
        template.innerHTML=limis?limisEntry(row).html:preview.render(route);
        const head=template.content.querySelector('.ap-detail-heading')||template.content.querySelector('h1')?.parentElement;
        if(!head)return failed('缺标题');
        head.querySelectorAll('img').forEach(img=>img.remove());
        box.replaceChildren(head);
        const facts=template.content.querySelector('.ap-sampler-facts');
        if(facts)box.append(facts);
        if(!limis)reading.mount(route,box);
        joinBookmarks(box,nodes);
        const tags=[...box.querySelectorAll('.mp-asset-links .ap-bookmark-tag')];
        const geo=tags.filter(t=>t.matches('[data-geo-tag],[href^="#/region/"]')||t.closest('[data-geo-path]'));
        const expected=limis?row.tool||row.slide||photoLocation(row).path.length:
          row.source?.regionHref||row.source?.places?.some(p=>p.regionId)||museumPaths(row).length;
        if(expected&&!geo.length)return failed('有地点无标签');
        for(const group of box.querySelectorAll('.mp-asset-links [data-geo-path]')){
          const links=[...group.querySelectorAll('.ap-bookmark-tag')];
          if(links.length>1&&!links.every(t=>t.parentElement.matches('.ap-bookmark-chain')))return failed('地名未嵌套');
        }
        if(new Set(geo.map(t=>t.textContent.trim())).size!==geo.length)return failed('重复地名');
        for(const t of tags){
          const style=getComputedStyle(t);
          if(style.fontSize!=='12px')return failed('标签字号 '+style.fontSize);
          if(!geo.includes(t))continue;
          if(!colors.has(style.backgroundColor))return failed('地名配色 '+style.backgroundColor);
          if(!t.getAttribute('href')?.startsWith('#/'))return failed('地名缺站内入口 '+t.textContent);
        }
        return {group,tags:geo.length};
      }catch(e){return failed(e.message);}
    };
    return records.length+limisImages.length;
  });
  const results=[];
  for(let i=0;i<count;i+=50){
    results.push(...await page.evaluate(([start,n])=>Array.from({length:n},(_,j)=>window.auditImage(start+j)),[i,Math.min(50,count-i)]));
  }
  const errors=results.filter(r=>r.error);
  const missing=results.filter(r=>r.tags===0);
  console.log({images:count,geotags:results.reduce((n,r)=>n+(r.tags||0),0),errors:errors.length,
    withoutGeotags:Object.fromEntries(Object.entries(Object.groupBy(missing,r=>r.group)).map(([group,rows])=>[group,rows.length]))});
  for(const row of errors)console.error(row.id,row.error);
  if(errors.length||!count)process.exitCode=1;
}finally{
  await browser.close();
}
