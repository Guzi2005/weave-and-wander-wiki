import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {buildRelations} from '../public/library/relations.js';
import {regionCardGrid} from '../public/library/region-entry-cards.js';
import {projectReference} from '../public/library/ich/project-citations.js';
import {heritageReference} from '../public/library/article-toc.js';
import catalog from '../public/library/ich/china-catalog.json' with {type:'json'};
import heritage from '../public/library/ich/catalog.json' with {type:'json'};
import china from '../public/library/ich/project-images.json' with {type:'json'};
import galleries from '../public/assets/ich-photos/photos.json' with {type:'json'};

test('非遗引用、地域卡片和图谱共用所属名录的代表图',()=>{
  const graph=buildRelations({data:{records:[]}},[],undefined,[],heritage,catalog);
  for(const [type,rows] of [['china',catalog.entries],['element',heritage.entries]]){
    for(const {id,title,projectCode} of rows){
      const href='#/research/techniques/'+type+'/'+id;
      const src=type==='china'?china[id]?.src:galleries[id]?.length&&'/assets/ich-photos/images/'+galleries[id][0].id+'.webp';
      if(!src)continue;
      assert.ok(existsSync(new URL('../public'+src,import.meta.url)),href);
      assert.equal(graph.get(href).cover,src,href);
      const ref=type==='china'?projectReference(id,title,projectCode):heritageReference([{id,title}]);
      for(const html of [ref,regionCardGrid([{title,href}])]){
        assert.ok(html.includes('src="'+src+'"'),href);
        assert.ok(html.includes('href="'+href+'"'),href);
      }
    }
  }
  assert.doesNotMatch(projectReference('02088','无对应国家级图片',''),/<img/);
  assert.doesNotMatch(heritageReference([{id:'14478',title:'无对应世界名录图片'}]),/<img/);
});
