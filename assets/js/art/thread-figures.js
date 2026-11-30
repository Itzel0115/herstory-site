'use strict';
(()=>{
  function spline(t,k){
    const s=Math.max(0,Math.min(1,t))*(k.length-1),i=Math.min(k.length-2,Math.floor(s)),u=s-i;
    const p0=k[Math.max(0,i-1)],p1=k[i],p2=k[i+1],p3=k[Math.min(k.length-1,i+2)];
    return [0,1].map(j=>.5*(2*p1[j]+(-p0[j]+p2[j])*u+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*u*u+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*u*u*u));
  }
  const ring=k=>k.concat([k[0],k[1],k[2]]);
  // part: k knots · n strands · s spread · a alpha · open: 'end' keeps the far end loose (hems, hair)
  //       wind: how strongly the part drifts · gold: drawn in the accent colour
  const FIG={
    // HER WORDS — a woman bent over a page, writing.
    writer:{w:620,h:500,base:500,fx:250,fw:470,parts:[
      {k:[[156,172],[122,112],[124,52],[166,14],[232,14],[270,52],[278,100]],n:30,s:26,a:.22},
      {k:[[252,40],[276,66],[284,94],[296,112],[284,120],[284,136],[262,152],[232,152],[222,176],[234,202]],n:7,s:5,a:.36},
      {k:[[170,160],[140,190],[104,222],[84,280],[66,360],[40,440],[-24,492]],n:30,s:30,a:.2,open:'end'},
      {k:[[172,190],[206,198],[240,226],[246,268],[218,322],[186,376]],n:22,s:22,a:.22},
      {k:[[150,240],[156,286],[150,338],[166,376],[228,382],[294,360],[362,330],[392,324]],n:18,s:16,a:.25},
      {k:[[222,278],[230,316],[270,332],[322,330],[366,312],[402,314]],n:14,s:12,a:.25},
      {k:[[364,330],[384,322],[404,320],[416,328],[408,336],[388,334]],n:5,s:4,a:.5},
      {k:[[168,30],[132,104],[150,166],[130,220],[100,310],[52,432],[-60,492]],n:22,s:40,a:.11,open:'end',wind:.4}
    ],extra(c,m,t,o){
      c.strokeStyle=o.rgba(o.color,.62);c.lineWidth=1.2;c.beginPath();c.moveTo(...m(398,286));c.lineTo(...m(421,346));c.stroke();
      for(let i=0;i<4;i++){c.strokeStyle=o.rgba(o.accent,.3-i*.05);c.lineWidth=.8;c.beginPath();c.moveTo(...m(404,354+i*3));c.lineTo(...m(568,372+i*3));c.lineTo(...m(602,452+i*3));c.stroke()}
    }},
    // HER ART — a woman standing at an easel, arm raised; the stroke on the canvas keeps being drawn.
    painter:{w:340,h:430,base:422,fx:190,fw:300,parts:[
      {k:ring([[160,22],[178,30],[184,48],[180,66],[168,76],[152,75],[140,63],[137,43],[145,28]]),n:8,s:5,a:.34},
      {k:[[174,24],[156,16],[136,20],[124,34],[124,50],[136,56],[146,46],[136,36]],n:20,s:14,a:.22},
      {k:[[158,74],[156,96]],n:8,s:12,a:.2},
      {k:[[148,82],[128,102],[118,132],[120,170],[128,200],[118,252],[100,322],[78,422]],n:18,s:12,a:.24,open:'end'},
      {k:[[168,80],[186,100],[198,130],[190,162],[178,198],[186,252],[208,332],[234,422]],n:18,s:12,a:.24,open:'end'},
      {between:[3,4],n:22,a:.1},
      {k:[[78,420],[130,428],[186,426],[234,420]],n:8,s:6,a:.18},
      {k:[[184,104],[208,122],[228,112],[242,88],[250,66]],n:16,s:13,a:.26},
      {k:[[132,106],[116,140],[100,170],[86,188]],n:14,s:12,a:.22}
    ],extra(c,m,t,o){
      c.strokeStyle=o.rgba(o.color,.7);c.lineWidth=1.3;c.beginPath();c.moveTo(...m(250,66));c.lineTo(...m(270,38+Math.sin(t*.9)*3));c.stroke();
      c.strokeStyle=o.rgba(o.color,.26);c.lineWidth=1;c.beginPath();c.ellipse(...m(72,196),26*m.s,10*m.s,-.25,0,Math.PI*2);c.stroke();
      c.beginPath();c.rect(...m(276,8),56*m.s,206*m.s);c.stroke();
      c.beginPath();c.moveTo(...m(284,214));c.lineTo(...m(270,422));c.moveTo(...m(324,214));c.lineTo(...m(338,422));c.stroke();
      const pts=[[288,176],[300,146],[292,112],[312,86],[304,54],[318,30]],p=(t*.16)%1.3,end=Math.min(1,p);
      c.strokeStyle=o.rgba(o.accent,.95);c.lineWidth=2.4;c.beginPath();
      for(let k=0;k<=40*end;k++){const q=spline(k/40,pts);k?c.lineTo(...m(...q)):c.moveTo(...m(...q))}c.stroke();
    }},
    // HER LIFE — a woman seated, mending; a thread rises from her hands.
    seated:{w:320,h:430,base:420,fx:180,fw:280,parts:[
      {k:ring([[152,92],[170,100],[178,118],[172,136],[158,144],[142,140],[132,126],[134,106],[142,94]]),n:8,s:5,a:.34},
      {k:[[162,90],[142,86],[126,98],[122,118],[128,134],[120,142],[128,148]],n:20,s:14,a:.22},
      {k:[[140,142],[120,168],[108,210],[106,252],[112,294]],n:16,s:12,a:.24},
      {k:[[164,148],[184,176],[188,214],[178,256],[170,290]],n:14,s:10,a:.22},
      {between:[2,3],n:16,a:.1},
      {k:[[110,300],[160,298],[214,300],[242,308]],n:24,s:24,a:.2},
      {k:[[242,308],[242,362],[236,414],[262,420]],n:16,s:16,a:.2},
      {k:[[216,316],[210,366],[204,418]],n:12,s:12,a:.13},
      {k:[[160,166],[172,214],[200,244],[230,250]],n:16,s:13,a:.25},
      {k:[[186,256],[226,252],[252,276],[258,318],[252,364]],n:16,s:26,a:.12,open:'end',wind:.25}
    ],extra(c,m,t,o){
      c.strokeStyle=o.rgba(o.color,.22);c.lineWidth=1;c.beginPath();
      c.moveTo(...m(92,318));c.lineTo(...m(138,318));c.moveTo(...m(98,318));c.lineTo(...m(92,422));c.moveTo(...m(132,318));c.lineTo(...m(138,422));c.stroke();
      const pull=Math.sin(t*.8);c.strokeStyle=o.rgba(o.accent,.95);c.lineWidth=1.4;c.beginPath();c.moveTo(...m(230,248));
      c.bezierCurveTo(...m(262,206+pull*10),...m(294,150),...m(276+pull*12,82));c.stroke();
      c.fillStyle=o.rgba(o.accent,.95);c.beginPath();c.arc(...m(276+pull*12,82),Math.max(2,3*m.s),0,Math.PI*2);c.fill();
    }},
    // HER WORLD — a woman standing at a horizon, shading her eyes; hair and scarf drift in the wind.
    wanderer:{w:340,h:430,base:422,fx:170,fw:300,parts:[
      {k:ring([[186,22],[204,30],[211,48],[206,66],[194,76],[178,74],[166,62],[164,42],[172,27]]),n:8,s:5,a:.34},
      {k:[[184,20],[160,22],[132,34],[102,30],[68,42],[30,36]],n:26,s:22,a:.17,open:'end',wind:1},
      {k:[[186,74],[184,96]],n:8,s:12,a:.2},
      {k:[[174,96],[146,100],[114,94],[82,108],[46,100],[8,112]],n:20,s:18,a:.2,open:'end',wind:1,gold:1},
      {k:[[172,84],[152,104],[144,140],[142,200],[136,262],[122,342],[100,422]],n:18,s:12,a:.24,open:'end'},
      {k:[[200,84],[214,104],[218,140],[208,200],[212,262],[228,342],[250,422]],n:18,s:12,a:.24,open:'end'},
      {between:[4,5],n:22,a:.1,wind:.15},
      {k:[[148,250],[120,300],[96,354],[76,414]],n:14,s:16,a:.13,open:'end',wind:.6},
      {k:[[208,106],[236,120],[248,96],[232,64],[214,50]],n:16,s:13,a:.26},
      {k:[[158,110],[148,162],[152,214]],n:14,s:12,a:.22}
    ],extra(c,m,t,o){
      c.strokeStyle=o.rgba(o.color,.34);c.lineWidth=1;c.beginPath();c.moveTo(...m(256,336));c.lineTo(...m(360,336));c.stroke();
      c.strokeStyle=o.rgba(o.color,.18);c.beginPath();c.moveTo(...m(270,350));c.lineTo(...m(360,350));c.stroke();
    }},
    // Generic standing reader, used by any future wing that has no drawing of its own yet.
    reader:{w:300,h:430,base:422,fx:160,fw:240,parts:[
      {k:ring([[150,30],[168,38],[175,56],[170,74],[156,84],[141,82],[130,70],[128,50],[136,35]]),n:8,s:5,a:.34},
      {k:[[160,30],[138,26],[124,42],[120,66],[124,96],[116,128]],n:20,s:16,a:.18,open:'end'},
      {k:[[140,88],[122,110],[116,150],[120,214],[112,312],[96,422]],n:18,s:12,a:.24,open:'end'},
      {k:[[162,88],[180,110],[186,150],[176,214],[188,312],[206,422]],n:18,s:12,a:.24,open:'end'},
      {between:[2,3],n:20,a:.1},
      {k:[[176,112],[186,166],[206,178],[222,152]],n:14,s:12,a:.25}
    ],extra(c,m,t,o){
      c.strokeStyle=o.rgba(o.color,.55);c.lineWidth=1.1;c.beginPath();
      c.moveTo(...m(208,152));c.lineTo(...m(242,130));c.lineTo(...m(246,166));c.lineTo(...m(212,182));c.closePath();c.stroke();
    }}
  };

  const rgba=(rgb,a)=>`rgba(${rgb},${Math.max(0,Math.min(1,a)).toFixed(3)})`;
  function draw(c,name,box,t,opt={}){
    const f=FIG[name]||FIG.reader;
    // Fit by the figure's focus region (the body), so props may run past the frame and be clipped.
    const s=Math.min(box.h/f.h,box.w/f.fw)*(opt.scale||1);
    const [ax,ay]=opt.align||[.5,1];
    const ox=box.x+box.w*ax-f.fx*s,oy=box.y+(box.h-f.h*s)*ay;
    const m=(x,y)=>[ox+x*s,oy+y*s];m.s=s;
    const o={color:opt.color||'238,229,213',accent:opt.accent||'246,206,146',rgba};
    const energy=opt.energy||0,density=opt.density||1,steps=s<.6?28:44;
    // The whole body breathes around its feet; flowing parts add their own wind.
    const sway=Math.sin(t*.55)*.012*(1+energy*1.5);
    for(let pi=0;pi<f.parts.length;pi++){
      const p=f.parts[pi],count=Math.max(2,Math.round(p.n*density));
      for(let i=0;i<count;i++){
        const g=((i*.6180339887)%1)-.5,phase=i*1.7+pi*2.3;
        const t0=(i%5)*.012,t1=1-(i%7)*.014;
        const heavy=i%7===0;
        c.strokeStyle=rgba(p.gold&&heavy?o.accent:o.color,p.a*(heavy?1.9:.85)*(p.gold&&heavy?2:1));
        c.lineWidth=(heavy?1.15:.5)*Math.max(.8,Math.min(1.6,s*1.4));
        c.beginPath();
        for(let k=0;k<=steps;k++){
          const tt=t0+(t1-t0)*k/steps;let x,y;
          if(p.between){
            // Fabric strands woven between two contours give the body volume without a filled silhouette.
            const A=spline(tt,f.parts[p.between[0]].k),B=spline(tt,f.parts[p.between[1]].k);
            const u=g+.5+Math.sin(tt*4+phase+t*.35)*.05*Math.sin(Math.PI*tt);
            x=A[0]+(B[0]-A[0])*u;y=A[1]+(B[1]-A[1])*u;
          }else{
            const a=spline(tt,p.k),b=spline(Math.min(1,tt+.01),p.k);
            const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
            const taper=p.open==='end'?Math.pow(Math.sin(Math.PI/2*Math.min(1,tt*1.6)),.6):Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(0,tt*.9+.05))),.6);
            const off=(g*p.s+Math.sin(tt*5.5+phase+t*.45)*p.s*.14)*taper;
            x=a[0]-dy/len*off;y=a[1]+dx/len*off;
          }
          const lift=Math.max(0,(f.base-y)/f.base);
          x+=(f.base-y)*sway;
          if(p.wind){const w=p.wind*(1+energy);x+=Math.sin(t*1.2+tt*4+phase*.2)*7*tt*w;y+=Math.sin(t*1.05+tt*5+phase*.3)*4*tt*w}
          x+=Math.sin(t*.8+pi)*1.2*lift;
          const q=m(x,y);k?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);
        }
        c.stroke();
      }
    }
    if(f.extra)f.extra(c,m,t,o);
  }
  window.ThreadFigures={draw,has:n=>Object.hasOwn(FIG,n),size:n=>FIG[n]&&{w:FIG[n].w,h:FIG[n].h}};
})();
