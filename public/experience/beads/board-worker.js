import {bakeBoard} from './board.js';
import {cordPoint} from './model.js';

self.onmessage=({data:{id,spec}})=>{
  const surface=bakeBoard(spec,cordPoint);
  self.postMessage({id,surface},[surface.height.buffer,surface.color.buffer]);
};
