import test from 'node:test';
import assert from 'node:assert/strict';
import {sectionPayload,validSection} from '../cloud/accounts.mjs';
import {applyDollPictures,dollPictureKey} from '../public/library/doll-pictures.js';

const doll=()=>({id:'WW-CAT-ASAHI-01',museumObject:{topic:'dolls',dollKind:'costume'},
  media:['a','b'].map(name=>({path:'/assets/'+name+'.webp',role:'source',originalUrl:'https://example.org/'+name}))});

test('抠图按人偶和原始图路径归档，重排、换图和恢复时保留版本',()=>{
  const record=doll(),id=dollPictureKey(record,record.media[1]);
  const save=(revision,path)=>{
    const input={id,revision,changes:[[0,'cover',path]]};
    assert.ok(validSection(input));
    applyDollPictures([record],[{id,revision:revision+1,changes:sectionPayload(input)}]);
  };
  record.media.reverse();
  save(0,'/media/cut.png');
  assert.equal(record.media[0].path,'/media/cut.png');
  assert.equal(record.media[1].path,'/assets/a.webp');
  assert.equal(dollPictureKey(record,record.media[0]),id);
  save(1,'/media/new.webp');
  assert.equal(record.media[0].rawPath,'/assets/b.webp');
  assert.equal(record.media[0].originalUrl,'https://example.org/b');
  save(2,'');
  assert.equal(record.media[0].path,'/assets/b.webp');
  assert.equal(record.media[0].pictureRevision,3);
});

test('抠图不覆盖纸偶、非原图、其他条目或外部地址',()=>{
  const r=doll(),photo=r.media[0],id=dollPictureKey(r,photo);
  assert.equal(dollPictureKey({...r,collection_id:'paper-sheets'},photo),'');
  assert.equal(dollPictureKey({museumObject:{topic:'dolls',dollKind:'paper'}},photo),'');
  assert.equal(dollPictureKey(r,{...photo,role:'drawing'}),'');
  assert.equal(dollPictureKey(r,{...photo,path:photo.originalUrl}),'');
  const other={...doll(),id:'other'};
  for(const changes of ['{','[[0,"cover","/media/../other.png"]]','[[0,"cover","https://example.org/x.png"]]']){
    applyDollPictures([r],[{id,changes}]);
    assert.equal(r.media[0].path,photo.path);
  }
  applyDollPictures([other],[{id,changes:'[[0,"cover","/media/cut.png"]]'}]);
  assert.equal(other.media[0].path,photo.path);
});
