import test from 'node:test';
import assert from 'node:assert/strict';
import {beadStamp} from '../public/experience/beads/facets.js';
import {SHAPES} from '../public/experience/beads/model.js';

test('flat lighting uses opaque spot colors on mesh, organic and moulded beads',()=>{
  for(const shape of Object.keys(SHAPES)){
    const bead={shape,material:'glass',color:'#bb945c',faceted:true,angle:38};
    const draw=environment=>beadStamp(bead,.32,'probe',.57,environment);
    const flat=draw('flat'),studio=draw('studio');
    assert.doesNotMatch(flat,/Gradient|opacity=|<filter|<mask|NaN/,shape);
    assert.match(flat,/fill="#[\da-f]{6}"/,shape);
    assert.notEqual(flat,studio,shape);
    assert.notEqual(draw('strong'),studio,shape);
  }
});

test('pearls and honey amber carry distinct material reflections at the same body color',()=>{
  for(const shape of ['round','baroque','nugget','czechFlower']){
    const bead={shape,color:'#ded2bb',angle:28};
    assert.match(beadStamp({...bead,material:'pearl'},0,'gem'),/id="gem-nacre"/);
    assert.match(beadStamp({...bead,material:'amber'},0,'gem'),/id="gem-wax"/);
  }
});
