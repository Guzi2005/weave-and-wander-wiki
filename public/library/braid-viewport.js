// Navigation can wrap in portrait mode, so measure its actual lower edge.
// VisualViewport also tracks browser chrome and the on-screen keyboard.
export function mountBraidViewport(container,signal){
  const page=container.closest('.braid-page');
  if(!page)return;
  const navigation=document.querySelector('#section-nav');
  const header=document.querySelector('.site-header');
  const viewport=window.visualViewport;
  const stage=container.closest('.braid-stage');
  const panels=[...stage.querySelectorAll('.braid-node-panel,.av-panel')];
  const frame=document.createElement('div');
  frame.className='braid-frame';
  const glass=document.createElement('div');
  glass.className='braid-menu-glass';
  for(const layer of [frame,glass])layer.setAttribute('aria-hidden','true');
  stage.append(frame,glass);
  function fitPanels(){
    const open=panels.find(panel=>!panel.hidden&&panel.getClientRects().length);
    const rect=open?.getBoundingClientRect(),base=stage.getBoundingClientRect();
    const inset=rect?Math.ceil(rect.bottom-base.top)+4:0;
    glass.toggleAttribute('data-visible',Boolean(rect));
    if(rect)Object.assign(glass.style,{left:(rect.left-base.left)+'px',top:(rect.top-base.top)+'px',width:rect.width+'px',height:rect.height+'px'});
    stage.style.setProperty('--braid-panel-bottom',inset+'px');
  }
  function resize(){
    const visibleNavigation=navigation&&!navigation.hidden&&navigation.getClientRects().length;
    const edge=(visibleNavigation?navigation:header)?.getBoundingClientRect().bottom||0;
    const top=Math.max(viewport?.offsetTop||0,edge);
    const bottom=(viewport?.offsetTop||0)+(viewport?.height||window.innerHeight);
    page.style.setProperty('--braid-screen-top',top+'px');
    page.style.setProperty('--braid-screen-height',Math.max(0,bottom-top)+'px');
  }
  const panelObserver=new ResizeObserver(fitPanels);
  for(const panel of panels)panelObserver.observe(panel);
  panelObserver.observe(stage);
  const menuObserver=new MutationObserver(fitPanels);
  menuObserver.observe(stage,{attributes:true,attributeFilter:['data-av-open','data-node-section']});
  const observer=new ResizeObserver(resize);
  if(navigation)observer.observe(navigation);
  if(header)observer.observe(header);
  window.addEventListener('resize',resize,{signal});
  window.addEventListener('scroll',resize,{signal,passive:true});
  viewport?.addEventListener('resize',resize,{signal});
  viewport?.addEventListener('scroll',resize,{signal});
  signal.addEventListener('abort',()=>{observer.disconnect();panelObserver.disconnect();menuObserver.disconnect();glass.remove();frame.remove();},{once:true});
  resize();
}
