import * as T from '../vendor/three/build/three.module.js';
import {SCALP_CENTER,scalpSurfacePoint} from './scalp-surface.js';

const radii=new T.Vector3(.306,.328,.316);
const center=SCALP_CENTER;
const rad=T.MathUtils.degToRad,deg=T.MathUtils.radToDeg;
const native={shell:[0,50],forehead:[0,16],single:[deg(1.95),deg(.11)],double:[deg(1.65),deg(.11)],array:[180,deg(.11)],
  scalp:[0,21],bun:[180,16],wreath:[180,0],crown:[180,82]};
export function defaultAttachment(style='crown',mode='classic'){
  const [azimuth,elevation]=mode==='ponytail'&&style==='single'?[146,30]:
    mode==='ponytail'&&style==='double'?[92,28]:native[style]||native.crown;
  return {azimuth:Math.round(azimuth),elevation:Math.round(elevation)};
}
export function attachmentFor(p){
  const d=defaultAttachment(p.style,p.weave_mode);
  return {
    azimuth:T.MathUtils.clamp(Number.isFinite(Number(p.attachment_azimuth))?Number(p.attachment_azimuth):d.azimuth,-180,180),
    elevation:T.MathUtils.clamp(Number.isFinite(Number(p.attachment_elevation))?Number(p.attachment_elevation):d.elevation,-25,90)
  };
}
export function coordinatesFromHeadLocal(position){
  const n=position.clone().sub(center).divide(radii).normalize();
  return {azimuth:Math.round(deg(Math.atan2(n.x,n.z))),elevation:Math.round(deg(Math.asin(T.MathUtils.clamp(n.y,-1,1))))};
}
export function pointOnScalp(azimuth,elevation,clearance=.002){
  return scalpSurfacePoint(rad(azimuth),rad(elevation),clearance);
}
// Rotate the attachment on the real head surface frame centered at SCALP_CENTER.
// Applying yaw and pitch in its local meridian frame preserves handedness and avoids banking a plait.
export function placementMatrix(p,mirror=1){
  const from=defaultAttachment(p.style,p.weave_mode),to=attachmentFor(p);
  if(p.style==='double'){from.azimuth*=mirror;to.azimuth=Math.abs(to.azimuth)*mirror;}
  const m=new T.Matrix4(),rot=new T.Matrix4();
  return m.makeTranslation(...center.toArray()).multiply(rot.makeScale(...radii.toArray()))
    .multiply(rot.makeRotationY(rad(to.azimuth))).multiply(rot.makeRotationX(rad(from.elevation-to.elevation)))
    .multiply(rot.makeRotationY(rad(-from.azimuth))).multiply(rot.makeScale(1/radii.x,1/radii.y,1/radii.z))
    .multiply(rot.makeTranslation(-center.x,-center.y,-center.z));
}
