import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {CALENDAR_ENTRIES,findCalendarEntry} from '../public/library/calendar-data.js';
import {resolveFestivalDates,resolveLunarDate} from '../public/library/calendar-rules.js';
import {buildYearSchedule} from '../public/library/calendar-pages.js';
import {heritageReference} from '../public/library/article-toc.js';
import {worldReferences} from '../public/library/calendar-rail.js';
import {calendarMotif} from '../public/library/calendar-motifs.js';
import {adminCountries,divisionHref} from '../public/library/adm1.js';
import {inventoryDays,registerEvidence} from '../public/library/calendar-inventories.js';
import {festivalCatalogs,festivalCatalog} from '../public/library/ich/festival-catalogs.js';
import {holidaySchedule} from '../public/library/calendar-almanac.js';
import {holidayScopes,holidays2027} from '../public/library/calendar-holidays.js';
import {calendarSpot,monthBannerMeta,MONTHS_INFO,coverNotes} from '../public/library/calendar-art.js';

const dates=id=>resolveFestivalDates(findCalendarEntry('festival-'+id),2027);
test('2027 年公农历、节气、复活节前后与地方节日各循本地历法',()=>{
  const anchors={laba:'01-15',xiaonian:'01-30',chuxi:'02-05',spring:'02-06',lantern:'02-20',
    longtaitou:'03-09',popayan:'03-23',shangsi:'04-09','sisters-meal':'04-21',bruges:'05-06',
    'miao-fourth':'05-13',mibu:'06-06',dragonboat:'06-09','hezhang-torch':'07-27',
    qixi:'08-08',nadun:'08-13',midautumn:'09-15',chongyang:'10-08','qiang-year':'10-29',panwang:'11-13'};
  for(const [key,md] of Object.entries(anchors))assert.equal(dates(key).start,'2027-'+md,key);
  assert.equal(dates('sisters-meal').end,'2027-04-23');
  assert.equal(resolveLunarDate(2027,12,30),null);
  const terms=buildYearSchedule(2027,'二十四节气').entries.map(r=>r.span.start.slice(5));
  assert.deepEqual(terms,'01-05 01-20 02-04 02-19 03-06 03-21 04-05 04-20 05-06 05-21 06-06 06-21 07-07 07-23 08-08 08-23 09-08 09-23 10-08 10-23 11-07 11-22 12-07 12-22'.split(' '));
});

test('节庆出处、世界名录编号、同日多项与跨年分段均可回查',async()=>{
  const {entries}=JSON.parse(await readFile('public/library/ich/catalog.json','utf8'));
  assert.equal(new Set(CALENDAR_ENTRIES.map(e=>e.id)).size,CALENDAR_ENTRIES.length);
  assert.equal(CALENDAR_ENTRIES.filter(e=>e.edition===2027).length,91);
  for(const entry of CALENDAR_ENTRIES){
    assert.ok(resolveFestivalDates(entry,2027),entry.id);
    if(entry.edition){
      assert.equal(resolveFestivalDates(entry,2026),null);
      assert.equal(resolveFestivalDates(entry,2028),null);
      assert.ok(entry.summary&&(entry.ichId||entry.sources.length),entry.id);
    }
    for(const [label,url] of entry.sources||[])assert.ok(label&&new URL(url).protocol==='https:',entry.id);
    if(entry.ichId){
      assert.ok(entries.some(row=>row.id===entry.ichId),entry.id);
      assert.ok(entry.nodeRefs.includes('#/research/techniques/element/'+entry.ichId));
      assert.ok(entry.tags.includes('世界非遗'));
    }
  }
  const {byDate}=buildYearSchedule(2027);
  const pasto=md=>byDate.get('2027-'+md).find(row=>row.entry.id==='festival-pasto-carnival');
  assert.equal(pasto('01-01').dayIndex,4);
  assert.equal(pasto('01-06').dayIndex,9);
  assert.equal(pasto('12-28').totalDays,10);
  assert.equal(pasto('12-31').dayIndex,3);
  assert.equal(byDate.get('2027-02-06').length,5);
  for(const tag of ['国家非遗','世界非遗']){
    const filtered=buildYearSchedule(2027,tag).entries;
    assert.ok(filtered.some(row=>row.entry.id==='festival-spring'));
    assert.ok(filtered.some(row=>row.entry.id==='festival-mibu'));
    assert.ok(filtered.every(row=>row.entry.tags.includes(tag)));
  }
});

test('国家名录按登记来源分组，节期按地方日历或活动日期取日',()=>{
  const anchors={huaconada:'01-01',laufarija:'01-03','brigid-cross':'02-01','kerry-biddy':'02-01',
    busojaras:'02-04',chingay:'02-19',gregorcki:'03-11',eimaischen:'03-29',ponagar:'04-26',
    echternach:'05-18',vlcnov:'05-29','sinjska-alka':'08-01',cuadrillas:'11-14',
    'nino-viajero':'12-24',paixtles:'12-25','wren-day':'12-26'};
  assert.equal(inventoryDays.length,Object.keys(anchors).length);
  assert.equal(dates('busojaras').end,'2027-02-09');
  assert.equal(dates('vlcnov').end,'2027-05-30');
  assert.equal(dates('chingay').end,'2027-02-20');
  for(const entry of inventoryDays){
    const key=entry.id.slice(9);
    assert.equal(dates(key).start,'2027-'+anchors[key]);
    assert.ok(entry.tags.includes('服饰与手工艺'));
    assert.equal(entry.sentenceNotes.length,entry.summary.split('。').length-1);
    assert.ok(entry.sentenceNotes.every(indices=>indices.length&&indices.every(i=>entry.sources[i-1])));
  }
  assert.equal(festivalCatalogs.length,33);
  assert.equal(festivalCatalogs.flatMap(c=>c.rows).length,102);
  assert.equal(new Set(festivalCatalogs.map(c=>c.href)).size,festivalCatalogs.length);
  for(const c of festivalCatalogs){
    assert.ok(c.rows.length);
    for(const {entry,source,span} of c.rows){
      assert.equal(entry.country,c.country);
      assert.ok(entry.tags.includes('国家非遗')&&entry.sources.includes(source));
      assert.equal(festivalCatalog(entry),c);
      assert.ok(span.start.startsWith('2027-'));
    }
  }
  for(const key of Object.keys(registerEvidence)){
    const e=findCalendarEntry('festival-'+key);
    assert.equal(festivalCatalog(e).rows.find(r=>r.entry===e).source,registerEvidence[key]);
  }
  assert.equal(festivalCatalog(findCalendarEntry('festival-chutillos')),undefined);
});

test('日历侧栏使用名录代表图，保留项目前导零并直达项目而非单图',()=>{
  assert.equal(findCalendarEntry('festival-watt-town').ichId,'02137');
  assert.equal(findCalendarEntry('festival-chutillos').ichId,'01958');
  for(const {ichId:id,title} of CALENDAR_ENTRIES.filter(e=>e.ichId)){
    const ref=heritageReference([{id,title}]);
    assert.ok(ref.includes('href="#/research/techniques/element/'+id+'"'),title);
    assert.match(ref,/<img src="\/assets\/ich-photos\/images\/\d+\.webp"/,title);
    assert.doesNotMatch(ref,/\?photo=/);
    if(id==='02137')assert.match(ref,/18056\.webp.*Clinton A\. Hutton/);
  }
});

test('公共假期只选录传统节日等相关安排，同日无关纪念日及其调休一并排除',()=>{
  assert.equal(holidayScopes.length,29);
  assert.equal(holidays2027.length,218);
  assert.ok(!holidays2027.some(r=>/国庆|纪念日|独立日|共和国日|劳动节|银行假日|建国|制宪|光复节/.test(r.title)));
  assert.equal(new Set(holidayScopes.map(s=>s.key)).size,holidayScopes.length);
  assert.ok(holidays2027.some(r=>r.key==='us'&&r.start==='2027-12-31'&&r.title.includes('2028')));
  assert.equal(holidaySchedule(2026,'all').length,0);
  assert.equal(holidaySchedule(2027,'世界非遗').length,0);
  const off=key=>holidaySchedule(2027,'公共假期',key);
  for(const {key} of holidayScopes){
    assert.ok(off(key).length);
    for(const row of off(key)){
      assert.ok(row.source&&row.url.startsWith('https://')&&row.start<=row.end);
      for(const iso of [row.start,row.end])assert.equal(new Date(iso).toISOString().slice(0,10),iso);
    }
  }
  const cn=off('cn'),spring=cn.find(row=>row.title==='春节');
  assert.deepEqual([spring.start,spring.end],['2027-02-05','2027-02-13']);
  assert.equal(dates('spring').end,'2027-02-12');
  assert.deepEqual(cn.filter(row=>row.mark==='班').map(row=>row.start.slice(5)),['01-31','02-14']);
  assert.deepEqual(off('in').filter(r=>r.start==='2027-08-15').map(r=>r.title),['圣纪节']);
  assert.ok(!holidaySchedule(2027,'all','cn').some(r=>r.start.startsWith('2027-10')));
  assert.equal(off('in').find(r=>r.title.includes('排灯节')).start,'2027-10-29');
  assert.equal(off('sg').find(r=>r.title.includes('排灯节')).start,'2027-10-28');
  assert.ok(off('nz').some(r=>r.start==='2027-06-25'&&r.title==='毛利新年'));
});

test('工艺节日的名录身份、年度日程与月画来源独立核对',()=>{
  const national=buildYearSchedule(2027,'国家非遗').entries.map(r=>r.entry.id);
  const craft=buildYearSchedule(2027,'服饰与手工艺').entries.map(r=>r.entry.id);
  for(const key of ['vyshyvanka','port-popular','tanabata']){
    assert.ok(!national.includes('festival-'+key));
    assert.ok(craft.includes('festival-'+key));
  }
  for(const key of ['kurpie','fetzenzug','gauder','verba','szopka','barriletes','paucartambo']){
    assert.ok(national.includes('festival-'+key)&&craft.includes('festival-'+key));
  }
  assert.equal(dates('seollal').start,'2027-02-07');
  assert.equal(dates('granville').end,'2027-02-09');
  assert.equal(dates('vyshyvanka').start,'2027-05-20');
  assert.equal(dates('sawara').start,'2027-10-08');
  assert.equal(dates('sawara').end,'2027-10-10');
  assert.equal(dates('szopka').start,'2027-12-02');
  assert.deepEqual(Object.keys(coverNotes).map(Number),[1,2,5,7,8,9,11]);
  for(const [month,note] of Object.entries(coverNotes)){
    assert.equal(Number(resolveFestivalDates(findCalendarEntry(note.id),2027).start.slice(5,7)),Number(month));
    assert.ok(note.sources.length&&note.sources.every(([label,url])=>label&&new URL(url).protocol==='https:'));
  }
});

test('日历的国家名录、世界名录和地域各自独立，区分名录登记与举办地',()=>{
  for(const e of CALENDAR_ENTRIES){
    const world=worldReferences(e);
    assert.equal(!!festivalCatalog(e),e.tags.includes('国家非遗'),e.id);
    assert.equal(!!(world.local.length+world.other.length),e.tags.includes('世界非遗'),e.id);
    for(const p of e.places){
      assert.ok(e.nodeRefs.includes(p.href),p.href);
      if(!p.href.includes('/adm1/')||p.locator.startsWith('LT-'))continue;
      const code=e.regionId.slice(6);
      assert.ok(adminCountries[code].rows.some(r=>divisionHref(code,r)===p.href),p.href);
    }
  }
  const festival=key=>findCalendarEntry('festival-'+key);
  assert.equal(festivalCatalog(festival('nebuta')).slug,'japan-festivals');
  assert.equal(festival('nebuta').places[0].href,'#/region/world-392-02');
  assert.equal(festival('miao-fourth').places[0].role,'申报地');
  assert.equal(festival('watt-town').places[0].locator,'JM-06');
  assert.equal(festival('chichibu').ichId,'02292');
  assert.deepEqual(worldReferences(festival('corpus-christi')).local.map(p=>p.id),['00639','01612']);
  assert.equal(worldReferences(festival('barriletes')).other[0].id,'01991');
  assert.equal(festival('march-thread').places.length,4);
  for(const [key,motif] of Object.entries({nebuta:'goldfish',hakata:'happi','brigid-cross':'rushes',eimaischen:'bird',oaxaca:'radish'})){
    assert.equal(calendarMotif(festival(key))[0],motif);
    assert.ok(calendarSpot(festival(key)).endsWith('/'+motif+'.webp'));
  }
});

test('2027 年十二幅月画与节令小图可读取，其他年份保留原月画',async()=>{
  const art=new Set(CALENDAR_ENTRIES.map(calendarSpot));
  assert.ok(art.size>=96);
  const count=art.size;
  for(const info of MONTHS_INFO){
    assert.equal(monthBannerMeta(info.month,2026).img,info.img);
    art.add(monthBannerMeta(info.month,2027).img);
  }
  assert.equal(art.size,count+12);
  for(const file of art){
    const bytes=await readFile('public'+file);
    assert.equal(bytes.toString('ascii',8,12),'WEBP',file);
    assert.ok(bytes.length>1000,file);
  }
});
