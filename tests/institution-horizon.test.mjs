import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wrapOffset, shouldSuppressHorizonClick } from '../public/library/institution-horizon.js';

test('人文机构地平线横向轮播支持无缝取模循环与拖拽防误触判断', () => {
  assert.equal(wrapOffset(0, 1200), 0);
  assert.equal(wrapOffset(1250, 1200), 50);
  assert.equal(wrapOffset(-50, 1200), 1150);
  assert.equal(wrapOffset(10, 0), 0);

  assert.equal(shouldSuppressHorizonClick(2), false);
  assert.equal(shouldSuppressHorizonClick(12), true);

  const researchSrc = readFileSync(new URL('../public/research.js', import.meta.url), 'utf8');
  const cssSrc = readFileSync(new URL('../public/research.css', import.meta.url), 'utf8');
  assert.ok(researchSrc.includes('institution-horizon-viewport'));
  assert.ok(researchSrc.includes('mountInstitutionHorizon'));
  assert.ok(cssSrc.includes('.institution-horizon-viewport'));
  assert.ok(cssSrc.includes('.institution-horizon-track'));
});
