import {test} from 'node:test';
import assert from 'node:assert/strict';
import {curationRows,curationTimeline} from '../public/library/curation-layout.js';

test('scroll expands the cover before revealing and then moving the horizontal gallery', () => {
  const at = scroll => curationTimeline(scroll, 140, 800, 600);
  assert.equal(at(0).coverHeight, 660);
  assert.equal(at(0).opacity, 0);
  assert.equal(at(160).exit, 0);
  assert.ok(at(160).coverHeight > at(0).coverHeight);
  assert.equal(at(320).coverHeight, 800);
  assert.equal(at(320).coverScale, 1);
  assert.ok(at(600).exit < 0);
  assert.equal(at(600).x, 0);
  assert.equal(at(1180).x, 300);
  assert.equal(at(5000).x, 600);
  assert.equal(at(5000).exit, -105);
  // The document provides exactly enough travel to reach the last exhibit.
  assert.equal(140 + at(0).sceneHeight - 800, at(0).galleryStart + 600);
});

test('horizontal masonry packs variable widths into compact rows without losing exhibits', () => {
  const aspects = [1,.7,2,.8,1.3,1,.9,1.6,.5,1.2,1.1,1];
  for (const height of [480,729,900]) {
    const layout = curationRows(aspects, height);
    const placed = layout.rows.flat();
    assert.deepEqual(placed.map(c=>c.index).sort((a,b)=>a-b),aspects.map((_,i)=>i));
    assert.ok(layout.rowHeight <= 220);
    assert.ok(placed.every(c=>c.width >= 96 && c.width <= 220));
    assert.ok(new Set(placed.map(c=>c.width)).size > 1);
    assert.equal(layout.width,Math.max(...layout.rows.map(row=>row.reduce((n,c)=>n+c.width,0))));
  }
  const short = curationRows(Array(15).fill(.8),729,756);
  assert.equal(short.rows.length,2);
  assert.ok(short.width > 756);
});
