'use strict';
(()=>{
  const doc=document.documentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>reduce.matches;
  const hasIO='IntersectionObserver' in window;
  const TAU=Math.PI*2;
  if(hasIO&&!still())doc.classList.add('motion');

  const revealIO=hasIO?new IntersectionObserver(entries=>{
    let k=0;
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target;revealIO.unobserve(el);
      el.style.setProperty('--stagger',`${Math.min(k++,6)*110}ms`);
      el.classList.add('is-in');
      if(el._onIn)el._onIn();
    }
  },{rootMargin:'0px 0px -8% 0px',threshold:.06}):null;

  function reveal(el,onIn){
    if(!el||el.hasAttribute('data-reveal'))return;
    el.setAttribute('data-reveal','');
    if(!revealIO||still()){el.classList.add('is-in');return}
    el._onIn=onIn;revealIO.observe(el);
  }

  const CJK=/[⺀-鿿豈-﫿＀-￯]/;
  function split(el){
    if(still()||!revealIO||el.dataset.split)return reveal(el);
    el.dataset.split='';
    const original=[...el.childNodes].map(n=>n.cloneNode(true));
    const spoken=document.createElement('span');spoken.className='sr-only';
    spoken.append(...original.map(n=>n.cloneNode(true)));
    const visual=document.createElement('span');visual.className='split';visual.setAttribute('aria-hidden','true');
    let i=0;
    const letter=ch=>{const s=document.createElement('span');s.className='ch';s.style.setProperty('--i',i++);s.textContent=ch;return s};
    const word=chars=>{const w=document.createElement('span');w.className='word';for(const ch of chars)w.append(letter(ch));return w};
    (function walk(node,into){
      for(const child of node.childNodes){
        if(child.nodeType===Node.TEXT_NODE){
          for(const part of child.textContent.split(/(\s+)/)){
            if(!part)continue;
            if(/^\s+$/.test(part)){into.append(' ');continue}
            // Chinese may break between any two characters; Latin words stay whole.
            if(CJK.test(part))for(const ch of part)into.append(word(ch));
            else into.append(word(part));
          }
        }else if(child.nodeType===Node.ELEMENT_NODE){
          const copy=child.cloneNode(false);copy.removeAttribute('id');walk(child,copy);into.append(copy);
        }
      }
    })(el,visual);
    el.replaceChildren(spoken,visual);el.classList.add('split-host');
    reveal(el,()=>{
      const total=i*38+1200+parseFloat(getComputedStyle(el).getPropertyValue('--stagger')||0);
      setTimeout(()=>{el.replaceChildren(...original);el.classList.remove('split-host')},total);
    });
  }

  const $$=(s,r=document)=>[...r.querySelectorAll(s)];
  for(const h of $$('.catalogue h2,.category h2,.exhibition h2,.about>h2,.text-page h2,.further h2,.sources h2'))split(h);
  for(const el of $$([
    '.catalogue>p','.category-nav','.category>p','.category>ul',
    '.exhibition-heading>p','.material','.reading-title','.reading-copy>p',
    '.about>div>*','.text-page>p','.further article',
    '.source-columns>div','.sources>p','.exhibition-index>li'
  ].join(',')))if(!el.closest('[data-motif]'))reveal(el);

  const PALETTE={
    paper:{line:'33,30,26',accent:'161,123,80'},
    ink:{line:'238,229,213',accent:'217,173,125'}
  };
  const motifs={
    // HER WORDS — vertical columns read right to left; short ink marks travel down them.
    words(c,w,h,t,p){
      const cols=11,gap=w/(cols+1);
      const at=(i,y)=>w-gap*(i+1)+Math.sin(y*.018+t*.5+i*1.7)*3.2+Math.sin(t*.3+i)*4*(y/h);
      for(let i=0;i<cols;i++){
        c.beginPath();for(let y=-4;y<=h+4;y+=8){const x=at(i,y);y<0?c.moveTo(x,y):c.lineTo(x,y)}
        c.strokeStyle=`rgba(${p.line},.2)`;c.lineWidth=1;c.stroke();
        for(let k=0;k<6;k++){
          const speed=14+(i*7%5)*3,y=(t*speed+k*h/6+i*41)%(h+60)-30,len=5+((i+k)%4)*4;
          const a=Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,y/h))));
          c.beginPath();c.moveTo(at(i,y),y);c.lineTo(at(i,y+len)+((k+i)%2?1.6:-1.6),y+len);
          c.strokeStyle=`rgba(${(k+i)%3?p.line:p.accent},${(.25+.6*a).toFixed(3)})`;c.lineWidth=(k+i)%3?1.4:2.2;c.stroke();
        }
      }
    },
    // HER ART — a woven ring, many hands drawing one circle: the frame and the gaze.
    art(c,w,h,t,p){
      const cx=w/2,cy=h/2,R=Math.min(w,h)*.36;
      for(let i=0;i<28;i++){
        const dir=i%2?1:-1,r=R*(.8+.2*Math.sin(i*1.7)),gold=i%7===0;
        c.beginPath();
        for(let a=0;a<=TAU+.001;a+=TAU/96){
          const wob=1+.07*Math.sin(a*3+t*.45+i)+.03*Math.sin(a*7-t*.7+i*2);
          const x=cx+Math.cos(a+t*.04*dir)*r*wob*1.06,y=cy+Math.sin(a+t*.04*dir)*r*wob*.94;
          a?c.lineTo(x,y):c.moveTo(x,y);
        }
        c.strokeStyle=`rgba(${gold?p.accent:p.line},${gold?.7:.2})`;c.lineWidth=gold?1.5:1;c.stroke();
      }
      const pulse=.5+.5*Math.sin(t*.8);
      c.beginPath();c.ellipse(cx,cy,R*.2,R*(.06+.03*pulse),0,0,TAU);
      c.strokeStyle=`rgba(${p.accent},${.45+.35*pulse})`;c.lineWidth=1.4;c.stroke();
      c.beginPath();c.arc(cx,cy,2.5+pulse,0,TAU);c.fillStyle=`rgba(${p.accent},.85)`;c.fill();
    },
    // HER LIFE — twenty-four threads around a dial; a slow hand leaves an afterglow.
    life(c,w,h,t,p){
      const cx=w/2,cy=h/2,R=Math.min(w,h)*.42,hand=-Math.PI/2+(t*.28)%TAU;
      for(const [r,a] of [[R*1.02,.18],[R*.64,.12],[R*.2,.25]]){c.beginPath();c.arc(cx,cy,r,0,TAU);c.strokeStyle=`rgba(${p.line},${a})`;c.lineWidth=1;c.stroke()}
      for(let i=0;i<24;i++){
        const a=-Math.PI/2+i/24*TAU,behind=((hand-a)%TAU+TAU)%TAU,glow=Math.exp(-behind*1.5);
        const r0=R*.22,r1=R*(i%6===0?1:.86);
        c.beginPath();
        for(let s=0;s<=1.0001;s+=.05){const r=r0+(r1-r0)*s,b=Math.sin(s*Math.PI)*.06*Math.sin(t*.6+i),x=cx+Math.cos(a+b)*r,y=cy+Math.sin(a+b)*r;s?c.lineTo(x,y):c.moveTo(x,y)}
        c.strokeStyle=glow>.04?`rgba(${p.accent},${(.3+glow*.7).toFixed(3)})`:`rgba(${p.line},.24)`;c.lineWidth=1+glow*1.6;c.stroke();
      }
      c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(hand)*R*1.02,cy+Math.sin(hand)*R*1.02);
      c.strokeStyle=`rgba(${p.accent},.8)`;c.lineWidth=1.4;c.stroke();
      c.beginPath();c.arc(cx,cy,3,0,TAU);c.fillStyle=`rgba(${p.accent},.9)`;c.fill();
    },
    // HER WORLD — warp and weft; a wave crosses the cloth and the pointer presses into it.
    world(c,w,h,t,p,ptr){
      const n=13,gx=w/(n+1),gy=h/(n+1);
      const d=(x,y)=>{let v=Math.sin(x*.022+y*.016-t*1.05)*5;if(ptr){const dx=x-ptr.x,dy=y-ptr.y;v+=16*Math.exp(-(dx*dx+dy*dy)/2600)}return v};
      for(let i=1;i<=n;i++){const x=i*gx;c.beginPath();for(let y=0;y<=h;y+=6){const xx=x+d(x,y)*.55;y?c.lineTo(xx,y):c.moveTo(xx,y)}c.strokeStyle=`rgba(${p.line},.2)`;c.lineWidth=1;c.stroke()}
      for(let j=1;j<=n;j++){const y=j*gy,gold=j%4===2;c.beginPath();for(let x=0;x<=w;x+=6){const yy=y+d(x,y);x?c.lineTo(x,yy):c.moveTo(x,yy)}c.strokeStyle=`rgba(${gold?p.accent:p.line},${gold?.75:.3})`;c.lineWidth=gold?1.6:1;c.stroke()}
    },
    // A Room of One's Own — receding frames of a room; a doorway of light on the far wall.
    room(c,w,h,t,p){
      const cx=w*.5,cy=h*.5,bw=w*.3,bh=h*.4,b={l:cx-bw/2,r:cx+bw/2,t:cy-bh/2,b:cy+bh/2};
      c.lineWidth=1;
      for(let k=0;k<8;k++){
        const s=(k/8+t*.025)%1,e=s*s,l=b.l*(1-e),r=b.r+(w-b.r)*e,tp=b.t*(1-e),bt=b.b+(h-b.b)*e;
        c.strokeStyle=`rgba(${p.line},${(.05+.28*Math.sin(Math.PI*s)).toFixed(3)})`;c.strokeRect(l,tp,r-l,bt-tp);
      }
      c.strokeStyle=`rgba(${p.line},.22)`;
      for(const [x0,y0,x1,y1] of [[b.l,b.t,0,0],[b.r,b.t,w,0],[b.l,b.b,0,h],[b.r,b.b,w,h]]){c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()}
      for(let i=1;i<9;i++){const u=i/9;c.beginPath();c.moveTo(b.l+bw*u,b.b);c.lineTo(w*u,h);c.strokeStyle=`rgba(${p.line},.12)`;c.stroke()}
      c.strokeStyle=`rgba(${p.line},.35)`;c.strokeRect(b.l,b.t,bw,bh);
      const dw=bw*.26,dh=bh*.66,dx=b.l+bw*.58,dy=b.b-dh,glow=.55+.25*Math.sin(t*.7);
      const g=c.createLinearGradient(dx,dy,dx,b.b);g.addColorStop(0,`rgba(${p.accent},${(glow*.35).toFixed(3)})`);g.addColorStop(1,`rgba(${p.accent},${(glow*.9).toFixed(3)})`);
      c.fillStyle=g;c.fillRect(dx,dy,dw,dh);
      c.beginPath();c.moveTo(dx,b.b);c.lineTo(dx-dw*1.6,h);c.lineTo(dx+dw*2.6,h);c.lineTo(dx+dw,b.b);c.closePath();
      const f=c.createLinearGradient(0,b.b,0,h);f.addColorStop(0,`rgba(${p.accent},${(glow*.28).toFixed(3)})`);f.addColorStop(1,`rgba(${p.accent},0)`);c.fillStyle=f;c.fill();
    },
    // About — the loom: threads from many directions pass through one shared point and part again.
    loom(c,w,h,t,p){
      const n=36,fx=w*.56,fy=h*.5;
      for(let i=0;i<n;i++){
        const u=i/(n-1),y0=h*(u*1.3-.15),y1=h*((1-u)*1.3-.15),gold=i%9===4;
        const m=fy+(u-.5)*18+Math.sin(t*.5+i*.6)*6;
        c.beginPath();c.moveTo(-10,y0);
        c.bezierCurveTo(w*.28,y0+Math.sin(t*.3+i)*10,fx-w*.08,m,fx,m);
        c.bezierCurveTo(fx+w*.08,m,w*.8,y1-Math.sin(t*.35+i*.8)*12,w+10,y1);
        c.strokeStyle=`rgba(${gold?p.accent:p.line},${gold?.7:.16})`;c.lineWidth=gold?1.4:1;c.stroke();
      }
    }
  };

  const emblems=[];
  function emblem(host,name,tone,cls){
    if(!host||!motifs[name])return;
    const canvas=document.createElement('canvas');canvas.className=cls;canvas.setAttribute('aria-hidden','true');
    host.append(canvas);
    const ctx=canvas.getContext('2d');if(!ctx)return canvas.remove();
    // A wing's own colour (wings.css --wing-rgb) becomes the accent thread of its emblem.
    const wingRGB=getComputedStyle(host).getPropertyValue('--wing-rgb').trim();
    const e={host,canvas,ctx,draw:motifs[name],p:wingRGB?{...PALETTE[tone],accent:wingRGB}:PALETTE[tone],t:6+emblems.length*3,speed:1,target:1,visible:false,ptr:null,w:0,h:0};
    emblems.push(e);
    new ResizeObserver(()=>{
      const dpr=Math.min(devicePixelRatio||1,2),r=canvas.getBoundingClientRect();
      e.w=r.width;e.h=r.height;canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);paint(e);
    }).observe(canvas);
    host.addEventListener('pointerenter',()=>{e.target=2.4;wake()});
    host.addEventListener('pointerleave',()=>{e.target=1;e.ptr=null;wake()});
    host.addEventListener('pointermove',ev=>{const r=canvas.getBoundingClientRect();e.ptr={x:ev.clientX-r.left,y:ev.clientY-r.top};wake()});
    if(hasIO)new IntersectionObserver(([entry])=>{e.visible=entry.isIntersecting;wake()}).observe(host);
    return canvas;
  }
  function paint(e){
    if(!e.w||!e.h)return;
    e.ctx.clearRect(0,0,e.w,e.h);e.draw(e.ctx,e.w,e.h,e.t,e.p,e.ptr);
  }
  let raf=0,last=0;
  function tick(now){
    raf=0;
    const dt=Math.min((now-last)/1000||.016,.05);last=now;
    let active=false;
    for(const e of emblems){
      if(!e.visible||document.hidden)continue;
      e.speed+=(e.target-e.speed)*(1-Math.exp(-dt*3));e.t+=dt*e.speed;paint(e);active=true;
    }
    if(active)raf=requestAnimationFrame(tick);
  }
  function wake(){if(still()){emblems.forEach(paint);return}if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
  document.addEventListener('visibilitychange',wake);
  reduce.addEventListener?.('change',()=>{
    doc.classList.toggle('motion',hasIO&&!still());
    if(still())for(const el of $$('[data-reveal]'))el.classList.add('is-in');
    wake();
  });

  const AREA={'her-words':'words','her-art':'art','her-life':'life','her-world':'world'};
  for(const section of $$('.category'))emblem(section,AREA[section.id],'paper','emblem');
  const heading=document.querySelector('[data-motif]');
  if(heading)emblem(heading,heading.dataset.motif,'ink','motif');
  wake();
})();
