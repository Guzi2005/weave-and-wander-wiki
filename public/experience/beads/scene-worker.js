import {renderScene,renderThumbnail} from './scene.js';

let board,strands=[];
self.onmessage=({data})=>{
  if(data.board!==undefined)board=data.board;
  const start=performance.now();
  if(data.frame?.preview){
    const {layers}=data.frame;
    for(const [i,layer] of layers.entries())layer.strand??=strands[i];
    strands=layers.map(layer=>layer.strand);
  }
  const rgba=data.thumbnail?renderThumbnail(data.thumbnail):renderScene(data.frame,board);
  self.postMessage({id:data.id,rgba,width:data.frame?.width,height:data.frame?.height,elapsed:performance.now()-start},[rgba.buffer]);
};
