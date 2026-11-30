(() => {
  'use strict';
  const H9 = window.H9, HM = window.HM;
  const table = document.querySelector('.table');
  if (!table || !HM || !H9) return;
  const surface = table.querySelector('.table-surface'), paperCv = surface.querySelector('.table-paper'), veilCv = table.querySelector('.veil canvas');
  const doc = table.querySelector('.doc'), docImg = doc.querySelector('img');
  const lens = table.querySelector('.lens'), lensImg = lens.querySelector('img');
  const ovSvg = table.querySelector('.overlay svg');
  const buttons = [...document.querySelectorAll('.layer-btn')];
  const notes = [...document.querySelectorAll('.layer-note')];
  const ZOOM = 2;
  let lx = .62, ly = .4, size = 180, img = {x: 0, y: 0, w: 1, h: 1}, pending = null, raf = 0;

  function paint() {
    const r = surface.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
    if (!w) return;
    const {ctx} = HM.canvas(w, h, HM.dpr(), paperCv);
    ctx.fillStyle = '#EAE1CF'; ctx.fillRect(0, 0, w, h);
    const sheet = (cx, cy, sw, sh, rot, base, seed, fold) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      HM.scrap(ctx, [[-sw / 2, -sh / 2], [sw / 2, -sh / 2], [sw / 2, sh / 2], [-sw / 2, sh / 2]], {seed, base, shadow: .3, draw: (c, b) => {
        if (fold) for (const f of fold) { const g = c.createLinearGradient(0, b.y + b.h * f - 16, 0, b.y + b.h * f + 16); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.47, 'rgba(90,70,40,.18)'); g.addColorStop(.53, 'rgba(255,255,250,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(b.x, b.y, b.w, b.h); }
      }});
      ctx.restore();
    };
    sheet(w * .44, h * .52, w * .86, h * .84, -.06, '#D9C6A2', 81, [.33, .66]);
    sheet(w * .55, h * .47, w * .8, h * .76, .045, '#EBDFC8', 82, [.5]);
    sheet(w * .49, h * .45, w * .74, h * .72, -.012, '#F6F0E3', 83, null);
    ctx.save(); ctx.translate(w * .3, h * .88); ctx.rotate(.05);
    HM.scrap(ctx, [[-w * .22, -h * .055], [w * .24, -h * .05], [w * .23, h * .055], [-w * .22, h * .06]], {seed: 84, torn: false, base: '#F4EEE1', draw: (c, b) => { c.strokeStyle = 'rgba(43,53,80,.28)'; c.lineWidth = 1; for (let y = b.y + 12; y < b.y + b.h; y += 11) { c.beginPath(); c.moveTo(b.x + 8, y); c.lineTo(b.x + b.w - 8, y); c.stroke(); } c.strokeStyle = 'rgba(160,40,30,.35)'; c.beginPath(); c.moveTo(b.x + 26, b.y); c.lineTo(b.x + 26, b.y + b.h); c.stroke(); }});
    ctx.restore();
    const vr = veilCv.parentElement.getBoundingClientRect(), vw = Math.round(vr.width), vh = Math.round(vr.height);
    const v = HM.canvas(vw, vh, HM.dpr(), veilCv).ctx;
    const pts = HM.torn([[2, 2], [vw - 2, 2], [vw - 2, vh - 2], [2, vh - 2]], {seed: 85, amp: 2.5, step: 6});
    v.save(); HM.polyPath(v, pts); v.clip();
    v.fillStyle = 'rgba(248,246,238,.8)'; v.fillRect(0, 0, vw, vh);
    const rr = HM.rng(86); v.lineCap = 'round';
    for (let i = 0; i < vw * vh / 700; i++) { const x = rr() * vw, y = rr() * vh, a = rr() * 6.3, L = 4 + rr() * 18; v.strokeStyle = `rgba(255,255,255,${.35 + rr() * .5})`; v.lineWidth = .5 + rr() * .4; v.beginPath(); v.moveTo(x, y); v.quadraticCurveTo(x + Math.cos(a + .5) * L * .5, y + Math.sin(a + .5) * L * .5, x + Math.cos(a) * L, y + Math.sin(a) * L); v.stroke(); }
    v.restore();
    v.strokeStyle = 'rgba(150,140,120,.55)'; v.lineWidth = .8; HM.polyPath(v, pts); v.stroke();
    measure(); drawOverlay(); placeLens();
  }
  function measure() {
    const s = surface.getBoundingClientRect(), ir = docImg.getBoundingClientRect();
    img = {x: ir.left - s.left, y: ir.top - s.top, w: ir.width, h: ir.height};
    size = Math.round(Math.max(110, Math.min(200, s.width * .28)));
    lens.style.setProperty('--lens', size + 'px');
    lensImg.style.width = img.w * ZOOM + 'px'; lensImg.style.height = img.h * ZOOM + 'px';
  }
  function drawOverlay() {
    const s = surface.getBoundingClientRect(), d = doc.getBoundingClientRect();
    const x0 = d.left - s.left, y0 = d.top - s.top, dw = d.width, dh = d.height;
    ovSvg.setAttribute('viewBox', `0 0 ${s.width} ${s.height}`);
    const arrowV = `M${x0 + dw + 18},${y0 + 8} L${x0 + dw + 18},${y0 + dh * .62} M${x0 + dw + 11},${y0 + dh * .62 - 12} L${x0 + dw + 18},${y0 + dh * .62} L${x0 + dw + 25},${y0 + dh * .62 - 12}`;
    const arrowH = `M${x0 + dw - 6},${y0 - 18} L${x0 + dw * .3},${y0 - 18} M${x0 + dw * .3 + 12},${y0 - 25} L${x0 + dw * .3},${y0 - 18} L${x0 + dw * .3 + 12},${y0 - 11}`;
    const lbl = H9.zh ? ['直行', '字列由右向左'] : ['vertical columns', 'columns run right to left'];
    ovSvg.innerHTML = `<g class="ov ov-direction" fill="none" stroke="#2B3550" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${arrowV}"/><path d="${arrowH}"/>
      <text x="${x0 + dw + 30}" y="${y0 + dh * .3}" fill="#2B3550" stroke="none" style="font:600 13px var(--f-zh-sans)" writing-mode="vertical-rl">${lbl[0]}</text>
      <text x="${x0 + dw * .3}" y="${y0 - 30}" fill="#2B3550" stroke="none" style="font:600 13px var(--f-zh-sans)">${lbl[1]}〔1〕</text></g>
      <g class="ov ov-known" fill="none" stroke="#5B3A22" stroke-width="1.2" stroke-dasharray="4 4"><rect x="${x0 - 6}" y="${y0 - 6}" width="${dw + 12}" height="${dh + 12}"/></g>`;
  }
  function placeLens() {
    const cx = img.x + lx * img.w, cy = img.y + ly * img.h;
    lens.style.transform = `translate3d(${(cx - size / 2).toFixed(1)}px,${(cy - size / 2).toFixed(1)}px,0)`;
    lensImg.style.transform = `translate3d(${(size / 2 - lx * img.w * ZOOM).toFixed(1)}px,${(size / 2 - ly * img.h * ZOOM).toFixed(1)}px,0)`;
    H9.log.lens = `${lx.toFixed(2)},${ly.toFixed(2)}`;
  }
  function flush() {
    raf = 0;
    if (pending) { // one layout read per frame, then writes
      const s = surface.getBoundingClientRect();
      lx = HM.clamp((pending[0] - s.left - img.x) / img.w); ly = HM.clamp((pending[1] - s.top - img.y) / img.h);
      pending = null;
    }
    placeLens();
  }
  const moveTo = (x, y) => { pending = [x, y]; if (!raf) raf = requestAnimationFrame(flush); };
  let dragging = false;
  surface.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || dragging) moveTo(e.clientX, e.clientY); });
  lens.addEventListener('pointerdown', e => { dragging = true; lens.setPointerCapture(e.pointerId); e.preventDefault(); });
  lens.addEventListener('pointermove', e => { if (dragging) moveTo(e.clientX, e.clientY); });
  lens.addEventListener('pointerup', () => { dragging = false; });
  lens.addEventListener('pointercancel', () => { dragging = false; });
  surface.addEventListener('click', e => { if (e.pointerType !== 'mouse' && !e.target.closest('.lens')) moveTo(e.clientX, e.clientY); });
  surface.addEventListener('keydown', e => {
    const step = e.shiftKey ? .12 : .04, k = {ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step]}[e.key];
    if (!k) return;
    e.preventDefault(); lx = HM.clamp(lx + k[0]); ly = HM.clamp(ly + k[1]); placeLens();
  });

  function setLayer(name) {
    table.dataset.layer = name;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.layer === name)));
    notes.forEach(n => { n.hidden = n.dataset.layer !== name; });
    H9.log.layer = name;
  }
  buttons.forEach(b => b.addEventListener('click', () => setLayer(b.dataset.layer)));
  setLayer('form');

  const ready = () => { paint(); let lw = 0; new ResizeObserver(() => { const w = surface.clientWidth; if (Math.abs(w - lw) < 2) return; lw = w; requestAnimationFrame(paint); }).observe(surface); };
  if (docImg.complete) ready(); else docImg.addEventListener('load', ready, {once: true});
  window.H9.archive = {setLayer, get lens() { return [lx, ly]; }, get imgSize() { return [img.w, img.h]; }};
})();
