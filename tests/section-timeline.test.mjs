import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {withResearchPresets} from '../public/library/research-presets.js';
import {datedEvents} from '../public/library/section-timeline.js';

test('东华大学沿革从正文生成四个事件，校徽与馆舍原图可用',()=>{
  const university=withResearchPresets().find(entry=>entry.id==='donghua-university');
  const history=university.sections.find(section=>section.timeline);
  assert.deepEqual(datedEvents(history.text).map(item=>item.year),['1912','1951','1985','1999']);
  for(const src of [university.logo,university.cover])assert.ok(existsSync(new URL('../public'+src,import.meta.url)));
});
test('时间轴保留事件正文中的年份和补充句，无法分段时回退正文',()=>{
  assert.deepEqual(datedEvents('1985 年，更名。沿用至1999年。\n1999年，采用现名。'),[
    {year:'1985',text:'更名。沿用至1999年。'},{year:'1999',text:'采用现名。'}
  ]);
  assert.deepEqual(datedEvents('办学源流。1912 年，创办。'),[]);
});
