import {ltOpRecords} from './lt-op-sources.js';
import {isFu} from './fu-index.js';
import {displayTitle,compactTags} from './title-tags.js';
import {esc} from './region-entry-cards.js';
import {isSampler,samplerPeople,samplerPlace} from './image-navigation.js';
import {samplerCredit} from './sampler-directory.js';
import {isLatgale} from './latgale-tags.js';
import {garmentPlace} from './latgale-places.js';
import {researchEntryHref} from './research-routes.js';

import {splitAccession,accessionHTML} from './catalog-type.js';

const unique=parts=>[...new Set(parts.filter(Boolean))];
const link=(url,text)=>/^(?:https?:\/\/|#\/asset\/)/i.test(url||'')
  ? '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+'</a>' : '';

function licenseLink(license){
  if(license==='CC0 1.0')return 'https://creativecommons.org/publicdomain/zero/1.0/';
  if(license==='Public Domain Mark 1.0')return 'https://creativecommons.org/publicdomain/mark/1.0/';
  const cc=/^CC (BY(?:-NC)?(?:-SA|-ND)?) (2\.0|2\.5|3\.0|4\.0)$/.exec(license);
  return cc&&'https://creativecommons.org/licenses/'+cc[1].toLowerCase()+'/'+cc[2]+'/';
}

function rightsLine(record,entry){
  const object=record.museumObject||{}, source=record.source||{};
  if(isSampler(record)&&record.source&&!entry.credit&&!entry.license&&!entry.photographer){
    const credit=samplerCredit(record);
    if(credit)return credit;
  }
  const by=entry.credit||entry.photographer||object.photographer||object.imageCredit;
  const license=entry.license||source.license;
  const citation=license&&record.citations?.find(c=>c.title===license||c.title?.startsWith(license+' · '));
  const credit=by?'图像　'+esc(by):'';
  const terms=license&&(link(entry.licenseUrl||citation?.url||licenseLink(license),citation?.title||license)||esc(license));
  return [credit,terms].filter(Boolean).join('　');
}

// A figure can have its own catalogue record and licence independent of the page containing it.
export function imageInfo({record={},entry={},title,caption,sourceHref,sourceLabel}){
  const object=record.museumObject||{}, source=record.source||{};
  const name=record.title||title||entry.title;
  const plate=record.collection_id==='lt-op-plates'&&ltOpRecords.find(item=>item.id===record.id)?.source;
  if(plate){
    const page=new URLSearchParams(source.url?.split('#')[1]).get('page');
    const href='#/asset/'+encodeURIComponent(source.record_id)+(page?'?pdfPage='+encodeURIComponent(page):'');
    const original=link(entry.originalUrl||source.url,'原图 ↗');
    const credit=rightsLine(record,entry);
    return '<div class="ap-image-title"><strong>'+esc(name)+'</strong></div>'+
      '<div class="ap-image-rights"><a href="'+esc(href)+'" title="'+esc(plate.plateCitation)+'">'+esc(plate.shortCitation)+'</a>　'+original+(credit?'　'+credit:'')+'</div>';
  }
  const view=entry.label||entry.title||'';
  const short=view.length<=24&&!/[。！？]/u.test(view);
  const {title:heading,path}=displayTitle(name,record);
  const split=splitAccession(heading,object.accession);
  const detail=view.startsWith(name+' · ')?view.slice(name.length+3):short&&view!==name?view:'';
  const note=unique([view,caption,entry.description]).filter(text=>text!==name&&!(detail&&text===view));
  const locality=isSampler(record)?[samplerPeople(record),samplerPlace(record)]:[object.people,record.place];
  const facts=unique([...note,object.maker,record.date_text,...locality,object.technique,object.stitch,
    object.material,object.dimensions,object.photographed&&'拍摄于 '+object.photographed]);
  const number=object.figure||(object.accession&&!split.accession?'馆藏号 '+object.accession:source.figure);
  const credit=rightsLine(record,entry);
  const origin=object.repository||source.site||source.author||source.title;
  const url=isFu(record)?entry.commons||object.catalogue:sourceHref||source.url;
  const label=sourceLabel||(origin&&!credit.includes(esc(origin))?origin:'来源');
  const garment=isLatgale(record);
  const institution=(garment||isFu(record))&&source.site_id?'<a href="'+esc(researchEntryHref({kind:'institutions',id:source.site_id}))+'">'+esc(origin)+'</a>':'';
  const links=[institution,link(url,(isFu(record)?(entry.commons?'Wikimedia Commons':'馆藏目录'):institution?source.site:label)+' ↗')||(!institution&&label===origin&&esc(origin)),
    entry.originalUrl!==url&&link(entry.originalUrl,'原图 ↗')];
  function fact(value){
    if(!garment||value!==record.place)return esc(value);
    return esc(object.placeRole)+' '+(object.originalPlaces||object.places).map(key=>{
      const p=garmentPlace(key);
      return p?'<a href="'+esc(p.href)+'" title="'+esc(p.label)+'">'+esc(key)+'</a>':esc(key);
    }).join(' · ');
  }
  return '<div class="ap-image-title">'+accessionHTML(split.accession)+(split.title?'<strong>'+esc(split.title)+'</strong>':'')+compactTags(path)+compactTags(detail?[detail]:[])+
    (number&&number!==name?'<span>'+esc(number)+'</span>':'')+'</div>'+
    (facts.length?'<div class="ap-image-description">'+facts.map(fact).join(' · ')+'</div>':'')+
    (credit||links.some(Boolean)?'<div class="ap-image-rights">'+[credit,...links].filter(Boolean).join('　')+'</div>':'');
}
