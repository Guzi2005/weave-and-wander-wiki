// Cancel Safari's page-level pinch while passing the original events to image,
// map and 3D controls. Ordinary one-finger scrolling remains native.
document.addEventListener('gesturestart', event=>event.preventDefault(), {passive:false});
document.addEventListener('gesturechange', event=>event.preventDefault(), {passive:false});
document.addEventListener('touchmove', event=>{
  if(event.touches.length>1 && event.cancelable)event.preventDefault();
},{passive:false});

// Older iOS browsers lack overscroll-behavior. Intercept only an outward
// vertical swipe when neither the touched scroll area nor the page can move.
if (!CSS.supports('overscroll-behavior-y','none')) {
  let last;
  document.addEventListener('touchstart', event=>{
    const point=event.touches[0];
    last=event.touches.length===1?[point.clientX,point.clientY]:null;
  },{passive:true});
  document.addEventListener('touchmove', event=>{
    if(!last || event.touches.length!==1 || event.defaultPrevented)return;
    const touch=event.touches[0], dx=touch.clientX-last[0], dy=touch.clientY-last[1];
    last=[touch.clientX,touch.clientY];
    if(Math.abs(dy)<=Math.abs(dx))return;
    const scrollable=[...event.composedPath().filter(node=>node instanceof Element &&
      /auto|scroll/.test(getComputedStyle(node).overflowY)),document.scrollingElement];
    if(event.cancelable && !scrollable.some(node=>node && (dy>0 ? node.scrollTop>0 :
      node.scrollTop+node.clientHeight<node.scrollHeight-1)))event.preventDefault();
  },{passive:false});
}
