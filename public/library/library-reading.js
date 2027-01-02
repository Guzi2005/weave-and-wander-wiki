import {dollBookmarks,physicalDoll,dressPaths} from './dress-paths.js';
import {dollKind} from './doll-directory.js';
import {displayTitle,titleTags} from './title-tags.js';
import {ethnicBranches} from './ethnic-branches.js';
import {splitBookmarks} from './bookmark-tags.js';
import {mountMuseumPlaces} from './museum-place-tags.js';
import {culturalGroups,groupArticle} from './cultural-groups.js';
import {mountEntryTags} from './entry-tag-picker.js';
import {sameMedia} from './media-identity.js';
import {ethnicResearchHTML} from './ethnic-research.js';
import {withResearchPresets} from './research-presets.js';
import {ipBookmarkHref} from './ip-tags.js';
import {dollTagHref,dollNodeLabel} from './doll-tags.js';
import {bookSubjects,isBookRecord} from './book-subjects.js';
import {bookReadingNote} from './book-metadata.js';
import {bookLinkTitle} from './book-link-title.js';
import {regionHeading,ethnicHeading} from './catalog-headings.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {routeTopic,topicRoute} from './library-store.js';
import {descendants} from './contribution-trees.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const assetHref=r=>'#/asset/'+encodeURIComponent(r.id);
export function createLibraryReading(store,knowledge){
  let events;
  const cover=r=>r._previewCover||store.data.assets[r.id]?.cover||r.media?.[0]?.path;
  const image = record => {
    const path = cover(record);
    if (!path) return '<span class="lr-file-cover">资料</span>';
    const entry = record.media?.find(media => sameMedia(media.path,path));
    const size = Number.isSafeInteger(entry?.width) && Number.isSafeInteger(entry?.height)
      ? ` width="${entry.width}" height="${entry.height}"` : '';
    return `<img loading="lazy" src="${esc(path)}" alt="${esc(record.title)}"${size}>`;
  };
  const recordTags=record=>store.snapshot.nodes.filter(n=>record._tagIds?.includes(n.id)&&(n.dimension!=='group'||n.id==='tree-ip'));
  function topicCard(record) {
    const tags = physicalDoll(record)?dollBookmarks(record,dollKind(record),esc,false):recordTags(record).map(n=>`<span class="ap-bookmark-tag" data-tag-id="${esc(n.id)}">${esc(n.label)}</span>`).join('');
    const shown=displayTitle(record.title,record);
    return `<a class="mp-card" href="${assetHref(record)}"><div>${image(record)}</div><h3>${esc(record._tagIds?.some(id=>id.startsWith('book-format-'))?bookLinkTitle(shown.title):shown.title)}</h3><div class="mp-card-tags">${physicalDoll(record)?'':titleTags(shown.path,false)}${tags}</div></a>`;
  }
  const link=(id,name)=>`<a class="ap-bookmark-tag" href="${topicRoute(id)}">${esc(name)}</a>`;
  function render(id,options={}){
    events?.abort();const topic=store.topic(routeTopic(id));if(!topic)return null;
    const all=store.records(topic.id),nodes=store.snapshot.nodes.filter(n=>!n.topicId||n.topicId===topic.id),params=options.params||new URLSearchParams(location.hash.split('?')[1]||'');
    const chosen=[...params].filter(([key,value])=>key.startsWith('tag:')&&nodes.some(n=>n.id===value)).map(([key,value])=>({key,value}));
    const matches=(record,selection)=>selection.every(p=>record._tagIds?.includes(p.value));
    const rows=all.filter(r=>matches(r,chosen));
    const groups=nodes.filter(n=>!n.parentId&&n.id!=='tree-entries').map(parent=>{
      const branch=descendants(nodes,parent.id).slice(1);
      const filters=branch.map(id=>nodes.find(n=>n.id===id)).filter(n=>n.dimension==='book-subject'||!nodes.some(child=>child.parentId===n.id));
      const key='tag:'+parent.id,others=chosen.filter(p=>p.key!==key);
      return {parent,key,options:filters.map(node=>({node,count:all.filter(r=>matches(r,others)&&r._tagIds?.includes(node.id)).length})).filter(o=>o.count)};
    }).filter(g=>g.options.length);
    const relations=(label,ids,map,kind)=>`<div class="mp-topic-links"><span>${label}</span>${(ids||[]).map(id=>`<a href="#/${kind}/${esc(id)}">${esc((kind==='region'?regionHeading:ethnicHeading)(id,map.get(id)?.name))}</a>`).join('')||'<span>待补充</span>'}</div>`;
    const group=culturalGroups.find(g=>g.topic===topic.id);
    const intro=topic.note&&topic.note!=='云南摩梭人关联纳西族；四川左所摩梭人关联蒙古族。'?topic.note:topic.id==='culture-mosuo'?'泸沽湖连接云南宁蒗与四川盐源，摩梭人的生活与文化在湖畔村落间延续。这里整理服饰、部件与手作资料。':'';
    return `${breadcrumbHTML(['研究资料','#/research'],topic.name)}<h1>${esc(topic.name)}</h1>${intro&&intro!=='族群。'?`<p class="mp-topic-lead">${esc(intro)}</p>`:''}${topic.regions?.length?relations('关联地域',topic.regions,knowledge.provinceMap,'region'):''}${topic.ethnicities?.length?relations('关联民族',topic.ethnicities,knowledge.ethnicMap,'ethnic'):''}${groupArticle(topic.id)}${groups.length?`<section class="mp-browse-tags" data-toc-title="标签浏览"><p class="mp-filter-help">点选标签筛选资料，再次点选即可取消。</p>${groups.map(({parent,key,options})=>`<div class="mp-tree-branch"><span>${esc(parent.label)}</span>${options.map(({node,count})=>`<button type="button" data-live-tag="${esc(node.id)}" data-live-group="${esc(key)}" aria-pressed="${params.get(key)===node.id}">${esc(node.label)}<small>${count}</small></button>`).join('')}</div>`).join('')}</section>`:''}<div class="mp-filter-summary"><span>${group&&!rows.length?'':rows.length+' 条资料'}</span>${chosen.length?'<button type="button" data-live-clear>查看全部</button>':''}</div><div class="mp-results" data-toc-title="专题资料">${rows.map(topicCard).join('')||(group?'':'<p>等待添加资料。</p>')}</div>${topic.id==='culture-mosuo'?'<footer class="rm-reference-footer"><details><summary>专题来源与关联</summary><p><a href="https://www.yncaw.gov.cn/html/2023/jjcz_0625/108598.html" target="_blank" rel="noreferrer">云南长安网 · 泸沽湖文化背景</a></p><p><a href="https://ethno.ihp.sinica.edu.tw/page/D-NX/D_main-2-NX-1.htm" target="_blank" rel="noreferrer">中央研究院历史语言研究所 · 纳西族群与地域</a></p></details></footer>':''}`;
  }
  function mount(id,root,options={}){
    events?.abort();
    const topic=store.topic(routeTopic(id));
    if(topic){events=new AbortController();root.addEventListener('click',e=>{const button=e.target.closest('[data-live-tag],[data-live-clear]');if(!button)return;const query=new URLSearchParams(options.params||location.hash.split('?')[1]||'');if(button.hasAttribute('data-live-clear'))for(const key of [...query.keys()])if(key.startsWith('tag:'))query.delete(key);if(button.dataset.liveTag){const key=button.dataset.liveGroup;if(query.get(key)===button.dataset.liveTag)query.delete(key);else query.set(key,button.dataset.liveTag);}if(options.onFilter)options.onFilter(query);else location.hash=topicRoute(topic.id).slice(1)+(query.size?'?'+query:'');},{signal:events.signal});return;}
    if(id.startsWith('asset:')){
      const recordId=id.slice(6).replace(/^images-|^drawing-/,'');const record=store.data.records.find(r=>r.id===recordId);if(record?.category==='地区')return;
      const row=root.querySelector('.ap-detail-heading .mp-asset-links');
      events=new AbortController();
      splitBookmarks(row);
      const picker=topics=>{
        if(row&&store.entryTags)mountEntryTags(row,recordId,store,knowledge,topics,events.signal);
      };
      if(!record){
        row?.querySelectorAll(':scope > :not([data-primary-tag])').forEach(tag=>tag.remove());
        picker([]);return;
      }
      const topics=store.snapshot.topics.filter(topic=>store.records(topic.id).some(row=>row.id===recordId));
      if(row&&physicalDoll(record)){
        row.innerHTML=dollBookmarks(record,dollKind(record),esc);
        row.dataset.dollBookmarks='';
        mountMuseumPlaces(root,row,record);
        picker(topics);
        if(record.note)root.querySelector('.ap-detail-heading')?.insertAdjacentHTML('afterend','<p class="lr-record-note">'+esc(record.note)+'</p>');
        return;
      }
      const places=dressPaths(record).flat();
      const badges=new Map();
      for(const topic of topics){
        if(topic.id==='topic-unassigned')continue;
        if(recordId==='WW-MOS-001-P01'&&topic.id==='culture-mosuo')continue;
        const name=topic.name.trim();
        if(name&&!badges.has(name))badges.set(name,link(topic.id,name));
      }
      const primary=new Set([...row?.querySelectorAll('[data-primary-tag]')||[]].map(tag=>tag.textContent.trim()));
      for(const name of primary)badges.delete(name);
      for(const node of recordTags(record)){
        if(node.id==='representation-2'&&root.querySelector('.museum-fit')&&
          (record.museumObject?.limis||record.museumObject?.dimu))continue;
        const name=dollNodeLabel(node).trim();
        if(!name||primary.has(name)||badges.has(name))continue;
        const place=['region','culture'].includes(node.filter)&&places.find(p=>p.label===name);
        const href=place?place.href:node.id==='tree-ip'||node.parentId==='tree-ip'?ipBookmarkHref(node,record,isBookRecord(record)):node.dimension==='country'||node.id.startsWith('lt-county-')?node.href:dollTagHref(node);
        const tag=href?'a':'span';
        badges.set(name,`<${tag} class="ap-bookmark-tag" data-tag-id="${esc(node.id)}"${href?' href="'+esc(href)+'"':''}>${esc(name)}</${tag}>`);
      }
      if(record.category==='图像'||record.collection_id==='buryat'||id.startsWith('asset:images-')){
        const ids=new Set(record.ethnicities);
        for(const branch of ethnicBranches){
          if((branch.collection&&branch.collection===record.collection_id)||
            record.source?.branchHref==='#/ethnic/'+branch.id)ids.add(branch.id);
          if(ids.has(branch.id))ids.add(branch.parent);
        }
        for(const id of ids){
          const name=ethnicBranches.find(branch=>branch.id===id)?.name||ethnicHeading(id,knowledge.ethnicities?.find(n=>n.id===id)?.name);
          if(name&&name!==id&&!primary.has(name))badges.set(name,`<a class="ap-bookmark-tag ap-community-tag" href="#/ethnic/${encodeURIComponent(id)}">${esc(name)}</a>`);
        }
      }
      for(const subject of bookSubjects(record)){
        badges.delete(subject.name);
        const tag=subject.href?'a':'span';
        const identity=subject.kind==='主题词'?` data-tag-id="${esc(subject.id)}"`:'';
        const href=subject.href?` href="${esc(subject.href)}"`:'';
        badges.set(subject.name,`<${tag} class="ap-bookmark-tag ap-community-tag"${identity}${href} title="${subject.kind} · ${esc(subject.name)}">${esc(subject.name)}</${tag}>`);
      }
      row?.querySelectorAll(':scope > :not([data-primary-tag])').forEach(tag=>tag.remove());
      row?.insertAdjacentHTML('beforeend',[...badges.values()].join(''));
      if(!isBookRecord(record))mountMuseumPlaces(root,row,record);
      picker(topics);
      const note=root.querySelector('.ap-book-overview')?bookReadingNote(record):record.note;
      if(note)root.querySelector('.ap-detail-heading')?.insertAdjacentHTML('afterend',`<p class="lr-record-note">${esc(note)}</p>`);
      return;
    }
    if(id.startsWith('ethnic-')&&id!=='ethnic-index'){
      root.querySelectorAll('.ethnic-research').forEach(section=>section.remove());
      const existing=new Set([...root.querySelectorAll('.region-entry-card')].map(card=>card.getAttribute('href')));
      const cards=ethnicResearchHTML(id,store.data,withResearchPresets(store.data.researchResources),existing);
      const footer=root.querySelector('.rm-actions,.rm-reference-footer');
      if(footer)footer.insertAdjacentHTML('beforebegin',cards);
      else root.insertAdjacentHTML('beforeend',cards);
    }
    const topics=store.topicsFor(id);if(!topics.length)return;
    const previews='<section class="rm-knowledge-section"><h2>文化专题</h2>'+topics.map(t=>{const rows=store.records(t.id).slice(0,3);return `<section class="mp-topic-preview"><div class="mp-preview-heading"><div><h3>${esc(t.name)}</h3></div><a href="${topicRoute(t.id)}">展开专题</a></div>${t.note?`<p>${esc(t.note)}</p>`:''}${rows.length?`<div class="mp-preview-cards">${rows.map(r=>`<div class="mp-preview-item"><div>${image(r)}</div><span>${esc(displayTitle(r.title,r).title)}</span></div>`).join('')}</div>`:'<p>等待添加资料。</p>'}</section>`;}).join('')+'</section>';
    const footer=root.querySelector('.rm-actions')||root.querySelector('.rm-reference-footer');if(footer)footer.insertAdjacentHTML('beforebegin',previews);else root.insertAdjacentHTML('beforeend',previews);
  }
  return {render,mount,cleanup:()=>events?.abort()};
}
