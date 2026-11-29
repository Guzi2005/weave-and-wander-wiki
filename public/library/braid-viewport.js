// Navigation can wrap in portrait mode, so measure its actual lower edge.
// VisualViewport also tracks browser chrome and the on-screen keyboard.
export function mountBraidViewport(container,signal){
  const page=container.closest('.braid-page');
  if(!page)return;
  const navigation=document.querySelector('#section-nav');
  const header=document.querySelector('.site-header');
  const viewport=window.visualViewport;
  function resize(){
    const visibleNavigation=navigation&&!navigation.hidden&&navigation.getClientRects().length;
    const edge=(visibleNavigation?navigation:header)?.getBoundingClientRect().bottom||0;
    const top=Math.max(viewport?.offsetTop||0,edge);
    const bottom=(viewport?.offsetTop||0)+(viewport?.height||window.innerHeight);
    page.style.setProperty('--braid-screen-top',top+'px');
    page.style.setProperty('--braid-screen-height',Math.max(0,bottom-top)+'px');
  }
  const observer=new ResizeObserver(resize);
  if(navigation)observer.observe(navigation);
  if(header)observer.observe(header);
  window.addEventListener('resize',resize,{signal});
  window.addEventListener('scroll',resize,{signal,passive:true});
  viewport?.addEventListener('resize',resize,{signal});
  viewport?.addEventListener('scroll',resize,{signal});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  resize();
}
