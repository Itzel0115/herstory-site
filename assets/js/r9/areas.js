(() => {
  'use strict';
  const H9 = window.H9, HM = window.HM;
  if (!HM || !H9) return;
  const reduce = H9.reduce, NS = 'http://www.w3.org/2000/svg', zh = H9.zh;
  const relTo = (el, base) => { const a = el.getBoundingClientRect(), b = base.getBoundingClientRect(); return {x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height}; };
  const sizeOf = el => { const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
  const onResize = (el, fn) => { let lw = 0, lh = 0; new ResizeObserver(() => { const [w, h] = sizeOf(el); if (Math.abs(w - lw) < 2 && Math.abs(h - lh) < 2) return; lw = w; lh = h; fn(); }).observe(el); };
  const tween = (name, dur, fn, done) => { if (reduce) { fn(1); done && done(); return; } const t0 = performance.now(); H9.loop.run(name, now => { const k = HM.clamp((now - t0) / dur); fn(k); if (k >= 1) { done && done(); return false; } return true; }); };

  function threadSvg(svg, d, w, h) {
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    if (!svg.firstChild) for (const c of ['t-shadow', 't-body', 't-ply']) { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', c); svg.append(p); }
    svg.querySelectorAll('path').forEach(p => p.setAttribute('d', d));
  }

  function words() {
    const fig = document.querySelector('.strata');
    if (!fig) return;
    const cv = fig.querySelector('.strata-paper'), tr = fig.querySelector('.tracing canvas');
    const draw = () => {
      const [w, h] = sizeOf(fig); if (!w) return;
      const {ctx} = HM.canvas(w, h, HM.dpr(), cv);
      const sheet = (cx, cy, sw, sh, rot, base, seed, crease) => {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
        HM.scrap(ctx, [[-sw / 2, -sh / 2], [sw / 2, -sh / 2], [sw / 2, sh / 2], [-sw / 2, sh / 2]], {seed, base, shadow: .28, draw: (c, b) => {
          if (crease) { const g = c.createLinearGradient(b.x + b.w * crease - 14, 0, b.x + b.w * crease + 14, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.48, 'rgba(90,70,40,.16)'); g.addColorStop(.52, 'rgba(255,255,250,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(b.x, b.y, b.w, b.h); }
        }});
        ctx.restore();
      };
      ctx.fillStyle = '#EAE1CF'; ctx.fillRect(0, 0, w, h);
      sheet(w * .46, h * .5, w * .78, h * .8, -.09, '#DCCBA9', 61, .62);
      sheet(w * .54, h * .46, w * .72, h * .7, .05, '#EFE5D1', 62, .3);
      sheet(w * .53, h * .42, w * .56, h * .58, .024, '#F8F3E8', 63, 0);
      ctx.save(); ctx.translate(w * .26, h * .8); ctx.rotate(-.16);
      HM.scrap(ctx, [[-w * .2, -h * .05], [w * .22, -h * .06], [w * .21, h * .05], [-w * .2, h * .06]], {seed: 64, base: '#F3EEE4', draw: (c, b) => HM.paper(c, b.x, b.y, b.w, b.h, {base: '#F3EEE4', seed: 65, fibres: 4, mottle: .02})});
      ctx.restore();
      const [tw, th] = sizeOf(tr.parentElement);
      const t = HM.canvas(tw, th, HM.dpr(), tr).ctx;
      const pts = HM.torn([[2, 2], [tw - 2, 2], [tw - 2, th - 2], [2, th - 2]], {seed: 66, amp: 2.5, step: 6});
      t.save(); HM.polyPath(t, pts); t.clip();
      t.fillStyle = 'rgba(250,248,240,.74)'; t.fillRect(0, 0, tw, th);
      const r = HM.rng(67); t.lineCap = 'round';
      for (let i = 0; i < tw * th / 900; i++) { const x = r() * tw, y = r() * th, a = r() * 6.3, L = 4 + r() * 14; t.strokeStyle = `rgba(255,255,255,${.4 + r() * .4})`; t.lineWidth = .5; t.beginPath(); t.moveTo(x, y); t.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); t.stroke(); }
      t.strokeStyle = 'rgba(43,46,158,.16)'; t.lineWidth = 1;
      for (let x = tw * .08; x < tw; x += tw / 9) { t.beginPath(); t.moveTo(x, th * .06); t.lineTo(x, th * .8); t.stroke(); }
      t.strokeStyle = 'rgba(27,25,21,.55)'; t.lineWidth = 1.3;
      t.beginPath(); t.moveTo(tw * .86, th * .1); t.lineTo(tw * .86, th * .34); t.stroke();
      t.beginPath(); t.moveTo(tw * .86 - 4, th * .34 - 7); t.lineTo(tw * .86, th * .34); t.lineTo(tw * .86 + 4, th * .34 - 7); t.stroke();
      t.beginPath(); t.moveTo(tw * .8, th * .44); t.lineTo(tw * .52, th * .44); t.stroke();
      t.beginPath(); t.moveTo(tw * .52 + 7, th * .44 - 4); t.lineTo(tw * .52, th * .44); t.lineTo(tw * .52 + 7, th * .44 + 4); t.stroke();
      t.restore();
      t.strokeStyle = 'rgba(160,150,130,.5)'; t.lineWidth = .8; HM.polyPath(t, pts); t.stroke();
    };
    draw(); onResize(fig, draw);
    const btn = document.querySelector('[data-ctl="lift"]');
    if (btn) btn.addEventListener('click', () => { const on = !fig.classList.contains('lifted'); fig.classList.toggle('lifted', on); btn.setAttribute('aria-pressed', String(on)); btn.querySelector('span').textContent = on ? (zh ? '放回描圖紙' : 'Lay the tracing paper back') : (zh ? '掀開描圖紙' : 'Lift the tracing paper'); });
  }

  function art() {
    const sec = document.getElementById('her-art'), fig = sec && sec.querySelector('.suture');
    if (!fig) return;
    const ground = fig.querySelector('.suture-ground'), A = fig.querySelector('.suture-a'), B = fig.querySelector('.suture-b');
    const svg = sec.querySelector('.art-thread'), link = sec.querySelector('[data-thread-end="art"]'), state = sec.querySelector('.work-state');
    const P = {verm: '#D8341F', carmine: '#A3123A', rose: '#E58FA5', coral: '#F0694A', wine: '#6E1238', blush: '#F3B8B5', ultra: '#2B2E9E', ink: '#1B1915', gold: '#D9A23A'};
    let cut = [], cw = 0, chh = 0, bl = 0, bt = 0, fw = 0, fh = 0, pull = 0, sew = 1, geo = null, gen = 0;
    async function paint() {
      const my = ++gen;
      [cw, chh] = sizeOf(A); [fw, fh] = sizeOf(fig); if (!cw || !fw) return;
      bl = (cw - fw) * (7 / 16); bt = (chh - fh) * (7 / 12); // bleed: left 7 / 16 of the extra width, top 7 / 12 of the extra height (matches CSS inset)
      const dpr = HM.dpr(), src = HM.canvas(cw, chh, dpr), ctx = src.ctx;
      // the painting lives inside the figure; collage pieces may leave it
      ctx.save(); ctx.beginPath(); ctx.rect(bl, bt, fw, fh); ctx.clip();
      ctx.fillStyle = P.carmine; ctx.fillRect(bl, bt, fw, fh);
      const pal = [P.carmine, P.rose, P.coral, P.wine, P.blush, P.verm, P.rose];
      const ok = await HM.brushFieldChunked(ctx, fw, fh, {x0: bl, y0: bt, seed: 91, count: Math.round(fw * fh / 120), colorAt: (x, y, r) => r() < .03 ? P.gold : pal[Math.floor(HM.clamp(HM.fbm(x / 160, y / 160, 3, 3) * 1.15 + (r() - .5) * .25) * (pal.length - 1))], angleAt: (x, y) => -.9 + HM.fbm(x / 300, y / 300, 2, 2) * 1.8, len: [14, 50], width: [3, 11]}, () => my === gen);
      ctx.restore();
      if (!ok) return;
      // hand-cut collage that crosses the painting's edge: halftone disc off the top-right, ink band off the left, blush scrap off the top
      ctx.save(); ctx.translate(bl + fw * .78, bt + fh * .1); ctx.rotate(.08);
      HM.scrap(ctx, [[-fw * .3, -fw * .02], [fw * .02, -fw * .3], [fw * .31, -fw * .02], [fw * .02, fw * .29]], {seed: 92, torn: false, base: '#EFE7DA', draw: (c, b) => { c.save(); c.beginPath(); c.arc(0, 0, fw * .24, 0, Math.PI * 2); c.clip(); HM.halftone(c, -fw * .25, -fw * .25, fw * .5, fw * .5, {col: P.ultra, step: 6, angle: .3, size: (u, v) => .35 + .8 * Math.hypot(u - .3, v - .3)}); c.restore(); }});
      ctx.restore();
      ctx.save(); ctx.translate(bl + fw * .24, bt + fh * .7); ctx.rotate(-.42);
      HM.scrap(ctx, [[-fw * .5, -fh * .035], [fw * .42, -fh * .04], [fw * .42, fh * .035], [-fw * .5, fh * .04]], {seed: 93, torn: false, base: P.ink, shadow: .4});
      ctx.restore();
      ctx.save(); ctx.translate(bl + fw * .26, bt + fh * .03); ctx.rotate(.2);
      HM.scrap(ctx, [[-fw * .16, -fh * .09], [fw * .17, -fh * .08], [fw * .15, fh * .1], [-fw * .17, fh * .09]], {seed: 94, base: P.blush, draw: (c, b) => HM.halftone(c, b.x, b.y, b.w, b.h, {col: P.carmine, step: 5, angle: .78, size: (u, v) => v * .9})});
      ctx.restore();
      ctx.save(); ctx.translate(bl + fw * .62, bt + fh * .96); ctx.rotate(-.06);
      HM.scrap(ctx, [[-fw * .2, -fh * .03], [fw * .21, -fh * .035], [fw * .2, fh * .04], [-fw * .2, fh * .035]], {seed: 97, base: '#EEF1EA', draw: (c, b) => { c.strokeStyle = 'rgba(43,46,158,.4)'; c.lineWidth = .6; for (let x = b.x; x < b.x + b.w; x += 7) { c.beginPath(); c.moveTo(x, b.y); c.lineTo(x, b.y + b.h); c.stroke(); } for (let y = b.y; y < b.y + b.h; y += 7) { c.beginPath(); c.moveTo(b.x, y); c.lineTo(b.x + b.w, y); c.stroke(); } }});
      ctx.restore();
      const r = HM.rng(95);
      for (let i = 0; i < 26; i++) { const x = bl - fw * .05 + r() * fw * 1.1, y = bt + r() * fh, s = 3 + r() * 9; ctx.fillStyle = r() < .5 ? '#E8C468' : '#C9952E'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s * .3); ctx.lineTo(x + s * .6, y + s); ctx.lineTo(x - s * .2, y + s * .6); ctx.closePath(); ctx.fill(); }
      // pinking-shears cut through the whole picture (and through the collage)
      cut = []; const n = 34;
      for (let i = 0; i <= n; i++) { const u = i / n, x = bl + HM.lerp(fw * .55, fw * .43, u) + (HM.fbm(u * 3, 1, 96, 2) - .5) * fw * .1 + (i % 2 ? 5 : -5); cut.push([x, -2 + u * (chh + 4)]); }
      for (const [el, side] of [[A, -1], [B, 1]]) {
        const {ctx: c} = HM.canvas(cw, chh, dpr, el);
        c.save(); c.beginPath();
        if (side < 0) { c.moveTo(0, -2); cut.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(0, chh + 2); }
        else { c.moveTo(cw, -2); cut.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(cw, chh + 2); }
        c.closePath(); c.clip(); c.drawImage(src.c, 0, 0, cw, chh); c.restore();
      }
      // the backing board: what shows in the gap — cream board, pencil guide, the old needle holes
      const g = HM.canvas(cw, chh, dpr, ground).ctx;
      g.save(); g.beginPath(); g.rect(bl + fw * .3, bt + fh * .02, fw * .4, fh * .96); g.clip();
      HM.paper(g, bl + fw * .3, bt, fw * .4, fh, {base: '#E9DFCC', seed: 98, fibres: 1, mottle: .06});
      g.strokeStyle = 'rgba(27,25,21,.3)'; g.lineWidth = .8; g.setLineDash([5, 4]);
      g.beginPath(); cut.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.setLineDash([]);
      g.fillStyle = 'rgba(27,25,21,.45)';
      for (let k = 0; k < 9; k++) { const u = .86 - k * .085, i = Math.round(u * (cut.length - 1)), c = cut[i]; g.beginPath(); g.arc(c[0] - 12, c[1], 1.3, 0, 7); g.arc(c[0] + 12, c[1] + 8, 1.3, 0, 7); g.fill(); }
      g.restore();
      cacheGeo(); frame();
    }
    function cacheGeo() { // layout reads happen here, once per size — never inside the animation
      const fr = relTo(fig, sec), l = relTo(link, sec), [sw, sh] = sizeOf(sec);
      geo = {fx: fr.x - bl, fy: fr.y - bt, fr, l, sw, sh, wide: innerWidth >= 1100};
    }
    // sewn (k = 0): the two halves meet exactly along the cut and the backing is hidden; pulled (k = 1): the gap opens
    const offsets = k => [[-34 * k, -3 * k, -1.6 * k], [52 * k, 20 * k, 2.2 * k]];
    function frame() {
      if (!geo || !cut.length) return;
      const [oa, ob] = offsets(pull);
      A.style.transform = `translate(${oa[0].toFixed(1)}px,${oa[1].toFixed(1)}px) rotate(${oa[2].toFixed(2)}deg)`;
      B.style.transform = `translate(${ob[0].toFixed(1)}px,${ob[1].toFixed(1)}px) rotate(${ob[2].toFixed(2)}deg)`;
      const {fx, fy, l, fr, sw, sh, wide} = geo;
      // stitch holes move with their half (rotation about the canvas centre is small; approximated as translation + shear)
      const hole = (c, o, side, dy) => { const ang = o[2] * Math.PI / 180, cx = cw / 2, cy = chh / 2, x = c[0] + side * 22 - cx, y = c[1] + dy - cy; return [fx + cx + x * Math.cos(ang) - y * Math.sin(ang) + o[0], fy + cy + x * Math.sin(ang) + y * Math.cos(ang) + o[1]]; };
      let d = '';
      const S = 9, shown = Math.min(S, Math.floor(sew * S + 1e-6)), partial = sew * S - shown;
      let last = null;
      for (let k = 0; k < S; k++) { // sewn from the bottom up; slack when closed, taut when pulled
        const u = .86 - k * .085, i = Math.round(u * (cut.length - 1)), c = cut[i];
        const a = hole(c, oa, -1, k % 2 ? 4 : -4), b = hole(c, ob, 1, 8);
        const [p0, p1] = k % 2 ? [b, a] : [a, b];
        if (k > shown || (k === shown && partial <= 0)) break;
        const f = k < shown ? 1 : partial;
        const sag = (1 - HM.clamp(pull * 2)) * 6, mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2 + sag;
        const e = [HM.lerp(p0[0], p1[0], f), HM.lerp(p0[1], p1[1], f)];
        d += `${last ? ' L' : 'M'}${p0[0].toFixed(1)},${p0[1].toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${e[0].toFixed(1)},${e[1].toFixed(1)}`;
        last = e;
      }
      if (sew >= 1 && last) { // wide: over the top edge of the work, down the gutter, into the link's underline
        const end = [l.x + l.w + 6, l.y + l.h + 2];
        const gx = fr.x - 14, rx = Math.min(fr.x + fr.w + 18, sw - 10);
        const tail = wide ? [last, [last[0] - 30, fr.y - 18], [gx, fr.y + 30], [gx, end[1] - 30], [gx - 18, end[1]], end] : [last, [last[0] + 40, fr.y - 14], [rx, fr.y + 40], [rx, end[1] - 30], [rx - 30, end[1]], end];
        d += ' ' + HM.catmull(tail).replace(/^M[^C]+/, '');
      }
      threadSvg(svg, d || 'M-20,-20', sw, sh);
      H9.log.suture = pull;
    }
    const btn = sec.querySelector('[data-ctl="pull"]');
    const say = s => { if (state) state.textContent = s; };
    if (btn) btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(open));
      btn.querySelector('span').textContent = open ? (zh ? '縫回兩片' : 'Stitch them back') : (zh ? '拉開兩片' : 'Pull the halves apart');
      if (open) { const from = pull; tween('suture', 900, k => { pull = HM.lerp(from, 1, HM.ease(k)); frame(); }, () => say(zh ? '兩片之間露出底紙：剪口並不平整，舊的針孔還在。' : 'The backing shows between the halves: the cut is uneven, the old needle holes remain.')); }
      else { const from = pull; sew = 0; tween('suture', 2200, k => { pull = HM.lerp(from, 0, HM.ease(HM.clamp(k * 1.4))); sew = HM.clamp((k - .12) / .88); frame(); }, () => say(zh ? '縫回之後，縫線仍留在畫面上：修補的痕跡是作品的一部分。' : 'Sewn back, the stitches stay in the picture: the repair is part of the work.')); }
      H9.stats.sutureClicks = (H9.stats.sutureClicks || 0) + 1;
    });
    paint(); onResize(fig, paint); H9.onLayout(() => { cacheGeo(); frame(); });
    window.H9.suture = {get pull() { return pull; }, get sew() { return sew; }};
  }

  function life() {
    const sec = document.getElementById('her-life'), fig = sec && sec.querySelector('.night');
    if (!fig) return;
    const field = fig.querySelector('.night-field'), gold = fig.querySelector('.night-gold'), btn = sec.querySelector('[data-ctl="count"]');
    const DARK = new Set([3, 7, 10]); // never lit: the hours that were not recorded
    let w = 0, h = 0, gctx = null, leaf = null, s = reduce ? 1 : 0, played = false, gen = 0;
    async function paint() {
      const my = ++gen;
      [w, h] = sizeOf(fig); if (!w) return;
      const dpr = HM.dpr(), off = HM.canvas(w, h, dpr), ctx = off.ctx;
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0C231E'); g.addColorStop(1, '#163A32');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const greens = ['#0C231E', '#163A32', '#1F4D41', '#2E6352', '#0B4A4A', '#24453A', '#3B5D45'];
      const ok = await HM.brushFieldChunked(ctx, w, h, {seed: 71, count: Math.round(w * h / 140), colorAt: (x, y, r) => r() < .012 ? '#C99A3C' : greens[Math.floor(HM.clamp(HM.fbm(x / 220, y / 220, 6, 3) * 1.2 - .1 + (r() - .5) * .3) * (greens.length - 1))], angleAt: (x, y) => .2 + HM.fbm(x / 500, y / 500, 4, 2) * 1.6, len: [20, 70], width: [3, 12], alpha: [.5, .85]}, () => my === gen);
      if (!ok) return;
      const r = HM.rng(72), cloth = ['#E58FA5', '#F3B8B5', '#C9667E', '#8E2E4E', '#F6D2CC'];
      for (let k = 0; k < 120; k++) {
        const off = (k / 120 - .5) * h * .2, col = cloth[Math.floor(HM.clamp(.5 + Math.sin(k / 9) * .5 + (r() - .5) * .2) * (cloth.length - 1))];
        ctx.strokeStyle = HM.rgb(col, .55 + r() * .35); ctx.lineWidth = 1 + r() * 2.2; ctx.beginPath();
        for (let x = -20; x <= w + 20; x += 14) { const y = h * .74 + off + Math.sin(x / w * 5.2 + k * .015) * h * .06 + Math.sin(x / w * 13 + k * .07) * 4; x < -10 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.stroke();
      }
      const L = HM.canvas(120, 120, 1).ctx;
      const lg = L.createLinearGradient(0, 0, 120, 120); lg.addColorStop(0, '#F3D98C'); lg.addColorStop(.5, '#C99A3C'); lg.addColorStop(1, '#E7C064');
      L.fillStyle = lg; L.fillRect(0, 0, 120, 120);
      const rr = HM.rng(73);
      for (let i = 0; i < 40; i++) { L.strokeStyle = rr() < .5 ? 'rgba(120,80,20,.35)' : 'rgba(255,245,200,.6)'; L.lineWidth = .7; L.beginPath(); let x = rr() * 120, y = rr() * 120; L.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (rr() - .5) * 30; y += (rr() - .5) * 30; L.lineTo(x, y); } L.stroke(); }
      leaf = L.canvas;
      HM.canvas(w, h, dpr, field).ctx.drawImage(off.c, 0, 0, w, h);
      gctx = HM.canvas(w, h, dpr, gold, {gpu: true}).ctx;
      frame();
    }
    function frame() {
      if (!gctx) return;
      const ctx = gctx; ctx.clearRect(0, 0, w, h);
      const n = 12, R = Math.min(w, h) * .052;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (1.08 + i / (n - 1) * .84), cx = w * .52 + Math.cos(a) * w * .4, cy = h * .66 + Math.sin(a) * h * .5;
        const lit = DARK.has(i) ? 0 : HM.ease(HM.clamp(s * (n + 2) - i - .4));
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(leaf, cx - R, cy - R, R * 2, R * 2);
        ctx.fillStyle = 'rgba(10,30,25,.9)'; ctx.beginPath(); ctx.arc(cx + lit * R * 2.1, cy, R * 1.02, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = DARK.has(i) ? 'rgba(201,154,60,.35)' : 'rgba(201,154,60,.65)'; ctx.lineWidth = 1; ctx.setLineDash(DARK.has(i) ? [2, 3] : []);
        ctx.beginPath(); ctx.arc(cx, cy, R + 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      const count = Math.round(HM.clamp(s) * 21), r = HM.rng(74);
      ctx.strokeStyle = '#D9B25A'; ctx.lineCap = 'round'; ctx.lineWidth = 2;
      for (let i = 0; i < count; i++) {
        const grp = Math.floor(i / 5), k = i % 5, x0 = w * .07 + grp * 46, y0 = h * .1;
        ctx.beginPath();
        if (k < 4) { const x = x0 + k * 8; ctx.moveTo(x + (r() - .5) * 2, y0); ctx.lineTo(x + (r() - .5) * 3, y0 + 30); }
        else { ctx.moveTo(x0 - 5, y0 + 26); ctx.lineTo(x0 + 30, y0 + 5); }
        ctx.stroke();
      }
      H9.log.hours = s;
    }
    const play = () => { played = true; tween('night', 3200, k => { s = k; frame(); }); };
    paint(); onResize(fig, paint);
    if (!reduce) H9.visible(fig, v => { if (v && !played) play(); }, {threshold: .4});
    if (btn) { if (reduce) btn.hidden = true; btn.addEventListener('click', () => { s = 0; play(); }); }
    window.H9.night = {get s() { return s; }, replay: play};
  }

  function world() {
    const sec = document.getElementById('her-world'), fig = sec && sec.querySelector('.doors');
    if (!fig) return;
    const svg = fig.querySelector('svg'), thread = sec.querySelector('.world-thread'), frameEl = sec.querySelector('[data-thread-end="world"]'), state = sec.querySelector('.work-state');
    const ULTRA = '#2B2E9E', n = 6, NARROW = .82;
    let w = 0, h = 0, rise = reduce ? 1 : 0, measure = reduce ? 1 : 0, tilt = 0, tiltT = 0, groups = [], dims = null, plan = null, anchor = [0, 0], geo = null, raised = false;
    function build() {
      [w, h] = sizeOf(fig); if (!w) return;
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const vp = [w * .56, h * .36], floor0 = h * .9, F = w * .9, eye = floor0 - vp[1];
      const P = (X, Y, Z) => { const k = F / (F + Z); return [vp[0] + X * k, vp[1] + (eye - Y) * k]; };
      const pt = a => a.map(v => v.toFixed(1)).join(',');
      const poly = (pts, attrs) => `<polygon points="${pts.map(pt).join(' ')}" ${attrs}/>`;
      const line = (a, b, attrs = '') => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" ${attrs}/>`;
      let out = `<rect x="0" y="0" width="${w}" height="${h}" fill="#C9E8DA"/>`;
      for (let x = 0; x < w; x += 24) out += line([x, 0], [x, h], `stroke="${ULTRA}" stroke-opacity="${x % 120 ? .05 : .12}"`);
      for (let y = 0; y < h; y += 24) out += line([0, y], [w, y], `stroke="${ULTRA}" stroke-opacity="${y % 120 ? .05 : .12}"`);
      const fw0 = w * .5, D = w * .26;
      for (let i = -5; i <= 5; i++) out += line(P(i * fw0 * .2, 0, -40), P(i * fw0 * .2, 0, D * n * 1.1), `stroke="${ULTRA}" stroke-opacity=".2"`);
      for (let k = 0; k <= n * 2; k++) out += line(P(-fw0 * 1.1, 0, k * D / 2), P(fw0 * 1.1, 0, k * D / 2), `stroke="${ULTRA}" stroke-opacity="${k % 2 ? .09 : .2}"`);
      const far = P(0, 0, D * n), farTop = P(0, h * .5, D * n), farW = P(fw0 * Math.pow(NARROW, n) * .5, 0, D * n)[0] - far[0];
      out += `<rect x="${(far[0] - farW).toFixed(1)}" y="${farTop[1].toFixed(1)}" width="${(farW * 2).toFixed(1)}" height="${(far[1] - farTop[1]).toFixed(1)}" fill="#FFF9EC"/>`;
      const frames = [];
      for (let i = n - 1; i >= 0; i--) {
        const Z = i * D, fw = fw0 * Math.pow(NARROW, i), fh = h * .74 * Math.pow(.95, i), t = fw0 * .085 * Math.pow(.92, i), d = t * 1.4;
        const X0 = -fw / 2, X1 = fw / 2, iX0 = X0 + t, iX1 = X1 - t, iY = fh - t, solid = i === 3;
        let g = poly([P(X1, 0, Z), P(X1 + fw * .32, 0, Z + D * .55), P(X1 + fw * .32, 0, Z + D * .55 + d), P(X1, 0, Z + d)], `fill="${ULTRA}" fill-opacity=".1"`);
        g += poly([P(iX0, 0, Z), P(iX0, iY, Z), P(iX0, iY, Z + d), P(iX0, 0, Z + d)], 'fill="#E3F1EA"');
        g += poly([P(iX1, 0, Z), P(iX1, iY, Z), P(iX1, iY, Z + d), P(iX1, 0, Z + d)], 'fill="#7FB3A3"');
        g += poly([P(iX0, iY, Z), P(iX1, iY, Z), P(iX1, iY, Z + d), P(iX0, iY, Z + d)], 'fill="#5E9886"');
        g += poly([P(X0, 0, Z), P(X0, fh, Z), P(X1, fh, Z), P(X1, 0, Z), P(iX1, 0, Z), P(iX1, iY, Z), P(iX0, iY, Z), P(iX0, 0, Z)], `fill="${solid ? ULTRA : '#F8F4EA'}" stroke="${ULTRA}" stroke-width="${i === 0 ? 1.6 : 1.1}" stroke-linejoin="round"`);
        if (!solid) g += line(P(X0 + 4, fh - 4, Z), P(X1 - 4, fh - 4, Z), 'stroke="#FFFFFF" stroke-opacity=".8"');
        const base = P(0, 0, Z);
        out += `<g class="depth" data-i="${i}" data-fy="${base[1].toFixed(1)}">${g}</g>`;
        frames.push({i, X0, X1, fh, Z, fw});
      }
      // setting-out lines: a width line under every frame (front to back) and the front frame's height
      let dl = '';
      frames.slice().sort((a, b) => a.i - b.i).forEach(f => {
        const bl = P(f.X0, 0, f.Z), br = P(f.X1, 0, f.Z), yb = bl[1] + h * (.03 + .004 * (n - f.i));
        dl += line([bl[0], bl[1] + 3], [bl[0], yb + 6]) + line([br[0], br[1] + 3], [br[0], yb + 6]) + line([bl[0], yb], [br[0], yb]);
        for (const a of [[bl[0], yb], [br[0], yb]]) dl += `<path d="M${(a[0] - 4).toFixed(1)},${(a[1] + 4).toFixed(1)} L${(a[0] + 4).toFixed(1)},${(a[1] - 4).toFixed(1)}"/>`;
      });
      const f0 = frames.find(f => f.i === 0), bl0 = P(f0.X0, 0, 0), tl0 = P(f0.X0, f0.fh, 0), xl = bl0[0] - w * .035;
      dl += line([tl0[0] - 4, tl0[1]], [xl - 8, tl0[1]]) + line([xl, tl0[1]], [xl, bl0[1]]);
      // plan inset (top-right): the same frames seen from above — widths shrinking, depth spacing equal
      const px = w * .025, py = h * .05, pw = w * .2, ph = h * .3, unit = pw / (fw0 * 1.05);
      let pl = `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="#E8F5EE" stroke="${ULTRA}" stroke-width="1"/>`;
      pl += `<text x="${px + 6}" y="${py + 14}" fill="${ULTRA}" style="font:600 10px var(--f-label)">${zh ? '平面' : 'PLAN'}</text>`;
      for (let i = 0; i < n; i++) {
        const fw = fw0 * Math.pow(NARROW, i) * unit, yy = py + ph - 14 - i * (ph - 30) / (n - 1), cx = px + pw / 2, jt = Math.max(3, fw * .08);
        pl += `<rect x="${(cx - fw / 2).toFixed(1)}" y="${(yy - 2).toFixed(1)}" width="${jt.toFixed(1)}" height="4" fill="${ULTRA}"/><rect x="${(cx + fw / 2 - jt).toFixed(1)}" y="${(yy - 2).toFixed(1)}" width="${jt.toFixed(1)}" height="4" fill="${ULTRA}"/>`;
        pl += line([cx - fw / 2, yy - 6], [cx + fw / 2, yy - 6], `stroke="${ULTRA}" stroke-width=".8"`);
      }
      out += `<g class="dims" fill="none" stroke="${ULTRA}" stroke-width="1.4" pathLength="1">${dl}</g><g class="plan">${pl}</g>`;
      svg.innerHTML = out;
      groups = [...svg.querySelectorAll('.depth')];
      dims = svg.querySelector('.dims'); plan = svg.querySelector('.plan');
      dims.querySelectorAll('line,path').forEach(el => { el.setAttribute('pathLength', '1'); el.setAttribute('stroke-dasharray', '1 1'); });
      anchor = P(f0.X1, f0.fh * .55, 0);
      cacheGeo(); apply();
    }
    function cacheGeo() { const base = relTo(fig, sec), fr = relTo(frameEl, sec), [sw, sh] = sizeOf(sec); geo = {base, fr, sw, sh}; }
    function apply() { // per frame: only transforms and a few attributes
      groups.forEach(g => {
        const i = +g.dataset.i, fy = +g.dataset.fy, k = reduce ? 1 : HM.ease(HM.clamp(rise * 1.8 - (n - 1 - i) * .14));
        const dx = tilt * 16 * (1 - i / n);
        g.setAttribute('transform', `translate(${dx.toFixed(2)},${(fy * (1 - k)).toFixed(1)}) scale(1,${Math.max(.001, k).toFixed(3)})`);
      });
      const els = dims.children, m = measure * els.length;
      for (let j = 0; j < els.length; j++) els[j].setAttribute('stroke-dashoffset', (1 - HM.clamp(m - j)).toFixed(3));
      plan.style.opacity = HM.clamp(measure * 2 - .6).toFixed(2);
      if (geo) {
        const {base, fr, sw, sh} = geo, sx = base.w / w, sy = base.h / h, s0 = [base.x + anchor[0] * sx + tilt * 16, base.y + anchor[1] * sy];
        const end = fr.x > s0[0] + 20 ? [fr.x, HM.clamp(s0[1], fr.y + 24, fr.y + fr.h - 24)] : [HM.clamp(s0[0], fr.x + 24, fr.x + fr.w - 24), fr.y];
        const k = reduce ? 1 : HM.clamp(rise * 1.4 - .3);
        threadSvg(thread, `M${s0[0].toFixed(1)},${s0[1].toFixed(1)} L${HM.lerp(s0[0], end[0], k).toFixed(1)},${HM.lerp(s0[1], end[1], k).toFixed(1)}`, sw, sh);
      }
      H9.log.world = rise;
    }
    const raise = () => { raised = true; tween('doors-rise', 1500, k => { rise = k; apply(); }); };
    if (!reduce) H9.visible(fig, v => { if (v && !raised) raise(); }, {threshold: .3});
    if (!reduce && matchMedia('(pointer: fine)').matches) {
      // parallax: the pointer sets a target; a critically damped follow moves depth groups (near more than far)
      const follow = (now, dt) => { tilt += (tiltT - tilt) * (1 - Math.exp(-dt * 7)); apply(); if (Math.abs(tiltT - tilt) < .002) { tilt = tiltT; apply(); return false; } return true; };
      fig.addEventListener('pointermove', e => { const r = fig.getBoundingClientRect(); tiltT = HM.clamp((e.clientX - r.left) / r.width) * 2 - 1; H9.loop.run('doors-tilt', follow); });
      fig.addEventListener('pointerleave', () => { tiltT = 0; H9.loop.run('doors-tilt', follow); });
    }
    const btn = sec.querySelector('[data-ctl="measure"]');
    if (btn) btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      btn.querySelector('span').textContent = on ? (zh ? '收起放樣線' : 'Hide the setting-out lines') : (zh ? '放樣丈量' : 'Measure the frames');
      if (!raised) { rise = 1; raised = true; }
      const from = measure;
      tween('doors-measure', 1800, k => { measure = HM.lerp(from, on ? 1 : 0, HM.ease(k)); apply(); });
      if (state) state.textContent = on
        ? (zh ? '量過才看得出來：每一道門框都比前一道窄約兩成。越往裡，通道越窄。' : 'Measured, it shows: each frame is about a fifth narrower than the one before. The way in gets narrower.')
        : (zh ? '門框看起來越來越小。是距離，還是門本來就越來越窄？' : 'The frames look smaller and smaller. Is it distance, or are the doors really narrower?');
    });
    build(); onResize(fig, build); H9.onLayout(() => { cacheGeo(); apply(); });
    window.H9.doors = {get rise() { return rise; }, get measure() { return measure; }};
  }

  const idleQ = [], idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  const pump = dl => { if (dl && dl.timeRemaining && dl.timeRemaining() < 10 && !dl.didTimeout) { idle(pump, {timeout: 4000}); return; } const job = idleQ.shift(); if (job) { job(); idle(pump, {timeout: 4000}); } }; // only in real idle time
  const lazy = (sel, fn) => { const el = document.querySelector(sel); if (!el) return; if (reduce) { fn(); return; } let done = false; const once = () => { if (!done) { done = true; fn(); } }; H9.visible(el, v => { if (v) once(); }, {margin: '900px 0px'}); idleQ.push(once); };
  const start = () => { lazy('.strata', words); lazy('.suture', art); lazy('.night', life); lazy('.doors', world); if (!reduce) setTimeout(() => idle(pump, {timeout: 2500}), 600); };
  (document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]) : Promise.resolve()).then(start);
})();
