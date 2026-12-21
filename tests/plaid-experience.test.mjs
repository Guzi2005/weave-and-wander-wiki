import {appNames} from '../public/experience/app-icons.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { PALETTES, fromPreset, validateProject, expandedBands, threadCount } from '../public/experience/plaid/weave.js';
import { PATTERNS, CLANS, fromPattern, fromClan } from '../public/experience/plaid/catalogue.js';
import { CRAFTS, buildChart } from '../public/experience/plaid/chart.js';
import { tabSections } from '../public/library/navigation-sections.js';
import { lineIcon } from '../public/library/line-icons.js';

test('plaid generator and plaid atlas library load cleanly without crochet modules', () => {
  const dirUrl = new URL('../public/experience/plaid/', import.meta.url);
  const files = readdirSync(dirUrl);
  assert.equal(files.some(name => /crochet/i.test(name)), false, 'no crochet files shipped in plaid workshop');

  const html = readFileSync(new URL('index.html', dirUrl), 'utf8');
  assert.equal(/\bstyle\s*=/.test(html), false, 'plaid index.html has zero inline style attributes (CSP)');
  assert.equal(html.includes('mode-crochet'), false, 'crochet tab removed');
  assert.equal(html.includes('crochet-controls'), false, 'crochet controls removed');
  assert.ok(html.includes('id="mode-weave"') && html.includes('id="show-library"') && html.includes('id="library-dialog"'));

  assert.ok(PALETTES.length >= 6);
  assert.equal(PATTERNS.length, 16, '16 structural plaid templates available');
  assert.ok(CLANS.length >= 10, 'Scottish clan register entries available');

  const preset = fromPreset(0);
  const validated = validateProject(preset);
  assert.ok(threadCount(validated.warp, validated.mirror) > 0);
  assert.ok(expandedBands(validated.warp, validated.mirror).length >= validated.warp.length);

  for (const entry of PATTERNS) {
    const project = validateProject(fromPattern(entry.id));
    assert.ok(project.name.length > 0);
  }
  const publicClans = CLANS.filter(entry => entry.sett && !entry.restricted);
  assert.ok(publicClans.length >= 3);
  for (const entry of publicClans) {
    const project = validateProject(fromClan(entry.id));
    assert.ok(project.warp.length >= 2);
  }

  assert.equal(CRAFTS.some(c => /crochet|钩织/i.test(c.key + c.name)), false, 'no crochet chart profiles');
  const chart = buildChart(validated, 'weaving');
  assert.ok(chart.columns > 0 && chart.rows > 0 && chart.total === chart.columns * chart.rows);
});

test('Wiki desktop and navigation expose #/experience/plaid', () => {
  const desktop = readFileSync(new URL('../public/experience/desktop.js', import.meta.url), 'utf8');
  assert.equal(appNames.plaid, '格纹生成器');
  assert.ok(desktop.includes('appNames['));
  assert.ok(desktop.includes('/experience/plaid/index.html'));
  assert.ok(existsSync(new URL('../public/experience/plaid/favicon.svg', import.meta.url)));

  const navItem = tabSections.experience.find(item => item.href === '#/experience/plaid');
  assert.ok(navItem, 'navigation includes #/experience/plaid');
  assert.equal(navItem.label, '格纹生成器');
  assert.ok(lineIcon(navItem.icon).includes('<svg'));
});
