import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three/build/three.module.js';
import {figureFrame,figureCamera,figureFaces} from '../public/library/figure-views.js';
import {hatFitControls} from '../public/library/hat-fit.js';
import {downloadIcons} from '../public/library/asset-detail-ui.js';

test('四视图按角色朝向拍摄，转台与斜置不改变投影，共用基线与比例',()=>{
  const turntable=new T.Group(), model=new T.Group();
  turntable.add(model);
  model.scale.set(1.2,1.1,1);
  const body=new T.Mesh(new T.BoxGeometry(1,2,.6));
  body.position.y=1;
  const hat=new T.Mesh(new T.BoxGeometry(.9,.8,.7));
  hat.position.y=2.4;
  const hidden=new T.Group();
  hidden.visible=false;
  hidden.add(new T.Mesh(new T.BoxGeometry(20,20,20)));
  model.add(body,hat,hidden);
  function project() {
    const {center,width,height}=figureFrame(model,2/3);
    assert.ok(Math.abs(height-2.8*1.1*1.08)<1e-6);
    const results=[];
    for (const face of Object.keys(figureFaces)) {
      const camera=figureCamera(model,face,center,width,height);
      camera.updateMatrixWorld();
      assert.ok(camera.isOrthographicCamera);
      const point=(x,y,z)=>model.localToWorld(new T.Vector3(x,y,z)).project(camera);
      const base=point(0,0,0), peak=point(0,2.8,0);
      assert.ok(Math.abs(base.y+1/1.08)<1e-6 && Math.abs(peak.y-1/1.08)<1e-6);
      results.push([point(1,0,0).x,point(0,0,1).x].map(n=>Math.round(n*100)/100 || 0));
    }
    return results;
  }
  const neutral=project();
  assert.deepEqual(neutral.map(pair=>pair.map(Math.sign)),[[1,0],[0,1],[-1,0],[0,-1]]);
  turntable.rotation.set(.1,.5,-.17);
  turntable.position.set(-1,3,.5);
  model.rotation.y=1.1;
  const before=model.quaternion.clone();
  assert.deepEqual(project(),neutral);
  assert.ok(before.equals(model.quaternion));
});

test('最宽的侧面决定取景范围，未显示的配件不占空间',()=>{
  const model=new T.Group();
  const garment=new T.Mesh(new T.BoxGeometry(.8,2,3.4));
  model.add(garment);
  const frame=figureFrame(model,2/3);
  assert.ok(Math.abs(frame.width-3.4*1.08)<1e-6);
  garment.visible=false;
  assert.throws(()=>figureFrame(model,2/3),/没有可见/);
});

test('角度面板只用一张当前模特的快照，模型视图提供四面导出',()=>{
  const panel=hatFitControls();
  assert.equal(panel.match(/<canvas data-fit-portrait/g)?.length,1);
  assert.doesNotMatch(panel,/data-fit-hat/);
  const item={kind:'models',asset:{model:'mosuo_ensemble',modelAvailable:true}};
  assert.match(downloadIcons(item,true),/四视图 PNG/);
  assert.doesNotMatch(downloadIcons(item,false),/四视图 PNG/);
});
