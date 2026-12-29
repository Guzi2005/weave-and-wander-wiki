import {patterns} from './costume-pieces.js';
import {ink} from './costume-ink.js';
import {unpackPath} from './ink-coordinates.js';

export function costumePlate(plate,row){
  const {plate:id,title,original,height,...info}=row;
  const {displayLook,pieces}=patterns[id];
  return plate(id,title,original,height,pieces.map(p=>({
    ...p,path:unpackPath(ink[id][p.id])
  })),{...info,displayLook,credit:id==='lands-matsue'?'The Paper Collector':id==='lands-keith'?'Theriault’s':'Pinterest'});
}
