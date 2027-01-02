// A workshop round trip edits a copy. Only the layout desk owns the garment.
export function pendingFabric(){
  try{return JSON.parse(sessionStorage.getItem('ww-layout-edit'))}catch{return null}
}
export function sendFabric(data,name,returning=false){
  const packet={...(returning?pendingFabric():{}),name,data};
  sessionStorage.setItem('ww-layout-cloth',JSON.stringify(packet));
  const hash='#/experience/fabric-layout?preset=cloth';
  if(window.parent===window)location.hash=hash;
  else window.parent.postMessage({type:'ww-layout-cloth'},location.origin);
}
