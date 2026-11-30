'use strict';
(()=>{
  const doc=document.documentElement,body=document.body;
  if(!body.classList.contains('nx'))return;
  const zh=doc.lang!=='en';
  const T=zh
    ?{chapters:'章節',open:'開啟章節列表',close:'關閉章節列表',sep:'、',sound:'一個字，四個詞。',closed:'已收起。'}
    :{chapters:'Chapters',open:'Open chapter list',close:'Close chapter list',sep:', ',sound:'One character, four words.',closed:'Closed.'};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const wide=matchMedia('(min-width: 1100px)');
  const hasIO='IntersectionObserver' in window;
  doc.classList.add('nx-js');
  const setMotion=()=>doc.classList.toggle('nx-motion',hasIO&&!reduce.matches);
  setMotion();reduce.addEventListener?.('change',setMotion);

  const toc=document.getElementById('chapters');
  const list=toc?.querySelector('ol');
  const links=list?[...list.querySelectorAll('a[href^="#"]')]:[];
  const sections=links.map(a=>document.getElementById(a.hash.slice(1))).filter(Boolean);
  const cover=document.querySelector('.nx-cover');
  const langLink=document.querySelector('[data-language-switch]');
  const langBase=langLink?langLink.getAttribute('href').split('#')[0]:'';
  let active=null,toggle=null,fill=null;

  if(toc&&list){
    list.id||='chapters-list';
    const track=document.createElement('span');track.className='nx-rail-track';track.setAttribute('aria-hidden','true');
    fill=document.createElement('span');fill.className='nx-rail-fill';track.append(fill);
    toggle=document.createElement('button');toggle.type='button';toggle.className='nx-rail-toggle';
    toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',list.id);
    toggle.innerHTML='<span class="nx-rail-now"></span><span class="nx-rail-label"></span><span class="nx-rail-icon" aria-hidden="true"></span>';
    toggle.querySelector('.nx-rail-label').textContent=T.chapters;
    toggle.setAttribute('aria-label',T.open);
    toc.prepend(track);toc.append(toggle);
    const setOpen=open=>{
      toc.classList.toggle('is-open',open);
      toggle.setAttribute('aria-expanded',String(open));
      toggle.setAttribute('aria-label',open?T.close:T.open);
    };
    toggle.addEventListener('click',()=>setOpen(!toc.classList.contains('is-open')));
    toc.addEventListener('keydown',e=>{if(e.key==='Escape'&&toc.classList.contains('is-open')){setOpen(false);toggle.focus();}});
    document.addEventListener('click',e=>{if(toc.classList.contains('is-open')&&!toc.contains(e.target))setOpen(false);});
    for(const a of links)a.addEventListener('click',()=>setOpen(false));
    wide.addEventListener?.('change',()=>{setOpen(false);schedule();});
  }

  function setActive(id){
    if(id===active)return;active=id;
    let current=null;
    for(const a of links){
      const on=a.hash.slice(1)===id;
      if(on){a.setAttribute('aria-current','location');current=a;}
      else a.removeAttribute('aria-current');
    }
    if(toggle){
      const now=toggle.querySelector('.nx-rail-now');now.replaceChildren();
      if(current){
        const n=document.createElement('b');n.textContent=current.querySelector('.nx-toc-n').textContent;
        now.append(n,' ',current.querySelector('.nx-toc-t').textContent);
      }
    }
    if(langLink)langLink.setAttribute('href',langBase+(id?'#'+id:location.hash));
  }

  if(hasIO&&sections.length){
    // A thin band across the middle of the viewport decides which chapter is being read.
    const seen=new Map();
    const io=new IntersectionObserver(entries=>{
      for(const e of entries)seen.set(e.target.id,e.isIntersecting);
      const current=sections.find(s=>seen.get(s.id));
      if(current)setActive(current.id);
    },{rootMargin:'-44% 0px -55% 0px'});
    sections.forEach(s=>io.observe(s));
    if(cover)new IntersectionObserver(([e])=>{
      const past=!e.isIntersecting&&e.boundingClientRect.top<0;
      doc.classList.toggle('nx-past-cover',past);
      if(!past&&e.isIntersecting)setActive(null);
    }).observe(cover);
  }else doc.classList.add('nx-past-cover');

  // Progress: read layout once per resize, write one transform per frame.
  let maxScroll=1,queued=false;
  const measure=()=>{maxScroll=Math.max(1,doc.scrollHeight-innerHeight);};
  const write=()=>{
    queued=false;if(!fill)return;
    const p=Math.min(1,Math.max(0,scrollY/maxScroll));
    fill.style.transform=wide.matches?`scaleY(${p.toFixed(4)})`:`scaleX(${p.toFixed(4)})`;
  };
  function schedule(){if(!queued){queued=true;requestAnimationFrame(write);}}
  addEventListener('scroll',schedule,{passive:true});
  let resizeTimer;
  addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{measure();schedule();},120);});
  if('ResizeObserver' in window)new ResizeObserver(()=>{measure();schedule();}).observe(body);
  document.fonts?.ready.then(()=>{measure();schedule();});
  measure();schedule();

  // Deep links (including the language switch) land on the chapter; web fonts swapping in afterwards
  // change the text height above it, so re-align once — unless the visitor has already scrolled.
  const target=location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if(target&&document.fonts){
    let moved=false;const mark=()=>{moved=true;};
    addEventListener('wheel',mark,{passive:true,once:true});addEventListener('touchstart',mark,{passive:true,once:true});addEventListener('keydown',mark,{once:true});
    document.fonts.ready.then(()=>requestAnimationFrame(()=>{
      if(!moved&&Math.abs(target.getBoundingClientRect().top)>2)target.scrollIntoView({behavior:'instant',block:'start'});
    }));
  }

  const heads=[...document.querySelectorAll('.nx-head,.nx-letter,.nx-plate,.nx-coda,.nx-pause,.nx-geo,.nx-ring,.nx-c02-sheet')];
  if(hasIO){
    const once=new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting){e.target.classList.add('is-in');once.unobserve(e.target);}
    },{rootMargin:'0px 0px -12% 0px',threshold:.15});
    heads.forEach(h=>once.observe(h));
  }else heads.forEach(h=>h.classList.add('is-in'));
  addEventListener('beforeprint',()=>heads.forEach(h=>h.classList.add('is-in')));

  const sound=document.getElementById('one-sound');
  if(sound){
    const groups=[...sound.querySelectorAll('.nx-sound-group')];
    const live=sound.querySelector('.nx-sound-live');
    const set=(g,open)=>{
      g.classList.toggle('is-open',open);
      g.querySelector('.nx-sound-key').setAttribute('aria-expanded',String(open));
    };
    sound.classList.add('is-live');
    groups.forEach(g=>set(g,false));
    let touched=false;
    const show=(g,opening)=>{
      groups.forEach(o=>set(o,opening&&o===g));
      sound.classList.toggle('has-open',opening);
    };
    // The first sound opens once on its own when the exhibit comes into view, so the stage is never
    // an empty frame; after that, only the visitor opens and closes the fans.
    if(hasIO)new IntersectionObserver(([e],obs)=>{
      if(!e.isIntersecting)return;obs.disconnect();
      if(!touched)setTimeout(()=>{if(!touched)show(groups[0],true);},reduce.matches?0:350);
    },{threshold:.2}).observe(sound.querySelector('.nx-sound-stage'));
    else show(groups[0],true);
    for(const g of groups){
      g.querySelector('.nx-sound-key').addEventListener('click',()=>{
        touched=true;
        const opening=!g.classList.contains('is-open');
        show(g,opening);
        const ipa=g.querySelector('.nx-ipa').textContent;
        const words=[...g.querySelectorAll('.nx-fan li')].map(li=>{
          const z=li.querySelector('.nx-w-zh').textContent,en=li.querySelector('.nx-w-en').textContent;
          return zh?z:`${en} (${z})`;
        });
        if(live)live.textContent=opening
          ?(zh?`${ipa}：${words.join(T.sep)}。${T.sound}`:`${ipa}: ${words.join(T.sep)}. ${T.sound}`)
          :`${ipa} ${T.closed}`;
      });
    }
  }
})();
