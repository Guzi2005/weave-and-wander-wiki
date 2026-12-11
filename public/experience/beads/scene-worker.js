import {renderScene,renderThumbnail} from './scene.js';

let board;
self.onmessage=({data})=>{
  if(data.board!==undefined)board=data.board;
  const rgba=data.thumbnail?renderThumbnail(data.thumbnail):renderScene(data.frame,board);
  self.postMessage({id:data.id,rgba},[rgba.buffer]);
};
