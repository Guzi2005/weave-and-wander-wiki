import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import coverage from '../public/library/atlas-coverage.json' with {type:'json'};
import world from '../public/library/world-m49.json' with {type:'json'};
import index from '../public/library/atlas-color-index.json' with {type:'json'};
import {renderWorldArticle} from '../public/library/world-map.js';
import {adminCountries,divisionHref} from '../public/library/adm1.js';

test('世界地图扩展区划与目录、着色和下级条目逐一对应',async t=>{
  const ids=new Set();
  for(const [code,c] of Object.entries(coverage)){
    assert.ok(world.countries.some(r=>r.m49Code===code));
    assert.equal(adminCountries[code],c);
    const {features}=JSON.parse(await readFile(new URL('../public/library/'+c.key+'.geo.json',import.meta.url)));
    assert.deepEqual(features.map(f=>f.properties),c.rows);
    assert.ok(features.length>1);
    const html=renderWorldArticle('world-'+code,world);
    for(const {properties:r,geometry:g} of features){
      assert.ok(!ids.has(r.id),r.id);
      ids.add(r.id);
      assert.ok(Object.hasOwn(index,r.id),r.id);
      assert.match(r.id,/^[A-Z]{2}-[A-Z0-9]+$/);
      assert.ok(g.coordinates.length&&['Polygon','MultiPolygon'].includes(g.type));
      assert.ok(html.includes(divisionHref(code,r)),r.id);
      const article=renderWorldArticle('world-'+code+'-'+r.id.toLowerCase(),world);
      assert.ok(article.includes('WW-GEO-'+code+'-ADM1-'+r.id),r.id);
    }
  }
  t.diagnostic(Object.keys(coverage).length+' 组，'+ids.size+' 条');
});
