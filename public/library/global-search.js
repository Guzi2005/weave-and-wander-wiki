import {painting} from './ocha.js';
import {limisImages} from './limis-images.js';
import {isFu,fuTags,fuTitle,fuHref} from './fu-index.js';
import {kashubianNodes,kashubianRoot} from './kashubian.js';
import {displayTitle,stampTitle,compactTags} from './title-tags.js';
import {nationalCatalogs,nationalHref,nations,nationalTitle,nationalText,areaName} from './ich/national.js';
import {garmentTags,isLatgale,latgaleHref,latgaleTitle} from './latgale-tags.js';
import {recordIps} from './ip-tags.js';
import {systems,systemHref} from './authority-systems.js';
import {talveAreas} from './cultural-areas.js';
import {loadMappings,register} from './authority-register.js';
import {belarusRoot,symbolAlbum,symbols} from './by-symbols.js';
import {pages as motifTopics} from './motif-vocabulary.js';
import {folkAlbum,folkPlates} from './by-weaving.js';
import {localities} from './localities.js';
import {chinaDivisions} from './china-prefectures.js';
import {localityEntries} from './liangshan-regions.js';
import {badgeHTML} from './archive-badge.js';
import {codeIndex} from './archive-identity.js';
import {authorities,authority,mappedEntry,authorityTerms} from './authority.js';
import {belarusAlbum,belarusPlates} from './belarus-plates.js';
import {placeTags} from './place-tags.js';
import {cardSets} from './card-catalog.js';
import {techniques} from './technique-catalog.js';
import {kamonVariantCode} from './pattern-code.js';
import {bookKeywords} from './book-subjects.js';
import {albums,albumPage,isStickerBook} from './stickers/books.js';
import {paperBooksHref} from './paper-directory.js';
import {dollGroups,dollHref,dollKinds,dollKind,dollTopic} from './doll-directory.js';
import {isSampler,samplerTopic,isPatternModel,textileSamplesHref,isDoll,dollTopics,samplerPeople,samplerPlace,cardsHref,cardCategories} from './image-navigation.js';
import {series,stamps,clothing} from './stamps/catalog.js';
import {patternDirectories,directoryCover,groupPatterns} from './pattern-directories.js';
import {adminCountries,divisionType,divisionHref} from './adm1.js';
import {recordHref,archiveCode,geography} from './geography.js';
import {readPageJSON} from './read-page-json.js';
import {withResearchPresets} from './research-presets.js';
import {researchCode,researchEntryHref} from './research-routes.js';
import {loadKnowledgeBase} from './knowledge-base.js';
import {lineIcon} from './line-icons.js';
import {kamonImageHref} from './black-silk.js';
import {props,propsHref} from './prop-catalog.js';
import {tabSections} from './navigation-sections.js';
import {CALENDAR_ENTRIES, calendarEntryHref} from './calendar-data.js';
import {festivalCatalogs} from './ich/festival-catalogs.js';

const fold = value => String(value ?? '').normalize('NFKC').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

let poolPromise = null;

function entryHrefForRecord(record) {
  if (record.blackSilk) return '#/asset/images-' + encodeURIComponent(record.id);
  if (record.category === '地区' && record.id.startsWith('world-')) return '#/region/' + encodeURIComponent(record.id);
  return recordHref(record.id);
}

function coverForRecord(record, assets) {
  const asset = assets?.[record.id];
  const raw = record.media?.[0]?.path || asset?.cover || '';
  return raw ? kamonImageHref(raw) : '';
}

// Archive-code resolution must never mistake an incomplete index for a missing entry.
export async function loadSiteIndex() {
  const {rows,archiveError}=await readIndex();
  if(archiveError)throw archiveError;
  return rows;
}

export function readIndex() {
  return poolPromise ??= (async () => {
    let partial=false,archiveError;
    const missing=fallback=>error=>{
      partial=true;
      console.warn('全站检索跳过未载入的资料',error);
      return fallback;
    };
    const [bootstrap, knowledge, world, japan, sichuan] = await Promise.all([
      readPageJSON('/api/library/bootstrap').then(value=>{
        if(!Array.isArray(value?.data?.records))throw Error('档案数据格式异常');
        return value;
      }).catch(error=>{
        archiveError=error;
        return missing({data:{records:[]}})(error);
      }),
      loadKnowledgeBase().catch(missing({provinces: [], ethnicities: []})),
      readPageJSON('/library/world-m49.json').catch(missing({countries: []})),
      readPageJSON('/library/japan-boundaries.json').catch(missing({prefectures: [], cities: []})),
      readPageJSON('/library/sichuan/directory.json').catch(missing({})),
    ]);
    const records = bootstrap.data.records.filter(r=>typeof r?.id==='string');
    if(records.length!==bootstrap.data.records.length)partial=true;
    const assets = bootstrap?.data?.assets || {};
    const research = withResearchPresets(bootstrap?.data?.researchResources || []);
    const items = [];
    for(const [id,{title,keywords}] of Object.entries(motifTopics)){
      items.push({group:'服饰与纹样',title,sub:'纹样题材',href:'#/asset/'+id,search:fold([title,...keywords].join(' '))});
    }
    items.push({group:'地域与民族',title:'高山族',sub:'馆藏分类 · 台湾南岛民族',href:'#/ethnic/ethnic-23',search:fold('台湾南岛民族 臺灣南島民族')});
    for(const row of localityEntries)items.push({group:'地域与民族',title:row.name,sub:'凉山彝族地域',href:'#/ethnic/'+row.id,search:fold('凉山彝族 '+row.name)});
    const [china,unesco,national]=await Promise.all([...['china-catalog','catalog'].map(file=>readPageJSON('/library/ich/'+file+'.json').catch(missing(null))),nationalCatalogs(missing([]))]);
    for(const [key,rows] of national){
      items.push({group:'研究资料',title:nations[key].title,sub:'国家名录',href:nationalHref(key),search:fold(nations[key].title)});
      for(const r of rows)items.push({group:'研究资料',title:nationalTitle(key,r),sub:[nations[key].country+(r.other?'其他登记':'非遗'),key==='belarus'?r.name:r.zh,areaName(r)].filter(Boolean).join('　'),
        href:nationalHref(key,r.id),search:fold(nationalText(key,r))});
    }
    items.push({group:'研究资料',title:'可持续发展目标色卡',sub:'色卡',href:'#/assets?type=colors&paint=unesco',search:fold('联合国 UNESCO SDG 色卡 可持续发展目标')});
    for(const [kind,list,label] of [['china',china?.entries,'国家级非遗'],['element',unesco?.entries,'UNESCO 非遗'],
      ['country',unesco?.countries,'UNESCO 国家'],['concept',unesco?.concepts,'UNESCO 概念']]){
      for(const r of list||[]){
        const title=r.titleZh||r.title||r.labelZh||r.label;
        items.push({group:'研究资料',title,sub:label,href:'#/research/techniques/'+kind+'/'+encodeURIComponent(r.id),
          search:fold([label,title,r.title,r.label,r.projectCode,r.id].join(' '))});
      }
    }
    for(const n of bootstrap.data.nodes||[])items.push({group:'服饰与纹样',sub:'节点样式',title:n.label,cover:n.image,
      href:'#/asset/node-'+n.id,search:fold(n.label+' '+n.id)});
    items.push({group:'日本家纹',sub:'纹样总目',title:'日本家纹',href:'#/asset/jp-kamon',search:'日本家纹 kamon'});

    for(const node of bootstrap?.data?.nodes||[])for(const style of node.culturalStyles||[]){
      items.push({group:'服饰与纹样',sub:'节点样式',title:style.title,cover:style.image||node.image,
        href:'#/asset/node-'+node.id+'?preset='+style.id,rich:true,wanderBucket:'costume',
        search:fold([style.title,...style.aliases].join(' '))});
    }
    for(const p of kashubianNodes){
      items.push({group:'服饰与纹样',sub:kashubianRoot.title,title:p.title,href:recordHref(p.id),cover:p.cover,wanderBucket:'motifs',rich:true,
        search:fold(['波兰 卡舒布 Kaszuby',kashubianRoot.title,kashubianRoot.native,p.native,p.title,p.id].join(' '))});
    }
    for(const p of [belarusRoot,symbolAlbum,...symbols]){
      items.push({group:'服饰与纹样',sub:p.group||'纹样',title:p.title,href:recordHref(p.id),
        cover:p.cover,wanderBucket:'motifs',rich:true,
        search:fold([...(p.regions?.map(r=>r.title)??[belarusRoot.title,symbolAlbum.title]),p.group,p.native,p.title].join(' '))});
    }
    for(const plate of [folkAlbum,...folkPlates]){
      items.push({group:'服饰与纹样',sub:plate.native,title:plate.title,href:recordHref(plate.id),
        cover:plate.cover,wanderBucket:'motifs',rich:true,
        search:fold([folkAlbum.title,folkAlbum.native,plate.title,plate.native].join(' '))});
    }
    for(const plate of [belarusAlbum,...belarusPlates]){
      items.push({group:'服饰与纹样',sub:plate.native,title:plate.title,href:recordHref(plate.id),
        cover:plate.cover,wanderBucket:'motifs',rich:true,
        search:fold([belarusAlbum.title,plate.title,plate.native,plate.alias,plate.stamp].join(' '))});
    }
    for(const d of patternDirectories){
      const cover=directoryCover(d,records,r=>r,r=>coverForRecord(r,assets));
      if(cover)items.push({group:'服饰与纹样',title:d.title,sub:'纹样总目',code:d.id,href:recordHref(d.id),
        cover,wanderBucket:'motifs',rich:true,search:fold([d.id,d.title,d.bookTitle].join(' '))});
      for(const {group,cover} of groupPatterns(d,records,r=>r).groups){
        items.push({group:'服饰与纹样',sub:d.title,title:group.title,code:group.id,href:recordHref(group.id),
          cover:coverForRecord(cover,assets),wanderBucket:'motifs',rich:true,search:fold([group.id,d.title,group.title,group.section].join(' '))});
      }
    }
    items.push({group:'研究资料',title:'WNS 邮票编号系统',sub:'编码方案',href:'#/research/standards/wns',search:fold('WNS WADP Numbering System 邮票编号系统 万国邮政联盟 编码方案')});
    for(const {name,href} of [{name:'卡片',href:cardsHref},...cardCategories]){
      items.push({group:'研究资料',title:name,sub:'影像',href,search:fold('影像 卡片 '+name)});
    }
    const cardPlaces=new Map(placeTags.map(n=>[n.id,n.label]));
    for(const tag of placeTags)if(tag.href?.startsWith('#/region/world-233-parish-')){
      const sub='爱沙尼亚 · '+cardPlaces.get(tag.parentId)+' · 历史教区';
      items.push({group:'地域与民族',title:tag.label,sub,href:tag.href,search:fold(tag.label+' '+sub+' kihelkond')});
    }
    items.push({group:'研究资料',title:painting.title,titlePath:['画作','日本画'],sub:painting.id+' · '+painting.creator,
      href:painting.href,cover:painting.cover,search:fold([painting.title,painting.ja,painting.id,painting.creator,painting.series,painting.uni,'坂内青岚 矢絣 矢羽纹 女学生 明治 1902 1934 日本画'].join(' '))});
    for(const row of limisImages){
      const {title,titlePath,href,cover,record:r}=row;
      const sub=[row.accession,row.type,row.year].filter(Boolean).join(' · ');
      items.push({group:'研究资料',title,titlePath,sub,href,cover,
        search:fold([title,...titlePath,sub,row.caption,row.museumName,row.place?.city,...row.tags,...row.members.flatMap(m=>[m.id,m.primaryAccountingNo,m.publicityInformation]),r.id,r.title,r.primaryAccountingNo,r.museum.title,r.publicityInformation,
          r.authors?.map(a=>a.title).join(' '),r.themes?.map(t=>t.title).join(' '),r.creationLocation?.title,r.manufactureLocation?.title].join(' '))});
    }
    for(const set of cardSets){
      const titlePath=set.postalCover?['首日封']:['卡片',set.category?.name].filter(Boolean);
      const locationPath=set.locations?.map(id=>cardPlaces.get(id))||[];
      if(set.continent)locationPath.unshift(cardPlaces.get(set.continent));
      const sub=[!locationPath.length&&set.place,set.year].filter(Boolean).join(' · ');
      const tags=(set.topics||[]).flatMap(t=>[t.label,t.name]);
      const makers=(set.makers||[]).flatMap(([role,ids,name])=>[role,name,...ids.map(id=>cardPlaces.get(id))]);
      const places=[...(set.publisherPlaces||[]),...(set.subjectPlaces||[])].map(id=>cardPlaces.get(id));
      const search=fold([...titlePath,...locationPath,set.title,sub,...tags,...makers,...places,set.subject,set.publisherRole,set.publisher,set.excerptBy,set.excerpt,set.author,set.series,set.seriesName,set.illustrator,set.designer,set.original,set.keywords].join(' '));
      items.push({group:'研究资料',title:set.title,titlePath,locationPath,sub,href:set.href,cover:(set.extras.find(p=>p.id==='box')||set.faces[0])?.cover,
        search:set.context?fold([search,...set.context].join(' ')):search});
      if(set.scans||set.postcardSeries||set.category?.id==='playing')for(const pic of set.images){
        if(pic.pairedWith)continue;
        const depicted=(Array.isArray(pic.depicted)?pic.depicted:[]).map(id=>cardPlaces.get(id)).filter(Boolean);
        items.push({group:'研究资料',title:pic.title,titlePath:[...titlePath,set.title],sub:[pic.group,...depicted.filter(name=>name!==pic.title),set.year].filter(Boolean).join(' · '),href:pic.href,cover:pic.rect?undefined:(pic.cover===pic.original&&pic.thumbnail)||pic.cover,
          search:fold([search,pic.title,pic.printed,pic.group,...(pic.inscriptions||[]),...(pic.aliases||[]),...depicted].join(' '))});
      }
    }
    for(const row of [...series,...stamps,...clothing]){
      if(row.onCover)continue;
      const issuer=row.group||row.examples?.[0]?.group||row;
      const sub=[row.examples?'服饰类别':row.date?'邮票':row.setKey?'套票':'邮票系列',issuer.country,row.date,row.value,row.number,row.motif].filter(Boolean).join(' · ');
      items.push({group:'服饰与纹样',title:stampTitle(row).title,titlePath:[row.group&&!row.group.single&&row.group.title,...stampTitle(row).path].filter(Boolean),sub,href:row.href,aliases:row.aliases,cover:row.cover||'',rich:true,
        search:fold([row.title,row.names?.map(n=>n.text).join(' '),sub,issuer.title,row.issuer||issuer.issuer,row.registeredTitle,row.holding,row.localNumber,row.museum?.title,row.id,row.place,row.wns?.join(" "),row.number,row.edition,row.artist,row.artwork,row.ethnicName,row.subject,row.description].filter(Boolean).join(' '))});
    }
    if(records.some(isFu))items.push({group:'服饰与纹样',title:fuTitle,href:fuHref,sub:'Finno-Ugric Dataspace',search:fold(fuTitle+' Livonian Seto Q1099 Q4052 GLAM')});
    if(records.some(isLatgale))items.push({group:'服饰与纹样',title:latgaleTitle,sub:'Textilebase · Q141',href:latgaleHref,
      search:fold(latgaleTitle+' 拉脱维亚 Latgale Garment Collection Textilebase Q141 女衬衫 男衬衫 裙装')});
    const sakuraCodes=new Map(records.filter(r=>r.blackSilkNumber).map(r=>[r.blackSilkNumber,archiveCode(r.id)]));
    for (const r of records) try {
      const isBook = r.collection_id === 'costume_books' || r.collection_id === 'bibliography';
      const isKamon = Boolean(r.blackSilk);
      const shown=displayTitle(r.title||r.id,r);
      const group = geography(r.id)?'地域与民族':isKamon ? '日本家纹' : isBook ? '图书与文献' : '服饰与纹样';
      const names = (Array.isArray(r.names)?r.names:[]).map(n => n?.text).join(' ');
      const cover = coverForRecord(r, assets);
      const textile = (r.collection_id==='japan-textiles'||r.museumObject?.limis||r.museumObject?.dimu||isLatgale(r))&&r.museumObject;
      const sub = isSampler(r)?[samplerTopic(r).name,samplerPeople(r),samplerPlace(r),r.date_text,r.museumObject.figure||r.museumObject.accession].filter(Boolean).join(' · '):
        isDoll(r)||textile?[r.museumObject.type,isDoll(r)&&r.culture?.text,r.date_text,r.museumObject.accession].filter(Boolean).join(' · '):
        r.paper ? ['论文',r.dc?.isPartOf,r.dc?.issued].join(' · ') : [r.place || r.source?.country, geography(r.id)?.label||r.category, archiveCode(r.id,r.category)].filter(Boolean).join(' · ');
      items.push({
        group,
        title: shown.title,
        titlePath: shown.path,
        sub,
        href: entryHrefForRecord(r),sourceId:r.id, code:archiveCode(r.id,r.category),
        cover,
        wanderBucket: isKamon ? 'motifs' : isBook ? 'research' : (r.category === '纹样' ? 'motifs' : 'costume'),
        rich: Boolean(cover || r.observations?.length || r.pattern_text?.length || assets[r.id]),
        search: fold([r.title, r.id, archiveCode(r.id,r.category), names, r.place, r.culture?.text || r.culture, r.category, r.source?.title, r.source?.author, r.dc?.identifier, r.dc?.isPartOf,...(r.dc?.subject||[]), r.blackSilk?.title,...(isBook?[...bookKeywords(r),...recordIps(r).map(t=>t.label)]:[]),
          ...(textile?.dimu?[textile.objectId,textile.dimu.uuid,textile.dimu.inscription,textile.dimu.usage.brukningsort,
            ...textile.dimu.indexingTerm,...textile.dimu.materials,...textile.dimu.techniques,textile.dimu.institution,
            '瑞典 布罗斯博物馆 纺织博物馆 DigitaltMuseum',...r.observations,...textile.dimu.photos.map(p=>p.id)]:[]),
          ...(textile?.limis?[textile.limis.primaryAccountingNo,textile.maker,textile.objectId,r.source.country,'立陶宛民族志博物馆 LIMIS',...(r.observations||[]),r.id==='WW-LIMIS-LEM-AD-1138'&&'金线 刺绣',
            ...textile.limis.digitalObjectDataList.map(o=>o.id)]:[]),
          ...(textile?[sub,textile.imageNumber,textile.material]:[]),
          ...(isFu(r)?[r.museumObject.fu,r.museumObject.tb,r.museumObject.catalogue,...fuTags(r).map(t=>t.label)]:[]),
          ...(isLatgale(r)?[latgaleTitle,'拉脱维亚 Latgale Garment Collection Textilebase Q141',textile.group,textile.objectId,
            ...(r.source.places||[]).map(p=>p.label),textile.nativeRepository,textile.associated,textile.photographer,textile.doi,textile.timeStatement,...garmentTags(r).map(t=>t.label)]:[]),
          ...(isSampler(r)||isDoll(r)?[sub,r.museumObject.type,r.museumObject.nativeType,r.museumObject.maker,r.museumObject.usePlace,r.museumObject.material,r.museumObject.acquisitionPlace]:[]),
          ...(isSampler(r)?[isPatternModel(r)&&'母花',r.museumObject.stitch,r.museumObject.technique,r.museumObject.original,r.museumObject.inscription,
            r.museumObject.repository,...(r.observations||[]),...(r.citations||[]).map(c=>c.title)]:[]),
          ...(isDoll(r)?[dollKind(r).name,r.museumObject.original,r.museumObject.brand,r.museumObject.mark,r.museumObject.repository,r.museumObject.country,
            r.source?.site,r.museumObject.model,r.museumObject.bodyMaker,r.museumObject.dimensions,r.museumObject.purchase,r.museumObject.provenance,...(r.museumObject.culturePath||[]),
            r.museumObject.catalog?.ipName,r.museumObject.catalog?.series,r.museumObject.catalog?.country,
            r.museumObject.catalog?.publisher,r.museumObject.catalog?.line,...(r.museumObject.catalog?.regions||[]),
            ...(r.museumObject.catalog?.tags||r.museumObject.dressTags||[]),r.museumObject.distribution,r.museumObject.otherNumber,r.museumObject.listTitle,
            r.museumObject.collectorTitle,r.museumObject.variant,
            r.museumObject.localName,r.museumObject.costume,r.museumObject.similarTo,r.museumObject.technique,r.museumObject.accessories,
            r.museumObject.photographedAt,r.museumObject.collector,r.museumObject.donor]:[]),
          ...(isStickerBook(r.id)?['贴纸书',r.bookTitles?.chinese,r.notes,...albums.filter(a=>a.bookId===r.id).map(a=>a.title+' 换装')]:[])].filter(Boolean).join(' ')),
      });
      if (isKamon) {
        const baseHref = '#/asset/images-' + encodeURIComponent(r.id);
        (r.blackSilk.variants||[]).forEach(([num, name], idx) => {
          const alias=r.collection_id==='jp_sakura'&&sakuraCodes.get(num);
          const code=alias||kamonVariantCode(r,idx);
          items.push({
            group: '日本家纹',
            code:alias?null:code,
            title: name,
            sub: `${r.title} · #${num}`,
            href: `${baseHref}?no=${encodeURIComponent(num)}&slot=${idx + 1}`,
            cover: '',
            wanderBucket: null,
            rich: false,
            search: fold(`${code} ${name} ${num} ${r.title} ${r.blackSilk.title}`),
          });
        });
      }
    } catch(error) {
      partial=true;
      console.warn('全站检索跳过异常档案',r.id,error);
    }

    items.push({group:'服饰与纹样',title:'绣织样本',sub:'影像 · 各地绣样、织样与织补样布',href:textileSamplesHref,search:fold('母花 母花本 老母花 母花绣片 革一 模子花 呈贡 施洞 苗族刺绣花样本 挑花 数纱绣 织锦 剑河锡绣 柱子花 影像 绣织样本 刺绣样本 织样片 阿伊努 毛利 玛雅 Tzotzil Maya 织补样布 织补样本 Stopfmustertuch darning sampler')});
    for(const {name,href} of dollTopics)
      items.push({group:'服饰与纹样',title:name,sub:'影像',href,search:fold(name+' 影像 娃娃'+(name==='纸偶'?' paper dolls paperdoll 换装贴纸':''))});
    items.push({group:'图书与文献',title:'纸偶',sub:'图书与文献',href:paperBooksHref,search:fold('纸偶 图书与文献 纸娃娃 paper dolls paperdoll 换装贴纸')});
    for(const group of [...dollKinds,...dollGroups]){
      const {name}=dollTopic(group);
      items.push({group:'服饰与纹样',title:group.name,sub:'影像 · '+name,href:dollHref(group),
        search:fold([group.name,group.alias,group.paper&&'paper dolls paperdoll 纸娃娃 换装贴纸',...(group.albums||[]).map(a=>a.title),name+' 娃娃'].filter(Boolean).join(' '))});
    }
    const [catalog,plates,stickerEdits,mapped]=await Promise.all([
      import('./stickers/catalog.js').catch(missing(null)),
      import('./stickers/plates.js').catch(missing(null)),
      readPageJSON('/api/section-edits').catch(missing([])),loadMappings()
    ]);
    if(!mapped)partial=true;
    for(const [key,scheme] of Object.entries(systems)){
      items.push({group:'编码方案',title:scheme.label,sub:'外部规范',href:systemHref(key),search:fold(scheme.label+' '+scheme.slug),cover:'',rich:true});
      for(const item of register(key))items.push({group:'规范标识',title:item.original,sub:scheme.label+' '+item.value,
        href:item.href,search:fold(item.text),cover:'',rich:true});
    }
    if(catalog&&plates)for(const album of albums)for(const p of catalog.editions(stickerEdits,album)){
      items.push({group:p.recordId||p.sourceId?'纸偶':'图书与文献',title:p.recordId?p.title:p.title+'篇',titlePath:p.recordId?['纸偶','换装']:[album.ip,album.title],sub:albumPage(album,p)+' · '+p.original,href:plates.pageHref(p),cover:p.src,
        wanderBucket:'research',rich:true,search:fold(catalog.title(p)+' '+catalog.plateTerms(p))});
    }
    for(const t of techniques){
      const entry=authority(t.href);
      const group=techniques.find(g=>g.id===t.parent)?.title||'技艺';
      items.push({group:'研究资料',title:t.title,code:entry.code,legacy:entry.legacy,sub:'技艺与目录 · '+group,href:t.href,cover:t.cover,
        wanderBucket:'research',rich:true,search:fold([authorityTerms(entry),group].join(' '))});
    }
    const researchKindLabel = {books: '图书与文献', institutions: '人文机构', exhibitions: '展览', websites: '站点', techniques: '技艺与目录'};
    for (const r of research) {
      const code=researchCode(r);
      items.push({
        group: '研究资料',
        title: r.title,
        sub: [researchKindLabel[r.kind] || '研究资料', r.place || r.country || r.host].filter(Boolean).join(' · '),
        href: researchEntryHref(r),code,
        cover: r.wallCover || r.cover || '',
        wanderBucket: 'research',
        rich: Boolean(r.cover || r.summary),
        search: fold([r.title, r.id, code, mappedEntry(researchEntryHref(r))?.refs.map(ref=>ref.status==='verified'?ref.value:'').join(' '), (Array.isArray(r.names)?r.names:[]).map(n => n?.text).join(' '), r.place, r.country, r.host, r.summary,r.keywords].filter(Boolean).join(' ')),
      });
    }

    for (const p of knowledge.provinces || []) {
      items.push({
        group: '地域与民族',
        title: p.name,
        sub: '中国省级行政区',
        href: '#/region/' + encodeURIComponent(p.id),
        cover: '',
        wanderBucket: 'region',
        rich: true,
        search: fold(`${p.name} ${p.shortName || ''} ${p.id} 中国 地区`),
      });
    }
    for(const row of authorities){
      if(row.kind==='技艺')continue;
      items.push({group:'地域与民族',title:row.name,sub:row.kind,href:row.href,code:row.code,legacy:row.legacy,
        cover:'',wanderBucket:row.kind==='语言'?null:'region',rich:true,search:fold(authorityTerms(row))});
    }
    for (const c of world.countries || []) {
      const title = c.zh || c.name || c.en;
      const code=c.m49Code||c.code;
      if (!title || !code) continue;
      items.push({
        group: '地域与民族',
        title,
        sub: [c.en, c.regionZh || c.subregionZh].filter(Boolean).join(' · '),
        href: '#/region/world-' + encodeURIComponent(code),
        cover: '',
        wanderBucket: 'region',
        rich: false,
        search: fold(`${title} ${c.en || ''} ${code} ${c.regionZh || ''}`),
      });
    }
    for(const [code,country] of Object.entries(adminCountries)){
      for(const row of country.rows){
        items.push({group:'地域与民族',title:row.name,sub:country.name+' · '+divisionType(country,row),
          href:divisionHref(code,row),cover:'',wanderBucket:'region',rich:false,
          search:fold([row.name,row.nameEn,country.name,'WW-GEO-'+code+'-ADM1-'+row.id].join(' '))});
      }
    }
    for (const jp of Array.isArray(japan) ? japan : []) {
      if (!jp?.code || !jp?.name) continue;
      items.push({
        group: '地域与民族',
        title: jp.name,
        sub: jp.code.length > 2 ? '日本 · 市级区划' : '日本都道府县',
        href: '#/region/world-392-' + encodeURIComponent(jp.code),
        cover: '',
        wanderBucket: 'region',
        rich: false,
        search: fold(`${jp.name} ${jp.ja || ''} ${jp.code} 日本`),
      });
    }
    for (const row of Object.values(sichuan || {}).flat()) {
      const [code, name] = Array.isArray(row) ? row : [];
      if (!code || !name) continue;
      items.push({
        group: '地域与民族',
        title: name,
        sub: '四川行政区划',
        href: '#/region/' + encodeURIComponent(code),
        cover: '',
        wanderBucket: 'region',
        rich: false,
        search: fold(`${name} ${code} 四川`),
      });
    }
    const seen=new Set(items.map(x=>x.href));
    for(const row of [...chinaDivisions,...localities]){
      const href='#/region/'+row.id;
      if(!seen.has(href))items.push({group:'地域与民族',title:row.name,sub:'中国行政区划',href,
        search:fold([row.name,row.sourceName,row.id].join(' '))});
    }
    const regions=await readPageJSON('/library/china-ethno-regions.geo.json').catch(missing(null));
    for(const area of talveAreas){
      items.push({group:'地域与民族',title:area.name,sub:'芬兰民族志区域 · Talve '+area.code,href:area.href,
        search:fold([area.name,area.nativeName,area.id,'芬兰 民族志区域 Talve',area.code].join(' '))});
    }
    for(const tag of regions?.tags||[]){
      items.push({group:'地域与民族',title:tag.name,sub:tag.level==='macro'?'地理大区':'民族志区域',
        code:'WW-GEO-156-'+(tag.level==='macro'?'AREA':'ETHNO')+'-'+tag.id.toUpperCase(),
        href:'#/region/ethno/'+tag.id,search:fold(tag.name+' '+tag.id)});
    }
    for(const catalog of festivalCatalogs){
      items.push({group:'研究资料',title:catalog.title,sub:'国家非遗 · 2027 年节庆与工艺',href:catalog.href,
        search:fold([catalog.title,catalog.country+'国家非遗',...catalog.rows.map(r=>r.project)].join(' '))});
    }
    for (const cal of CALENDAR_ENTRIES) {
      items.push({
        group: '世界日历',
        title: cal.title,
        sub: [cal.category, cal.country, cal.dateRule?.label].filter(Boolean).join(' · '),
        href: calendarEntryHref(cal.id),
        cover: '',
        wanderBucket: 'research',
        rich: true,
        search: fold([cal.title, cal.id, (cal.names || []).map(n => n.text).join(' '), cal.category, cal.country, cal.dateRule?.label, cal.summary].filter(Boolean).join(' ')),
      });
    }
    items.push({group:'游戏指南',title:'模型资产',href:propsHref,search:fold('游戏指南 模型资产')});
    for(const p of props)items.push({group:'游戏指南',sub:'模型资产',title:p.displayTitle,
      href:p.href,cover:p.cover,rich:true,search:fold(['模型资产',p.id,p.title,p.original,p.english,p.accession,...p.tags,...p.keywords].join(' '))});
    for (const tool of tabSections.experience || []) {
      items.push({
        group: '工坊体验',
        title: tool.label,
        sub: '互动工坊编辑器',
        href: tool.href,
        cover: '',
        wanderBucket: null,
        rich: false,
        search: fold(`${tool.label} 工坊 编辑器`),
      });
    }
    for(const item of items){
      if(!item.titlePath){
        const shown=displayTitle(item.title);
        item.title=shown.title;
        item.titlePath=shown.path;
      }
      const linked=mappedEntry(item.href);
      if(linked?.subject)item.search+=' '+fold(linked.refs.filter(r=>r.status==='verified')
        .map(r=>[r.system,r.value,r.original].join(' ')).join(' '));
    }
    if(partial)poolPromise=null;
    return {rows:codeIndex(items),partial,archiveError};
  })().catch(error => {
    poolPromise = null;
    throw error;
  });
}

export function pickWanderItems(items, {bucket = 'all', count = 3, exclude = new Set()} = {}) {
  const candidates = items.filter(item =>
    item.wanderBucket &&
    item.rich &&
    (bucket === 'all' || item.wanderBucket === bucket) &&
    !exclude.has(item.href)
  );
  const pool = candidates.length >= count ? candidates : items.filter(item => item.wanderBucket && (bucket === 'all' || item.wanderBucket === bucket));
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export function mountGlobalSearch() {
  if (document.querySelector('.wiki-search-dialog')) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'wiki-search-dialog';
  dialog.setAttribute('aria-label', '全站搜索');
  dialog.innerHTML = `
    <div class="wiki-search-shell">
      <div class="wiki-search-bar">
        ${lineIcon('search')}
        <input type="search" class="wiki-search-input" placeholder="搜索服饰、家纹编号、书目、地区、民族、机构…" autocomplete="off" spellcheck="false" aria-label="输入全站检索关键词">
        <button type="button" class="wiki-search-close" aria-label="关闭搜索">Esc</button>
      </div>
      <div class="wiki-search-status" role="status"><span></span>
        <button type="button" hidden class="wiki-search-retry">部分资料未载入，点击重试</button>
      </div>
      <div class="wiki-search-results" role="listbox" aria-label="搜索结果"></div>
      <footer class="wiki-search-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> 选择 · <kbd>Enter</kbd> 打开 · <kbd>Esc</kbd> 关闭</span>
        <button type="button" class="wiki-search-wander">${lineIcon('compass')} 随机漫游一条</button>
      </footer>
    </div>`;
  document.body.append(dialog);

  const input = dialog.querySelector('.wiki-search-input');
  const status = dialog.querySelector('.wiki-search-status span');
  const retry = dialog.querySelector('.wiki-search-retry');
  const results = dialog.querySelector('.wiki-search-results');
  const closeBtn = dialog.querySelector('.wiki-search-close');
  const wanderBtn = dialog.querySelector('.wiki-search-wander');

  let index = null;
  let active = -1;
  let links = [];

  function setActive(next) {
    if (!links.length) { active = -1; return; }
    active = (next + links.length) % links.length;
    links.forEach((a, i) => a.setAttribute('aria-selected', String(i === active)));
    links[active]?.scrollIntoView({block: 'nearest'});
  }

  function renderResults() {
    if (!index) return;
    const raw = input.value.trim();
    const tokens = fold(raw).split(/\s+/).filter(Boolean);
    if (!tokens.length) {
      const sample = pickWanderItems(index, {count: 6});
      status.textContent = `已索引 ${index.length.toLocaleString('zh-CN')} 条资料 · 推荐漫游`;
      results.innerHTML = `<div class="wiki-search-group"><h3>随手翻阅</h3>${sample.map(item =>
        `<a class="wiki-search-item" role="option" aria-selected="false" href="${esc(item.href)}"><strong>${esc(item.title)}${compactTags(item.titlePath)}${compactTags(item.locationPath)}</strong><span>${esc(item.group)}${item.sub ? ' · ' + esc(item.sub) : ''}</span></a>`
      ).join('')}</div>`;
      links = [...results.querySelectorAll('.wiki-search-item')];
      active = -1;
      return;
    }
    const scored = [];
    for (const item of index) {
      if (!tokens.every(t => item.search.includes(t))) continue;
      const titleFold = fold(item.title);
      let score = [item.code,...item.aliases||[]].some(code=>code&&fold(code)===fold(raw.trim())) ? 200 : 0;
      if (titleFold === tokens[0]) score += 100;
      else if (titleFold.startsWith(tokens[0])) score += 50;
      else if (titleFold.includes(tokens[0])) score += 20;
      if (item.group !== '日本家纹' || item.cover) score += 5;
      scored.push([score, item]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    const top = scored.slice(0, 36).map(row => row[1]);
    status.textContent = scored.length
      ? `找到 ${scored.length.toLocaleString('zh-CN')} 条结果${scored.length > top.length ? `（显示前 ${top.length} 条）` : ''}`
      : '未找到匹配条目，可尝试原语拼写、地域名或四位家纹编号。';
    const grouped = new Map();
    for (const item of top) {
      if (!grouped.has(item.group)) grouped.set(item.group, []);
      grouped.get(item.group).push(item);
    }
    results.innerHTML = [...grouped].map(([group, rows]) =>
      `<div class="wiki-search-group"><h3>${esc(group)}</h3>${rows.map(item =>
        `<a class="wiki-search-item" role="option" aria-selected="false" href="${esc(item.href)}"><strong>${esc(item.title)}${compactTags(item.titlePath)}${compactTags(item.locationPath)}</strong><span>${esc(item.sub)} ${badgeHTML(item.code)}</span></a>`
      ).join('')}</div>`
    ).join('');
    links = [...results.querySelectorAll('.wiki-search-item')];
    active = -1;
    if (links.length) setActive(0);
  }

  async function openDialog() {
    if (!dialog.open) dialog.showModal();
    input.focus();
    input.select();
    if (index && retry.hidden) return renderResults();
    retry.hidden = true;
    wanderBtn.disabled = true;
    status.textContent = '正在加载全站索引…';
    try {
      const {rows,partial}=await readIndex();
      index = rows;
      retry.textContent = '部分资料未载入，点击重试';
      retry.hidden = !partial;
      if (dialog.open) renderResults();
    } catch (error) {
      console.error('全站检索失败',error);
      status.textContent = '索引读取失败。';
      retry.textContent = '重新加载';
      retry.hidden = false;
    } finally {
      wanderBtn.disabled = !index;
    }
  }
  retry.addEventListener('click',openDialog);

  function closeDialog() {
    if (dialog.open) dialog.close();
  }

  const trigger=document.createElement('button');
  trigger.type='button';
  trigger.className='wiki-search-trigger';
  trigger.title='全站搜索（Ctrl / ⌘ + K）';
  trigger.setAttribute('aria-label','全站搜索');
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.innerHTML=lineIcon('search');
  trigger.addEventListener('click',openDialog);
  document.querySelector('.wiki-account-corner')?.append(trigger);
  closeBtn.addEventListener('click', closeDialog);
  dialog.addEventListener('click', e => {
    if (e.target === dialog) closeDialog();
    if (e.target.closest('.wiki-search-item')) closeDialog();
  });
  input.addEventListener('input', renderResults);
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); closeDialog(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter' && links[active]) { e.preventDefault(); const href = links[active].getAttribute('href'); closeDialog(); location.hash = href; }
  });
  wanderBtn.addEventListener('click', () => {
    if (!index) return;
    const [pick] = pickWanderItems(index, {count: 1});
    if (pick) { closeDialog(); location.hash = pick.href; }
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) closeDialog(); else openDialog();
      return;
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !dialog.open) {
      const target = e.target;
      if (target && (target.matches('input,textarea,select') || target.isContentEditable)) return;
      e.preventDefault();
      openDialog();
    }
  });
}
