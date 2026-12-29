import {patterns} from './costume-pieces.js';
import {ink} from './costume-ink.js';
import {unpackPath} from './ink-coordinates.js';

export function costumePlate(plate,row){
  const {plate:id,title,original,height,...info}=row;
  const {displayLook,pieces}=patterns[id];
  if(id==='lands-matsue'){
    info.covers=[{box:[517,242,429,267],text:'旭日旗\n已遮盖'}];
    info.contentWarning='松江篇原图含与日本军国主义相关的旭日旗，可能引起不适。';
  }
  return plate(id,title,original,height,pieces.map(p=>({
    ...p,path:unpackPath(ink[id][p.id])
  })),{...info,displayLook,credit:id==='lands-matsue'?'The Paper Collector':id==='lands-keith'?'Theriault’s':'Pinterest'});
}
