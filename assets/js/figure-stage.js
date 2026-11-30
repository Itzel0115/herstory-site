'use strict';
(()=>{
  if(!window.ThreadFigures)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const wings=[...document.querySelectorAll('[data-figure]')].map((link,i)=>{
    const canvas=document.createElement('canvas');canvas.className='wing-figure';canvas.setAttribute('aria-hidden','true');
    link.prepend(canvas);
    const hero=link.classList.contains('wing-art'),host=hero?link.closest('section')||link:link;
    const style=getComputedStyle(link);
    const w={link,hero,canvas,ctx:canvas.getContext('2d'),name:link.dataset.figure,t:4+i*2.3,energy:0,target:0,visible:true,w:0,h:0,
      color:style.getPropertyValue('--fig').trim()||'238,229,213',accent:style.getPropertyValue('--fig-accent').trim()||'246,206,146'};
    const on=()=>{w.target=1;wake()},off=()=>{w.target=0;wake()};
    host.addEventListener('pointerenter',on);host.addEventListener('pointerleave',off);
    if(!hero){link.addEventListener('focus',on);link.addEventListener('blur',off)}
    new ResizeObserver(()=>{
      const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);
      w.w=r.width;w.h=r.height;canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);
      w.ctx.setTransform(d,0,0,d,0,0);paint(w);
    }).observe(canvas);
    if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{w.visible=e.isIntersecting;wake()}).observe(link);
    return w;
  });
  if(!wings.length)return;
  document.documentElement.classList.add('has-figures');

  function paint(w){
    if(!w.w||!w.h||!w.ctx)return;
    const c=w.ctx,mobile=w.w>w.h*1.1;
    c.clearRect(0,0,w.w,w.h);
    // Desktop wings are tall: the figure stands in the lower part, under the masthead.
    // Mobile wings are wide bands: the figure sits to the right of the text.
    const box=w.hero?{x:0,y:0,w:w.w,h:w.h*.98}:mobile?{x:w.w*.42,y:w.h*.08,w:w.w*.58,h:w.h*.9}:{x:0,y:w.h*.27,w:w.w,h:w.h*.5};
    window.ThreadFigures.draw(c,w.name,box,w.t,{color:w.color,accent:w.accent,energy:w.energy,align:[.5,1],density:w.hero?1.3:mobile?.7:1});
  }
  let raf=0,last=0;
  function tick(now){
    raf=0;const dt=Math.min((now-last)/1000||.016,.05);last=now;let active=false;
    for(const w of wings){
      if(!w.visible||document.hidden)continue;
      w.energy+=(w.target-w.energy)*(1-Math.exp(-dt*3));w.t+=dt*(1+w.energy*1.4);paint(w);active=true;
    }
    if(active)raf=requestAnimationFrame(tick);
  }
  function wake(){
    if(reduce.matches){wings.forEach(paint);return}
    if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}
  }
  document.addEventListener('visibilitychange',wake);
  reduce.addEventListener?.('change',wake);
  wake();
})();
