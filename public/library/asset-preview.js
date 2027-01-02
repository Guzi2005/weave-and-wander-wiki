import {princeId,princeMetadata,princeNotes} from './stomff-detail.js';
import {furHatEditor} from './fur-hat-page.js';
import {bandId,bandMetadata,bandTags,bandNotes} from './shell-forehead-catalog.js';
import {polissiaDetails,polissiaMap} from './polissia.js';
import {catalogRecords,referencePhotos} from './reference-photos.js';
import {photoLink,referencePanel,selectReference} from './reference-panel.js';
import {hasLinen,layerControls,mountLinen} from './ukrainian-layers.js';
import {regionalHeading} from './regional-emblems.js';
import {fuDirectory,fuTags,fuHref,fuTitle,fuOrigin,isFu} from './fu-index.js';
import {fuEvidence} from './fu-directory.js';
import {knkText} from './knk-text.js';
import {symbolPair} from './by-symbols.js';
import {relatedProps} from './prop-catalog.js';
import {dressNotes,dressImageFallback} from './lt-dress.js';
import {lemOrigin} from './lem-origins.js';
import {dimuDetails} from './dimu.js';
import {lemProof,mountLemProof} from './lem-proof.js';
import {vestClothPanel,mountVestCloth} from './lem-vest-cloth.js';
import {lightSamAmber} from './sam-amber.js';
import {limisDetails,mountLemDetails,fitting7241} from './limis.js';
import {skirtViews} from './lem-study.js';
import {downloadModel,downloadPreview} from './model-download.js';
import {fitting,turnFallback} from './museum-fit.js';
import {displayTitle,titleTags,compactTags} from './title-tags.js';
import {bookId as weavingBookId,scanId} from './by1953-sources.js';
import {bookLinks,volumeContents} from './stickers/catalog.js';
import {folkPlates} from './by-weaving.js';
import {simunaParts} from './estonian-locality.js';
import {estonianTags,estonianLocator} from './estonian-locality.js';
import {codeColor as bookCodeColor} from './archive-badge.js';
import isbnSources from './book-isbn-sources.json' with {type:'json'};
import {flowerEditors} from './flower-page.js';
import {shibaziEditor} from './shibazi-page.js';
import {heroEditor} from './hero-page.js';
import {aduEditor} from './adu-page.js';
import {verifiedName} from './word-gloss.js';
import {mediaIdentity,sameMedia,sameIllustration} from './media-identity.js';
import {knotEditors} from './knot-page.js';
import {sourceStyles} from './source-styles.js';
import {lhasaHatDefaults} from './lhasa-hat.js';
import {createStyleItems} from './style-catalog.js';
import {textileEditors} from './textile-nodes.js';
import {bookShelfRows,isChineseEdition,groupIssues,magazineIssue} from './book-index.js';
import {bookLanguages} from './book-languages.js';
import {museumCredit,repositoryId} from './museum-credits.js';
import {bookMetadata} from './book-metadata.js';
import {bookReadings} from './book-readings.js';
import {mountNotes} from './lt-xix.js';
import {tumenasNotes,tumenasReference} from './tumenas-notes.js';
import {seriesMembers} from './book-series.js';
import {mountEditionCard} from './book-edition-card.js';
import {dcJsonLd} from './research-papers.js';
import {bookKeywords,isPaper} from './book-subjects.js';
import {paintBrowser,mountPaintBrowser} from './paint-charts/browser.js';
import {kamonVariantCode} from './pattern-code.js';
import {patternDirectory,patternGroup} from './pattern-directories.js';
import {plaids,plaidsBook,plaidsAlbum} from '../experience/plaid/hickman.js';
import {bookSetts,patternCard} from './tartan-sources.js';
import {subjectLinks,textilePalette,mountTextilePalette} from './motif-subjects.js';
import {mountClothProof} from './jiangnan.js';
import {patternBrowser} from './pattern-tree.js';
import {institutionReference} from './institution-reference.js';
import {geography,geographicId,recordHref,archiveCode} from './geography.js';
import {peopleById} from './world-peoples.js';
import {kamonImageHref,kamonDirectoryHref,blackSilkPlate,selectedKamonVariant,kamonTags} from './black-silk.js';
import {catalogText,indexNativeNames,languageRun,accessionHTML,splitAccession} from './catalog-type.js';
import {additionalNames,namedTitle,referenceUrl,webReference,paragraphNote} from './web-reference.js';
import {albumPreview,belongsTo,recordCard,regionCardGrid,regionSection} from './region-entry-cards.js';
import {profileFor,profileSections} from './lithuania-profiles.js';
import {plateFigure,plateImage} from './plate-figure.js';
import {garmentEvidence} from './latgale-citations.js';
import {garmentPlace} from './latgale-places.js';
import {garmentTags,isLatgale,latgaleHref,latgaleMap,latgaleTitle,latgalePhotos} from './latgale-tags.js';
import {hasSourceImages,imageLibrary,imageLibraryHref,isBookRecord as isBook,mediaKey} from './image-library.js';
import {isSampler,samplerTopic,isDoll,samplerPeople,illustrationSourceHref} from './image-navigation.js';
import {illustrationOrigin} from './illustration-directory.js';
import {museumDoll,dressCover,dressHref} from './stickers/berlin.js';
import {dollGroups,dollHref,dollKind,dollTopic,ipPublications} from './doll-directory.js';
import {dressPaths,dressMaps,physicalDoll,dollBookmarks} from './dress-paths.js';
import {dollStyle,dollValues,dollRegionPath,dollLabel} from './doll-tags.js';
import {filterHref} from './doll-filters.js';
import {imageInfo} from './image-attribution.js';
import {samplerCredit,samplerDetails,samplerImageLinks} from './sampler-directory.js';
import {externalLinkMark} from './external-link.js';
import {withResearchPresets} from './research-presets.js';
import {researchEntryHref} from './research-routes.js';
import {sourceMap,mountSourceMaps} from './source-map.js';
import {entryLocationMapHTML} from './entry-location-map.js';
import {canonicalBookId} from './book-identifiers.js';
import {contentsList} from './book-contents.js';
import {contentsScansHTML,mountContentsScans} from './contents-scans.js';
import {modelGallery,isBasicModel,mountComparisons} from './model-gallery.js';
import {presetCards} from './model-presets.js';
import {enableWheelPan} from './wheel-pan.js';
import {umbrellaControls,mountUmbrellaControls} from './umbrella-controls.js';
import {normaliseHatNumber,syncHatInputs,sideStops} from './hat-controls.js';
import bibliography from './research/book-bibliography.json' with {type:'json'};
import {bookCoverPath} from './book-cover-edits.js';
import {dollPictureKey} from './doll-pictures.js';
import {mountHatProfile} from './hat-profile-editor.js';
import {beretDefaults,beretControls,buildBeret,replaceBeret,beretGLB,hatPresets,doctoratePreset,updateHatPhysics} from './beret-model.js';
import {regionHeading,ethnicHeading} from './catalog-headings.js';
import {bookLinkTitle} from './book-link-title.js';
import {scanButton,openScans} from './book-scans.js';
import {formatBookPages,pdfLocation,locatedPDF} from './book-pagination.js';
import lhasaRecipe from '../assets/models/lhasa-recipe.json' with {type:'json'};
import {createLhasaItems,lhasaDetails} from './lhasa-outfits.js';
import {downloadIcons,mountActionMenu,syliankaVariants,relatedStickers,modelControls,localFitting,nodeActions,editorButton} from './asset-detail-ui.js';
import {breadcrumbHTML} from './breadcrumb.js';
import {braidFamilies,bunAccessory} from './braid-catalog.js';
import {yiSkirtEditor} from './yi-skirt.js';
import {sarafanPage,mountSarafan} from './sarafan.js';
import {togaPage,mountToga} from './toga.js';
import {fezPage,mountFez} from './fez.js';
import {norsePage,mountNorse} from './norse-band.js';
import {legWarmersPage,mountLegWarmers} from './leg-warmers.js';
import {shellBandPage,mountShellBand} from './shell-band.js';
import {eyewear} from './eyewear.js';
import {staffBadgePage,mountStaffBadge,armbandPage,mountArmband,glassesPage,mountGlasses,eyeCitation} from './modern-accessories-page.js';
import {qipaoPage,aoqunPage,mountQipao,mountAoqun} from './garment-patterns-page.js';
import {deangAigalaPage,mountDeangAigala} from './ethnic-pendants-page.js';
import {defineNode,createNodeRegistry} from './node-contract.js';
import {braidPage,mountBraid,braidRecipe} from './braid-preview.js';
import {hairPage,mountHair} from './hair-style-page.js';
import {hairStyles} from './hair-styles.js';
import {materialSections,tabSections} from './navigation-sections.js';
import {lineIcon} from './line-icons.js';
import {mountImageView} from './image-view.js';
import {openDialog,closeDialog,bindDialogMotion} from './lightbox-motion.js';
import {createShelf} from '../experience/shelf-store.js';
import {assetImagePath} from './asset-color-source.js';
import {shellForeheadBandPage,mountShellForeheadBand} from './shell-forehead-band.js';

import {estonianEditors} from './estonian-page.js';
import {buryatEditors} from './buryat-page.js';
import {waistBandPage,mountWaistBand} from './waist-band.js';
import {tasselEditors} from './tassel-page.js';
function editorFor(entry){
  // Older catalogues only carry the static smooth GLB.
  if(entry?.id==='yi-adu-hat'&&!entry.parameters?.aduSurface)return null;
  return nodeEditors.get(entry?.id);
}
// Keep the historic source conventions at the boundary, out of the router.
function archiveEditor([id,editor]){
  return defineNode({
    id,recipe:editor.recipe,
    render({item,params,items,records,referenceObject}){
      if(editor.ownSources)return editor.page(params);
      const reference=referenceObject(item);
      if(editor.variantSources){
        const variants=Object.fromEntries((item.entry.culturalStyles||[]).filter(style=>style.record_id)
          .map(style=>[style.id,referenceObject(item,style.record_id)]));
        return editor.page(params,reference,variants);
      }
      if(editor.bookId)return editor.page(params,items.find(row=>row.id===editor.bookId)?.cover)+reference;
      if(editor.referenceMetadata || item.entry.group==='eyewear')return editor.page(params,records.find(row=>row.id===item.entry.record_id))+reference;
      return editor.page(params)+reference;
    },
    mount:({root,signal,onContentChanged})=>editor.mount(root,signal,onContentChanged)
  });
}
import {clocheEditor} from './cloche-page.js';
import {birzaiEditor} from './birzai-felt-page.js';
import {warmEditors} from './warm-hat-page.js';
import {rearEditors} from './rear-apron-page.js';
import {apronEditor} from './plain-apron-page.js';
import {uaEditors} from './ua-page.js';
import {nmpEditors} from './nmp-page.js';
const archiveEditors=[
  ['plain-apron',apronEditor],
  ...rearEditors,
  ...uaEditors,
  ...nmpEditors,
  ['cloche',clocheEditor],
  ['fur-hat',furHatEditor],
  ['birzai-felt',birzaiEditor],
  ...warmEditors,
  ['shibazi',shibaziEditor],
  ['yi-hero-band',heroEditor],
  ...tasselEditors,
  ['yi-adu-hat',aduEditor],
  ...flowerEditors,
  ...knotEditors,
  ['waist-band',{page:waistBandPage,mount:mountWaistBand}],
  ...textileEditors,
  ...buryatEditors,
  ...estonianEditors,
  ['fez',{page:fezPage,mount:mountFez,variantSources:true}],
  ['norse-band', {page:norsePage, mount:mountNorse}],
  ['leg-warmers', {page:legWarmersPage, mount:mountLegWarmers}],
  ['shell-band', {page:shellBandPage, mount:mountShellBand}],
  ['shell-forehead-band', {page:shellForeheadBandPage, mount:mountShellForeheadBand, referenceMetadata:true}],
  ['staff-badge', {page:staffBadgePage, mount:mountStaffBadge}],
  ...eyewear.map(entry=>[entry.id,{page:(_,record)=>glassesPage(entry,record),mount:mountGlasses}]),
  ['armband', {page:armbandPage, mount:mountArmband}],
  ['pleated-skirt',yiSkirtEditor],
  ...['sarafan','rubakha','povoynik'].map(id=>[id,{page:params=>sarafanPage(id,params),ownSources:true,mount:mountSarafan}]),
  ['toga',{page:togaPage,mount:mountToga}],
  ['qipao', {page:qipaoPage, mount:mountQipao}],
  ['aoqun', {page:aoqunPage, mount:mountAoqun}],
  ['deang-aigala', {page:deangAigalaPage, mount:mountDeangAigala}],
];
export const nodeEditors=createNodeRegistry([
  ...archiveEditors.map(archiveEditor),
  defineNode({id:'braid',recipe:braidRecipe,
    render:({variants,initial})=>braidPage(variants,initial),
    mount:({root,variants,signal})=>mountBraid(root,variants,signal)}),
  defineNode({id:'hair',render:({style})=>hairPage(style),mount:({root,signal})=>mountHair(root,signal)})
]);
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const assetHref=recordHref;
const labels={all:'全部',models:'模型',images:'影像',drawings:'UV 图纸',motifs:'纹样',colors:'民族色',nodes:'节点样式',files:'参考资料',books:'图书与文献'};
const patternAliases = {'古钱纹':'钱纹', '八宝纹':'八吉祥纹', '饕餮纹':'兽面纹'};
const image=(src,alt,extra='')=>!src?'':`<img src="${escape(src)}" alt="${escape(alt)}" loading="lazy" decoding="async" ${extra}>`;
const resetIcon=()=>`<button class="ap-expand ap-reset" type="button" data-reset-view aria-label="复位视角" title="复位视角"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/></svg></button>`;
const expandIcon=kind=>{
  const label=kind==='model'?'全屏查看三维模型':'全屏查看图片';
  const title='全屏';
  return `<button class="ap-expand" type="button" data-expand-media="${kind}" aria-label="${label}" title="${title}" aria-haspopup="dialog" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg></button>`;
};
const mediaDialog=()=>`<dialog class="ap-lightbox" aria-label="媒体全屏查看"><div class="ap-lightbox-shell"><button class="ap-lightbox-close" type="button" data-close-lightbox aria-label="退出全屏" title="退出全屏"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/></svg></button><div class="ap-lightbox-stage" data-lightbox-stage></div>
  <div class="ap-image-info" data-image-info></div>
  <div class="ap-image-controls" role="group" aria-label="图片工具"><button type="button" data-save-image title="添加至抽屉" aria-label="添加至抽屉"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 13h5l2 3h4l2-3h5v8H3zM12 2v9m-4-4 4 4 4-4"/></svg></button><output data-shelf-feedback></output><button type="button" data-image-zoom="out" aria-label="缩小图片">−</button><button type="button" data-image-zoom="reset">适应窗口</button><button type="button" data-image-zoom="in" aria-label="放大图片">+</button></div>
  <div class="ap-lightbox-controls" data-lightbox-controls hidden></div></div></dialog>`;
export function renderShelfBook(item,{direct=false,readUrl="",pdfPage="",paperLabel=false}={}){
  const record=item.record||item;
  if(isPaper(record)){
    const {dc,source}=record;
    const scan=item.cover||record.paper?.issueCover?.path||record.paper?.firstPage||record.media?.[0]?.path;
    const title=record.bookTitles?.chinese||item.title;
    const authors=dc?.creator||String(source?.author||'').split('；');
    const year=String(dc?.issued||source?.year||'').slice(0,4);
    const read=readUrl.startsWith('https://');
    const href=read?readUrl:assetHref(item.id)+(pdfPage?'?pdfPage='+pdfPage:'');
    const tag=paperLabel?'div':'a';
    const open=paperLabel?'<div class="ap-book ap-paper">':`<a class="ap-book ap-paper" href="${escape(href)}"${read?' target="_blank" rel="noopener noreferrer"':''} aria-label="${read?'阅读原文':'查看论文'}：${escape(title)}" title="${escape(dc?.title||item.title)}">`;
    if(scan&&(record.paper?.issueCover||read))return `${open}<span class="ap-book-cover">${image(scan,record.paper?.issueCover?.label||title,'class="ap-paper-scan"')}</span></${tag}>`;
    return `${open}
      <span class="ap-book-cover">${scan?image(scan,'','class="ap-paper-scan"'):''}<span class="ap-paper-sheet">
      <span class="ap-paper-meta">论文 <time>${escape(year)}</time></span>
      <strong>${escape(title)}</strong>
      <span class="ap-paper-byline">${escape(authors[0])}${authors.length>1?' 等':''}</span></span></span></${tag}>`;
  }
  return `<a class="ap-book" style="--face-ratio:${Number(item.record?.faceRatio)||.7}" href="${assetHref(item.id)}" aria-label="查看图书：${escape(item.title)}" title="${escape(item.title)}"><span class="ap-book-cover">${item.cover?`<img data-original="${escape(item.record?.media?.[0]?.path||'')}" ${direct?'loading="lazy" src':'data-cover'}="${escape(item.cover)}" alt="${escape(item.title)}" decoding="async">`:`<span class="ap-book-placeholder">${escape(bookLinkTitle(item.title))}</span>`}</span></a>`;
}
// Explicit subject assignments only. A sentence mentioning colour is not a topic.
function ethnicColorShelves(items){
  const selected=items.filter(item=>item.kind==='books'&&bookKeywords(item.record).includes('民族色'));
  const groups=[['books','图书'],['papers','论文']];
  return `<div class="ap-bookshelf color-shelves">${groups.map(([id,label])=>{
    const records=selected.filter(item=>isPaper(item.record)===(id==='papers'));
    return `<div class="ap-shelf-group" data-shelf-id="${id}">
      <h2>${label}</h2>
      <div class="ap-bookshelf-row" role="region" aria-label="民族色${label}书架" tabindex="0">
        ${records.map(item=>renderShelfBook(item,{direct:true})).join('')}
      </div></div>`;
  }).join('')}</div>`;
}
function renderStack({name,href,issues}){
  const layers=issues.map(({item,date})=>{
    const original=item.record?.media?.[0]?.path;
    return `<span class="issue-layer" data-book-key="${escape(item.id)}" data-date="${date}">${item.cover?
      `<img alt="" data-original="${escape(original||'')}" data-cover="${escape(item.cover)}" decoding="async">`:''}</span>`;
  });
  return `<a class="ap-book issue-stack" href="${href}" title="${escape(name)}">${layers.join('')}<small>${issues.length} 期</small></a>`;
}

export function renderBookshelf(books,shelves,index){
  const palette=['indigo','sage','rust','indigo-deep'];
  const spines=index=>{
    const variant=index%3;
    const pieces=Array.from({length:variant===2?1:2},()=>{
      const tone=palette[Math.floor(Math.random()*palette.length)];
      return `<span data-tone="${tone}"></span>`;
    });
    return `<div class="ap-decorative-spines ap-spines-${variant}" aria-hidden="true">${pieces.join('')}</div>`;
  };
  const rows=bookShelfRows(books,shelves,index).map(({items,title,id})=>{
    const plain=id==='papers'||id==='stickers';
    for(let end=items.length-1;!plain && end>0;end--){
      const other=Math.floor(Math.random()*(end+1));
      [items[end],items[other]]=[items[other],items[end]];
    }
    const contents=groupIssues(items).map((slot,n)=>
      (slot.issues?renderStack(slot):renderShelfBook(slot.item))+(plain?'':spines(n)));
    return `<div class="ap-shelf-group" data-shelf-id="${escape(id)}"><div class="ap-bookshelf-row" tabindex="0" role="region" aria-label="${escape(title)}书架">${contents.join('')}</div></div>`;
  });
  return `<div class="ap-bookshelf">${rows.join('')}</div>`;
}
export async function loadAssetData(){const response=await fetch('/api/library/bootstrap');if(!response.ok)throw new Error('资产资料加载失败');return (await response.json()).data;}
export function createAssetItems(data){
  const items=createLhasaItems(lhasaRecipe);
  const records=catalogRecords(data.records,data.motifs);
  for(const record of records){
    const asset=data.assets[record.id];
    if(isBook(record))items.push({id:record.id,kind:'books',title:record.title,cover:bookCoverPath(record)||null,record});
    if(!isBook(record)&&!asset&&!record.media?.length&&(record._files?.length||record.source?.url||record.source?.record_id||record.citations?.length||record.related_ids?.length))items.push({id:record.id,kind:record.collection_id==='taquile-monthly-motifs'?'motifs':'files',title:record.title,cover:null,record});
    const paired=!!(asset?.model&&(record.museumObject?.limis||record.museumObject?.dimu));
    if(asset)items.push({id:record.id,kind:'models',paired,title:record.id===princeId?'白色毛皮帽':record.title,cover:record._previewCover||asset.cover,record,asset});
    if(!isBook(record)&&(record.record_type==='ensemble'&&record.media?.length||record.collection_id==='mosuo_video_002'||record.museumObject?.limis||record.museumObject?.dimu||((!asset||record.category==='图像')&&record.media?.length)))items.push({id:'images-'+record.id,kind:record.category==='纹样'?'motifs':'images',title:record.record_type==='ensemble'?record.title+' · 参考影像':record.title,cover:record.media.find(m=>m.role==='source')?.path,record,paired,asset:paired?undefined:asset});
    if(asset?.drawing)items.push({id:'drawing-'+record.id,kind:'drawings',title:record.title+' · UV',cover:asset.drawing,record,asset});
  }
  // A recipe is a preset of its source ensemble, not a catalogue record.
  for(const photo of referencePhotos({...data,records})){
    for(const item of items){
      if(item.record && (item.record.id===photo.id || photo.parts[item.record.id]))item.photo=photo;
    }
    const host=items.find(item=>item.id===photo.id);
    const recipes=photo.entries.filter(row=>row.recipe);
    if(!host||!recipes.length)continue;
    host.presets=recipes.map(({recipe:entry})=>{
      const focusNodes={'stripe-overskirt':['UkrOverskirtWoven'],'tassel-sash':['UkrTasselL','UkrTasselR','UkrTasselShortL','UkrTasselShortR','UkrSashKnot','UkrSashWrap']}[entry.id];
      const cover=focusNodes?'/assets/motifs/'+entry.id+'-worn.webp':entry.image;
      const asset=focusNodes?{model:'ukrainian_ensemble',modelAvailable:true,cover,focusNodes,
        initialYaw:entry.id==='stripe-overskirt'?-149:-7,drawing:'/assets/motifs/'+entry.id+'-drawing.webp'}:undefined;
      return {id:'motif-'+entry.id,title:entry.label,cover,asset,entry,record:records.find(row=>row.id===entry.component_id)||host.record};
    });
  }
  items.push(...createStyleItems(data.nodes));
  return items;
}
// Nested cards (children of a family card, at any depth) must be addressable by their own slug.
const indexItems=list=>{
  const map=new Map();
  const walk=rows=>{
    for(const item of rows||[]){
      if(!map.has(item.id))map.set(item.id,item);
      walk(item.children);
    }
  };
  walk(list);
  return map;
};
// 预设不在顶层列表里，单独建索引：旧配方直链 #/asset/<预设 id> 靠它落到宿主模型页。
const indexPresets=list=>{
  const map=new Map();
  for(const item of list)for(const preset of item.presets||[])map.set(preset.id,item.id);
  return map;
};
// 选中预设后，模型页整体换成该变体的模型、参考照片、参数与下载链接，页面仍是同一个模型页。
const withPreset=(item,preset)=>({...item,id:preset.id,title:preset.title,cover:preset.cover,
  asset:preset.asset,entry:preset.entry,record:preset.record,lhasaOutfit:preset.lhasaOutfit,
  presetHost:item.id,presetId:preset.id});
export function itemHeading(item){
    const drawing=item.kind==='drawings',reference=item.kind==='images'&&item.record?.record_type==='ensemble';
    if(item.record?.title&&(drawing||reference)){
      const {title,path}=displayTitle(item.record.title,item.record);
      return {title:drawing?'UV':item.photo?title+'参考影像':'参考影像',path:[...path,[title,assetHref(item.record.id)]]};
    }
    return displayTitle(item.title,item.record);
  }
export function detailTag(item){
  const category=item.record?.category;
  return geography(item.record?.id||'')?.label || (item.kind==='books'?labels.books:category&&!['其他','待分类'].includes(category)?category:labels[item.kind]);
}

export function createAssetPreview(data,options={}){
  const patterns=patternBrowser({...options,bookCover:id=>byId.get(id)?.cover,settReference:source=>sourceFooter({kind:'motifs',record:{source}},true)},card);
  for(const record of data.records)indexNativeNames(record.names);
  const resources=withResearchPresets(data.researchResources);
  const exhibitions=resources.filter(row=>row.kind==='exhibitions'&&row.exhibits?.length);
  const websites=new Map(resources.filter(row=>['websites','institutions'].includes(row.kind)).map(site=>[site.id,site]));
  let items=createAssetItems(data),byId=indexItems(items),presetHosts=indexPresets(items);
  let imageView=null;
  let filter='all',current=null,mode='',mediaIndex=0,viewer=null,serial=0,events=null;
  let stopProof=null,stopImageView = null, lightboxTrigger=null, fullscreenMount=null, beretModel=null, beretParameters={...beretDefaults};
  const restoreModel=()=>{if(!fullscreenMount)return;const {stage,controls,stageParent,stageNext,controlsParent,controlsNext}=fullscreenMount;stageParent.insertBefore(stage,stageNext);controlsParent.insertBefore(controls,controlsNext);fullscreenMount=null;};
  let vestCloth=null,transfer,tryOn;
  const stopViewers=()=>{transfer?.abort();tryOn=null;vestCloth?.dispose();vestCloth=null;stopProof?.();stopProof=null;restoreModel();serial++;viewer?.cleanup();viewer=null;stopImageView?.();stopImageView=null;globalThis.document?.documentElement.classList.remove('has-media-lightbox');};
  const cleanup=()=>{stopViewers();events?.abort();events=null;};
  function card(item){
    const shown=itemHeading(item);
    const cover = item.record?.media?.find(entry => sameMedia(entry.path,item.cover));
    const size = Number.isSafeInteger(cover?.width) && Number.isSafeInteger(cover?.height)
      ? `width="${cover.width}" height="${cover.height}"` : '';
    // 节点样式与纹样页签下每张卡片同属一类，左下角类型角标只是重复信息。
    const badge = item.kind==='nodes'||item.kind==='motifs' ? '' : `<span class="ap-format">${labels[item.kind]}</span>`;
    return `<a class="ap-card ap-kind-${item.kind}${item.families||item.children?' ap-braid-family':''}" href="${item.href||assetHref(item.id)}"><div class="ap-card-image">${item.stamp?.startsWith('bys_')?symbolPair(item):image(item.cover,item.families?'不同发式的游戏角色半身像':item.title,size)}${badge}${item.comparison||''}</div><div class="ap-card-caption"><span>${catalogText(item.kind==='books'?bookLinkTitle(shown.title):shown.title,item.record?.names)}${compactTags(shown.path)}</span>${item.count?`<small>${item.count} 条</small>`: ''}</div></a>`;
  }

  function nodeResults(query='',family=''){
    const roots=items.filter(item=>item.kind==='nodes'&&!item.group);
    const term=query.trim().toLowerCase();
    if(!term&&!family)return roots.map(card).join('');
    const matches=new Map();
    function visit(item,path){
      const words=[path,item.title,...(item.entry?.aliases||[]),item.entry?.id,item.id==='node-sylianka'?'Силянка 乌克兰':''].join(' ');
      if(item.children?.length&&!item.families)item.children.forEach(child=>visit(child,words));
      else if(words.toLowerCase().includes(term))matches.set(item.id,item);
    }
    roots.filter(item=>!family||family===item.id).forEach(item=>visit(item,''));
    return [...matches.values()].map(card).join('')||'<p role="status">没有匹配的节点样式</p>';
  }

  function gallery(params){
    if(filter==='all'){
      const tiles=tabSections.atlas.filter(section=>section.href!=='#/assets').map(section=>
        `<a class="ap-directory-tile" data-section="${section.key||'atlas'}" href="${section.href}"><span>${escape(section.label)}</span>${lineIcon(section.icon)}</a>`
      );
      return `<nav class="ap-directory" aria-label="服饰图鉴栏目">${tiles.join('')}</nav>`;
    }
    const filtered=items.filter(item=>item.kind===filter&&!item.group);
    if(filter==='nodes')return `<div class="ap-node-find">
      <input type="search" aria-label="搜索节点样式" placeholder="搜索样式、原名或分类">
      <select aria-label="按分类浏览"><option value="">全部分类</option>${filtered.filter(item=>item.children?.length).map(item=>`<option value="${escape(item.id)}">${escape(item.title)}</option>`).join('')}</select>
      </div><div class="ap-card-grid ap-filter-results" data-node-results>${nodeResults()}</div>`;
    if(filter==='motifs')return patterns.render('',filtered);
    if(filter==='colors')return `<div class="ethnic-colors">
      <a class="color-atlas-link" href="#/asset/color-spectrum">
        ${image('/library/color-spectrum/qunqing.png','IrisVista 国色光谱 · 群青','width="1837" height="988"')}
        <strong>国色光谱</strong>
        <span class="color-samples" aria-hidden="true"></span>
        ${lineIcon('chevron-right')}
      </a>${paintBrowser(params?.get('paint'))}${mediaDialog()}${ethnicColorShelves(items)}</div>`;
    if(filter==='models'){
      // Keep a single parameter editor and canonical URL for each live garment.
      const look=byId.get('node-simuna');
      if(look){
        const source=data.records.find(r=>r.id===look.entry.record_id);
        filtered.unshift({...look,title:'西穆纳女装（Simuna）',record:{record_type:'ensemble',media:source?.media}});
        for(const key of simunaParts){
          const part=byId.get('node-'+key);
          if(part)filtered.push({...part,record:{parent_id:look.id,media:data.records.find(r=>r.id===part.entry.record_id)?.media}});
        }
      }
      return modelGallery(filtered,card);
    }
    const gridClass=['images','motifs'].includes(filter)?'lr-masonry':'ap-card-grid';
    return `<div class="${gridClass} ap-filter-results">${filtered.map(card).join('')}</div>`;
  }
  const media=item=>{
    if(item.paired&&item.kind==='models')return [];
    const entries=item.record?.media||[];
    if(item.kind!=='books'||!entries.length)return entries;
    const path=bookCoverPath(item.record);
    return path!==entries[0].path?[{...entries[0],path},...entries.slice(1)]:entries;
  };
  function linkedPlate(record,entry){
    if(!entry || record?.category==='图像')return null;
    for(const id of record?.related_ids||[]){
      const plate=(byId.get(id)||byId.get('images-'+id))?.record;
      if(plate?.category==='图像' && plate.media?.some(image=>sameIllustration(image,entry)))return plate;
    }
    return null;
  }
  function withIllustrations(item,selectedMedia){
    if(!item.record?.illustration_ids?.length)return item;
    const pictures=new Map();
    for(const id of item.record.illustration_ids){
      const plate=(byId.get(id)||byId.get('images-'+id))?.record;
      if(plate?.category!=='图像')continue;
      const entry=plateImage(plate);
      if(entry && !pictures.has(mediaIdentity(entry.path)))pictures.set(mediaIdentity(entry.path),{plate,entry});
    }
    if(!pictures.size)return item;
    // Some early catalogue entries also carry a local copy of the plate.
    // Retain that copy on disk and its saved URL, but show the cited image once.
    const attachments=[];
    for(const entry of item.record.media||[]){
      const picture=pictures.get(mediaIdentity(entry.path))||
        (entry.sha256&&[...pictures.values()].find(p=>sameIllustration(p.entry,entry)));
      if(!picture){attachments.push(entry);continue;}
      picture.selected=sameMedia(selectedMedia,mediaKey(item.record,entry));
      if(entry.label && entry.label!==picture.entry.label)picture.note=entry.label;
    }
    return {...item,kind:item.kind==='images'&&!attachments.length?'files':item.kind,
      record:{...item.record,media:attachments},pictures:[...pictures.values()]};
  }
  function illustrations(item){
    if(!item.pictures)return '';
    const figures=item.pictures.map(picture=>plateFigure(picture,expandIcon('image')));
    return `<section class="ap-detail-section ap-illustrations" data-ai-section="${escape(item.record.id)}:illustrations"><h2>图像</h2><div class="ap-illustration-grid">${figures.join('')}</div></section>`;
  }
  function mediaCaption(item, entry) {
    if (item.kind === 'books' && sameMedia(entry?.path,media(item)[0]?.path)) return item.record?.editedCover ? item.record.coverNote : bibliography[canonicalBookId(item.id)]?.coverNote || item.record?.coverNote || '';
    const label = entry?.label?.trim() ?? '';
    const title = item.record?.title || item.title;
    if (item.record?.category==='纹样' && item.record.place) {
      const base=item.record.place+' · '+title;
      if (label===base || (label.startsWith(base+'（') && label.endsWith('定名待核）'))) return '';
    }
    if (label === title || label === `《${title}》封面`) return '';
    if (/^(?:纹样概览|(?:参考|概念|资料|原始)?(?:影像|照片|截图|图片|图例|图)|封面)\s*\d*$/u.test(label)) return '';
    return label.replace(/^(图\s*\d+) · /u,'$1　');
  }
  function modes(item){
    if(item.paired||item.record?.photoId)return [];
    const choices=[];
    if(item.asset?.cover)choices.push(['model',item.asset.physicalMaterials?'三维模型':'模型图']);
    if(media(item).some(entry=>entry.path) && (item.asset || ['books','nodes'].includes(item.kind)))choices.push(['images',item.kind==='books'?'封面':'参考影像']);
    if(item.asset?.drawing)choices.push(['drawing',item.presetId?'配方图纸':'UV 图纸']);
    if(!item.asset&&item.kind==='nodes')choices.push(['image','节点效果']);
    return choices;
  }
  function selectedFile(item){return mode==='images'?media(item)[mediaIndex]?.path:mode==='drawing'?item.asset.drawing:item.cover;}
  function parameters(item){
    if(item.entry?.id==='yi-yellow-umbrella')return umbrellaControls();
    if(['beret','doctorate','lhasa-black-hat'].includes(item.entry?.id))return beretControls(item.entry.id);
    if(item.lhasaOutfit)return '';
    if(!item.entry)return '';
    const names={base_color:'底色',repeat_count:'重复单元',length:'长度 / 模型米',puff_count:'末端绒球数',puff_radius:'绒球半径 / 模型米',seed:'随机种子',spread:'散开程度',strand_count:'线股数',strand_radius:'线股半径 / 模型米'};
    const rows=Object.entries(item.entry.parameters).filter(([key,value])=>key!=='motif'&&key!=='sequence'&&typeof value!=='object');
    const textWidth=value=>Array.from(String(value)).reduce((width,char)=>width+(/[^\u0000-\u00ff]/u.test(char)?1:.55),0);
    const span=(key,value)=>Math.min(4,Math.max(1,Math.ceil(Math.max(textWidth(names[key]||key),textWidth(value))/14)));
    return `<section class="ap-detail-section ap-recipe-section"><h2>配方参数</h2><dl class="ap-parameters ap-recipe-grid">${rows.map(([key,value])=>`<div data-parameter-span="${span(key,value)}"><dt>${escape(names[key]||key)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl></section>`;
  }
  // 节点样式的说明正文：容器恒定存在，便于后续 AI 整理稿挂靠 data-ai-section。
  function nodeNotes(item){
    if(item.kind!=='nodes'||!item.entry)return '';
    const lines=[item.entry.note,item.entry.evidence_status&&'依据：'+item.entry.evidence_status].filter(Boolean);
    return `<section class="ap-detail-section ap-entry-callout" data-ai-section="${escape(item.id)}:notes"${lines.length?'':' hidden'}><h2>节点说明</h2>${lines.map(line=>`<p>${escape(line)}</p>`).join('')}</section>`;
  }
  function archiveNumber(record,code){
    return record?.id ? `<dt>档案编号</dt><dd>${escape(code||archiveCode(record.id,record.category))}</dd>` : '';
  }
  function entryArchiveMetadata(item,code){
    const row=item?.kind==='books'?'':archiveNumber(item?.record,code);
    const record=item?.record,object=record?.museumObject,c=object?.catalog;
    if(record?.id===princeId)return princeMetadata(row);
    if(record?.id===bandId)return bandMetadata(record,row);
    if(object?.limis||object?.dimu){
      const origin=object.limis&&lemOrigin(record.id);
      const country='<a href="'+escape(record.source.regionHref)+'">'+escape(record.source.country)+'</a>';
      const place=object.dimu?country+' 西约特兰历史省 Marks härad 的 Kungsäter':origin?country+' <a href="'+escape(origin.href)+'" title="'+escape(record.place)+'">'+escape(origin.place)+'</a>':escape(record.place);
      const facts=[['年代',escape(record.date_text)],[object.dimu?'使用地':object.placeRole||'产地',place],['材质',escape(object.material)],['工艺',escape(object.technique)]];
      if(origin?.locations?.length>1&&object.passageRefs)for(const p of origin.locations.slice(1)){
        facts.push([p.role,'<a href="'+escape(geography('WW-LT-COUNTY-'+p.county).href)+'">'+escape(p.place)+'</a>']);
      }
      if(origin?.ethnic)facts.splice(2,0,['民族志区','<a href="'+escape(origin.ethnic.href)+'">'+escape(origin.ethnic.place)+'</a>']);
      return '<dl class="ich-facts ap-entry-metadata ap-sampler-facts" aria-label="藏品元数据" data-toc-title="著录项">'+
        facts.map(([key,value])=>'<dt>'+key+'</dt><dd>'+value+'</dd>').join('')+row+'</dl>';
    }
    if(isDoll(record)&&c){
      const archive=record.collection_id==='neprajz-dolls';
      const fields=archive?[
        ['馆藏号',object.variants?.map(v=>v.number).join('、')||object.accession],['馆方题名',object.original],['制作年代',record.date_text],['制作地',record.place],
        ['IP',c.ipName],['品牌',object.brand],['制作者',object.maker],['服饰与地域',record.culture?.text],
        ['材质',object.variants?.map(v=>v.material).join(' ／ ')||object.material],['工艺',object.craft],['尺寸',object.variants?.map(v=>v.dimensions).join(' ／ ')||object.dimensions],['使用地',object.usePlace],
        ['征集地',object.acquisitionPlace],['配件',object.accessories],['馆录说明',record.id==='WW-NM-101086681'?'日本婚礼木芥子（馆方定名）':object.catalogNote]
      ].filter(([,value])=>value):[
        [c.numberLabel||'商品编号',object.model],['系列',dollValues(record).line.map(value=>dollLabel('line',value)).join(' · ')],['版次',object.edition],
        [record.date_text?.length===7?'发行年月':'发行年',record.date_text],
        [dressPaths(record).flat().some(p=>p.town)?'服饰地名':'所属文化区',object.cultures?.length?object.cultures.map(v=>dollLabel('culture',v)).join('、'):dollLabel('culture',record.culture?.text)],['尺寸',object.dimensions],
        ['选项',dollLabel('variant',object.variant)],['发售范围',object.distribution],['服饰与主题',dollValues(record).tag.filter(v=>!['随刊人偶','订户赠品','民族服饰','历史服饰','男装','女装','童装','婚服'].includes(v)).map(v=>dollLabel('tag',v)).join('、')],['文化区依据',object.cultureBasis]
      ].filter(([,value])=>value);
      return '<dl class="ich-facts ap-entry-metadata ap-sampler-facts" aria-label="人偶元数据" data-toc-title="著录项">'+
        fields.map(([label,value])=>{
          const place=label==='服饰地名'&&dressPaths(record).flat().find(p=>p.label===value);
          const text=place?'<a href="'+escape(place.href)+'">'+escape(value)+'</a>':label==='馆藏号'?'<bdi class="ap-accession">'+escape(value)+'</bdi>':escape(value);
          return '<dt>'+label+'</dt><dd>'+text+'</dd>';
        }).join('')+row+'</dl>';
    }
    if(isSampler(item?.record)||isFu(item?.record)||isLatgale(item.record)){
      // Keep the same editable metadata fields and revision key as the original catalogue.
      return `<dl class="ich-facts ap-entry-metadata ap-sampler-facts" aria-label="元数据" data-toc-title="著录项">${objectMetadata(item.record)}${row}</dl>`;
    }
    return row ? `<dl class="ich-facts ap-entry-metadata" aria-label="条目元数据">${row}</dl>` : '';
  }
  function assetMetadataTemplate(item){
    if(item.paired&&item.kind==='models')return '';
    if(!item?.record?.id||item.kind==='books'||isSampler(item.record)||isFu(item.record)||isLatgale(item.record))return '';
    return `<template data-asset-metadata><dl class="kamon-metadata" aria-label="元数据">${objectMetadata(item.record)}</dl></template>`;
  }
  function languageTerms(languages){
    return languages.map(({code,name})=>code
      ? `${escape(name)} <bdi class="archive-badge ${bookCodeColor(code,'ISO6392')}" title="ISO 639-2/T">${code}</bdi>`
      : escape(name)).join('、');
  }
  function paperFace(item){
    const paper=item.record?.paper;
    if(!isPaper(item.record))return '';
    if(paper?.issueCover){
      const {originalUrl,label}=paper.issueCover;
      return `<figure class="ap-paper-face">${renderShelfBook(item,{paperLabel:true})}<figcaption><a href="${escape(originalUrl)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a></figcaption></figure>`;
    }
    if(!paper?.firstPage||!paper.readable){
      return `<figure class="ap-paper-face">${renderShelfBook(item,{paperLabel:true})}<figcaption>本站论文题签</figcaption></figure>`;
    }
    const [label,url]=paper.resources[0];
    const readUrl=originalHref({url},item);
    return `<figure class="ap-paper-face">${renderShelfBook(item,{readUrl})}<figcaption><a href="${escape(readUrl)}" target="_blank" rel="noopener noreferrer">${escape(label==='全文'?'阅读原文':label)} ↗</a></figcaption></figure>`;
  }
  function museumText(name){
    const org=websites.get(museumCredit(name));
    return org?'<a href="'+researchEntryHref(org)+'">'+escape(name)+'</a>':escape(name);
  }
  function paperCatalog(item){
    const {dc,paper,source}=item.record;
    const student=source.documentType==='D/OL',conference=source.documentType==='C/OL',working=source.documentType==='R/OL';
    const rows=[
      ['原题名',dc.title],['作者',dc.creator.join('；')],[student?'收录于':working?'系列':conference?'论文集':'期刊',dc.isPartOf+' · '+paper.pages],...(paper.isbn?[['ISBN',paper.isbn]]:[]),
      [student?'收录单位':'出版者',dc.publisher],[student?'学年':'发表日期',dc.issued],['主题词',dc.subject.join(' · ')]
    ];
    const external=(label,url)=>!url.startsWith('https://')?escape(label):`<a href="${escape(url)}" target="_blank" rel="noreferrer">${escape(label)}</a>`;
    const resources=paper.resources.slice(!item.record.media?.length&&paper.firstPage&&paper.readable?1:0);
    const doi=dc.identifier.startsWith('https://doi.org/')?dc.identifier.slice(16):'';
    return `<section class="ap-book-catalog"${reviewAttribute(item,null,'catalog')}><h2 hidden>基本信息</h2><dl class="ich-facts">
      <dt>文献类型</dt><dd><a href="#/research/books?type=paper">论文</a> · ${student?(dc.isPartOf.includes('硕士')?'硕士学位论文':'学生毕业研究'):paper.report?'研究报告':working?'工作论文':conference?'会议论文':'期刊论文'}</dd>
      ${rows.filter(([,value])=>value).map(([key,value])=>`<dt>${key}</dt><dd>${key==='出版者'?museumText(value):escape(value)}</dd>`).join('')}
      <dt>语言</dt><dd>${languageTerms(bookLanguages(item.record))}</dd>
      ${doi?`<dt>DOI</dt><dd>${external(doi,dc.identifier)}</dd>`:''}
      ${resources.length?`<dt>查阅</dt><dd>${resources.map(([label,url])=>external(label,url)).join(' · ')}</dd>`:''}
      <dt>引用</dt><dd><span>${escape(dc.bibliographicCitation)}</span> <button type="button" class="ap-copy-citation" data-citation-url="${escape(doi?'':dc.identifier)}" aria-live="polite">复制引用</button></dd>
      ${paper.related?.length?`<dt>延伸阅读</dt><dd>${paper.related.map(([label,url])=>external(label,url)).join(' · ')}</dd>`:''}
      ${paper.map?`<dt>相关地图</dt><dd><a href="${escape(paper.map.href)}">${escape(paper.map.label)} · ${escape(paper.map.locator)}</a></dd>`:''}
      <dt>元数据</dt><dd><a download="${escape(item.id)}.jsonld" href="data:application/ld+json;charset=utf-8,${encodeURIComponent(dcJsonLd(dc))}">Dublin Core · JSON-LD</a></dd>
      ${archiveNumber(item.record)}</dl></section>`;
  }
  function bookCatalog(item){
    if(!isBook(item.record))return '';
    if(isPaper(item.record)&&item.record.dc&&item.record.paper)return paperCatalog(item);
    const catalog=item.record.mapCatalog;
    const entry=bibliography[canonicalBookId(item.id)];
    const {main,languages,print,extra,notes,credits}=bookMetadata(item.record,entry);
    const institutions=[...websites.values()].filter(org=>org.kind==='institutions');
    const credited=new Map();
    for(const org of institutions){
      for(const name of [org.title,...(org.names||[]).map(n=>n.text)]){
        if(credits.has(name))credited.set(name,org);
      }
    }
    for(const name of credits){
      const org=websites.get(museumCredit(name));
      if(org)credited.set(name,org);
    }
    const row=([label,value])=>{
      const text=Array.isArray(value)
        ? value.map(name=>museumCredit(name)?museumText(name):credited.has(name)?institutionReference(credited.get(name),'',true):`<span class="ap-book-credit">${escape(name)}</span>`).join('；')
        : label==='出版社'||label==='出版者'?museumText(value):escape(value);
      if(label==='语言'&&languages.length){
        return `<dt>语言</dt><dd>${languageTerms(languages)}</dd>`;
      }
      const ref=label==='ISBN'&&isbnSources[canonicalBookId(item.id)];
      if(ref){
        const numbers=value.split(' / ').map(number=>number.replace(/[-\s]/g,'')===ref.isbn
          ? `<a href="${escape(ref.url)}" target="_blank" rel="noreferrer" title="核对书号来源">${escape(number)}</a>`
          : escape(number));
        return `<dt>${ref.print?'ISBN（纸本）':'ISBN'}</dt><dd>${numbers.join(' / ')}</dd>`;
      }
      return `<dt>${escape(label)}</dt><dd>${text}</dd>`;
    };
    const names=item.record.journal?{'外文书名':'原刊名','册次':'实售期号','副标题':'分期题名'}:{};
    const rows=main.map(([key,value])=>row([names[key]||key,value])),detailRows=print.map(row);
    const issue=item.record.periodical;
    if(issue){
      const source=item.record.source;
      rows.push(row(['文献类型','期刊']),row(['收录范围','馆藏书影与书目']));
      if(issue.inventory)rows.push(row(['馆藏号',issue.inventory]),row(['总登记号',issue.registration]),
        row(['主题',issue.subject]),row(['馆藏类别','Rankraščiai']),row(['材料与工艺','纸、印刷']));
      if(issue.issn)rows.push(row(['ISSN',issue.issn]));
      if(issue.exhibition)rows.push('<dt>关联展览</dt><dd><a href="#/research/item/'+escape(issue.exhibition)+'">立陶宛镂空花边</a></dd>');
      rows.push('<dt>馆方来源</dt><dd><a href="'+escape(source.url)+'" target="_blank" rel="noreferrer">LIMIS ↗</a></dd>');
    }
    const journal=item.record.journal;
    if(journal){
      const doll=data.records.find(r=>r.id===journal.dollId);
      rows.push(placeCards(doll?.source?.places));
      rows.push(row(['ISSN',journal.issn]));
      if(journal.libraryNumber)rows.push(row(['馆藏目录期号','№ '+journal.libraryNumber+'（按题名对应）']));
      rows.push('<dt>随刊人偶</dt><dd><a href="'+assetHref(journal.dollId)+'">'+escape(journal.dollName)+'</a></dd>');
    }
    const stickerLinks=bookLinks(item.id);
    if(stickerLinks)rows.unshift(stickerLinks);
    const ip=dollGroups.find(group=>group.books.includes(item.id));
    if(ip)rows.unshift(`<template data-source-site><div class="rm-toc-site node-object"><small>所属 IP</small><a href="${escape(dollHref(ip))}"><span>${escape(ip.name)}</span></a></div></template>`);
    const series=seriesMembers(items,item);
    if(series.length>1){
      const links=series.map(member=>member.id===item.id
        ? `<strong aria-current="page">${escape(member.volume||member.title)}</strong>`
        : `<a href="${assetHref(member.id)}" title="${escape(member.title)}">${escape(member.volume||member.title)}</a>`);
      rows.push(`<dt>同系列</dt><dd>已收录 ${series.length} 册　${links.join(' · ')}</dd>`);
    }
    if(item.id.startsWith('WW-BIB-ZJCT-')){
      rows.push('<dt>全套书影</dt><dd><a href="https://www.cafa.edu.cn/st/2022/90121895.htm" target="_blank" rel="noreferrer">中央美术学院 · 吕胜中著作</a> · <a href="https://m.thepaper.cn/newsDetail_forward_20490958" target="_blank" rel="noreferrer">澎湃新闻转载</a></dd>');
      if(item.record.coverSource?.startsWith('https://book.kongfz.com/'))rows.push(`<dt>封面出处</dt><dd><a href="${escape(item.record.coverSource)}" target="_blank" rel="noreferrer">${escape(item.record.coverNote)}</a></dd>`);
    }
    const editionIndex=main.findIndex(([label])=>label==='版次');
    const hasCard=print.length||entry?.editions?.length||entry?.imprints?.length;
    if(hasCard){
      const count=entry?.editions?.length;
      const value=main[editionIndex]?.[1]||(count>1?count+' 个版本':'查看版本');
      const trigger=`<dt class="ap-edition-label">版次</dt><dd><button type="button" class="ap-edition-trigger" aria-controls="book-edition-card" aria-expanded="false" aria-haspopup="dialog">${escape(value)}</button></dd>`;
      if(editionIndex>=0)rows[editionIndex]=trigger;
      else{
        const publication=main.findLastIndex(([key])=>['出版地','出版社','出版年','出版日期','出版项'].includes(key));
        rows.splice(publication<0?rows.length:publication+1,0,trigger);
      }
    }
    const keywords=bookKeywords(item.record);
    for(const keyword of keywords){
      // The nested subject bookmark above already links to the shelf.
      if(keyword==='民族色'||keyword==='色彩'&&keywords.includes('民族色'))continue;
      rows.push(row([keyword==='论文'?'文献类型':keyword==='教科书'?'图书形式':'主题词',keyword]));
    }
    if(/^https:\/\//.test(item.record.catalogUrl||''))rows.push('<dt>著录出处</dt><dd><a href="'+escape(item.record.catalogUrl)+'" target="_blank" rel="noreferrer">查看书目来源</a></dd>');
    function readingRow(title,links=[]){
      const anchors=links.flatMap(([label,url])=>{
        if(/^#\/asset\/WW-BIB-[A-Z0-9-]+$/.test(url))return '<a href="'+escape(url)+'">'+escape(label)+'</a>';
        if(!/^https:\/\//.test(url))return [];
        return '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>';
      });
      if(anchors.length)rows.push('<dt>'+title+'</dt><dd>'+anchors.join('<br>')+'</dd>');
    }
    for(const show of exhibitions){
      if(!show.sources?.some(source=>source.bookId===item.record.id))continue;
      rows.push('<dt>引用展览</dt><dd><a href="'+researchEntryHref(show)+'">'+escape(show.title)+'</a></dd>');
    }
    readingRow('原书定位',item.record.readingLinks||[]);
    if(item.id==='WW-BIB-LT-TUMENAS-2002')rows.push('<dt>纹样索引</dt><dd><a href="#/asset/WW-PAT-LT-10">立陶宛挑织带 · 表 XIX</a></dd>');
    if(/^WW-BIB-(?:LTT-|TXB-|FU-)/.test(item.record.id)){
      const citedBy=resources.filter(site=>site.sources?.some(source=>source.bookId===item.record.id));
      for(const site of citedBy)rows.push('<dt>引用条目</dt><dd><a href="'+researchEntryHref(site)+'">'+escape(site.title)+'</a></dd>');
      const objects=data.records.filter(r=>(isLatgale(r)||isFu(r))&&r.related_ids?.includes(item.record.id));
      if(objects.length)rows.push('<dt>对应展品</dt><dd>'+objects.map(r=>'<a href="'+assetHref(r.id)+'"><bdi class="ap-accession">'+escape(r.museumObject.accession||r.title)+'</bdi></a>').join('　')+'</dd>');
    }
    readingRow('著录参照',entry?.catalogLinks);
    if(item.record.media?.some(m=>m.coverId)){
      const originals=item.record.media.flatMap((m,i)=>{
        const title=i?'实物封面':'扫描封面';
        return [[title,m.rawPath||m.path],[title+'上传原图',m.original]].filter(([,path])=>
          /^\/(?:assets|library\/book-covers|media)\/[\w.-]+$/.test(path||''));
      });
      rows.push('<dt>原始书影</dt><dd>'+originals.map(([label,path])=>
        '<a href="'+escape(path)+'" target="_blank" rel="noopener">'+label+'</a>').join(' · ')+'</dd>');
    }
    const linked=new Set(credited.values());
    for(const org of institutions){
      const explicit=[catalog?.org?.id,item.record.source?.site_id].includes(org.id);
      if(linked.has(org))rows.push(institutionReference(org,'关联机构'));
      else if(explicit)rows.push('<dt>关联机构</dt><dd>'+institutionReference(org,'',true)+'</dd>'+institutionReference(org,'关联机构'));
    }
    if(catalog){
      if(catalog.reference)rows.push(row(['文献定位',catalog.reference]));
      rows.push(`<dt>相关地图</dt><dd><a href="${escape(catalog.mapHref)}">${escape(catalog.mapLabel||item.record.place+'地图版本')}</a></dd>`);
      if(catalog.org&&!websites.has(catalog.org.id))rows.push('<dt>关联机构</dt><dd><a href="'+escape(catalog.org.href)+'">'+escape(catalog.org.title)+'</a></dd>');
      rows.push(`<dt>著录出处</dt><dd><a href="${escape(catalog.url)}" target="_blank" rel="noreferrer">查看原始资料</a></dd>`);
    }
    const region=item.record.source;
    if(region?.branchHref?.startsWith('#/ethnic/') && region.branchLabel)
      rows.push(`<dt>所属支系</dt><dd><a href="${escape(region.branchHref)}">${escape(ethnicHeading(region.branchHref.split('/').pop(),region.branchLabel))}</a></dd>`);
    if(/^https:\/\/dl\.ndl\.go\.jp\/pid\/\d+$/.test(region?.readerPath||'')){
      rows.push(`<dt>全文</dt><dd><a href="${escape(region.readerPath)}" target="_blank" rel="noopener noreferrer">国立国会图书馆 · 阅读原书</a></dd>`);
    }
    if(region?.readerPath==='/assets/books/liangshan-yi/book.pdf')
      rows.push(`<dt>全文</dt><dd><a href="${region.readerPath}" target="_blank" rel="noopener">在线阅读原书（PDF）</a></dd>`);
    if(!catalog&&!region?.readerPath&&/^https:\/\/[^?#]+\.pdf(?:[?#]|$)/i.test(region?.url||'')){
      rows.push(`<dt>全文</dt><dd><a href="${escape(region.url)}" target="_blank" rel="noopener noreferrer">在线阅读原书（PDF）</a></dd>`);
    }
    readingRow('在线阅读',bookReadings(item.id));
    rows.push(archiveNumber(item.record));
    const evidence=(entry?.imprints||[]).map(({image})=>
      `<details><summary>版权页</summary><a href="${escape(image)}" target="_blank" rel="noopener"><img class="ap-imprint" src="${escape(image)}" alt="版权页" loading="lazy"></a></details>`).join('');
    const editions=(entry?.editions||[]).map(ed=>{
      const fields=[];
      function field(label,html){
        if(html)fields.push(`<dt>${label}</dt><dd>${html}</dd>`);
      }
      field('历史书名',ed.title && `<cite>${escape(ed.title)}</cite>`);
      field('出版地',escape(ed.place));
      field('出版社',escape(ed.publisher));
      field('ISBN',(ed.isbn||[]).map(escape).join(' / '));
      field('著录来源',/^https?:\/\//i.test(ed.source||'') ? `<a href="${escape(ed.source)}" target="_blank" rel="noreferrer">馆藏记录</a>` : escape(ed.source));
      const scan=ed.scan;
      field('扫描原页',scan?.pages.map(page=>`<a href="https://archive.org/details/${encodeURIComponent(scan.item)}/page/n${page.index}/mode/1up" target="_blank" rel="noreferrer" title="Internet Archive · 扫描叶号 ${page.leaf}">${escape(page.label)}</a>`).join(' '));
      const title=[ed.year&&ed.year+' 年',ed.statement].filter(Boolean).map(escape).join('　')||'版本详情';
      if(entry.editions.length===1)return `<strong>${title}</strong><dl>${fields.join('')}</dl>`;
      return `<details class="ap-edition"${ed.primary||(!entry.editions.some(e=>e.primary)&&ed===entry.editions[0])?' open':''}><summary>${title}</summary><dl>${fields.join('')}</dl></details>`;
    });
    const detailBlock=hasCard
      ? `<div id="book-edition-card" class="ap-edition-card" role="dialog" aria-label="版印信息" popover="manual"><div class="ap-edition-fields">${editions.join('')}</div>${detailRows.length?`<dl>${detailRows.join('')}</dl>`:''}${evidence}</div>`
      : '';
    const supplement=extra.length||notes.length
      ? `<details class="ap-book-print"><summary>著录附注</summary>${extra.length?`<dl class="ich-facts">${extra.map(row).join('')}</dl>`:''}${notes.map(note=>`<p>${escape(note)}</p>`).join('')}</details>`
      : '';
    return `<div class="ap-book-catalog"${reviewAttribute(item,entry,'catalog')}><h2 hidden>基本信息</h2><dl class="ich-facts">${rows.join('')}</dl>${detailBlock}${supplement}</div>`;
  }
  function reviewAttribute(item,entry,section){
    return (item.record?.mapCatalog||item.record?.dc||item.record?.aiSections?.includes(section)||entry?.aiSections?.includes(section)||section==='catalog'&&bookReadings(item.id))?` data-ai-section="${escape(canonicalBookId(item.id))}:${section}"`:'';
  }
  function bookContents(item){
    if(!isBook(item.record))return '';
    const album=volumeContents(item.id,options.sections);
    if(album)return album;
    const entry=bibliography[canonicalBookId(item.id)];
    const extracts=(entry?.extracts||[]).filter(([label])=>label==='印刷目录识读');
    const scans=entry?.contentsImages||[];
    const original=contentsScansHTML(scans);
    const lines=Array.isArray(item.record.contents)?item.record.contents:String(item.record.notes||'').split(/\r?\n/u).map(line=>/^\s*目录\s*[：:]\s*(.+)$/u.exec(line)?.[1].trim()).filter(Boolean);
    const transcript=extracts.flatMap(([, ,value])=>value.split(/[\r\n\x02]+/u).map(line=>line.trim()).filter(Boolean));
    const transcriptRows=transcript.map(line=>{
      const found=/^(.+?)\s+(?:page\s+)?(\d+(?:[-–]\d+)?)$/iu.exec(line);
      return found?{title:found[1],pages:found[2]}:{title:line};
    });
    const rows=entry?.toc?.length?entry.toc:lines.length?lines:transcriptRows;
    const text=contentsList(rows,entry?.pagination?.segments,title=>catalogText(title,item.record.names,entry?.nativeTerms));
    if(!original && !text)return '';
    return `<details class="ap-detail-section ap-book-contents" data-toc-title="目录"${text?reviewAttribute(item,entry,'contents'):''}><summary>目录</summary><div class="ap-contents-columns">${original}${text?`<div>${text}</div>`:''}</div></details>`;
  }
  function bookIntroduction(item){
    return bookIntroText(item)+tumenasNotes(item.id);
  }
  function bookIntroText(item){
    if(!isBook(item.record))return '';
    const entry=bibliography[canonicalBookId(item.id)];
    const sourced=entry?.introduction;
    if(sourced)return `<section class="ap-detail-section ap-book-introduction"${reviewAttribute(item,entry,'intro')}><h2>内容简介</h2><p${sourced.language?' lang="'+escape(sourced.language)+'"':''}>${escape(sourced.text)}</p><small>来源　<a href="${escape(sourced.url)}" target="_blank" rel="noreferrer">${escape(sourced.source)}</a></small></section>`;
    const extracts=entry?.extracts||[];
    const note=/^[ \t]*简介[ \t]*[：:](.+)$/mu.exec(item.record.notes||'')?.[1].trim();
    const intro=extracts.filter(([label])=>label.startsWith('内容简介')).map(([, ,text])=>text);
    if(!intro.length && note && note!==entry?.supersededIntroduction)intro.push(note);
    function section(title,key,paragraphs){
      return paragraphs.length?`<section class="ap-detail-section ap-book-introduction"${reviewAttribute(item,entry,key)}><h2>${title}</h2>${[...new Set(paragraphs)].map(text=>`<p>${catalogText(text,item.record.names,entry?.nativeTerms)}</p>`).join('')}</section>`:'';
    }
    const excerpt=item.record.paper?.excerpt;
    const quotation=excerpt?`<section class="ap-detail-section ap-book-introduction ap-paper-excerpt"${reviewAttribute(item,entry,'excerpt')}><h2>原文摘录</h2>
      <blockquote lang="${escape(item.record.dc.language)}" cite="${escape(item.record.paper.resources[0][1].split('#')[0])}#page=${excerpt.pdfPage}"><b>${escape(excerpt.heading)}</b>　${escape(excerpt.quote)}</blockquote>
      <p>译文　${escape(excerpt.translation)}</p>
      <small>${escape(item.record.dc.creator.join('、'))} · ${escape(excerpt.location)}（PDF 第 ${excerpt.pdfPage} 页）</small></section>`:'';
    return section('内容简介','intro',intro)+quotation+section('序言摘录','preface',extracts.filter(([label])=>label==='序言摘录').map(([, ,text])=>text));
  }
  function pageReference(source) {
    const pages = source.pages ?? source.page;
    return formatBookPages(pages);
  }
  function objectMetadata(record){
    if(!record)return '';
    const source=record.source||{};
    const object=record.museumObject;
    const rows=[];
    function field(label,value,href){
      if(!value)return;
      if(!href&&['收藏机构','摄影','图像署名'].includes(label)){
        const org=websites.get(museumCredit(value));
        if(org)href=researchEntryHref(org);
      }
      const text=escape(value);
      if(isFu(record)&&href?.startsWith('https://')){
        rows.push('<dt>'+label+'</dt><dd><a href="'+escape(href)+'" target="_blank" rel="noopener noreferrer">'+text+' ↗</a></dd>');
        return;
      }
      rows.push(`<dt>${label}</dt><dd>${href?.startsWith('#/')?`<a href="${escape(href)}">${text}</a>`:text}</dd>`);
    }
    if(record.collection_id==='ellis-island-vintage'){
      field('年代',record.date_text);
      field('来源地区',record.place,source.regionHref);
      field('出处',source.site,'#/research/websites/entries/ellis-island-vintage');
      for(const m of record.measurements)field(m.label,m.cm+' cm （'+m.inches+'″）');
      if(record.externalPhotos)field('原图',record.externalPhotos.length+' 张，外链');
      return rows.join('');
    }
    if(record.collection_id==='buryat'){
      field('数量',record.media?.length&&record.media.length+' 幅');
      field('摄影',source.author);
      field('来源',source.site||'用户提供');
    }
    const places=source.places??[{href:source.regionHref,label:source.regionLabel}];
    if(record.id===princeId){
      field('影像来源','用户供图');
      field('原图尺寸','695 × 1024 px');
      field('目录主题词',object.postcard.descriptors.join('、'));
      return rows.join('');
    }
    if(record.id===bandId){
      field('所属收藏',object.department);
      field('采集人',object.collector);
      field('入藏来源',object.credit);
      field('图像署名',object.photographer);
      field('馆页更新',source.modified);
      return rows.join('');
    }
    const geo=geography(record.id);
    const references=new Set();
    if(geo?.mapReference)references.add(geo.mapReference);
    for(const place of places)if(place.href?.startsWith('#/')&&place.label){
      if(isFu(record)||place.locator)continue;
      if(isLatgale(record)&&place.href.startsWith('#/atlas?')){
        if(object.originalPlaces.some(key=>garmentPlace(key)?.href===place.href))field(object.placeRole,place.label,place.href);
        continue;
      }
      const id=place.regionId||geographicId(place.href)||place.href.split('/').pop();
      const region=geography(id);
      if(!object?.limis&&!object?.dimu&&record.collection_id!=='simuna')field('地区',regionHeading(id,place.label),region?.href||place.href);
      if(region?.mapReference)references.add(region.mapReference);
    }
    for(const {country,id,label} of references)
      field('行政区参照',label+'（'+id+'）','#/atlas?'+new URLSearchParams({country,region:id,focus:'1'}));
    if(source.branchHref?.startsWith('#/ethnic/')&&source.branchLabel)
      field('所属支系',ethnicHeading(source.branchHref.split('/').pop(),source.branchLabel),source.branchHref);
    if(geo){
      field('区域类型',geo.label);
      const parent=byId.get(record.region_parent_id);
      if(parent)field('所属地区',parent.title,recordHref(parent.id));
      if(geo.county){
        field('登记名称',geo.county.registerName);
        field('县代码',String(geo.county.registerCode));
        const neighbors=geo.county.neighbors.map(id=>byId.get(id)).filter(Boolean);
        if(neighbors.length)rows.push('<dt>相邻</dt><dd>'+neighbors.map(row=>`<a href="${recordHref(row.id)}">${escape(row.title)}</a>`).join('、')+'</dd>');
      }
    }
    if(object){
      const museum=websites.get(source.site_id);
      if(record.collection_id==='eyewear'&&!object.accession)field('影像来源',source.author,researchEntryHref(museum));
      else if(object.repository)field(isFu(record)&&object.venue?'拍摄场馆':'收藏机构',object.repository,(isLatgale(record)||isFu(record))&&museum?researchEntryHref(museum):undefined);
      else if(museum&&!isFu(record)&&(!isDoll(record)||museum.kind==='institutions'))field('收藏机构',museum.title,researchEntryHref(museum));
      if((isDoll(record)||object.limis)&&object.accession){
        rows.push('<dt>入藏编号</dt><dd><bdi class="ap-accession">'+escape(object.accession)+'</bdi></dd>');
      }else field('入藏编号',object.accession);
      if(object.dimu){
        field('署名',object.dimu.inscription.replace(/^Signatur: /,''));
        field('分类',object.dimu.classification);
        field('DiMu 编号',object.objectId,source.url);
        field('许可',source.license,object.dimu.licenseUrl);
        field('发布日期',source.date);
        field('更新日期',source.modified);
        const platform=websites.get(source.website_id);
        if(platform)field('收录站点',platform.title,researchEntryHref(platform));
      }
      if(object.limis){
        if(object.limis.primaryAccountingNo)rows.push('<dt>初始登记号</dt><dd><bdi class="ap-accession">'+escape(object.limis.primaryAccountingNo)+'</bdi></dd>');
        field(object.makerRole||(object.limis.manufacturers||object.designer?'制作者':'织造者'),object.maker);
        field('三维复刻',object.modelStatus);
        field('设计者',object.designer);
        field('保存状况',object.condition);
        field('图像许可',source.license);
        const platform=websites.get(source.website_id);
        if(platform)field('收录站点',platform.title,researchEntryHref(platform));
      }
      for(const show of exhibitions){
        const index=show.exhibits.findIndex(row=>row.recordId===record.id);
        if(index>=0)field('参展记录',show.title+' · 第 '+(index+1)+(isFu(record)?' 幅':' 件'),researchEntryHref(show));
      }
      field('所属收藏',object.department);
      for(const id of record.ethnicities||[]){
        const group=peopleById.get(id);
        field('民族',group?group.name+'（'+group.native+'）':ethnicHeading(id),'#/ethnic/'+encodeURIComponent(id));
      }
      if(isSampler(record)){
        if(!record.ethnicities?.length)field('民族',samplerPeople(record));
        field('文献位置',object.figure);
        field('技法',object.technique);
      }
      if(isDoll(record)&&object.cultures?.length){
        rows.push('<dt>所属文化区</dt><dd>'+object.cultures.map(v=>escape(dollLabel('culture',v))).join('、')+'</dd>');
      }else if(isDoll(record)&&record.culture?.text){
        const label=dollLabel('culture',record.culture.text);
        const place=dressPaths(record).flat().find(p=>p.label===label);
        field(place?.town?'服饰地名':'所属文化区',object.catalog?label:record.culture.text,place?.town?place.href:undefined);
      }
      else if(!record.ethnicities?.length)field('文化',record.culture?.text);
      if(!object.limis&&!object.dimu&&!isFu(record))field(object.catalog?.year?(record.date_text?.length===7?'发行年月':'发行年'):'年代',record.date_text,object.catalog?.year&&filterHref({year:object.catalog.year}));
      field('流行年代',object.popularity);
      if(isFu(record)){
        field('所属专题',object.group,fuDirectory('group',object.group));
        for(const label of object.places)field(object.role,label,source.places.find(p=>p.label===label)?.href||fuDirectory('place',label));
        field('制作年代',object.made);
        field(object.era+'时间',object.date);
        field(object.era+'者',object.actor,fuDirectory('actor',object.actor));
        field('技法',object.technique);
        field('图像许可',source.license);
        field('资料站点','芬兰－乌戈尔数据共享空间','#/research/websites/entries/fu-dataspace');
        if(object.fu)field('FUDS',object.fu,fuOrigin+'Item:'+object.fu);
        if(object.tb)field('TextileBase',object.tb,'https://reprexbase.eu/textilebase/Item:'+object.tb);
        if(object.catalogue)field('馆藏目录',object.accession||record.title,object.catalogue);
      }else if(isLatgale(record)){
        field('民族志区域','拉特加莱 · Latgale',latgaleMap);
        if(!places.some(p=>p.href?.startsWith('#/atlas?')))field(object.placeRole,record.place);
        field('穿着者',object.wearers.join('、'));
        field('用途',object.use);
        field('技法',object.technique);
        field('剪裁',object.cut);
        field('颜色',object.colors.join('、'));
        field('年份字段',object.timeStatement);
        field('年代关联人',object.associated);
        field('Textilebase',object.objectId+' · '+object.group+' · Q141',latgaleHref);
        if(object.nmkk){
          const n=object.nmkk;
          field('制作地（NMKK）',n.manufacture,garmentPlace(n.map)?.href);
          field('作者（NMKK）',n.maker);
          rows.push('<dt>馆藏目录</dt><dd><a href="'+escape(n.url)+'" target="_blank" rel="noopener noreferrer">NMKK '+escape(n.id)+' ↗</a></dd>');
        }
        field('图像许可',source.license);
        if(object.photoReferences?.length){
          const links=object.photoReferences.filter(ref=>/^https:\/\//.test(ref.url)).map(ref=>
            `<a href="${escape(ref.url)}" target="_blank" rel="noopener noreferrer">${escape(ref.title)} ↗</a>`+
            (ref.bookId?'　<a href="'+assetHref(ref.bookId)+'">图录条目</a>':''));
          const preview=object.nmkk?.thumbnail?'<button type="button" class="ap-museum-load" data-nmkk-preview>加载馆方缩略图</button><span role="status"></span>':'';
          rows.push('<dt>馆方图版</dt><dd>'+preview+links.join('<br>')+'</dd>');
        }else if(!record.media.length)field('照片','原条目未附照片');
        else field('照片',record.media[0].label);
      }else if(!object.limis&&!object.dimu)field(isDoll(record)?object.placeRole||'来源地':isSampler(record)?object.placeRole||'制作地':'产地',record.place);
      field('类别',object.type==='随刊人偶'?'随刊赠品':object.type);
      if(isDoll(record)){
        const photoNote=source.site_id==='wikimedia-commons'&&!object.repository;
        const catalog=object.catalog;
        if(catalog){
          const values=dollValues(record),style=dollStyle(record);
          const scope=catalog.ip?{ip:catalog.ip}:catalog.family?{line:catalog.family}:{};
          const links=(label,key,items,divider='、')=>{
            if(!items.length)return;
            const paths=key==='region'?dressPaths(record).flat():[];
            const list=items.map(text=>'<a href="'+escape(paths.find(p=>p.label===text)?.href||filterHref({[key]:text}))+'">'+escape(dollLabel(key,text))+'</a>');
            rows.push('<dt>'+label+'</dt><dd>'+list.join(divider)+'</dd>');
          };
          field('IP',dollLabel('ip',catalog.ipName),filterHref({ip:catalog.ip}));
          links('系列','line',values.line.filter(line=>line!==object.type&&line!==style),'、');
          field('款式',dollLabel('style',style),filterHref({...scope,style}));
          field('选项',dollLabel('variant',object.variant),filterHref({...scope,style,variant:object.variant}));
          links('服饰国家或地区','region',dollRegionPath(values.region)?values.region.slice(-1):values.region,'、');
          links('服饰与主题','tag',values.tag.filter(tag=>tag!==object.type));
          field(escape(catalog.numberLabel||'商品编号'),object.model);
          field('版次',object.edition);
          field('发售范围',object.distribution);
          field('目录国别',catalog.country,filterHref({country:catalog.country}));
          field('文化区依据',object.cultureBasis);
          if(source.title!==record.title)field(catalog.id==='mercari'?'实拍页题名':'来源题名',source.title);
          field('美泰目录题名',object.listTitle);
          field('美泰客服页年份',object.serviceYear);
          field('BarbiePedia 题名',object.collectorTitle);
          field('BarbiePedia 年份',object.otherYear);
          field('BarbiePedia 编号',object.otherNumber);
          field('本体生产商',object.bodyMaker);
          field('关节',object.joints);
          field('眼睛',object.eyes);
        }
        if(!catalog&&object.dressTags?.length){
          const tags=dollValues(record).tag.map(tag=>'<a href="'+escape(filterHref({tag}))+'">'+escape(dollLabel('tag',tag))+'</a>');
          rows.push('<dt>服饰与主题</dt><dd>'+tags.join('、')+'</dd>');
        }
        field('国家归属',object.country);
        field('数量',object.quantity);
        field('配件',object.accessories);
        field('购藏记录',object.purchase);
        field('图版范围',object.photoScope);
        field('收藏系列',object.provenance);
        field('称呼（摄影者）',object.localName);
        field(photoNote?'服饰（摄影者）':'服饰',object.costume);
        field('面部（摄影者）',object.technique);
        field('工艺',object.craft);
        field('相似类型（摄影者）',object.similarTo);
        field('品牌',object.brand);
        field('实物标记',object.mark);
        field('采集者',object.collector);
        field('赠送人',object.donor);
        field('赠送日期',object.giftDate);
        field('拍摄地',object.photographedAt);
        field('拍摄日期',object.photographed);
        if(source.site_id==='wikimedia-commons')field('原文件名',source.title);
        field('图像许可',source.license);
      }
      if(isSampler(record)){
        field('针法',object.stitch);
        field('布面题记（馆录）',object.inscription);
      }
      if(!object.limis&&!object.dimu)field('材质',object.material);
      field('尺寸',object.dimensions);
      if(isSampler(record)||isDoll(record)||record.collection_id==='japan-textiles'){
        field(object.figure?'原图注名称':'馆方题名',object.original);
        if(record.collection_id==='japan-textiles'){
          field('图像编号',object.imageNumber);
          field('拍摄日期',object.photographed);
          field('图像许可',source.license);
        }
        field('馆方分类',object.nativeType);
        field('使用地',object.usePlace);
        field(isSampler(record)?'采集地':'征集地',object.acquisitionPlace);
      }
      if(['sylianka','ua-skirt'].includes(record.collection_id)||isSampler(record)||isDoll(record)){
        field('制作者',object.maker);
        field('服饰制作',object.costumeCredit);
        field('馆方对象编号',object.objectId);
      }
      field('入藏来源',object.credit);
      field('展厅',object.gallery);
      if(!isSampler(record))field(isDoll(record)?'图像署名':'摄影',object.photographer);
      if(record.collection_id==='grm-costume'){
        field('馆方原图',object.originalPixels);
        field('影像权利',object.imageRights);
      }
      if(record.collection_id==='eyewear'){
        field('原名',source.title);
        field('馆方对象编号',object.objectId);
        field('商品编码',object.model);
        field('图像尺寸',record.media?.[0] && record.media[0].width+' × '+record.media[0].height+' px');
        field('影像权利',source.license);
      }
    }
    return rows.join('');
  }
  function exhibitionNavigation(record){
    if(!record)return '';
    return exhibitions.map(show=>{
      const slides=isFu(record)?show.exhibits.filter((s,i,a)=>a.findIndex(t=>t.recordId===s.recordId)===i):show.exhibits;
      const i=slides.findIndex(row=>row.recordId===record.id);
      if(i<0)return '';
      const link=(row,label)=>row?'<a href="'+assetHref(row.recordId)+'">'+label+'</a>':'';
      return '<nav class="ap-exhibition-nav" aria-label="参展藏品"><a href="'+researchEntryHref(show)+'">'+escape(show.title)+' · '+(i+1)+' / '+slides.length+'</a>'+
        link(slides[i-1],'← 上一件')+link(slides[i+1],'下一件 →')+'</nav>';
    }).join('');
  }
  function plateDescription(record) {
    const reading=knkText(record,escape);
    if(reading)return reading;
    if(record?.id==='WW-PD-AE32DBF0A483'){
      const labels='图版左侧的两套服装均标作 Vestfold，右侧两套分别标作 Romerike 和 Østfold。';
      const postcard='卡门·阿马托在游记中展示了她在挪威民俗博物馆购买的纸偶明信片，第一张就是乌妮与埃琳。';
      return '<section class="ap-detail-section" data-ai-section="WW-PD-AE32DBF0A483:plate" data-content-origin="original-edited"><h2>第 12 号纸偶明信片</h2>'+
        '<div class="mp-asset-links"><a class="ap-bookmark-tag" href="'+escape(referenceUrl(record.source))+'" target="_blank" rel="noopener noreferrer">查看整版图 ↗</a></div>'+
        '<p>'+labels+paragraphNote(record.id+'-labels',record.source,labels)+'</p>'+
        '<p>'+postcard+paragraphNote(record.id+'-postcard',record.citations[1],postcard)+'</p></section>';
    }
    if(record?.id==='WW-LIMIS-LEM-AD-7241')return fitting7241(record,escape);
    if(record?.museumObject?.regionalDress)return dressNotes(record);
    if(record&&profileFor(record.id))return profileSections(record,catalogText,escape);
    if(isFu(record))return fuEvidence(record);
    if(isLatgale(record))return garmentEvidence(record);
    const source=record?.source;
    if(record?.id===bandId)return bandNotes(false);
    const label=record?.museumObject?.label;
    if(label?.original){
      return `<section class="ap-detail-section" data-ai-section="${escape(record.id)}:description" data-origin-url="${escape(source?.url||'')}" data-content-origin="${label.translation?'translation':'original'}"><h2>展签</h2>
        <blockquote class="entry-original" lang="${escape(label.lang||'en')}">${escape(label.original)}</blockquote>
        ${label.translation?`<p lang="zh-CN">${escape(label.translation)}</p>`:''}</section>`;
    }
    if (!source?.record_id && !source?.site_id && !source?.accessed) return '';
    if(record.collection_id==='eyewear'){
      const lines=[record.notes,...(record.observations||[])].filter(Boolean);
      const body=lines.map(line=>`<p>${catalogText(line,record.names)}${eyeCitation(record,line,line===record.museumObject?.popularity+'。')}</p>`).join('');
      return `<section class="ap-detail-section" data-ai-section="${escape(record.id)}:description" data-content-origin="original-edited" data-origin-url="${escape(source.url)}"><h2>影像与形制</h2>${body}</section>`;
    }
    if(record.museumObject?.passageRefs){
      const body=record.observations.map((line,i)=>{
        const reference={...source,section:source.section+' · '+record.museumObject.passageRefs[i]};
        return '<p>'+escape(line)+paragraphNote(record.id+'-limis-'+i,reference,line)+'</p>';
      }).join('');
      return '<section class="ap-detail-section" data-content-origin="original-edited" data-origin-url="'+escape(source.url)+
        '" data-ai-section="'+escape(record.id)+':description"><h2>馆藏说明与摘译</h2>'+body+'</section>';
    }
    if(record.id==='WW-NM-101086681'){
      const first='布达佩斯民族志博物馆将这对木偶著录为日本婚礼木芥子，制作地记为日本，使用地为维也纳。';
      const second='韩国国立民俗博物馆记载，传统婚礼中，新娘在额头和双颊点红。';
      const third='女偶的面饰与这种妆式相似。所绘服饰可能取材于韩国婚礼，具体归属待考。';
      return '<section data-ai-section="WW-NM-101086681:wedding"><h2>婚服辨识</h2><p>'+first+paragraphNote(record.id+'-catalog',record.source,first)+
        '</p><p>'+second+paragraphNote(record.id+'-makeup',record.citations[0],second)+third+paragraphNote(record.id+'-photo',{...record.source,section:'馆图 · 女偶面部'},third)+'</p></section>';
    }
    const paragraphs = source.site_id ? [record.notes,...(record.observations||[])].filter(Boolean) : record.observations||[];
    const captionLabels = new Set(source.site_id ? (record.media||[]).map(entry=>entry.label) : []);
    const county=geography(record?.id)?.county;
    const description = paragraphs.filter(line=>!captionLabels.has(line)&&!(county&&
      (line.startsWith(county.name+'是立陶宛十个县之一。地址登记册以')||line.startsWith('按登记册的县界，'+county.name+'与')))).map(line => `<p>${catalogText(line,record.names)}</p>`).join('');
    const heading=record.collection_id==='local-gazetteer'?'文献定位':record.collection_id==='adu'?'影像与形制':(record.collection_id==='kcisa-traditional-patterns'||record.collection_id?.startsWith('taquile-'))?'资料与考证':(['estonian-dance','simuna'].includes(record.collection_id)?'影像出处与服饰':'') || record.museumObject?.heading || (record.collection_id==='ukrainian_photo_001'?'照片与模型':'') || (record.category==='地区'?'地区概况':source.site_id==='fourdculture'?'图像背景':'');
    if(record.id==='WW-UA-149477')return '<section data-ai-section="WW-UA-149477:structure"><h2>腰褶与横折</h2><div class="mp-asset-links"><a class="ap-bookmark-tag" href="#/asset/node-ua-tucked-skirt">横折抽褶裙</a></div>'+description+'</section>';
    if(record.id?.startsWith('WW-NMP-')&&record.source?.site_id==='nmp-taiwan'&&['atayal','seediq','nmp-oceania'].includes(record.collection_id)){
      const n=record.museumObject.accession;
      const urls=n==='20060300008'?[['平裁版型','#/experience/flat-cut?preset=seediq'],['短上衣','#/asset/node-seediq-shirt']]:
        n==='20110800153001'?[['剪穗腰带','#/asset/node-bark-belt?long=1']]:
        n==='20112300178'?[['邮票图集','#/assets?type=images&topic=stamps']]:
        n==='20051700036'?[['平裁版型','#/experience/flat-cut?preset=atayal'],['女子长衣','#/asset/node-atayal-coat'],['下摆珠穗','#/asset/node-atayal-fringe']]:
        n==='20110800151001'?[['树皮裙','#/asset/node-bark-skirt'],['树皮腰带','#/asset/node-bark-belt']]:
        n==='20111800045'?[['种子项饰','#/asset/node-nmp-seeds'],['串珠配方','#/experience/beads?preset=nmp-seeds']]:
        n.startsWith('201108')?[['布幅配方','#/experience/sansheng?preset='+n]]:[['邮票抠图','#/assets?type=images&topic=stamps&stamp=nmp-'+n]];
      return '<section class="ap-detail-section" data-ai-section="'+record.id+':description"><h2>'+heading+'</h2><div class="mp-asset-links">'+urls.map(([label,url])=>'<a class="ap-bookmark-tag" href="'+url+'">'+label+'</a>').join('')+'</div>'+description+'<small>國立臺灣史前文化博物館 · <a href="'+source.url+'">核对馆方原文</a></small></section>';
    }
    if(record.id==='WW-TAQUILE-P01')return `<section class="ap-detail-section" data-ai-section="WW-TAQUILE-P01:description"><h2>图像色卡</h2><p><a href="#/assets?type=colors&paint=taquile-rosas-image">打开可复制的六色色卡</a></p>${description}</section>`;
    if(!description)return '';
    if(record.museumObject?.limis&&heading==='馆藏说明译文')return `<section class="ap-detail-section" data-content-origin="translation" data-origin-url="${escape(source.url)}" data-ai-section="${record.id}:description"><h2>${escape(heading)}</h2>${description}<small><a href="${escape(source.url)}" target="_blank" rel="noreferrer">LIMIS 馆藏说明原文 ↗</a></small></section>`;
    if(record.id==='WW-LIMIS-LEM-AD-631')return '<section class="ap-detail-section" data-content-origin="translation" data-origin-url="'+escape(source.url)+'" data-ai-section="'+record.id+':description"><h2>'+escape(heading)+'</h2>'+description+'<small><a href="'+escape(source.url)+'" target="_blank" rel="noreferrer">LIMIS 制作说明 ↗</a></small></section>';
    return heading ? `<section class="ap-detail-section" data-ai-section="${escape(record.id)}:description"><h2>${escape(heading)}</h2>${description}</section>`
      : description.replaceAll('<p>','<p data-entry-text>');
  }
  function bookPlates(book) {
    if(book.id===plaidsBook){
      const cards=plaids.map(p=>({title:p.key+' '+p.name,category:'PDF 第 '+p.page+' 页',href:assetHref(p.id),cover:p.cover}));
      return regionSection(book.id,'plaids','织样配方',`<p><a href="${assetHref(plaidsAlbum)}">浏览 24 款格纹织样</a></p>`+regionCardGrid(cards));
    }
    if(bookSetts.has(book.id)){
      const cards=bookSetts.get(book.id).map(t=>{
        const {label,category,href,cover}=patternCard(t);
        return {title:label,category,href,cover};
      });
      return regionSection(book.id,'setts','格纹配方',regionCardGrid(cards));
    }
    const entries = data.records.filter(record => record.source?.record_id === book.id);
    if (!entries.length) return '';
    const card = record => {
      const cover = record.media?.find(entry => entry.role === 'source') || record.media?.[0];
      const dimensions = Number.isSafeInteger(cover?.width) && Number.isSafeInteger(cover?.height)
        ? `width="${cover.width}" height="${cover.height}"` : '';
      const page = pageReference(record.source);
      return `<a class="ap-card" href="${assetHref(record.id)}">${cover ? `<div class="ap-card-image">${albumPreview(record)||image(cover.path, '', dimensions)}</div>` : ''}<div class="ap-card-caption"><span>${catalogText(record.title,record.names)}</span>${page ? `<small>${escape(page)}</small>` : ''}</div></a>`;
    };
    const groups = new Map();
    for (const entry of entries) {
      const chapter = entry.source.chapter || '';
      if (!groups.has(chapter)) groups.set(chapter,[]);
      groups.get(chapter).push(entry);
    }
    const sections = [...groups].map(([chapter,rows])=>
      `${chapter?`<h3>${escape(chapter)}</h3>`:''}<div class="lr-masonry">${rows.map(card).join('')}</div>`);
    return `<section class="ap-detail-section"><h2>图版与条目</h2>${sections.join('')}</section>`;
  }
  function referenceObject(item,id=item.entry?.record_id){
    const record=id&&data.records.find(row=>row.id===id);
    if(!record)return '';
    const cover=record.media?.find(entry=>entry.role==='source')||record.media?.[0];
    const object=`<template data-source-site><div class="rm-toc-site node-object"><small>${isPaper(record)?'参考论文':isBook(record)?'参考图书':item.entry?.id==='pleated-skirt'?'参考影像':['stomff','hero-band','adu','buryat','estonian-dance','simuna','eyewear','kirillov','sarafan-fit'].includes(record.collection_id)?'参考影像':'参考实物'}</small>
      ${isPaper(record)?renderShelfBook(record,{direct:true}):`<a href="${assetHref(record.id)}">${cover?image(cover.path,''):''}<span>${catalogText(record.title,record.names)}</span></a>`}
    </div></template>`;
    return object+sourceFooter({record},true);
  }
  function bandReferences(slug){
    const links=items.flatMap(({record:r})=>{
      if(!r?.patternReferences)return [];
      const match=r.patternReferences.find(ref=>ref.id===slug);
      if(!match&&!r.related_ids?.includes(slug))return [];
      return ['<a href="'+assetHref(r.id)+'">'+escape(r.title)+'（'+escape(r.museumObject.accession)+'）</a>'];
    });
    if(!links.length)return '';
    return '<section class="ap-detail-section" data-ai-section="'+escape(slug)+':band-references"><h2>参考实物</h2>'+[...new Set(links)].join('、')+'</section>';
  }
  function related(item){
    if(item.id==='WW-LIMIS-SAM-EO-23')return relatedStickers(item,items)||'';
    if(item.record?.museumObject?.limis||item.record?.museumObject?.dimu)return '';
    const lhasa=lhasaDetails(item,lhasaRecipe,items,card);
    if(lhasa!==null)return lhasa;
    const stickers=relatedStickers(item,items);
    if(stickers!==null)return stickers;
    if(item.entry&&item.kind==='nodes')return `<section class="ap-detail-section"><h2>其他节点样式</h2><div class="ap-node-strip" tabindex="0" role="region" aria-label="其他节点样式，左右滑动查看更多">${items.filter(row=>row.kind==='nodes'&&row.id!==item.id).map(card).join('')}</div></section>`;
    const weaves=folkPlates.filter(p=>item.id===weavingBookId||item.record?.id===scanId(p.page));
    if(weaves.length){
      const links=weaves.map(p=>`<a class="ap-card" href="${assetHref(p.id)}"><div class="ap-card-image">${image(p.cover,p.title)}</div><div class="ap-card-caption">${p.title}</div></a>`).join('');
      const origin=item.id===weavingBookId?bookPlates(item.record):`<p>出处　<a href="${assetHref(weavingBookId)}">《白俄罗斯民间纹样》</a>（1953） · ${escape(item.record.source.pages)}</p>`;
      return origin+`<section class="ap-detail-section" data-ai-section="${item.record.id}:weaves"><h2>数字化纹样</h2><div class="ap-card-grid">${links}</div></section>`;
    }
    if (isBook(item.record)) return bookPlates(item.record);
    const parentId=item.record?.record_type==='ensemble'?item.record.id:item.record?.parent_id;
    const rows=items.filter(row=>row.kind==='models'&&(parentId?row.record.parent_id===parentId:item.record?.collection_id&&row.record.collection_id===item.record.collection_id));
    return rows.length?`<section class="ap-detail-section"><h2>${item.record.record_type==='ensemble'?'套装部件':'同组资产'}</h2><div class="ap-card-grid${isBasicModel(item)?' ap-basic-siblings':''}">${rows.filter(row=>row.id!==item.id).map(card).join('')}</div></section>`:'';
  }
  function originalHref(source,item,passage){
    const requested=item.kind==='books'?new URLSearchParams(globalThis.location?.hash?.split('?')[1]).get('pdfPage'):'';
    return locatedPDF(source,requested)||referenceUrl({...source,passage});
  }
  function placeCards(places){
    let siteCard='';
    for(const place of places||[]){
      if(!place.locator||!(place.href?.startsWith('#/region/')||place.href==='#/atlas'))continue;
      const country=place.adminCountry?' data-admin-country="'+escape(place.adminCountry)+'"':'';
      siteCard+='<template data-source-site><div class="rm-toc-site" data-weave-locator="'+escape(place.locator)+'"'+country+(place.point?' data-place-point="'+place.point.join(',')+'"':'')+'>'+
        (place.caption?'<small>'+escape(place.caption.replace(/参照$/,''))+'</small>':'')+'<a href="'+escape(place.href)+'">'+escape(place.label)+'</a></div></template>';
    }
    return siteCard;
  }
  function sourceFooter(item,referencesOnly=false){
    const source=item.record?.source;
    const node=item.kind==='nodes'&&item.entry;
    const links=[];if(!source?.record_id && !source?.accessed && source?.url&&/^https?:\/\//i.test(source.url))links.push(`<a href="${escape(source.url)}" target="_blank" rel="noreferrer">${escape(source.title&&(isBook(item.record)||byId.get(source.record_id)?.kind==='books')?bookLinkTitle(source.title):source.title||source.author||'原始来源')}${externalLinkMark(source.url)}</a>`);
    if (!source?.record_id && source?.contents_url && /^https?:\/\//i.test(source.contents_url)) {
      links.push(`<a href="${escape(source.contents_url)}" target="_blank" rel="noreferrer">页码依据 · 公开目录${externalLinkMark(source.contents_url)}</a>`);
    }
    let bookCard='';
    if(source?.record_id){
      const book=byId.get(source.record_id);
      const journal=book?.record?.journal;
      const title=journal?book.record.bookTitles.foreign:book?.title||source.title||'查看图书条目';
      const bookImage=book?.record?.paper?.firstPage||book?.cover;
      const cover=book?.kind==='books'&&bookImage?image(bookImage,''):'';
      const pdfPage=pdfLocation(book?.record?.paper?{url:book.record.source.url,...source}:source);
      const pages=journal?'原刊 · '+journal.label+' · '+book.record.source.year:source.hidePageLabel?'':pageReference(source)||(pdfPage?'PDF 第 '+pdfPage+' 页':'');
      const href=assetHref(source.record_id)+(pdfPage?'?pdfPage='+pdfPage:'');
      bookCard=book?.record?.paper?`<template data-source-site><div class="rm-toc-site node-object"><small>参考论文</small>${renderShelfBook(book,{pdfPage})}${pages?`<span class="ref-location">${escape(pages)}</span>`:''}</div></template>`:`<template data-source-book><a class="rm-toc-book" href="${href}">${cover}${pages?`<small>${escape(pages)}</small>`:''}<span${journal?' lang="ru"':''}>${escape(book?.kind==='books'?bookLinkTitle(title):title)}</span></a></template>`;
    }
    const institution=websites.get(source?.institution_id||source?.site_id);
    const site=websites.get(source?.website_id)||institution;
    let siteCard='';
    const catalog=item.record?.museumObject?.catalog;
    const files=media(item);
    const firstOriginal=files.find(file=>/^https?:\/\//i.test(file.originalUrl||''))?.originalUrl;
    if(!site&&(catalog||firstOriginal||(!bookCard&&item.kind!=='books'&&referenceUrl(source)&&files.length))){
      const entry=files[mediaIndex],original=entry?.originalUrl;
      const articleUrl=originalHref(source||{},item,entry?.passage||source?.passage);
      let host='';
      try{host=new URL(articleUrl||firstOriginal).hostname.replace(/^www\./,'')}catch{}
      const label=catalog?.sourceLabel||source?.site||catalog?.publisher||host||'图像来源';
      const url=catalog?.url!==source?.url&&catalog?.url?.startsWith('https://')?catalog.url:null;
      const brand='<strong>'+escape(label)+'</strong>'+(host&&host!==label?'<span>'+escape(host)+'</span>':'');
      const href=catalog?filterHref({catalog:catalog.id}):articleUrl;
      siteCard=`<template data-source-site><div class="rm-toc-site">
        <div class="rm-source-identity">
          ${href?`<a class="rm-site-brand rm-auto-brand" href="${escape(href)}" ${catalog?'':'target="_blank" rel="noopener noreferrer"'}>${brand}</a>`:`<div class="rm-site-brand rm-auto-brand">${brand}</div>`}
          <div class="rm-site-citations">${source?.title?'<small>'+webReference(source,{compact:true})+'</small>':''}
          ${url?'<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(dollLabel('line',catalog.series)||label)+' ↗</a>':''}</div>
        </div>
        <div class="rm-source-actions">
          ${articleUrl?'<a class="rm-site-original" data-site-article href="'+escape(articleUrl)+'" target="_blank" rel="noopener noreferrer">查看原文</a>':''}
          ${firstOriginal?`<a data-image-original aria-label="查看原图" title="查看原图" target="_blank" rel="noopener noreferrer" ${/^https?:\/\//i.test(original)?'href="'+escape(original)+'"':'hidden'}>${lineIcon('images')}</a>`:''}
        </div>
      </div></template>`;
    }
    if(site){
      const entry=media(item)[mediaIndex];
      const articleUrl=originalHref(source,item,entry?.passage||source.passage);
      const original=entry?.originalUrl;
      const more=isSampler(item.record)?[]:(item.record.citations||[]).filter(ref=>ref.title);
      const citations=more.map(ref=>`<li>${webReference(ref)}${ref.quote?`<blockquote>${languageRun(ref.quote,ref.language)}</blockquote>`:''}</li>`).join('');
      const wikiLabel=site.id==='wikipedia'?({ja:'日文',en:'英文',de:'德文'}[source.language]||'')+'　'+source.title:'';
      siteCard=`<template data-source-site${wikiLabel?' data-wiki-label="'+escape(wikiLabel)+'"':''}><div class="rm-toc-site">
        <div class="rm-source-identity">
          ${site.catalogLabel?`<small>${escape(site.catalogLabel)}</small>`:''}<a class="rm-site-brand" href="${researchEntryHref(site)}">${site.backdropLogo||site.logo||site.cover?image(site.backdropLogo||site.logo||site.cover,site.title):escape(site.title)}${site.kind==='institutions'&&site.cover&&!site.logoOnly&&(site.logo||site.backdropLogo)&&site.cover!==(site.logo||site.backdropLogo)?image(site.cover,''):''}</a>
          <div class="rm-site-citations"><small>${webReference(source,{compact:true})}</small>${citations?`<ol>${citations}</ol>`:''}</div>
        </div>
        <div class="rm-source-actions">
          ${articleUrl?`<a class="rm-site-original" data-site-article href="${escape(articleUrl)}" target="_blank" rel="noopener noreferrer">查看原文</a>`:''}
          ${media(item).some(file=>/^https?:\/\//i.test(file.originalUrl||''))?`<a data-image-original aria-label="查看原图" title="查看原图" target="_blank" rel="noopener noreferrer" ${/^https?:\/\//i.test(original||'')?`href="${escape(original)}"`:'hidden'}>${lineIcon('images')}</a>`:''}
        </div>
      </div></template>`;
    }
    const owner=websites.get(repositoryId(item.record));
    if(owner&&owner!==institution&&owner!==site)siteCard+=institutionReference(owner,'收藏机构');
    if(institution?.institutionType==='文创品牌'&&institution!==site){
      siteCard+=institutionReference(institution,'品牌');
    }else if(institution?.kind==='institutions'&&institution!==site&&(!isDoll(item.record)||site?.catalogLabel)){
      siteCard+=institutionReference(institution,site?.catalogLabel?'收藏机构':item.record?.collection_id==='estonian-dance'?'形制参考机构':'来源机构');
    }
    if(item.record?.id?.startsWith('WW-PD-'))siteCard+=bookLinks(item.record.id);
    const sheet=museumDoll(item.record?.id);
    if(['WW-UKR-001','WW-UKR-001-C03'].includes(item.record?.id))
      siteCard+='<template data-source-site><div class="rm-toc-site node-object"><small>关联节点样式</small><a href="#/asset/node-plain-apron"><img src="/assets/node-styles/plain-apron.webp" alt=""><span>基础围裙</span></a></div></template>';
    if(['WW-UKR-001','WW-UKR-001-C02'].includes(item.record?.id) && (!item.presetId||item.entry.id==='stripe-overskirt'))
      siteCard+='<template data-source-site><div class="rm-toc-site node-object"><small>平裁版型</small><a href="#/experience/flat-cut?preset=ua-tucked-skirt-stripe"><img src="/assets/motifs/stripe-overskirt-worn.webp" alt=""><span>黄紫绿条纹罩裙</span></a></div></template>';
    if(sheet)siteCard+='<template data-source-site><div class="rm-toc-site sb-game-entry"><small>换装游戏</small>'+
      '<a href="'+dressHref(sheet)+'"><img src="'+dressCover(sheet)+'" alt="'+sheet.title+' 换装画面">'+
      '<span>为 '+sheet.title+' 换装</span></a></div></template>';
    const archive=item.record?.museumObject;
    if(archive?.archiveUrl?.startsWith('https://webarchives.tnm.jp/')){
      siteCard+=`<template data-source-site><div class="rm-toc-site node-object"><small>图像来源</small>
        <a href="${escape(archive.archiveUrl)}" target="_blank" rel="noopener noreferrer"><span>东京国立博物馆研究信息档案 · ${escape(archive.imageNumber)}</span></a></div></template>`;
    }
    if(source?.regionHref==='#/region/world-246/adm1/fi-10'){
      siteCard+='<template data-source-site><div class="rm-toc-site" data-weave-locator="FI-10">'+
        '<a href="'+source.regionHref+'">芬兰 · 拉普兰区</a></div></template>';
    }
    if(item.paired||item.record?.externalPhotos||item.record?.photoId){
      const fromModel=item.kind==='models';
      const ids=item.record.photoId?[item.record.photoId]:item.record.externalPhotos?item.record.related_ids:
        [(fromModel?'images-':'')+item.record.id];
      const targets=ids.map(id=>byId.get(id)).filter(Boolean);
      const rows=targets.map(t=>'<a href="'+assetHref(t.id)+'">'+
        (t.cover?'<img width="74" height="84" style="object-fit:contain" src="'+escape(t.cover)+'" alt="">':'')+
        '<span>'+escape(t.title)+'</span></a>').join('');
      const parent=byId.get(item.record.parent_id);
      const set=parent?.record?.record_type==='ensemble'?'<a href="'+assetHref(parent.id)+'">'+escape(parent.title)+'合穿</a>':'';
      const cross='<template data-source-site><div class="rm-toc-site node-object" data-asset-reference>'+
        '<small>'+(fromModel?'参考实物':'三维复刻')+'</small>'+rows+set+'</div></template>';
      siteCard=cross+(fromModel&&item.paired?'':siteCard);
    }
    if(item.kind==='models'&&item.record?.parent_id==='WW-LIMIS-SAM-EO-23'){
      const parent=byId.get(item.record.parent_id),photo=parent?.record.media[0];
      const part=item.asset.model.slice('sam_eo_23_'.length);
      if(photo)siteCard='<template data-source-site><div class="rm-toc-site node-object" data-asset-reference>'+
        '<small>参考影像 · 局部</small><a class="sam-crop sam-crop-'+escape(part)+'" href="'+assetHref('images-'+parent.id)+'">'+
        '<img src="'+escape(photo.path)+'" alt="'+escape(item.title)+'，查看馆藏全图"></a></div></template>'+siteCard;
    }
    if(source?.site_id==='ellis-island-vintage')siteCard+=polissiaMap();
    siteCard+=placeCards(isDoll(item.record)?dressMaps(item.record):source?.places);
    if(referencesOnly)return bookCard+siteCard;
    const sidebar=bookCard+siteCard;
    if(source?.site_id==='black-silk'||isBasicModel(item))return sidebar;
    // 穿搭与建模配方已并入本页预设区，这里只留整套的 Blender 源文件。
    if(item.id==='lhasa-bola')links.push('<a href="/assets/models/lhasa_outfits.blend" download>Blender 源文件</a>');
    if(!node&&item.entry?.recipe)links.push(`<a href="${escape(item.entry.recipe)}" download>${item.id==='lhasa-bola'||item.id.startsWith('recipe-lhasa-')?'博拉配方 JSON':item.entry.recipe.endsWith('.json')?'节点配方 JSON':'Godot 配方 .tres'}</a>`);
    if(!node&&item.asset?.modelAvailable)links.push(`<a href="/assets/models/${escape(item.asset.model)}.glb" download>模型文件 .glb</a>`);
    if(item.asset?.drawing)links.push(`<a href="${escape(item.asset.drawing)}" target="_blank" rel="noreferrer">UV 图纸</a>`);
    const library=item.record||node?'':`<p>${item.entry?.model?'项目帽饰节点样式库':'项目发型节点样式库'}</p>`;
    const sourceInFacts=item.record?.collection_id==='buryat'&&!source?.url;
    const citation=bookCard||siteCard||source?.accessed||sourceInFacts?'':source?.title
      ? `<p>资料来源：${escape(source.author||'')}《${escape(source.title)}》${source.year?`（${escape(source.year)}）`:''}</p>`
      : source?.author?`<p>${escape(source.author)}</p>`:'';
    const contents=library+links.map(link=>`<p>${link}</p>`).join('')+citation;
    return sidebar+(contents?`<footer class="rm-reference-footer"><details class="rm-sources"><summary>文件与来源</summary>${contents}</details></footer>`:'');
  }
  function patternText(record) {
    if (!record?.pattern_text?.length) return '';
    const targets = new Map();
    for (const item of items) {
      if (item.record?.category === '纹样' && item.record.title &&
          (item.id === item.record.id || item.id === `images-${item.record.id}`)) {
        targets.set(item.record.title, item.record.id);
      }
    }
    for (const [alias, title] of Object.entries(patternAliases)) {
      if (!targets.has(alias) && targets.has(title)) targets.set(alias, targets.get(title));
    }
    const names = [...targets.keys()].sort((a, b) => b.length - a.length);
    const matcher = names.length ? new RegExp(names.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gu') : null;
    function linkMentions(text) {
      if (!matcher) return escape(text);
      let html = '';
      let start = 0;
      for (const {0: name, index} of text.matchAll(matcher)) {
        const id = targets.get(name);
        html += escape(text.slice(start, index));
        html += id === record.id ? escape(name) : `<a class="wiki-link" href="${assetHref(id)}">${escape(name)}</a>`;
        start = index + name.length;
      }
      return html + escape(text.slice(start));
    }
    const sections = record.pattern_text.map(({heading, paragraphs}) =>
      `<section class="ap-pattern-section"><h3>${escape(heading)}</h3>${paragraphs.map(text => `<p>${linkMentions(text)}</p>`).join('')}</section>`
    ).join('');
    return `<section class="ap-detail-section ap-pattern-text"${record.ai_pattern_text ? ` data-ai-section="${escape(record.id)}:pattern"` : ''}><h2>纹样说明</h2>${sections}</section>`;
  }
  function detail(item,params){
    const section=materialSections.find(section=>section.key===item.kind);
    const parent=item.record?.parent_id&&byId.get(item.record.parent_id);
    const model=item.kind==='drawings'&&byId.get(item.record.id);
    const book = byId.get(item.record?.source?.record_id);
    const path=item.kind==='books' || book?.kind==='books'
      ? [['研究资料','#/research'],['图书与文献','#/research/books']]
      : [['服饰图鉴','#/assets'],...(section?[[section.label,section.href]]:[['全部','#/assets']])];
    const magazine=magazineIssue(item);
    if(magazine)path.push([magazine.name,magazine.href]);
    const website=websites.get(item.record?.source?.site_id);
    const kamon=item.record?.blackSilk;
    const variant=selectedKamonVariant(kamon,params);
    const geo=geography(item.record?.id);
    const directory=patternDirectory(item.record);
    const placement=item.kind==='motifs'&&patterns.placement(item.id,items.filter(n=>n.kind==='motifs'&&!n.group));
    const archive=item.kind==='images'&&(item.record?.museumObject?.limis||item.record?.museumObject?.dimu)||item.record?.externalPhotos;
    const replica=item.paired&&item.kind==='models';
    const eiv=item.record?.collection_id==='ellis-island-vintage';
    if(archive||replica||eiv||item.id==='WW-LIMIS-LEM-AD-7241'){
      path.splice(0,path.length,['服饰图鉴','#/assets'],archive?['影像',imageLibraryHref]:['模型','#/assets?type=models']);
    }else if(isFu(item.record)){
      path.splice(0,path.length,['服饰图鉴','#/assets'],['影像',imageLibraryHref],[fuTitle,fuHref]);
    }else if(isLatgale(item.record)){
      path.splice(0,path.length,['服饰图鉴','#/assets'],['影像',imageLibraryHref],[latgaleTitle,latgaleHref]);
    }else if(isDoll(item.record)){
      const kind=dollKind(item.record);
      const topic=dollTopic(kind);
      path.splice(0,path.length,['服饰图鉴','#/assets'],['影像',imageLibraryHref],[topic.name,topic.href]);
      if(dollHref(kind)!==topic.href)path.push([kind.name,dollHref(kind)]);
      if(item.record.museumObject.catalog?.id==='knk')path.push(['随刊人偶','#/research/books?magazine=KNK&view=dolls']);
    }else if(isSampler(item.record)){
      const topic=samplerTopic(item.record);
      path.splice(0,path.length,['服饰图鉴','#/assets'],['影像',imageLibraryHref],[topic.name,topic.href]);
    }else if(placement){
      path.splice(0,path.length,...placement);
      if(variant)path.push([item.title,assetHref(item.id)]);
    }else if(directory){
      path.splice(0,path.length,['服饰图鉴','#/assets'],['纹样','#/assets?type=motifs'],[directory.title,assetHref(directory.id)]);
      const group=patternGroup(item.record);
      if(group)path.push([group.title,assetHref(group.id)]);
    }else if(item.record?.museumObject?.regionalDress){
      const {regionHref,regionLabel}=item.record.source;
      path.splice(0,path.length,['地图','#/atlas'],['立陶宛','#/region/world-440'],[regionLabel,regionHref]);
    }else if(geo){
      path.splice(0,path.length,['地图','#/atlas']);
      if(geo.parent!=='abroad')path.push([item.record.source.regionLabel||item.record.place,'#/region/'+geo.parent]);
      const area=byId.get(item.record.region_parent_id);
      if(area)path.push([area.title,recordHref(area.id)]);
    }else if(website?.id==='black-silk'){
      path.push(['日本家纹',kamonDirectoryHref]);
      if(variant)path.push([item.title,assetHref(item.id)]);
    }else if(website&&!['estonian-dance','simuna'].includes(item.record?.collection_id))path.splice(0,path.length,['研究资料','#/research'],[website.kind==='institutions'?'人文机构':'站点','#/research/'+website.kind],[website.title,researchEntryHref(website)]);
    if (item.group==='hats') path.push(['帽子',assetHref('node-hats')]);
    if (item.group==='eyewear') path.push(['眼镜',assetHref('node-eyewear')]);
    if (item.group==='modern-accessories') path.push(['现代配饰',assetHref('node-modern-accessories')]);
    if (item.group==='footwear') path.push(['鞋履',assetHref('node-footwear')]);
    if (item.group==='tops'||item.group==='aprons') path.push([byId.get('node-'+item.group).title,assetHref('node-'+item.group)]);
    if (item.group==='skirts') path.push(['半身裙',assetHref('node-skirts')]);
    if (item.group==='garment-patterns') path.push(['服装版型',assetHref('node-garment-patterns')]);
    if (item.group==='flowers') path.push(['装饰花',assetHref('node-flowers')]);
    if (item.group==='knots') path.push(['绳结',assetHref('node-knots')]);
    if (item.group==='ethnic-pendants') path.push(['民族挂件',assetHref('node-ethnic-pendants')]);
    if (item.group==='ethnic-accessories') path.push(['民族配饰',assetHref('node-ethnic-accessories')]);
    if(parent&&!archive&&item.kind!=='books'&&parent.id!==book?.id)path.push([parent.title,assetHref(parent.id)]);
    if(model)path.push([model.title,assetHref(model.id)]);
    const sakuraPlateId='WW-PAT-JP-SAKURA-00';
    const sakuraIndex=item.record?.id===sakuraPlateId;
    if(item.record?.collection_id==='jp_sakura' && !sakuraIndex)
      path.push(['樱纹',assetHref('images-'+sakuraPlateId)]);
    const chineseBook=item.kind==='books' && isChineseEdition(item);
    const alias=sakuraIndex && variant && items.find(other=>other.record?.collection_id==='jp_sakura' && other.record.blackSilkNumber===variant[0]);
    const shown=itemHeading(item);
    const title=item.record?.museumObject?.regionalDress?item.record.museumObject.kind:variant ? alias?.title||variant[1] : chineseBook?bookLinkTitle(shown.title):shown.title;
    // Retain earlier catalog titles in the search index, without repeating
    // the heading for a subtitle or a language note already in the catalog.
    const titleNames=replica?[]:item.id===princeId?[{lang:'ro',text:'Cușmă albă'}]:isLatgale(item.record)?item.record.names?.map(n=>{
      // Keep the complete source title searchable, but print its number only once.
      const suffix=' ('+item.record.museumObject.accession+')';
      return n.text.endsWith(suffix)?{...n,text:n.text.slice(0,-suffix.length)}:n;
    }):variant?[{lang:'ja',text:variant[1]}]:item.record?.media?.some(m=>m.coverId)
      ? item.record.names?.filter(n=>!n.text?.startsWith(item.title)):item.record?.names;
    const westernBook=item.kind==='books' && !chineseBook && /[a-z\u00c0-\u024f\u0400-\u04ff]/iu.test(title) && !/\p{Script=Han}/u.test(title);
    const split=splitAccession(title,item.record?.museumObject?.accession);
    const heading=westernBook?`<i>${languageRun(title,item.record?.bookTitles?.language||item.record?.language||item.record?.source?.language)}</i>`:accessionHTML(split.accession)+(split.title?namedTitle(split.title,titleNames):'');
    const names=replica?'':additionalNames(title,titleNames,{inline:true});
    const map=sourceMap(item.record);
    const imageCount=media(item).length;
    const trail=breadcrumbHTML(...path,westernBook?{italic:title}:title)+(imageCount===0?map:'');
    const detailLabel = detailTag(item);
    const imageTagged=!replica&&(hasSourceImages(item.record)||item.record?.externalPhotos);
    const origin=item.kind==='books'
      ?data.records.some(r=>illustrationOrigin(r)===item.id&&hasSourceImages(r))&&item.id
      :imageTagged&&illustrationOrigin(item.record);
    const illustrationLink=origin?`<a class="ap-bookmark-tag" data-primary-tag href="${escape(illustrationSourceHref(origin))}">${item.kind==='books'?'文献插图':'同出处插图'}</a>`:'';
    const imageLink=`<a class="ap-bookmark-tag" data-primary-tag href="${imageLibraryHref}">图像</a>`;
    const primaryTag=item.kind==='books' || (detailLabel==='图像' && imageTagged) || (item.record?.museumObject?.limis&&item.record.category==='其他')?'':`<span class="ap-bookmark-tag" data-primary-tag${(item.record?.museumObject?.limis||item.record?.museumObject?.dimu)&&detailLabel==='服装'?' data-tag-id="object-kind-1"':''}>${escape(detailLabel)}</span>`;
    // 以 record_id 反查节点样式：馆藏条目与参数化节点互相可达，无需在记录里写死链接。
    const styles=sourceStyles(data.nodes,item.record?.id);
    const styleCards=styles.length?`<template data-source-site><div class="rm-toc-site node-object"><small>${escape(styles[0].relation)}${escape(styles[0].objectType)}</small>${styles.map(style=>
      `<a href="${escape(style.href)}">${image(style.cover,'')}<span>${escape(style.title)}</span></a>`).join('')}</div></template>`:'';
    const simuna=item.record?.source?.parish==='simuna'||item.record?.collection_id==='simuna';
    const sampler=isSampler(item.record);
    const attribute=physicalDoll(item.record)?dollBookmarks(item.record,dollKind(item.record),escape):item.record?.id===princeId?imageLink+titleTags(shown.path)+
      [['object-type-photo-postcard','摄影明信片'],['feature-royal-romania','罗马尼亚王室'],['object-type-cusma','cușmă']]
        .map(([key,label])=>'<span class="ap-bookmark-tag" data-primary-tag data-tag-id="'+key+'">'+label+'</span>').join(''):
      item.record?.id===bandId?bandTags()+imageLink:isFu(item.record)?fuTags(item.record).map(t=>'<a class="ap-bookmark-tag" data-primary-tag href="'+escape(t.href)+'">'+escape(t.label)+'</a>').join(''):isLatgale(item.record)?garmentTags(item.record)
      .map(t=>`<a class="ap-bookmark-tag" data-primary-tag href="${escape(t.key==='photo'&&t.label==='彩色照片'?latgalePhotos:t.href)}">${escape(t.label)}</a>`).join(''):sampler?'':
      primaryTag+(item.record?.collection_id==='ukrainian_photo_001'?'<a class="ap-bookmark-tag" data-primary-tag href="#/region/world-804">乌克兰</a>':'')+titleTags(shown.path)+(simuna?estonianTags(true):'')+(imageTagged?imageLink:'')+illustrationLink+(website?.id==='black-silk'?kamonTags(kamon?.tags||['植物纹']):'');
    const locationMap=simuna?estonianLocator(true):entryLocationMapHTML({
      regionId:item.record?.source?.regionHref?.split('/').pop(),
      coordinates:item.record?.source?.coordinates??(['sarafan-fit','grm-costume'].includes(item.record?.collection_id)
        ?websites.get(item.record.source?.site_id)?.coordinates:undefined),
      place:item.record?.collection_id==='eyewear'?item.record.source?.coordinates?.label:item.record?.place,
    });
    if(kamon){
      const variantCode=variant?(alias?archiveCode(alias.record.id):kamonVariantCode(item.record,Number(params.get('slot'))-1)):null;
      const aliases=sakuraIndex?items.filter(other=>other.kind==='motifs' && other.record?.collection_id==='jp_sakura' && other.record.id!==sakuraPlateId)
        .sort((a,b)=>a.record.id.localeCompare(b.record.id)):[];
      const representative=sakuraIndex?byId.get('images-WW-PAT-JP-SAKURA-14'):item;
      return `${assetMetadataTemplate(item)}${trail}<header class="ap-detail-heading${variant?'':' has-pattern-diagram'}"><div class="ap-heading-copy"><h1>${heading}${names}</h1><div class="mp-asset-links">${attribute}</div></div>
        ${variant?'':image(kamonImageHref(representative?.cover||item.cover),representative?.title||item.title,'class="ap-pattern-diagram"')}</header>
        ${entryArchiveMetadata(item,variantCode)}${blackSilkPlate(item.record,params,aliases)}${sourceFooter({...item,variantCode})}`;
    }
    if(item.record?.externalPhotos)return `${assetMetadataTemplate(item)}${trail}<header class="ap-detail-heading"><div><h1>${heading}${names}</h1><div class="mp-asset-links">${attribute}</div></div></header>${polissiaDetails(item.record,escape)}${sourceFooter(item)}`;
    if(item.kind==='files')return `${assetMetadataTemplate(item)}${trail}<header class="ap-detail-heading"><div>${regionalHeading(item.id,heading+names)}${attribute?`<div class="mp-asset-links">${attribute}</div>`:''}</div></header>${entryArchiveMetadata(item)}${styleCards}${eiv?polissiaDetails(item.record,escape):replica?'':plateDescription(item.record)}<div class="ap-file-list" ${item.record._files?.length?'data-toc-title="资料文件"':''}>${(item.record._files||[]).map(file=>`<section>${file.type?.startsWith('video/')?`<video controls playsinline preload="metadata" src="${escape(file.path)}"></video>`:''}<h2>${escape(file.name)}</h2><p>${escape(file.type||'资料文件')} · ${(file.size/1048576).toFixed(2)} MB</p><a href="${escape(file.path)}" download="${escape(file.name)}">下载文件 ↓</a></section>`).join('')}</div>${sourceFooter(item)}`;

    const images = mode === 'images' ? media(item) : [];
    const caption = mediaCaption(item, images[mediaIndex]);
    const selectedPlate=linkedPlate(item.record,images[mediaIndex]);
    const plateLink=images.some(image=>linkedPlate(item.record,image))
      ? `<a class="ap-image-entry" data-plate-entry ${selectedPlate?`href="${assetHref(selectedPlate.id)}"`:'hidden'}>${catalogText(selectedPlate?.title,selectedPlate?.names)}</a>` : '';
    const pairedBook = item.kind==='books' && images.length===2 && images[1].role==='title-page';
    const hasThumbnails = images.length > 1 && !pairedBook;
    const thumbnails = hasThumbnails ? `<div class="ap-thumbnails" role="group" aria-label="切换图片">${images.map((entry, index) => {
      const description = mediaCaption(item, entry);
      const name = `查看第 ${index + 1} 张图片${description ? ' · ' + description : ''}`;
      const coverId=entry.coverId?` data-cover-id="${escape(entry.coverId)}"`:'';
      return `<button type="button" data-media-index="${index}"${coverId} aria-label="${escape(name)}" aria-pressed="${index === mediaIndex}">${image(isFu(item.record)&&entry.thumb||entry.path, '')}</button>`;
    }).join('')}</div>` : '';

    const diagram = item.record?.category === '纹样'
      ? media(item).find(entry => entry.label === '纹样概览' && entry.path.startsWith('/assets/patterns/'))
      : null;
    const isModel=mode==='model'&&item.asset?.modelAvailable;
    const stageMedia=isModel?`${image(item.cover,item.title,'loading="eager" draggable="false"')}<span class="ap-model-loading" role="status">正在加载三维预览…</span>`:`<div class="ap-main-image">${image(selectedFile(item),caption || item.title,'loading="eager"')}</div>`;
    const showPhoto=mode==='images'&&item.photo&&sameMedia(selectedFile(item),item.photo.path);
    const mediaFigure=`<figure class="ap-detail-media${item.kind==='nodes'?' node-media':''}${hasThumbnails?' has-thumbnails':''}${item.record?.museumObject?.limis?' limis-media':''}"${item.kind==='books'?'':item.record?.pattern_text?.length?' data-toc-title="图例"':' data-toc-title="资料预览"'}>
        ${showPhoto?referencePanel(item,expandIcon('image'),escape)+thumbnails:`<div class="ap-image-gallery"><div class="ap-stage${mode==='drawing'?' is-drawing':''}" aria-label="资料主展示">${stageMedia}${isModel?resetIcon():''}${isModel||selectedFile(item)?expandIcon(isModel?'model':'image'):''}</div>${thumbnails}${isModel&&hasLinen(item)?layerControls():''}</div>`}
        ${images.length ? `<figcaption class="ap-caption" data-image-caption${caption ? '' : ' hidden'}>${catalogText(caption,item.record?.names)}</figcaption>` : ''}
        ${plateLink}
      </figure>`;
    const mediaModes=modes(item),limis=item.record?.museumObject?.limis,dimu=item.record?.museumObject?.dimu;
    const feltHat=item.asset?.model==='bkm_gek_4217';
    const prince=item.record?.id===princeId;
    const switchesByStage=eiv||limis||dimu||feltHat||prince||['lem_ad_7241_set','sam_eo_23_set','sam_eo_23_belt','eiv_15332_set'].includes(item.asset?.model);
    const switches=archive?'':`<div class="ap-viewer-controls" hidden>${modelControls(item)}</div><div class="ap-media-modes" ${item.kind==='books'||!mediaModes.length?'hidden':''} role="group" aria-label="展示形式">${mediaModes.map(([key,label])=>`<button data-view-mode="${key}" aria-pressed="${mode===key}">${lineIcon(key==='model'?'models':key==='drawing'?'drawings':key==='image'?item.kind:key)}<span>${label}</span></button>`).join('')}</div>`;
    const bookImages=pairedBook?`<div class="ap-book-pages">${images.map((entry,i)=>`
      <figure data-illustration>
        <div class="ap-stage"><div class="ap-main-image">${image(entry.path,entry.label)}</div>${expandIcon('image')}</div>
        <figcaption class="ap-caption">${i?'扉页':'封面'}</figcaption>
      </figure>`).join('')}</div>`:mediaFigure;
    const mediaLayout=item.kind==='books'?`<div class="ap-book-overview" data-book-id="${escape(item.id)}" data-toc-title="著录项">${selectedFile(item)?bookImages:paperFace(item)}${bookCatalog(item)}</div>${bookContents(item)}${bookIntroduction(item)}${ipPublications(item,items)}${scanButton(item.id)}`:mediaFigure;
    return `${assetMetadataTemplate(item)}${trail}
      <header class="ap-detail-heading${diagram ? ' has-pattern-diagram' : ''}">
        <div class="ap-heading-copy"><div class="ap-title-row"><h1>${heading}${names}</h1><div class="ap-downloads">${downloadIcons(item)}</div></div>${sampler?'':`<div class="mp-asset-links">${attribute}${['mosuo_top_001','mosuo_sash_001'].includes(item.asset?.model)?'<a class="ap-open-editor" href="#/asset/node-waist-band?preset=wrap">编辑白色腰带</a>':''}</div>`}</div>
        ${diagram ? `<img class="ap-pattern-diagram" src="${escape(diagram.path)}" alt="${escape(item.title)}示意图" decoding="async">` : ''}
      </header>
      ${sampler||replica?'':entryArchiveMetadata(item)}
      ${styleCards}${replica?'':exhibitionNavigation(item.record)}${patternText(item.record)}
      ${map&&imageCount ? `<div class="ap-located-media ${imageCount===1?'ap-map-pair':'ap-map-sidebar'}"><div>${mediaLayout}</div><aside>${map}</aside></div>` : mediaLayout}
      ${!showPhoto?photoLink(item,escape):''}
      ${switchesByStage?switches:''}
      ${mode==='model'&&item.asset?.model==='lem_ad_7241_2'?vestClothPanel():''}
      ${sampler?entryArchiveMetadata(item):''}
      ${!archive&&((eiv&&localFitting())||limis||feltHat||prince&&item.kind==='models')?lemProof(item.record):''}
      ${prince?princeNotes(item):''}
      ${feltHat?`<section class="ap-detail-section" data-ai-section="${item.id}:felt-form">
        <h2>毡帽形制与复原依据</h2>
        <p><a href="#/asset/node-birzai-felt">试戴并调整高冠毡帽</a>　<a href="#/research/institutions/entries/birzai-sela">查看收藏机构</a></p>
        <p>图 15 标注的馆藏号是 BKM GEK 4217。帽冠向上收窄，圆顶略有凹陷，下缘向外撇出窄檐。图中未见饰带。<a href="https://platform.4dculture.eu/portfolio-item/lithuania/" target="_blank" rel="noreferrer">4DCulture 立陶宛篇图 15 ↗</a></p>
        <p>模型依据同一件帽子的较大图版校准正面轮廓，用短纤维表现黑褐色毡面。檐口按两排缝合线复原，线径、针距及背面走线为估计。图版未列实测尺寸，模型按 57 厘米头围估算比例，背面、内腔和毡厚均为推定。<a href="https://epubl.ktu.edu/object/elaba%3A224458419/224458419.pdf#page=76" target="_blank" rel="noreferrer">Kumpikaitė 等，2024 年，第 72–73 页，图 8.60 ↗</a></p>
      </section>`:''}
      ${textilePalette(item.record)}
      ${eiv?(localFitting()?polissiaDetails(item.record,escape):''):replica?'':plateDescription(item.record)}
      ${dimu?dimuDetails(item.record,escape,replica):limis?limisDetails(item.record,escape,{replica,archive:item.paired&&!replica}):''}
      ${isSampler(item.record)?samplerDetails(item.record):''}
      ${locationMap}
      ${switchesByStage?'':switches}
      ${presetCards(item)}
      ${nodeNotes(item)}${parameters(item)}${item.photo?'':referenceObject(item)}${showPhoto?'':related(item)}${bandReferences(item.record?.id)}${item.kind==='books'&&item.record?.source?.site_id!=='arizona-weaving'&&!item.record?.source?.website_id?'':sourceFooter(item,item.kind==='books')}
      ${mediaDialog()}`;
  }
  let activeEditor=null;
  function openEditor(definition,context){
    const instance=definition.create(context);
    const html=instance.render();
    activeEditor=instance;
    return html;
  }
  function openBraid(variants,initial){
    return openEditor(nodeEditors.get('braid'),{variants,initial});
  }
  function render(id,assetType='all',params=new URLSearchParams()){
    items=createAssetItems(data);byId=indexItems(items);presetHosts=indexPresets(items);
    cleanup();
    activeEditor=null;
    imageView=null;
    if(id==='assets'){
      current=null;filter=materialSections.some(s=>s.key===assetType)?assetType:'all';
      if(filter==='images'){
        imageView=imageLibrary(data,params,items,options);
        return imageView.html;
      }
      return gallery(params);
    }
    if(!id.startsWith('asset:')){current=null;return null;}
    const requested=id.slice(6);
    const legacy=data.motifs?.find(entry=>entry.legacy_record_id && entry.legacy_record_id===requested.replace(/^images-/,'') && byId.get('images-'+entry.record_id)?.photo);
    const slug=legacy?'images-'+legacy.record_id:requested;
    if(slug==='color-spectrum'){
      current=null;
      return `<link rel="stylesheet" href="/library/color-spectrum/spectrum.css">
        <h1>国色光谱</h1><a href="#/assets?type=colors">返回民族色</a>
        <dialog class="iv-spectrum" aria-label="国色光谱">
          <canvas tabindex="0" autofocus aria-label="用左右方向键切换颜色，按空格随机转动"></canvas>
          <header><a href="#/assets?type=colors"><span aria-hidden="true">←</span> 返回</a>
            <span>国色光谱 · <b data-count></b> 种中国传统色</span></header>
          <div class="iv-label"><button data-name title="复制色名"></button>
            <button data-hex title="复制色值"></button><span role="status"></span></div>
          <div class="iv-hint">滚轮旋转浏览 · 拖拽自由探索 · 点击转转盘</div>
        </dialog>`;
    }
    if(slug==='jp-kamon'||/^(by-ornament|motif-dir-|WW-PAT-)/.test(slug)){
      const page=patterns.render(slug,items.filter(item=>item.kind==='motifs'&&!item.group));
      if(page!==null){current=null;return page+bandReferences(slug)}
    }
    current=byId.get(slug)||byId.get('images-'+slug);
    if(current?.paired&&params.has('media'))current=byId.get('images-'+current.record.id);
    // 旧配方直链落到宿主模型页，并按直链选中对应预设；?preset= 走同一条路。
    let presetId=params.get('preset')||null;
    if(slug==='node-waist-band'&&presetId==='kirivoo')current=byId.get('node-kirivoo')||current;
    if(presetHosts.has(slug)){current=byId.get(presetHosts.get(slug));presetId=slug;}
    if(!current && slug.startsWith('WW-BIB-')){
      current=items.find(item=>item.kind==='books' && canonicalBookId(item.id)===canonicalBookId(slug));
    }
    if(slug==='node-braid-bun'||bunAccessory.variants.some(v=>'node-'+v.id===slug)){
      current=bunAccessory;
      return openBraid(current.variants,slug.startsWith('node-bun-')?slug.slice(5):current.initial);
    }
    if(slug==='node-simuna-braid'){
      // Preserve the historic look's URL and source while opening the shared editor.
      const source=current?referenceObject(current):'';
      current=braidFamilies([]).find(f=>f.style==='single');
      return openBraid(current.variants,'single-simuna')+source;
    }
    if(current?.id==='node-sylianka'){
      return `${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['民族配饰',assetHref('node-ethnic-accessories')],['项链',assetHref('node-necklaces')],'西良卡')}
        <header class="ap-detail-heading"><div class="ap-heading-copy"><h1>西良卡 <small lang="uk">${verifiedName('Силянка','uk')}</small></h1><div class="mp-asset-links"></div></div>
          ${nodeActions(editorButton('beads?preset=sylianka','',syliankaVariants),downloadIcons(current))}</header>
        <div class="ap-sylianka"><div><img src="${current.cover}" alt="西良卡窄领珠织模型"><div class="modern-acc-actions">
          <button type="button" aria-haspopup="dialog" data-collar-display="narrow">窄领上胸台</button>
          <button type="button" aria-haspopup="dialog" data-collar-display="wide">宽领上胸台</button></div></div>
        <div><section data-ai-section="node-sylianka:weave"><h2>馆藏窄领试编</h2>
        <p>Зеленська Парасковія Юріївна，1970 年，3.5 × 30 厘米。以正中的黄色菱形为起点，向两侧交替织入 X 纹和彩色菱形，每条菱格边含两端共四颗珠，菱心十字每臂两颗。内缘每五颗红珠排成一个三角，相邻顶点之间穿一颗蓝珠。绿珠底边下方的半圆珠环依次错开、重叠。按<a href="${assetHref(current.entry.record_id)}">馆藏影像 [1]</a>试编，两端有遮挡，珠径、环数、每环颗数和背面穿线为推定，实物总珠数尚待核对。</p></section>
        <section data-ai-section="node-sylianka:wide"><h2>当代宽领</h2>
        <p>按当代参考照片编排红黑折线、菱形珠网和垂饰。可在个人形象的项链选项中切换两种领型。</p></section></div></div>${referenceObject(current)}`;
    }
    const editor=editorFor(current?.entry);
    if(editor)return openEditor(editor,{item:current,params,items,records:data.records,referenceObject});
    if(current?.hairStyle)return openEditor(nodeEditors.get('hair'),{style:current.hairStyle});
    if(current?.families){
      // 发辫卡片同时收录参数化辫子族与符合发辫定义的游戏内发型。
      const extras=(current.children||[]).map(card).join('');
      return `${breadcrumbHTML(['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes'],['发型','#/asset/node-hair'],'发辫')}<h1>发辫</h1><div class="ap-card-grid">${current.families.map(card).join('')}${extras}</div>`;
    }
    if(current?.children){
      const nested=current.children.find(child=>child.families);
      const crumbs=[['服饰图鉴','#/assets'],['节点样式','#/assets?type=nodes']];
      if(current.group==='aprons')crumbs.push(['围裙',assetHref('node-aprons')]);
      if(['node-necklaces','node-tassels'].includes(current.id))crumbs.push(['民族配饰',assetHref('node-ethnic-accessories')]);
      if(nested)crumbs.push([current.title,assetHref(current.id)]);
      return `${breadcrumbHTML(...crumbs,current.title)}<h1>${escape(current.title)}</h1><div class="ap-card-grid${current.id==='node-hats'?' ap-hat-row':''}">${current.children.map(card).join('')}</div>`;
    }
    if(!current && slug.startsWith('node-')){
      const families=items.find(item=>item.id==='node-hair')?.children?.find(child=>child.id==='node-braids')?.families || [];
      const presetId=slug.slice(5);
      current=families.find(f=>f.id===slug || f.variants.some(v=>v.id===presetId));
      if(current)return openBraid(current.variants,current.id===slug?current.initial:presetId);
    }
    if(!current){
      const record=data.records.find(row=>row.id===slug);
      if(!record){
        const back=slug.startsWith('WW-PAT-SC-TARTAN-')?['#/asset/WW-PAT-SC-TARTAN','返回苏格兰格纹图集']:['#/assets','浏览服饰图鉴'];
        return `<section data-asset-missing><h1>未找到条目</h1><p role="status">请核对条目链接。</p><a href="${back[0]}">${back[1]}</a></section>`;
      }
      current={id:record.id,title:record.title,kind:'files',record};
    }
    const activePreset=current.presets?.find(row=>row.id===presetId);
    if(activePreset)current=withPreset(current,activePreset);
    if(current.photo)current={...current,refKey:legacy?.id||params.get('ref')||current.entry?.id||current.record.id};
    current=withIllustrations(current,params.get('media'));
    beretParameters=current.entry?.id==='lhasa-black-hat'?{...lhasaHatDefaults}:{...beretDefaults,...(current.entry?.id==='doctorate'?doctoratePreset.parameters:{})};beretModel=null;
    mediaIndex=0;mode=['images','books','motifs'].includes(current.kind)?'images':current.kind==='drawings'?'drawing':current.asset?'model':'image';
    if(mode==='images'&&current.photo){
      const index=media(current).findIndex(m=>sameMedia(m.path,current.photo.path));
      if(index>=0)mediaIndex=index;
    }
    if(params.has('specimen')){
      const n=media(current).findIndex(m=>m.objectId===params.get('specimen'));
      if(n>=0)mediaIndex=n;
    }
    if(params.get('view')==='model'&&current.asset?.modelAvailable)mode='model';
    else if(params.has('media') && current.record){
      const index=(current.record.media||[]).findIndex(entry=>sameMedia(mediaKey(current.record,entry),params.get('media')));
      if(index!==-1){mediaIndex=index;mode='images';}
    }
    return detailWithReferences(current,params);
  }
  function detailWithReferences(item,params=new URLSearchParams()){
    const record=item.record;
    const references=[];
    const siteInSidebar=websites.has(record?.source?.site_id)||websites.has(record?.source?.website_id);
    const bookReference=tumenasReference(record);
    if(bookReference)references.push(bookReference);
    else if(!record?.museumObject?.regionalDress&&!siteInSidebar && record?.source?.accessed && record.source.url)references.push(webReference(record.source));
    const evidence=[];
    for(const citation of record?.citations||[]){
      if(citation.title){
        if(siteInSidebar&&!isSampler(record))continue;
        const quote=citation.quote?`<blockquote>${languageRun(citation.quote,citation.language)}</blockquote>`:'';
        references.push(webReference(citation)+quote);
      }else{
        const {text,quote,source}=citation;
        const label=/^https?:\/\//i.test(source)?`<a href="${escape(source)}" target="_blank" rel="noreferrer">${escape(source)}${externalLinkMark(source)}</a>`:escape(source);
        evidence.push(`<li><p>${escape(text)}</p>${quote?`<blockquote>${escape(quote)}</blockquote>`:''}<small>${label}</small></li>`);
      }
    }
    const pictured=new Set(record?.illustration_ids||[]);
    const listed=new Set([...pictured,...(geography(record?.id)?.county?.neighbors||[])]);
    const readingSources=(record?.readingSources||[]).map(source=>{
      if(!byId.has(source.record_id))return '';
      listed.add(source.record_id);
      return sourceFooter({kind:'motifs',record:{source}},true);
    }).join('');
    const inlinePlates=profileFor(record?.id);
    const pictures=inlinePlates?'':illustrations(item);
    let regional='';
    if(record?.category==='地区'){
      const members=new Set(record.local_entry_ids||[]);
      const href=assetHref(record.id);
      const children=[], entries=relatedProps(record.id);
      const available=new Map((item.pictures||[]).map(pic=>[pic.plate.id,pic]));
      for(const row of data.records){
        if(row.id===record.id)continue;
        const child=row.region_parent_id===record.id || row.parent_id===record.id || belongsTo(row,href);
        if(row.category==='地区' ? !child : !child && !members.has(row.id))continue;
        listed.add(row.id);
        if(pictured.has(row.id))continue;
        const card=recordCard(row,data.assets);
        if(inlinePlates&&row.category!=='地区'&&row.illustration_ids?.length){
          const figures=[];
          for(const id of row.illustration_ids){
            const picture=available.get(id);
            if(picture){
              figures.push(plateFigure(picture,expandIcon('image')));
              available.delete(id);
            }else if(!pictured.has(id)&&!card.cover){
              // A garment may cite a museum example outside the regional plate series.
              const example=(byId.get(id)||byId.get('images-'+id))?.record;
              if(example)card.cover=plateImage(example)?.path;
            }
          }
          if(figures.length)card.figures=figures;
        }
        (row.category==='地区'?children:entries).push(card);
      }
      if(inlinePlates){
        for(const pic of available.values())entries.push(recordCard(pic.plate,data.assets));
      }
      const images=new Set((inlinePlates?[]:item.pictures||[]).map(pic=>pic.entry.path));
      regional=regionSection(record.id,'subregions','下一级地区',regionCardGrid(children,images))+
        regionSection(record.id,'local-entries','本地区收录条目',regionCardGrid(entries,images)+pictures);
    }
    const illustratedPaths=new Set((item.pictures||[]).map(pic=>mediaIdentity(pic.entry.path)));
    const relatedLinks = [...new Set(record?.related_ids || [])].filter(id=>id!==record.id&&!listed.has(id)).map(id => {
      const target = byId.get(id) || byId.get('images-'+id);
      if(!target) return '';
      const obj=target.record?.museumObject;
      const edition=obj?.catalog?[target.record.date_text,obj.variant].filter(Boolean).map(escape).map(text=>text+'　').join(''):'';
      const local=[target.cover,...(target.record?.media||[]).map(entry=>entry.path)]
        .find(path=>typeof path==='string'&&/^\/(?!\/)/.test(path)&&!illustratedPaths.has(mediaIdentity(path)));
      return `<li><a class="ap-related-link${local?'':' ap-related-link-text'}" href="${assetHref(id)}">${local?`<span class="ap-related-thumb">${image(local,'')}</span>`:''}<span class="ap-related-copy">${edition?`<span class="ap-related-edition">${edition}</span>`:''}<span class="ap-related-title">${catalogText(itemHeading(target).title,target.record?.names)}${compactTags(itemHeading(target).path)}</span></span></a></li>`;
    }).join('');
    const provenance=isSampler(record)?(record.media?.length
      ? '<p class="ap-caption">'+samplerCredit(record)+'</p>'
      : '<p><a href="'+escape(record.source.url)+'" rel="noreferrer" target="_blank">'+
        (record.museumObject.figure?'查看原文图例':record.museumObject.sourceLabel?'查看馆方著录':'在馆方图录查看样布')+' ↗</a>'+samplerImageLinks(record)+'</p>'):'';
    return detail(item,params)+readingSources+(record?.id?subjectLinks(record.id):'')+provenance+(regional||pictures)+(item.pictures?.length && item.kind==='files'?mediaDialog():'')
      + (references.length ? `<section class="ap-detail-section entry-references" data-ai-section="${escape(record.id)}:references"><h2>${bookReference?'参考文献':'资料来源'}</h2><ol>${references.map(ref=>'<li>'+ref+'</li>').join('')}</ol></section>` : '')
      + (evidence.length ? `<section class="ap-detail-section" data-ai-section="${escape(record.id)}:citations"><h2>资料引文</h2><ul>${evidence.join('')}</ul></section>` : '')
      + (relatedLinks ? `<section class="ap-detail-section ap-related-section"><h2>关联条目</h2><ul class="ap-related-links">${relatedLinks}</ul></section>` : '');
  }
  function mount(root,{onContentChanged}={}){
    if(root.querySelector('.color-shelves')){
      events=new AbortController();
      mountPaintBrowser(root,events.signal);
      for(const row of root.querySelectorAll('.color-shelves .ap-bookshelf-row'))enableWheelPan(row,events.signal);
      return;
    }
    const spectrum=root.querySelector('.iv-spectrum');
    if(spectrum){
      events=new AbortController();
      const {signal}=events;
      import('./color-spectrum/spectrum.js').then(({mountSpectrum})=>{
        if(!signal.aborted&&spectrum.isConnected)mountSpectrum(spectrum,signal);
      }).catch(()=>{if(!signal.aborted)root.querySelector('h1').textContent='国色光谱加载失败，请刷新重试';});
      return;
    }
    if(root.querySelector('[data-pattern-browser]')){
      events=new AbortController();
      patterns.mount(root,events.signal);
      if(root.querySelector('.cloth-proof'))mountClothProof(root);
      mountActionMenu(root,events.signal);
      return;
    }
    if(imageView){events=new AbortController();imageView.mount(root,events.signal);return;}
    if(root.querySelector('.ap-models-directory')){
      events=new AbortController();
      mountComparisons(root,events.signal);
      return;
    }
    const skirtRow=root.querySelector('[href="#/asset/node-skirts"] .ap-card-image');
    if(skirtRow){
      events=new AbortController();
      enableWheelPan(skirtRow,events.signal);
    }
    const find=root.querySelector('.ap-node-find');
    if(find){
      const update=()=>{root.querySelector('[data-node-results]').innerHTML=nodeResults(find.querySelector('input').value,find.querySelector('select').value);};
      find.addEventListener('input',update);
    }
    if(!current&&!root.querySelector('.by-actions .ap-download-menu'))return;
    events=new AbortController();
    if(current?.record?.museumObject?.regionalDress||profileFor(current?.record?.id)||root.querySelector('.region-album'))dressImageFallback(root,events.signal);
    if(current?.record?.blackSilk || root.querySelector('.ap-sakura-plate'))return;
    mountActionMenu(root,events.signal);
    if(root.querySelector('.tm-book-notes'))mountNotes(root,events.signal);
    for(const button of root.querySelectorAll('[data-collar-display]')){
      const {signal}=events;
      button.addEventListener('click',async()=>{
        const [{displayNecklace},{makeWeave,museumIndex,syliankaIndex}]=await Promise.all([
          import('../experience/beads/bust-fit.js'),import('../experience/beads/weave-model.js')]);
        displayNecklace({weave:makeWeave(button.dataset.collarDisplay==='wide'?syliankaIndex:museumIndex)},signal);
      },{signal});
    }
    mountTextilePalette(root,events.signal);
    root.querySelector('[data-citation-url]')?.addEventListener('click',async event=>{
      const button=event.currentTarget;
      const citation=button.previousElementSibling.textContent;
      try{
        await navigator.clipboard.writeText([citation,button.dataset.citationUrl].filter(Boolean).join(' '));
        button.textContent='已复制';
      }catch{
        window.getSelection()?.selectAllChildren(button.previousElementSibling);
        button.textContent='请手动复制';
      }
    },{signal:events.signal});
    if(!current)return;
    mountSourceMaps(root);
    if(current.kind==='books'){
      mountContentsScans(root,events.signal);
      mountEditionCard(root,events.signal);
    }
    if(activeEditor){activeEditor.mount({root,signal:events.signal,onContentChanged});return;}
    if(current?.families||current?.children)return;
    const pictureSignal=events.signal;
    const mountDollTools=()=>{
      const item=current,entry=media(item)[mediaIndex];
      root.querySelector('.doll-picture-tools')?.remove();
      if(!dollPictureKey(item.record,entry))return;
      const panel=document.createElement('div');
      panel.className='doll-picture-tools';
      root.querySelector('.ap-detail-media .ap-stage [data-expand-media]')?.before(panel);
      Promise.resolve(options.canEditPictures).then(async allowed=>{
        if(!allowed||pictureSignal.aborted||!panel.isConnected)return;
        const {mountDollPictureEditor}=await import('./doll-picture-editor.js');
        if(pictureSignal.aborted||!panel.isConnected)return;
        mountDollPictureEditor(panel,item.record,entry,pictureSignal,row=>{
          const rows=options.sections;
          if(rows){
            const index=rows.findIndex(r=>r.id===row.id);
            if(index===-1)rows.push(row);else rows[index]=row;
          }
          const entries=media(item),index=entries.indexOf(entry);
          if(entries.find(m=>m.role==='source')===entry)item.cover=entry.path;
          if(pictureSignal.aborted)return;
          const thumb=root.querySelector('[data-media-index="'+index+'"] img');
          if(thumb)thumb.src=entry.path;
          const main=root.querySelector('.ap-main-image img');
          if(main&&entries[mediaIndex]===entry)main.src=entry.path;
        });
      }).catch(()=>{if(panel.isConnected)panel.innerHTML='<output role="status">无法加载图片编辑工具</output>';});
    };
    if(isDoll(current.record))mountDollTools();
    const umbrella=current.entry?.id==='yi-yellow-umbrella'?mountUmbrellaControls(root,events.signal):null;
    let redrawHat=mountHatProfile(root,()=>beretParameters,events.signal);
    const syncHatControls=()=>{
      if(!['beret','doctorate','lhasa-black-hat'].includes(current.entry?.id))return;
      const tasselKeys=['anchorAngle','cordLength','cordRadius','tasselLength','strandCount','strandRadius','tasselSpread','gravity','damping'];
      root.querySelectorAll('[data-beret]').forEach(input=>{
        const key=input.dataset.beret;
        const hidden=['lowerWidth','lowerRise','shoulderWidth','shoulderRise','topWidth','topRise'].includes(key)?beretParameters.shape==='mortarboard':['sides','pleatCount','pleatDepth','brimWidth'].includes(key)?beretParameters.shape!=='soft-academic':key==='flare'&&beretParameters.shape==='mortarboard'?true:key==='cornerExponent'?beretParameters.shape!=='four-corner':['boardSize','boardThickness'].includes(key)?beretParameters.shape!=='mortarboard':tasselKeys.includes(key)?beretParameters.decoration!=='tassel':false;
        input.closest('label').hidden=hidden;
      });
    };
    syncHatInputs(root,beretParameters);
    syncHatControls();
    root.addEventListener('input',event=>{
      if(event.target.matches('[data-hat-preset]')){
        const preset=(current.entry?.id==='doctorate'?{doctorate:doctoratePreset}:hatPresets)[event.target.value];if(!preset)return;
        beretParameters={...beretDefaults,...preset.parameters};
        syncHatInputs(root,beretParameters);
        root.querySelectorAll('[data-hat-value]').forEach(output=>{output.textContent=beretParameters[output.dataset.hatValue];});
      }else{
        const key=event.target.dataset.beret;if(!key)return;
        if(event.target.type==='radio'&&!event.target.checked)return;
        const number=normaliseHatNumber(key,event.target.value,beretParameters.shape);
        beretParameters[key]=number??event.target.value;
        const output=root.querySelector(`[data-hat-value="${key}"]`);if(output)output.textContent=beretParameters[key];
        root.querySelectorAll('[data-hat-preset]').forEach(input=>{input.checked=false;});
      }
      syncHatInputs(root,beretParameters);syncHatControls();redrawHat();
      if(beretModel){
        replaceBeret(beretModel,beretParameters);
        if(event.target.matches('[data-hat-preset]'))viewer?.refit();
        viewer?.invalidate();
      }
    },{signal:events.signal});
    const setNumber=(key,value,commit=true)=>{
      const input=root.querySelector(`[data-beret="${key}"]`),number=normaliseHatNumber(key,value,beretParameters.shape);
      if(!input)return;
      if(number!==null){input.value=number;input.dispatchEvent(new Event('input',{bubbles:true}));}
      const field=root.querySelector(`[data-hat-number="${key}"]`);if(field&&commit)field.value=beretParameters[key];
    };
    root.addEventListener('change',event=>{if(event.target.dataset.hatNumber)setNumber(event.target.dataset.hatNumber,event.target.value);},{signal:events.signal});
    root.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.dataset.hatNumber){event.preventDefault();setNumber(event.target.dataset.hatNumber,event.target.value);}},{signal:events.signal});
    root.addEventListener('input',event=>{if(event.target.dataset.hatDiscrete)setNumber('sides',sideStops[Number(event.target.value)]);else if(event.target.dataset.hatNumber&&event.target.value!==''&&event.target.validity.valid)setNumber(event.target.dataset.hatNumber,event.target.value,false);},{signal:events.signal});
    root.addEventListener('click',event=>{const stop=event.target.closest('[data-hat-stop]');if(stop){event.preventDefault();setNumber('sides',stop.dataset.hatStop);}},{signal:events.signal});
    root.addEventListener('click',event=>{
      const link=event.target.closest('.ap-download-options a');
      if(!link||!['beret','doctorate','lhasa-black-hat'].includes(current.entry?.id))return;
      event.preventDefault();
      const model=link.getAttribute('aria-label')==='下载模型';
      const content=model?beretGLB(beretParameters):JSON.stringify({schema:'ww-node-recipe-v1',id:current.entry.id,label:current.title,model:current.entry.id,parameters:beretParameters},null,2);
      const url=URL.createObjectURL(new Blob([content],{type:model?'model/gltf-binary':'application/json'}));
      const anchor=document.createElement('a');anchor.href=url;anchor.download=current.entry.id+(model?'.glb':'.json');anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      link.closest('details').open=false;
    },{signal:events.signal});
    for(const type of ['contextmenu','dragstart','selectstart','pointerdown']){
      root.addEventListener(type,event=>{
        if(mode==='model'&&event.target.closest('.ap-stage>img,.ap-model-loading'))event.preventDefault();
      },{signal:events.signal});
    }
    const addExpand=(stage,kind)=>stage.insertAdjacentHTML('beforeend',expandIcon(kind));
    const bindDialog=()=>{mountLemDetails(root);stopProof=mountLemProof(root,current?.record);const dialog=root.querySelector('.ap-lightbox');if(!dialog)return;bindDialogMotion(dialog);dialog.addEventListener('close',()=>{stopImageView?.();stopImageView=null;serial++;document.documentElement.classList.remove('has-media-lightbox');restoreModel();lightboxTrigger?.setAttribute('aria-expanded','false');if(lightboxTrigger?.isConnected)lightboxTrigger.focus({preventScroll:true});lightboxTrigger=null;},{signal:events.signal});};
    const update=()=>{stopViewers();root.innerHTML=current?detailWithReferences(current):gallery();onContentChanged?.();bindDialog();syncHatInputs(root,beretParameters);root.querySelectorAll('[data-hat-value]').forEach(output=>{output.textContent=beretParameters[output.dataset.hatValue];});redrawHat=mountHatProfile(root,()=>beretParameters,events.signal);syncHatControls();startViewer();};
    const ukrPreview={
      ukrainian_undershirt_001:/^Ukr(?:Shirt|Cuffs|NeckBow)$/,
      ukrainian_overskirt_001:/^Ukr(?:Shirt|Cuffs|NeckBow|OverskirtWoven)$/
    };
    const startViewer=async (focusExpand,restoring=false)=>{
      if(mode!=='model'||!current?.asset?.modelAvailable)return;
      const token=++serial,stage=root.querySelector('.ap-stage');
      if(!stage)return;
      transfer?.abort();
      transfer=new AbortController();
      const {signal}=transfer;
      const active=()=>token===serial&&stage.isConnected&&!signal.aborted;
      const controls=root.querySelector('.ap-viewer-controls');
      const cover=()=>image(current.cover,current.title,'draggable="false"');
      const modelUrl='/assets/models/'+(ukrPreview[current.asset.model]?'ukrainian_ensemble':current.asset.model)+'.glb';
      const status=document.createElement('span');
      status.className='ap-model-loading';
      status.setAttribute('role','status');
      const progress=text=>{
        if(!active())return;
        status.textContent=text;
        if(!status.isConnected)stage.append(status);
      };
      stage.querySelector('.ap-model-loading,[data-start-viewer]')?.remove();
      stage.querySelector('.museum-turn')?.remove();
      stage.dataset.modelReady='false';
      progress(restoring?'正在恢复三维画面…':'正在准备三维预览…');
      const fail=error=>{
        if(!active())return;
        transfer.abort();
        viewer?.cleanup();viewer=null;
        vestCloth?.dispose();vestCloth=null;
        for(const input of root.querySelectorAll('[data-lem-layer]'))input.onchange=null;
        stage.dataset.modelReady='false';
        const lost=error?.name==='WebGLContextLost';
        const hint=lost?'显卡连接中断':/webgl/i.test(error?.message)?'浏览器无法启用 WebGL 2，请检查硬件加速':'三维资源加载失败';
        stage.innerHTML=cover()+'<button type="button" data-start-viewer>'+hint+'，点击重试</button>'+expandIcon('model');
        if(controls)controls.hidden=true;
        if(lost&&!restoring)startViewer(false,true);
        else turnFallback(stage,current.asset.model);
      };
      let timer;
      try{
        const createModel=umbrella?.createModel || (['beret','doctorate','lhasa-black-hat'].includes(current.entry?.id)?()=>{beretModel=buildBeret(beretParameters);return beretModel;}:undefined);
        const module=Promise.race([import('/viewer.js'),new Promise((_,reject)=>{
          timer=setTimeout(()=>reject(Error('Viewer timeout')),35000);
        })]).catch(()=>{
          if(!active())throw signal.reason;
          return import('/viewer.js?retry='+Date.now());
        });
        const url=new URL(modelUrl,location.href);
        const version=document.querySelector('script[src*="/app."]')?.src;
        if(version)url.search=new URL(version).search;
        let [{mountViewer},binary]=await Promise.all([module,createModel?null:downloadPreview(url,signal,progress)]);
        if(!active())return;
        viewer=mountViewer(stage,{root,allowStatic:true,createModel,modelUrl,
          readBinary:url=>{
            if(!binary)return downloadModel(url,signal,progress);
            const first=binary;binary=null;return first;
          },
          onReady:()=>status.remove(),focusNodes:current.asset.focusNodes,initialYaw:current.asset.initialYaw,staticPose:!!current.asset.staticPreview,physicalMaterials:current.asset.physicalMaterials,onFrame:controls?.querySelector('.museum-fit')?((dt,yaw,turn)=>tryOn?.frame(dt,turn)):umbrella?.onFrame || (['beret','doctorate','lhasa-black-hat'].includes(current.entry?.id)?(delta,yaw,turn,options)=>updateHatPhysics(beretModel,delta,options):undefined),
      ...(current.asset.model==='sam_eo_23_necklace'?{portraitHeight:.22,portraitMinWidth:.225,portraitLift:0}:{}),
      ...(current.record?.id===princeId?{portraitHeight:.21,portraitMinWidth:.26,portraitLift:.028}:{}),
      focusOffsetY:current.asset.focusOffsetY,
      prepareModel:model=>{
        tryOn?.cancel();
        if(current.asset.model?.startsWith('sam_eo_23_'))lightSamAmber(model);
        tryOn=fitting(root,current.asset.model,model,()=>viewer,signal);
        const prepare=['lem_ad_7241_set','sam_eo_23_set','sam_eo_23_belt','eiv_15332_set'].includes(current.asset.model)?model=>{
        const inputs=[...root.querySelectorAll('[data-lem-layer]')];
        const layers=[];
        model.traverse(o=>{
          if(!o.isMesh)return;
          const [part]=o.name.split('_');
          const keys=[part];
          if(part==='Belt')keys.push(o.name.endsWith('_cross')?'cross':o.name.endsWith('_fringe')?'fringe':'tape');
          const controls=inputs.filter(input=>keys.includes(input.dataset.lemLayer));
          if(controls.length)layers.push([o,controls]);
        });
        const update=()=>{
          for(const [mesh,controls] of layers)mesh.visible=controls.every(input=>input.checked);
          viewer?.invalidate();
        };
        for(const input of inputs)input.onchange=update;
        update();
      }:current.asset.model==='lem_ad_7241_2'?model=>{
        vestCloth??=mountVestCloth(root,()=>viewer?.invalidate());
        vestCloth.prepare(model);
      }:hasLinen(current)?model=>{
        mountLinen(root,model,()=>viewer?.invalidate());
        const keep=ukrPreview[current.asset.model];
        if(!keep)return;
        model.traverse(o=>{
          if(o.isMesh&&(/^PreviewThigh/.test(o.name)||/^Ukr/.test(o.name)&&!keep.test(o.name)))o.visible=false;
        });
      }:undefined;
        prepare?.(model);
      },onError:fail});
        if(!active()){viewer.cleanup();viewer=null;return;}
        if(!viewer.state.modelReady)progress('正在解析模型和材质…');
        stage.insertAdjacentHTML('beforeend',resetIcon());
        addExpand(stage,'model');
        if(controls)controls.hidden=!controls.childElementCount;
        const label=root.querySelector('[data-view-mode="model"] span');
        if(label)label.textContent='三维模型';
        if(focusExpand)stage.querySelector('.ap-expand')?.focus();
      }catch(error){fail(error);}
      finally{clearTimeout(timer);}
    };
    function imageDetails(file,illustration){
      const figure=illustration?.closest('[data-illustration]');
      const picture=current.pictures?.find(p=>p.plate.id===figure?.dataset.illustration);
      const entries=media(current);
      const selected=sameMedia(entries[mediaIndex]?.path,file)?entries[mediaIndex]:entries.find(m=>sameMedia(m.path,file));
      const plate=picture?.plate||linkedPlate(current.record,selected);
      const entry=picture?.entry||plate?.media.find(m=>sameIllustration(m,selected))||selected;
      if(!entry)return imageInfo({title:current.title,caption:modes(current).find(([key])=>key===mode)?.[1]});
      const record=plate||current.record;
      const caption=picture?.note||(!plate&&current.kind==='books'&&(figure?.querySelector('figcaption')?.textContent||mediaCaption(current,entry)));
      const source=record?.source;
      const book=source?.record_id&&byId.get(source.record_id);
      if(record?.museumObject?.regionalDress&&entry.sourcePage){
        return imageInfo({record,entry,title:current.title,caption,sourceHref:entry.sourcePage,sourceLabel:'查看原图版'});
      }
      const sourceHref=book?assetHref(book.id):source?.url&&originalHref(source,plate?{record:plate}:current,entry.passage||source.passage);
      const sourceLabel=book&&[book.title,pageReference(source)].filter(Boolean).join(' · ');
      return imageInfo({record,entry,title:current.title,caption,sourceHref,sourceLabel});
    }
    const openImage = (dialog,illustration,focus) => {
      const file = illustration?.getAttribute('src') || selectedFile(current);
      if (!file) return;
      const stage = dialog.querySelector('[data-lightbox-stage]');
      const img = document.createElement('img');
      img.src = file;
      img.alt = focus?.title || illustration?.closest('figure')?.querySelector('figcaption')?.textContent || (mode === 'images' && mediaCaption(current, media(current)[mediaIndex])) || current.title;
      img.draggable = false;
      stage.replaceChildren(img);
      dialog.querySelector('[data-lightbox-controls]').hidden = true;
      dialog.dataset.mode = 'image';
      dialog.querySelector('[data-save-image]').hidden=!assetImagePath(file);
      const tagButton=dialog.querySelector('[data-image-tags]');
      if(tagButton)tagButton.hidden=!!illustration;
      dialog.querySelector('[data-shelf-feedback]').textContent='';
      stage.tabIndex = 0;
      stage.setAttribute('aria-label', '图片视图，放大后可拖拽或使用方向键移动');
      dialog.querySelector('[data-image-info]').innerHTML = imageDetails(file,illustration);
      stage.autofocus = true;
      openDialog(dialog);
      document.documentElement.classList.add('has-media-lightbox');
      stopImageView = mountImageView(stage, img, dialog.querySelector('.ap-image-controls'),focus);
    };
    const openModel=async dialog=>{
      const stage=root.querySelector('.ap-stage'),controls=root.querySelector('.ap-viewer-controls');
      if(!viewer||!stage||fullscreenMount)return;
      fullscreenMount={stage,controls,stageParent:stage.parentNode,stageNext:stage.nextSibling,controlsParent:controls.parentNode,controlsNext:controls.nextSibling};
      dialog.dataset.mode='model';
      dialog.querySelector('[data-lightbox-stage]').replaceChildren(stage);
      const slot=dialog.querySelector('[data-lightbox-controls]');slot.replaceChildren(controls);slot.hidden=false;
      dialog.querySelector('[data-lightbox-stage]').autofocus=false;
      openDialog(dialog);document.documentElement.classList.add('has-media-lightbox');
    };
    root.addEventListener('click',async event=>{
      if(event.target.closest('[data-read-scans]')){try{await openScans(root,current.record.id);}catch(error){root.querySelector('[data-scans]').textContent=error.message;}return;}
      const button=event.target.closest('button');if(!button)return;
      if(button.hasAttribute('data-nmkk-preview')){
        const status=button.nextElementSibling;
        button.disabled=true;
        status.textContent='正在从国家馆藏目录加载…';
        const thumbnail=new Image();
        thumbnail.referrerPolicy='no-referrer';
        thumbnail.alt='CVVM 10765 · Brunči · 国家馆藏目录缩略图';
        thumbnail.className='ap-museum-thumb';
        thumbnail.onload=()=>{status.replaceChildren(thumbnail);button.remove();};
        thumbnail.onerror=()=>{button.disabled=false;status.textContent='暂时无法加载，请用下方馆方链接。';};
        thumbnail.src=current.record.museumObject.nmkk.thumbnail;
        return;
      }
      if(button.hasAttribute('data-lem-detail')){
        const focus=current.record.museumObject.detailViews[Number(button.dataset.lemDetail)];
        const dialog=root.querySelector('.ap-lightbox');
        openImage(dialog,button.querySelector('img'),focus);
        lightboxTrigger=button;button.setAttribute('aria-expanded','true');
        return;
      }
      if(button.dataset.skirtView){
        const key=button.dataset.skirtView;
        const view=skirtViews(current.asset?.model)?.[key];
        const group=button.closest('.ap-viewer-controls'),pair=group?.querySelector('[data-skirt-view=outfit]');
        if(key==='flat'&&viewer&&['lem_ad_7241_1','lem_ad_7241_2'].includes(current.asset?.model)){
          const active=viewer,stage=root.querySelector('.ap-stage');
          const show=!stage?.dataset.modelUrl?.includes('_flat.glb');
          const file='/assets/models/'+current.asset.model+(show?'_flat':'')+'.glb';
          button.disabled=true;button.textContent='加载中…';
          await active.load(file);
          if(active!==viewer)return;
          button.disabled=false;
          if(stage?.dataset.modelUrl!==file||stage.dataset.modelReady!=='true'){
            button.textContent='重试';
            return;
          }
          button.setAttribute('aria-pressed',String(show));
          button.textContent=show?'围合':'平展';
        }
        if(pair&&viewer){
          const show=key==='outfit'&&pair.getAttribute('aria-pressed')!=='true';
          const paired=pair.getAttribute('aria-pressed')==='true';
          if(key==='outfit'||(paired&&key!=='front'&&key!=='back')){
            const active=viewer;
            pair.disabled=true;pair.textContent='加载中…';
            await active.load('/assets/models/'+(show?'lem_pad_1079_set':current.asset.model)+'.glb');
            if(viewer!==active)return;
            pair.disabled=false;pair.setAttribute('aria-pressed',String(show));
            pair.textContent=show?'单件查看':'成套穿着';
            if(show)return;
          }
        }
        if(view){
          if(tryOn)tryOn.inspect(view);
          else viewer?.inspect(...view.slice(1));
        }
        return;
      }
      if(button.hasAttribute('data-ref-key')){selectReference(root,current,button.dataset.refKey);return;}
      if(button.dataset.viewMode){mode=button.dataset.viewMode;update();return;}
      if (button.dataset.mediaIndex !== undefined) {
        const nextIndex = Number(button.dataset.mediaIndex);
        const entry = media(current)[nextIndex];
        const mainImage = root.querySelector('.ap-main-image img');
        if (!entry?.path || !mainImage || nextIndex === mediaIndex) return;
        mediaIndex = nextIndex;
        if(current.photo){update();return;}
        if(isDoll(current.record))mountDollTools();
        const caption = mediaCaption(current, entry);
        root.querySelector('.ap-thumbnails [aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        mainImage.src = entry.path;
        mainImage.alt = caption || current.title;
        const captionNode = root.querySelector('[data-image-caption]');
        captionNode.innerHTML = catalogText(caption,current.record?.names);
        captionNode.hidden = !caption;
        const plateLink=root.querySelector('[data-plate-entry]');
        if(plateLink){
          const plate=linkedPlate(current.record,entry);
          plateLink.hidden=!plate;
          plateLink.innerHTML=catalogText(plate?.title,plate?.names);
          if(plate)plateLink.href=assetHref(plate.id);
          else plateLink.removeAttribute('href');
        }
        const sidebar=root.closest('.rm-shell,.research-article-layout')?.querySelector('.rm-toc-site:has([data-image-original], [data-site-article])');
        const siteLink=sidebar?.querySelector('[data-site-article]');
        if(siteLink)siteLink.href=originalHref(current.record.source,current,entry.passage||current.record.source?.passage);
        for(const original of sidebar?.querySelectorAll('[data-image-original]')||[]){
          original.hidden=!/^https?:\/\//i.test(entry.originalUrl||'');
          if(original.hidden)original.removeAttribute('href');
          else original.href=entry.originalUrl;
        }
        return;
      }
      if(button.hasAttribute('data-reset-view')){viewer?.resetView();return;}
      if(button.hasAttribute('data-save-image')){
        const displayed=button.closest('dialog')?.querySelector('[data-lightbox-stage] img');
        const path=assetImagePath(displayed?.getAttribute('src') || selectedFile(current));
        if(!path)return;
        const feedback=button.parentElement.querySelector('[data-shelf-feedback]');
        try{
          const shelf=createShelf();
          const existing=shelf.list().find(row=>row.payload?.schema==='ww-wiki-image'&&sameMedia(row.payload.path,path));
          const caption=path!==selectedFile(current)?displayed.alt:mode==='images'?mediaCaption(current,media(current)[mediaIndex]):'';
          shelf.put({id:existing?.id,kind:'drawing',name:[current.title,caption].filter(Boolean).join(' · ').slice(0,100),payload:{schema:'ww-wiki-image',path}});
          feedback.textContent='已添加至抽屉';
        }catch(error){feedback.textContent=error.message;}
        return;
      }
      if(button.dataset.expandMedia){const dialog=root.querySelector('.ap-lightbox');if(button.dataset.expandMedia==='model')await openModel(dialog);else openImage(dialog,button.closest('[data-illustration]')?.querySelector('img'));if(dialog?.open){lightboxTrigger=button;button.setAttribute('aria-expanded','true');}return;}
      if(button.hasAttribute('data-close-lightbox')){closeDialog(button.closest('dialog'));return;}
      if(button.hasAttribute('data-start-viewer'))startViewer();
    },{signal:events.signal});
    bindDialogMotion(root.querySelector('.ap-lightbox'));
    bindDialog();
    startViewer();
  }
  function bookReviewEntries(){
    return createAssetItems(data).filter(item=>item.kind==='books').map(item=>({
      title:item.title,id:canonicalBookId(item.id),
      sections:bookCatalog(item)+bookContents(item)+bookIntroduction(item)
    }));
  }
  return {render,mount,cleanup,items,bookReviewEntries};
}
