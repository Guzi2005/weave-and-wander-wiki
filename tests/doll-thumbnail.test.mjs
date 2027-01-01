import test from 'node:test';
import assert from 'node:assert/strict';
import {dollPictureKey} from '../public/library/doll-pictures.js';
import {dollPhoto,syncDollThumbnails} from '../public/library/doll-thumbnail.js';
import {applyMediaOrder} from '../public/library/record-media.js';
import {recordHref} from '../public/library/geography.js';

test('实体人偶缩略图按详情排序同步，忽略迟到的旧版本，恢复不影响同图其他人偶',()=>{
  const make=id=>({id,museumObject:{topic:'dolls',dollKind:'costume'},media:[
    {role:'source',path:'/assets/original.webp'},{role:'source',path:'/assets/back.webp'}
  ]});
  const a=make('A'),b=make('B'),records=[a,b];
  a.mediaOrder=['media:/assets/back.webp'];
  applyMediaOrder(a);
  const cards=new Map(records.map(r=>[recordHref(r.id),{
    src:dollPhoto(r).path,getAttribute(){return this.src},setAttribute(_,v){this.src=v}
  }]));
  const cover=()=>cards.get(recordHref('A')).src;
  const change=(n,revision,path)=>({id:dollPictureKey(a,a.media[n]),revision,changes:JSON.stringify([[0,'cover',path]])});
  assert.equal(cover(),'/assets/back.webp');
  const first=change(0,1,'/media/edited.webp');
  syncDollThumbnails(cards,records,[first,change(1,1,'/media/other.webp')]);
  assert.equal(cover(),'/media/edited.webp');
  assert.equal(cover(),dollPhoto(a).path);
  assert.equal(cards.get(recordHref('B')).src,'/assets/original.webp');
  syncDollThumbnails(cards,records,[change(0,2,'')]);
  syncDollThumbnails(cards,records,[first]);
  assert.equal(cover(),'/assets/back.webp');
  assert.equal(a.media[1].path,'/media/other.webp');
});
