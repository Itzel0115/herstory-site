'use strict';
(()=>{
  const body=document.body;if(!body||!body.classList.contains('nx'))return;
  const doc=document.documentElement,zh=doc.lang!=='en';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const hasIO='IntersectionObserver' in window;
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
  const fmt=(s,n,t)=>(s||'').replace('{n}',n).replace('{t}',t);
  const onView=(target,fn,threshold=.35)=>{
    if(!hasIO){fn();return;}
    const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){io.disconnect();fn();}},{threshold});io.observe(target);
  };
  const live=host=>{let l=host.querySelector(':scope > .nx-live');if(!l){l=el('p','nx-live sr-only');l.setAttribute('aria-live','polite');host.append(l);}return l;};
  const say=(host,text)=>{const l=live(host);l.textContent='';requestAnimationFrame(()=>{l.textContent=text.replace(/\s+/g,' ').trim().slice(0,260);});};
  doc.classList.add('nx-ex');

  function reserve(list,items){
    let lastW=0;
    const measure=()=>{
      const w=list.clientWidth;if(!w||w===lastW)return;lastW=w;
      const shown=items.map(i=>i.hidden);list.style.minHeight='';
      let max=0;for(const it of items){it.hidden=false;}
      for(const it of items){max=Math.max(max,it.getBoundingClientRect().height);}
      items.forEach((it,k)=>{it.hidden=shown[k];});
      list.style.minHeight=Math.ceil(max)+'px';
    };
    // Deferred to the next frame: writing min-height inside the observer callback would re-trigger it in the same frame.
    if('ResizeObserver' in window){let q=0;new ResizeObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;measure();});}).observe(list);}
    document.fonts?.ready.then(()=>{lastW=0;measure();});
    return measure;
  }

  function steps(host){
    const list=$('.nx-steps',host),items=$$(':scope > .nx-step',list);if(items.length<2)return;
    const figure=host.closest('figure,article')||host;
    const nav=el('div','nx-steps-nav');nav.setAttribute('role','group');nav.setAttribute('aria-label',host.dataset.label||'');
    const prev=el('button','nx-step-btn nx-step-prev');prev.type='button';prev.setAttribute('aria-label',host.dataset.prev||'');prev.innerHTML='<span aria-hidden="true"></span>';
    const next=el('button','nx-step-btn nx-step-next');next.type='button';next.setAttribute('aria-label',host.dataset.next||'');next.innerHTML='<span aria-hidden="true"></span>';
    const dots=el('span','nx-step-dots');
    const dotBtns=items.map((it,i)=>{const b=el('button','nx-step-dot');b.type='button';b.setAttribute('aria-label',fmt(host.dataset.stepName,i+1,items.length));b.append(el('span','',String(i+1)));b.addEventListener('click',()=>go(i,true));dots.append(b);return b;});
    nav.append(prev,dots,next);list.after(nav);
    let cur=-1;
    function go(i,user){
      i=Math.max(0,Math.min(items.length-1,i));if(i===cur)return;cur=i;
      items.forEach((it,k)=>{it.hidden=k!==i;it.classList.toggle('is-current',k===i);});
      dotBtns.forEach((b,k)=>{if(k===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
      prev.disabled=i===0;next.disabled=i===items.length-1;
      figure.dataset.step=String(i+1);
      const at=getComputedStyle(items[i]).getPropertyValue('--at');if(at)figure.style.setProperty('--at',at.trim());
      if(user)say(host,fmt(host.dataset.stepName,i+1,items.length)+'. '+items[i].textContent);
      host.dispatchEvent(new CustomEvent('nx-step',{detail:{i,go:j=>go(j,true)}}));
    }
    prev.addEventListener('click',()=>{go(cur-1,true);(prev.disabled?next:prev).focus();});
    next.addEventListener('click',()=>{go(cur+1,true);(next.disabled?prev:next).focus();});
    nav.addEventListener('keydown',e=>{
      const k=e.key;if(!['ArrowLeft','ArrowRight','Home','End'].includes(k))return;e.preventDefault();
      go(k==='Home'?0:k==='End'?items.length-1:cur+(k==='ArrowRight'?1:-1),true);dotBtns[cur].focus();
    });
    // Swipe on touch: a clear horizontal gesture turns the page; vertical scrolling is left alone.
    let sx=0,sy=0,pid=null;
    list.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;pid=e.pointerId;sx=e.clientX;sy=e.clientY;},{passive:true});
    list.addEventListener('pointerup',e=>{if(e.pointerId!==pid)return;pid=null;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.4)go(cur+(dx<0?1:-1),true);},{passive:true});
    list.addEventListener('pointercancel',()=>{pid=null;});
    host.classList.add('is-live');go(0,false);reserve(list,items);
  }

  const pickers={};
  function picker(list,opt={}){
    const panels=$$(':scope > [data-pick-label]',list);if(!panels.length)return;
    const name=list.dataset.picker,host=list.closest('figure,.nx-bonds')||list.parentElement;
    const group=el('div','nx-picks nx-picks--'+name);group.setAttribute('role','group');group.setAttribute('aria-label',list.dataset.label||'');
    const btns=panels.map(p=>{
      const b=el('button','nx-pick '+(p.dataset.pickClass||''),p.dataset.pickLabel);b.type='button';b.dataset.for=p.id;b.setAttribute('aria-controls',p.id);
      const x=p.style.getPropertyValue('--x');if(x)b.style.setProperty('--x',x);
      b.addEventListener('click',()=>select(p.id,true));group.append(b);return b;
    });
    const slot=document.querySelector(`[data-pick-slot="${name}"]`);(slot||list).insertAdjacentElement(slot?'beforeend':'beforebegin',group);
    let cur=null;
    function select(id,user){
      const i=panels.findIndex(p=>p.id===id);if(i<0)return;
      panels.forEach((p,k)=>{p.hidden=k!==i;});
      btns.forEach((b,k)=>{b.setAttribute('aria-pressed',String(k===i));b.tabIndex=k===i?0:-1;});
      $$('[data-node]',host).forEach(n=>n.classList.toggle('is-active',n.dataset.node===id));
      const was=cur;cur=id;host.dataset.active=id;
      opt.onSelect?.(id,i,user,was);
      if(user)say(host,panels[i].textContent);
    }
    group.addEventListener('keydown',e=>{
      const k=e.key,i=btns.indexOf(document.activeElement);if(i<0)return;
      const n=k==='ArrowRight'||k==='ArrowDown'?i+1:k==='ArrowLeft'||k==='ArrowUp'?i-1:k==='Home'?0:k==='End'?btns.length-1:null;
      if(n==null)return;e.preventDefault();const j=(n+btns.length)%btns.length;select(panels[j].id,true);btns[j].focus();
    });
    // Pointer shortcuts: the drawn marks (map dots, chart marks) select the same panel.
    host.addEventListener('click',e=>{const n=e.target.closest('[data-node]');if(n&&!n.closest('.nx-picks')&&panels.some(p=>p.id===n.dataset.node))select(n.dataset.node,true);});
    list.classList.add('is-live');host.classList.add('has-picker');
    select((opt.initial&&panels.find(p=>p.id===opt.initial)?.id)||panels[0].id,false);
    return pickers[name]={select,get current(){return cur;},btns,panels};
  }

  const plate=$('.nx-plate');
  if(plate){
    const mount=$('.nx-mount',plate),img=$('img',mount);
    const veil=el('div','nx-veil');veil.setAttribute('aria-hidden','true');
    const lens=el('div','nx-lens');lens.setAttribute('aria-hidden','true');lens.style.backgroundImage=`url("${img.currentSrc||img.src}")`;
    mount.append(veil,lens);
    const btn=el('button','nx-lift');btn.type='button';btn.setAttribute('aria-pressed','false');btn.append(el('span','',plate.dataset.liftLabel));
    mount.after(btn);
    const setLift=on=>{plate.classList.toggle('is-lifted',on);btn.setAttribute('aria-pressed',String(on));btn.firstChild.textContent=on?plate.dataset.layLabel:plate.dataset.liftLabel;mount.tabIndex=on?0:-1;if(!on)hideLens();};
    btn.addEventListener('click',()=>setLift(!plate.classList.contains('is-lifted')));
    plate.classList.add('is-veiled');
    mount.setAttribute('aria-label',plate.dataset.lensLabel);mount.setAttribute('role','group');mount.tabIndex=-1;
    const Z=2.6,NW=img.naturalWidth||371,NH=img.naturalHeight||371;
    let lx=.5,ly=.5,box=null,queued=false,shown=false;
    const measure=()=>{box=mount.getBoundingClientRect();};
    const place=()=>{
      queued=false;if(!box)measure();
      const size=lens.offsetWidth||132;
      lens.style.transform=`translate3d(${(lx*box.width-size/2).toFixed(1)}px,${(ly*box.height-size/2).toFixed(1)}px,0)`;
      lens.style.backgroundSize=`${NW*Z}px ${NH*Z}px`;
      lens.style.backgroundPosition=`${(size/2-lx*NW*Z).toFixed(1)}px ${(size/2-ly*NH*Z).toFixed(1)}px`;
    };
    const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(place);}};
    const showLens=()=>{if(!plate.classList.contains('is-lifted'))return;shown=true;plate.classList.add('has-lens');schedule();};
    function hideLens(){shown=false;plate.classList.remove('has-lens');}
    const at=e=>{measure();lx=Math.min(1,Math.max(0,(e.clientX-box.left)/box.width));ly=Math.min(1,Math.max(0,(e.clientY-box.top)/box.height));};
    mount.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){at(e);showLens();}});
    mount.addEventListener('pointermove',e=>{if(!shown)return;if(e.pointerType!=='mouse'&&!mount.hasPointerCapture?.(e.pointerId))return;at(e);schedule();});
    mount.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hideLens();});
    mount.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!plate.classList.contains('is-lifted'))return;at(e);showLens();mount.setPointerCapture(e.pointerId);});
    mount.addEventListener('focus',()=>{if(plate.classList.contains('is-lifted')){showLens();}});
    mount.addEventListener('blur',hideLens);
    mount.addEventListener('keydown',e=>{
      const step=e.shiftKey?.12:.04,k={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
      if(e.key==='Escape'){hideLens();return;}
      if(!k)return;e.preventDefault();if(!shown)showLens();lx=Math.min(1,Math.max(0,lx+k[0]));ly=Math.min(1,Math.max(0,ly+k[1]));schedule();
    });
    addEventListener('resize',()=>{box=null;},{passive:true});addEventListener('scroll',()=>{box=null;},{passive:true});
  }

  const map=$('.nx-map');
  if(map){
    const labels=(map.dataset.stepsLabels||'').split('|');
    const wrap=el('div','nx-layer-steps');wrap.setAttribute('role','group');wrap.setAttribute('aria-label',map.dataset.layers||'');
    let level=0,touched=false;
    const lbtns=labels.map((t,i)=>{const b=el('button','nx-layer-btn');b.type='button';b.append(el('span','nx-layer-n',String(i+1)),el('span','',t));b.addEventListener('click',()=>{touched=true;setLevel(i+1,true);});wrap.append(b);return b;});
    map.before(wrap);
    function setLevel(n,user){level=n;map.dataset.level=String(n);lbtns.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i+1===n));b.classList.toggle('is-past',i+1<n);});if(user)say(map.closest('figure'),labels[n-1]);}
    const places=$('.nx-places');
    if(places)picker(places,{onSelect:(id,i,user)=>{if(user&&level<3){touched=true;setLevel(3,false);}}});
    if(reduce.matches||!hasIO)setLevel(3,false);
    else{setLevel(1,false);onView(map,()=>{if(touched)return;setTimeout(()=>{if(!touched)setLevel(2,false);},1100);setTimeout(()=>{if(!touched)setLevel(3,false);},2300);},.4);}
  }

  const actsBox=$('.nx-acts[data-acts]');
  if(actsBox){
    const letter=actsBox.closest('.nx-letter'),acts=$$('.nx-act',actsBox),marks=$$('.nx-acts-progress [data-act]',actsBox),stage=$('.nx-acts-stage',actsBox);
    const set=i=>{if(i<0)return;letter.dataset.step=String(i+1);acts.forEach((a,k)=>a.classList.toggle('is-current',k===i));marks.forEach((m,k)=>{m.classList.toggle('is-on',k===i);m.classList.toggle('is-past',k<i);});};
    actsBox.classList.add('is-tracking');set(0);
    if(hasIO){const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)set(acts.indexOf(e.target));},{rootMargin:'-40% 0px -50% 0px'});acts.forEach(a=>io.observe(a));}
    // Phones: anchored acts land below the pinned drawing (its height measured on resize only). offsetHeight is the
    // layout box, so the letter's entrance transform (a 9° tilt while it first comes into view) cannot shrink it.
    if('ResizeObserver' in window){let q=0;new ResizeObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;actsBox.style.setProperty('--nx-stage-h',stage.offsetHeight+'px');});}).observe(stage);}
  }

  // ⑤ on wide screens: the five moments as an itinerary beside the step (pointer shortcut; the numbered dots are the
  // keyboard path), so the visitor sees where this moment sits in the whole ritual.
  const daysBody=$('.nx-days-body');let daysGo=null;
  if(daysBody){
    const route=el('ol','nx-days-route');route.setAttribute('aria-hidden','true');
    const rows=$$('.nx-days-steps > .nx-step',daysBody).map((st,k)=>{const li=el('li');const t=$('.nx-step-k',st);li.append(el('span','nx-route-n',String(k+1)),el('span','nx-route-t',t?t.lastChild.textContent.trim():''));li.addEventListener('click',()=>daysGo?.(k));route.append(li);return li;});
    daysBody.addEventListener('nx-step',e=>{daysGo=e.detail.go;rows.forEach((r,k)=>{r.classList.toggle('is-on',k===e.detail.i);r.classList.toggle('is-past',k<e.detail.i);});});
    daysBody.append(route);
  }
  $$('[data-steps]').forEach(steps);

  const read=$('.nx-read');
  if(read&&$('.nx-read-page',read)){
    const stage=$('.nx-read-stage',read),page=$('.nx-read-page',read),mount=$('.nx-read-mount',read),ruler=$('.nx-read-ruler',read),side=$('.nx-read-side',read),replay=$('.nx-replay',read);
    const size=+page.dataset.size||371,cols=page.dataset.cols.split(',').map(p=>p.split('-').map(Number));
    const spot=el('span','nx-read-spot');spot.setAttribute('aria-hidden','true');spot.append(el('span','nx-read-guide'));mount.append(spot);
    const ticks=cols.map(([a,b])=>{const t=el('span','nx-read-tick');t.style.left=((a+b)/2/size*100).toFixed(2)+'%';ruler.append(t);return t;});
    const start=el('span','nx-read-start',stage.dataset.start);ruler.append(start);
    const nav=el('div','nx-steps-nav nx-read-nav');nav.setAttribute('role','group');nav.setAttribute('aria-label',stage.dataset.label||'');
    const toLeft=el('button','nx-step-btn nx-read-left');toLeft.type='button';toLeft.setAttribute('aria-label',stage.dataset.next||'');toLeft.innerHTML='<span aria-hidden="true"></span>';
    const toRight=el('button','nx-step-btn nx-read-right');toRight.type='button';toRight.setAttribute('aria-label',stage.dataset.prev||'');toRight.innerHTML='<span aria-hidden="true"></span>';
    // The counter is filled from the start, so the page does not grow when the guide first plays (a mid-scroll
    // layout shift that moved chapter-link targets by 23 px at 390, found by check-nushu in owner review 1).
    const count=el('p','nx-read-count');const countN=el('span','nx-read-count-n',fmt(stage.dataset.count,1,cols.length));count.append(countN,el('span','nx-read-count-note',stage.dataset.countNote||''));
    nav.append(toLeft,count,toRight);(replay||side.lastChild).before(nav);
    let cur=0,timers=[]; // column 1 is the starting point (the counter shows it) even before anything is lit
    toRight.disabled=true;
    const clear=()=>{timers.forEach(clearTimeout);timers=[];read.classList.remove('is-quick','is-playing');};
    function show(i,{quick=false,user=false}={}){
      i=Math.max(0,Math.min(cols.length-1,i));cur=i;const [a,b]=cols[i],l=Math.max(0,a-2),r=Math.min(size,b+2);
      read.classList.toggle('is-quick',quick);read.classList.add('has-spot');read.dataset.col=String(i+1);
      spot.style.left=(l/size*100).toFixed(2)+'%';spot.style.width=((r-l)/size*100).toFixed(2)+'%';
      spot.classList.remove('is-drawn');void spot.offsetWidth;spot.classList.add('is-drawn');
      ticks.forEach((t,k)=>{t.classList.toggle('is-on',k===i);t.classList.toggle('is-past',k<i);});
      toLeft.disabled=i===cols.length-1;toRight.disabled=i===0;
      countN.textContent=fmt(stage.dataset.count,i+1,cols.length);
      if(user)say(read,countN.textContent+(zh?'。':'. ')+$('.nx-read-note',read).textContent);
    }
    function play(){
      clear();read.classList.add('is-playing');let t=0;
      for(const i of [0,1,2]){timers.push(setTimeout(()=>show(i),t));t+=1250;}
      for(let i=3;i<cols.length;i++){timers.push(setTimeout(()=>show(i,{quick:true}),t));t+=170;}
      timers.push(setTimeout(()=>{read.classList.remove('is-playing');show(0);},t+350));
    }
    let touched=false; // once the visitor has chosen a column, the in-view autoplay never starts on its own
    const user=i=>{touched=true;clear();show(i,{user:true});};
    toLeft.addEventListener('click',()=>{user(cur+1);(toLeft.disabled?toRight:toLeft).focus();});
    toRight.addEventListener('click',()=>{user(cur-1);(toRight.disabled?toLeft:toRight).focus();});
    nav.addEventListener('keydown',e=>{
      const k=e.key;if(!['ArrowLeft','ArrowRight','Home','End'].includes(k))return;e.preventDefault();
      user(k==='Home'?0:k==='End'?cols.length-1:cur+(k==='ArrowLeft'?1:-1));
    });
    // Pointer zones (owner review 1). The 16 visible columns tile the whole page, ruler included, edge to edge, split at
    // the middle of each gutter: every point maps to a column and each zone is a full column pitch wide (about 22 px)
    // and about 400 px tall. Sixteen columns cannot each be 44 px wide on a page shown at 371 px or less, so a finger
    // can also slide sideways along the page and the lit column follows it; vertical drags still scroll (pan-y).
    // The 48 px arrow buttons stay the exact path. The image itself is untouched.
    const hits=el('div','nx-read-hits');hits.setAttribute('aria-hidden','true');
    const edges=cols.map(([a,b],k)=>[k===cols.length-1?0:(a+cols[k+1][1])/2,k===0?size:(b+cols[k-1][0])/2]);
    edges.forEach(([l,r],k)=>{const z=el('span','nx-read-hit');z.dataset.k=String(k);z.style.left=(l/size*100).toFixed(3)+'%';z.style.width=((r-l)/size*100).toFixed(3)+'%';hits.append(z);});
    page.append(hits);
    const at=x=>{const r=hits.getBoundingClientRect(),px=(x-r.left)/r.width*size;const k=edges.findIndex(([l,rr])=>px>=l&&px<rr);return k<0?(px<size/2?cols.length-1:0):k;};
    let drag=null;
    hits.addEventListener('pointerdown',e=>{
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse',moved:false};
      if(!drag.touch){user(at(e.clientX));hits.setPointerCapture?.(e.pointerId);}
    });
    hits.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(drag.touch&&!drag.moved){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy))return;drag.moved=true;}
      if(!drag.touch&&!(e.buttons&1))return;
      const k=at(e.clientX);if(k!==cur)user(k);
    });
    hits.addEventListener('pointerup',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(drag.touch&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<10)user(at(e.clientX));
      drag=null;
    });
    hits.addEventListener('pointercancel',()=>{drag=null;});
    read.classList.add('is-live');
    if(reduce.matches||!hasIO)show(0);
    else{onView(mount,()=>{if(!touched)play();},.55);if(replay){replay.hidden=false;replay.addEventListener('click',play);}}
  }

  const regions=$('.nx-regions');
  if(regions)picker(regions,{initial:'song-and-script'});
  $$('.nx-beats').forEach(beats=>{
    if(reduce.matches)return; // the numbered beat marks are already visible
    const btn=el('button','nx-beat-btn');btn.type='button';btn.append(el('span','nx-beat-icon'),el('span','',beats.dataset.beatLabel||''));btn.setAttribute('aria-pressed','false');
    beats.append(btn);
    const syl=$$('.nx-beat-line',beats).map(l=>$$('.nx-syl',l));
    let timers=[];
    const stop=()=>{timers.forEach(clearTimeout);timers=[];beats.classList.remove('is-beating');$$('.nx-syl.is-on',beats).forEach(s=>s.classList.remove('is-on'));btn.setAttribute('aria-pressed','false');};
    btn.addEventListener('click',()=>{
      if(timers.length){stop();return;}
      beats.classList.add('is-beating');btn.setAttribute('aria-pressed','true');
      let t=0;const beat=470;
      syl.forEach(line=>{line.forEach(s=>{timers.push(setTimeout(()=>{$$('.nx-syl.is-on',beats).forEach(o=>o.classList.remove('is-on'));s.classList.add('is-on');},t));t+=beat;});t+=beat*1.4;});
      timers.push(setTimeout(stop,t));
    });
  });

  const bonds=$('.nx-bonds');
  if(bonds){
    const ring=$('.nx-ring',bonds),stage=$('.nx-bonds-stage',bonds),forms=$('.nx-forms',bonds);
    const anchors=$$('a[href^="#form-"]',ring),cards=$$(':scope > .nx-form',forms);
    const canvas=el('canvas','nx-bonds-art');canvas.setAttribute('aria-hidden','true');ring.prepend(canvas);
    // The centre is the writing itself: a sheet that carries the chosen form's material (its drawing moves here from the card).
    const medium=el('div','nx-bonds-medium');medium.setAttribute('aria-hidden','true');const sheet=el('div','nx-medium-sheet');medium.append(sheet);ring.append(medium);
    const cap=el('p','nx-medium-cap nx-cap-illu');($('.nx-bonds-key',bonds)||ring).after(cap);
    const ctx=canvas.getContext('2d');
    const nav=el('div','nx-steps-nav nx-bonds-nav');
    const prev=el('button','nx-step-btn nx-step-prev');prev.type='button';prev.innerHTML='<span aria-hidden="true"></span>';
    const next=el('button','nx-step-btn nx-step-next');next.type='button';next.innerHTML='<span aria-hidden="true"></span>';
    const count=el('span','nx-bonds-count');count.setAttribute('aria-hidden','true');
    nav.append(prev,count,next);forms.after(nav);
    let cur=0,geo=null;
    const name=c=>$('.nx-form-t',c).textContent;
    function select(i,user,scroll){
      i=(i+cards.length)%cards.length;cur=i;
      cards.forEach((c,k)=>{c.hidden=k!==i;c.classList.toggle('is-current',k===i);});
      anchors.forEach((a,k)=>{if(k===i)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
      const p=(i+cards.length-1)%cards.length,n=(i+1)%cards.length;
      prev.setAttribute('aria-label',`${bonds.dataset.prev}${zh?'：':': '}${name(cards[p])}`);
      next.setAttribute('aria-label',`${bonds.dataset.next}${zh?'：':': '}${name(cards[n])}`);
      count.textContent=fmt(bonds.dataset.stepName,i+1,cards.length);
      bonds.dataset.active=cards[i].id;
      const art=cards[i].querySelector('.nx-form-art');sheet.replaceChildren();
      if(art){const c=art.cloneNode(true);c.classList.add('nx-medium-art');const fc=c.querySelector('figcaption');if(fc){cap.textContent=fc.textContent.trim();fc.remove();}sheet.append(c);}
      medium.dataset.reach=cards[i].dataset.reach||'';medium.classList.remove('is-new');void medium.offsetWidth;medium.classList.add('is-new');paint();
      if(user)say(bonds,cards[i].textContent);
      if(scroll){const r=cards[i].getBoundingClientRect();if(r.top<0||r.top>innerHeight*.7)cards[i].scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'start'});}
    }
    anchors.forEach((a,k)=>a.addEventListener('click',e=>{e.preventDefault();select(k,true,true);if(history.replaceState)history.replaceState(null,'',a.hash);}));
    prev.addEventListener('click',()=>select(cur-1,true,false));
    next.addEventListener('click',()=>select(cur+1,true,false));
    ring.addEventListener('keydown',e=>{
      const k=anchors.indexOf(document.activeElement);if(k<0)return;
      const d=e.key==='ArrowRight'||e.key==='ArrowDown'?1:e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:0;if(!d)return;
      e.preventDefault();const j=(k+d+anchors.length)%anchors.length;anchors[j].focus();select(j,true,false);
    });
    // Geometry of the ring, the sheet and the six label positions; re-measured on resize only.
    function measure(){
      const r=ring.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
      canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);canvas.style.width=r.width+'px';canvas.style.height=r.height+'px';
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const ends=$$('li',ring).map(li=>{const q=li.getBoundingClientRect(),a=li.querySelector('a').getBoundingClientRect();return [q.left-r.left,q.top-r.top,li.dataset.reach,Math.max(a.width,a.height)/2+10];});
      const m=sheet.getBoundingClientRect();
      geo={w:r.width,h:r.height,cx:m.left-r.left+m.width/2,cy:m.top-r.top+m.height/2,hw:m.width/2,hh:m.height/2,ends};
    }
    const css=getComputedStyle(bonds);
    const ink=(css.getPropertyValue('--nx-bond-ink')||'43,36,30').trim(),red=(css.getPropertyValue('--nx-bond-red')||'181,50,42').trim();
    // Six threads from the edge of the sheet to the six forms, painted once per resize or selection (no loop).
    // The chosen thread is drawn taut, as a red bundle; the others hang slack in ink. Each ends in one knot
    // (a single addressee) or a cluster (a circle of readers and singers).
    function paint(){
      if(!geo)return;const {w,h,cx,cy,hw,hh,ends}=geo;ctx.clearRect(0,0,w,h);
      ends.forEach(([x,y,reach,gap],k)=>{
        const on=k===cur,dx=x-cx,dy=y-cy,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
        const t=Math.min(hw/Math.max(Math.abs(ux),1e-3),hh/Math.max(Math.abs(uy),1e-3))+3;
        const sx=cx+ux*t,sy=cy+uy*t,stop=Math.min(gap,len*.42),ex=x-ux*stop,ey=y-uy*stop;
        const sag=on?0:((k%2)?14:-14);
        const strands=on?[-1.6,0,1.6]:[0];
        for(const o of strands){
          ctx.strokeStyle=on?`rgba(${red},${o?0.5:1})`:`rgba(${ink},.32)`;ctx.lineWidth=on?(o?1:1.8):.9;
          ctx.beginPath();ctx.moveTo(sx+nx*o,sy+ny*o);ctx.quadraticCurveTo((sx+ex)/2+nx*(sag+o),(sy+ey)/2+ny*(sag+o),ex+nx*o,ey+ny*o);ctx.stroke();
        }
        // where the thread leaves the sheet: a small eyelet
        ctx.fillStyle=on?`rgba(${red},1)`:`rgba(${ink},.45)`;ctx.beginPath();ctx.arc(sx,sy,on?2.6:1.6,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=`rgba(${red},${on?1:.55})`;
        const dots=reach==='many'?[[0,0],[-7,-5],[7,-5],[-6,6],[6,6]]:[[0,0]];
        for(const [ox,oy] of dots){ctx.beginPath();ctx.arc(ex+ox,ey+oy,(reach==='many'?2.6:4.4)*(on?1.15:1),0,Math.PI*2);ctx.fill();}
      });
    }
    if('ResizeObserver' in window){let q=0;new ResizeObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;measure();paint();});}).observe(ring);}else{measure();}
    document.fonts?.ready.then(()=>{measure();paint();});
    const fromHash=cards.findIndex(c=>'#'+c.id===location.hash);
    bonds.classList.add('is-live');select(fromHash>=0?fromHash:0,false,false);
    reserve(forms,cards);
    addEventListener('hashchange',()=>{const j=cards.findIndex(c=>'#'+c.id===location.hash);if(j>=0)select(j,false,false);});
  }

  const nodes=$('.nx-nodes');
  if(nodes){
    const fig=nodes.closest('figure');
    picker(nodes,{});
    const picks=$('.nx-picks--century',fig);if(picks){$('.nx-chart-note',fig)?.after(picks);}
  }

  const knots=$('.nx-knots');
  if(knots){
    const fig=knots.closest('figure');
    picker(knots,{});
    if(reduce.matches||!hasIO)fig.classList.add('is-in');else{fig.classList.add('is-ready');onView(fig,()=>fig.classList.add('is-in'),.4);}
  }

  // Print: every act, step, card and date is printed, then the interactive state returns.
  let printed=[];
  addEventListener('beforeprint',()=>{printed=$$('.nx-step[hidden],.nx-form[hidden],[data-pick-label][hidden]');printed.forEach(e=>{e.hidden=false;});});
  addEventListener('afterprint',()=>{printed.forEach(e=>{e.hidden=true;});printed=[];});
})();
