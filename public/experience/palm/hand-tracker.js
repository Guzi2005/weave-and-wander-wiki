import {createDetectorFrame} from './exposure.js';
import {palmPose,selectPalm,screenPoint} from './tracking.js';
import {heartAnchor} from './anchors.js';

const full={x:0,y:0,span:1};
const tiles=[0,.36].flatMap(y=>[0,.36].map(x=>({x,y,span:.64})));
const original={region:full,enhance:false};
const recovery=[{region:full,enhance:true}, ...[false,true].flatMap(enhance=>tiles.map(region=>({region,enhance})))];

export function createHandTracker(detector,video,track,mirror,getRecoveryDetector) {
  const prepare=createDetectorFrame();
  let preferred=original, retry=0, lastRetry=-Infinity, lastFull=-Infinity;
  let clippedMisses=0, adjustedExposure=false;

  function sample(method,width,height,previous,now) {
    const {region,enhance}=method;
    let input=video, clipped=0;
    let result;
    if (method!==original) {
      const recoveryDetector=getRecoveryDetector();
      if (!recoveryDetector) return {pose:null,seen:false,clipped:0};
      const frame=prepare(video,region,enhance);
      input=frame.canvas; clipped=frame.clipped;
      result=recoveryDetector.detect(input);
    } else result=detector.detectForVideo(input,now);
    const hands=result.landmarks.map((points,i)=>{
      const uv=region===full?points:points.map(p=>({x:region.x+p.x*region.span,y:region.y+p.y*region.span}));
      const world=result.worldLandmarks[i];
      const palm=palmPose(uv,world,result.handedness[i]?.[0],video.videoWidth,video.videoHeight,width,height,mirror);
      if (!palm) return null;
      return {palm,world,screen:uv.map(p=>screenPoint(p,video.videoWidth,video.videoHeight,width,height,mirror))};
    }).filter(Boolean);
    return {pose:heartAnchor(hands,previous,mirror)??selectPalm(hands.map(h=>h.palm),previous),seen:result.landmarks.length>0,clipped};
  }

  function reduceExposure() {
    if (adjustedExposure) return;
    adjustedExposure=true;
    const range=track.getCapabilities?.().exposureCompensation;
    if (!range || !(range.min<0)) return;
    const current=track.getSettings().exposureCompensation ?? 0;
    const target=Math.max(range.min,current-Math.max(range.step||0,.67));
    if (target<current) {
      const constraints=track.getConstraints();
      track.applyConstraints({...constraints,advanced:[...(constraints.advanced||[]),{exposureCompensation:target}]}).catch(()=>{});
    }
  }

  return (now,width,height,previous)=>{
    // Revisit the full frame after a crop has acquired a hand, so moving
    // across crop boundaries can return to full-frame tracking in one frame.
    const primary=preferred!==original && now-lastFull>700 ? original : preferred;
    if (primary===original) lastFull=now;
    const first=sample(primary,width,height,previous,now);
    if (first.pose) { clippedMisses=0; preferred=primary; return first; }
    if (primary!==preferred && !first.seen) {
      const held=sample(preferred,width,height,previous,now);
      if (held.pose) return held;
    }
    preferred=original;
    if (first.seen || now-lastRetry<95) return first;
    lastRetry=now;
    const method=recovery[retry++ % recovery.length];
    const second=sample(method,width,height,previous,now);
    if (second.pose) {
      preferred=method;
      clippedMisses=0;
    } else if (method.region===full) {
      clippedMisses=second.clipped>.04 ? clippedMisses+1 : 0;
      if (clippedMisses>=2) reduceExposure();
    }
    return second;
  };
}
