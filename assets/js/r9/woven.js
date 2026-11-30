(() => {
  'use strict';
  const H9 = window.H9, HM = window.HM;
  const loom = document.querySelector('.loom');
  if (!loom || !HM || !H9) return;
  const cv = loom.querySelector('canvas'), btn = document.querySelector('.loom-ctl');
  const text = loom.dataset.text, zh = H9.zh, reduce = H9.reduce;
  const GX = 52, GY = 20;                    // membrane grid
  const START = .5, GAP = zh ? .3 : .46, G = 2600; // seconds, px/s² gravity for falling glyphs
  let w = 0, h = 0, dpr = 1, ctx = null, glyphs = [], fs = 40, clock = reduce ? 99 : 0, playing = false, visible = false, done = reduce;
  let z = new Float32Array(GX * GY), v = new Float32Array(GX * GY), load = new Float32Array(GX * GY);
  let warps = [], wefts = [], box = null, shadeCv = null, unitPx = 1;
  const font = () => zh ? `900 ${fs}px "Noto Serif TC", serif` : `italic 400 ${fs * 1.08}px "Cormorant Garamond", Georgia, serif`;

  function layout() {
    const r = loom.getBoundingClientRect(); w = Math.round(r.width); h = Math.round(r.height);
    if (!w) return false;
    dpr = HM.dpr(1.5);
    ctx = HM.canvas(w, h, dpr, cv, {gpu: true}).ctx;
    box = {l: w * .05, r: w * .95, t: h * .16, b: h * .88};
    unitPx = (box.b - box.t) * .06;       // screen px per unit of z
    fs = zh ? HM.clamp(w / 18, 24, 64) : HM.clamp(w / 24, 22, 50);
    ctx.font = font();
    const units = zh ? [...text] : text.split(/(\s+)/).filter(s => s.trim());
    const space = zh ? 0 : ctx.measureText(' ').width;
    const maxW = (box.r - box.l) * .86, lines = [[]];
    let lw = 0;
    for (const u of units) { const uw = ctx.measureText(u).width; if (lw + uw > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push({u, uw}); lw += uw + space; }
    const lh = fs * (zh ? 1.55 : 1.4), cy = (box.t + box.b) / 2 - (lines.length - 1) * lh / 2 - fs * .1;
    glyphs = []; let i = 0; const r2 = HM.rng(301);
    lines.forEach((line, li) => {
      const total = line.reduce((s, g) => s + g.uw, 0) + space * (line.length - 1);
      let x = (w - total) / 2;
      line.forEach(g => { glyphs.push({u: g.u, x: x + g.uw / 2, y: cy + li * lh, w: g.uw, t: START + i * GAP + (r2() - .5) * .08, drift: (r2() - .5) * 50, spin: (r2() - .5) * .7, landed: false}); x += g.uw + space; i++; });
    });
    // threads: irregular spacing, per-thread thickness (slub), colour and crimp phase
    const rt = HM.rng(311), tone = () => null;
    warps = []; let x = box.l, k = 0;
    while (x <= box.r) { warps.push({x, wd: 1.7 + rt() * 1.3, col: tone(k) || HM.mix([126, 96, 64], [158, 124, 86], rt()), ph: rt() * 6.3, k}); x += 5.2 + rt() * 2.6; k++; }
    wefts = []; let y = box.t; k = 0;
    while (y <= box.b) { wefts.push({y, wd: 2.2 + rt() * 2, col: HM.mix([206, 188, 156], [230, 216, 188], rt()), ph: rt() * 6.3, k}); y += 5.8 + rt() * 3; k++; }
    const bands = [[3, [201, 102, 126]], [4, [74, 90, 154]], [5, [217, 162, 58]]];
    for (const [k2, col] of bands) { if (wefts[k2]) wefts[k2].col = col; const m = wefts.length - 1 - k2; if (wefts[m]) wefts[m].col = col; }
    shadeCv = document.createElement('canvas'); shadeCv.width = GX; shadeCv.height = GY;
    buildCloth();
    return true;
  }

  let cloth = null, clothPts = null;
  function buildCloth() {
    const M = 26, W2 = box.r - box.l + 2 * M, H2 = box.b - box.t + 2 * M, tk = dpr;
    const c = document.createElement('canvas'); c.width = Math.ceil(W2 * tk); c.height = Math.ceil(H2 * tk);
    const g = c.getContext('2d', {willReadFrequently: true}); g.setTransform(tk, 0, 0, tk, -(box.l - M) * tk, -(box.t - M) * tk);
    g.fillStyle = '#4E3D2C'; g.fillRect(box.l, box.t, box.r - box.l, box.b - box.t);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const pass = (pts, col, wd, dash, off) => {
      g.beginPath(); for (let k = 0; k < pts.length; k += 2) k ? g.lineTo(pts[k], pts[k + 1]) : g.moveTo(pts[k], pts[k + 1]);
      g.setLineDash([]); g.strokeStyle = HM.rgb(HM.shade(col, -.45), .22); g.lineWidth = wd + 2.2; g.stroke(); // fuzz
      g.strokeStyle = HM.rgb(HM.shade(col, -.22), .95); g.lineWidth = wd; g.stroke();                          // body
      g.setLineDash([dash * .58, dash * 1.42]); g.lineDashOffset = off; g.strokeStyle = HM.rgb(HM.shade(col, .12), .8); g.lineWidth = wd * .8; g.stroke(); // over-crossings lit
      g.setLineDash([]);
    };
    const avgWeft = (box.b - box.t) / Math.max(1, wefts.length - 1), avgWarp = (box.r - box.l) / Math.max(1, warps.length - 1);
    for (const th of warps) { const pts = [], n = 60; for (let s = 0; s <= n; s++) { const y0 = HM.lerp(box.t, box.b, s / n); pts.push(th.x + Math.sin(y0 * .7 + th.ph) * .4 + Math.sin(y0 * .021 + th.ph) * 1.2, y0); } pass(pts, th.col, th.wd, avgWeft, th.k % 2 ? avgWeft : 0); }
    for (const th of wefts) { const pts = [], n = 104; for (let s = 0; s <= n; s++) { const x0 = HM.lerp(box.l, box.r, s / n); pts.push(x0, th.y + Math.sin(x0 * .55 + th.ph) * .45 + Math.sin(x0 * .013 + th.ph) * 1.4); } pass(pts, th.col, th.wd, avgWarp, th.k % 2 ? avgWarp : 0); }
    g.strokeStyle = 'rgba(217,185,138,.35)'; g.lineWidth = .8; // fringe at the selvedges
    for (const th of wefts) { if (th.k % 2) continue; for (const [x, s] of [[box.l, -1], [box.r, 1]]) { g.beginPath(); g.moveTo(x, th.y); g.quadraticCurveTo(x + s * 10, th.y + 4, x + s * (14 + (th.k % 3) * 4), th.y + 10); g.stroke(); } }
    const cw = 16, chh = 30, nx = Math.ceil(W2 / cw), ny = Math.ceil(H2 / chh);
    cloth = {src: c, M, k: tk, cw, chh, nx, ny}; clothPts = new Float32Array((nx + 1) * (ny + 1) * 2);
    const mine = cloth;
    if (window.createImageBitmap) createImageBitmap(c).then(bm => { if (cloth === mine) { cloth.src = bm; c.width = c.height = 0; } }).catch(() => {});
  }

  const idx = (i, j) => j * GX + i;
  function field(px, py) { // bilinear z at screen point
    const u = HM.clamp((px - box.l) / (box.r - box.l)) * (GX - 1), t = HM.clamp((py - box.t) / (box.b - box.t)) * (GY - 1);
    const i = Math.min(GX - 2, Math.floor(u)), j = Math.min(GY - 2, Math.floor(t)), a = u - i, b = t - j;
    return (z[idx(i, j)] * (1 - a) + z[idx(i + 1, j)] * a) * (1 - b) + (z[idx(i, j + 1)] * (1 - a) + z[idx(i + 1, j + 1)] * a) * b;
  }
  function stamp(arr, px, py, amount, rx, ry) { // add a Gaussian at a screen point
    const ci = (px - box.l) / (box.r - box.l) * (GX - 1), cj = (py - box.t) / (box.b - box.t) * (GY - 1);
    for (let j = 1; j < GY - 1; j++) for (let i = 0; i < GX; i++) { const dx = (i - ci) / rx, dy = (j - cj) / ry, e = Math.exp(-(dx * dx + dy * dy)); if (e > .01) arr[idx(i, j)] += amount * e; }
  }
  function simulate(dt) {
    const sub = 6, h2 = dt / sub, c2 = 900, damp = 3.2, sag = .5;
    for (let s = 0; s < sub; s++) {
      for (let j = 1; j < GY - 1; j++) for (let i = 0; i < GX; i++) {
        const k = idx(i, j), l = i > 0 ? z[k - 1] : z[k] * .6, r = i < GX - 1 ? z[k + 1] : z[k] * .6; // selvedges are looser than the bars
        const lap = (l + r - 2 * z[k]) * 1.0 + (z[k - GX] + z[k + GX] - 2 * z[k]) * 2.4;
        v[k] += (c2 * lap / 100 - damp * v[k] + (load[k] + sag) * .6) * h2;
      }
      for (let k = GX; k < GX * (GY - 1); k++) z[k] += v[k] * h2;
    }
  }
  function settleStatic() { // final state: solve the sag directly (many quiet steps), no ringing
    v.fill(0);
    for (let n = 0; n < 900; n++) { simulate(1 / 60); for (let k = 0; k < v.length; k++) v[k] *= .8; }
  }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#1E1A15'; ctx.fillRect(0, 0, w, h);
    // the two bars the cloth hangs from
    for (const y of [box.t - 10, box.b + 10]) { const g = ctx.createLinearGradient(0, y - 5, 0, y + 5); g.addColorStop(0, '#6B4E2E'); g.addColorStop(.5, '#B08A5A'); g.addColorStop(1, '#4A3420'); ctx.fillStyle = g; ctx.fillRect(box.l - 18, y - 5, box.r - box.l + 36, 10); }
    // the cloth: a rest-state texture drawn through a deforming mesh (vertical sag + sideways pull toward dents)
    if (cloth) {
      const {src, M, k: tk, cw, chh, nx, ny} = cloth, x0 = box.l - M, y0 = box.t - M;
      const P = clothPts; // displaced grid points
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const x = x0 + i * cw, y = y0 + j * chh, o = (j * (nx + 1) + i) * 2;
        const dz = (field(x + 6, y) - field(x - 6, y)) / 12;
        P[o] = x - dz * unitPx * 6; P[o + 1] = y + field(x, y) * unitPx;
      }
      const ov = .7;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const o = (j * (nx + 1) + i) * 2, r = o + 2, d2 = o + (nx + 1) * 2;
        ctx.setTransform(dpr * (P[r] - P[o]) / cw, dpr * (P[r + 1] - P[o + 1]) / cw, dpr * (P[d2] - P[o]) / chh, dpr * (P[d2 + 1] - P[o + 1]) / chh, dpr * P[o], dpr * P[o + 1]);
        ctx.drawImage(src, i * cw * tk, j * chh * tk, (cw + ov) * tk, (chh + ov) * tk, 0, 0, cw + ov, chh + ov);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    // slope shading: the far side of every dent darkens (light from above)
    const sc = shadeCv.getContext('2d'), img = sc.createImageData(GX, GY), d = img.data;
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      const k = idx(i, j), up = j > 0 ? z[k - GX] : z[k], dn = j < GY - 1 ? z[k + GX] : z[k], sl = (up - dn) * 1.6 + z[k] * .05;
      const o = k * 4; d[o] = 18; d[o + 1] = 12; d[o + 2] = 6; d[o + 3] = HM.clamp(sl * 60, 0, 120);
    }
    sc.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(shadeCv, box.l, box.t, box.r - box.l, box.b - box.t + 2);
    // glyphs: fall under gravity, strike, then ride the cloth (they sink and tilt with it)
    ctx.font = font(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const g of glyphs) {
      const tt = t - g.t; if (tt < 0) continue;
      const surf = g.y + field(g.x, g.y) * unitPx;
      const y = Math.min(-fs + .5 * G * tt * tt, surf), landed = y >= surf;
      const fallK = HM.clamp(1 - (surf - y) / (surf + fs));
      const slope = landed ? Math.atan2(field(g.x + g.w * .4, g.y) - field(g.x - g.w * .4, g.y), g.w * .8 / unitPx) * .6 : g.spin * (1 - fallK);
      const x = landed ? g.x : g.x + g.drift * (1 - fallK);
      if (landed) { const sh = ctx.createRadialGradient(x, surf + fs * .25, 1, x, surf + fs * .25, g.w * .7); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(x - g.w, surf - fs * .2, g.w * 2, fs * .9); }
      ctx.save(); ctx.translate(x, y - fs * .22); ctx.rotate(slope); ctx.globalAlpha = Math.min(1, tt * 4);
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText(g.u, 1.5, 2.5);
      ctx.fillStyle = landed ? '#F6EBD6' : '#F2ECE1'; ctx.fillText(g.u, 0, 0);
      ctx.restore();
    }
    const end = glyphs.length ? glyphs[glyphs.length - 1].t + 2.8 : 0;
    H9.log.woven = Math.min(1, t / end);
    return t > end;
  }
  function landings(t) { // a glyph strikes the cloth: impulse now, weight from now on
    for (const g of glyphs) {
      if (g.landed) continue;
      const tt = t - g.t; if (tt < 0) continue;
      const surf = g.y + field(g.x, g.y) * unitPx;
      if (-fs + .5 * G * tt * tt >= surf) {
        g.landed = true;
        const speed = G * tt / 1000;
        stamp(v, g.x, g.y, speed * 5, Math.max(1.2, g.w / (box.r - box.l) * GX * .45), 1.5);
        stamp(load, g.x, g.y, 1.6, Math.max(1, g.w / (box.r - box.l) * GX * .4), 1.2);
      }
    }
  }
  function reset() { z.fill(0); v.fill(0); load.fill(0); glyphs.forEach(g => { g.landed = false; }); }
  function finalState() { reset(); glyphs.forEach(g => { g.landed = true; stamp(load, g.x, g.y, 1.6, Math.max(1, g.w / (box.r - box.l) * GX * .4), 1.2); }); settleStatic(); draw(99); }

  const tick = (now, dt) => {
    if (!visible) return false;          // paused off-screen; resumes on return
    clock += dt;
    const t0 = performance.now();
    landings(clock); simulate(dt);
    const t1 = performance.now();
    const fin = draw(clock);
    H9.stats.wovenSimMs = (H9.stats.wovenSimMs || 0) + t1 - t0; H9.stats.wovenDrawMs = (H9.stats.wovenDrawMs || 0) + performance.now() - t1;
    H9.stats.wovenDraws = (H9.stats.wovenDraws || 0) + 1;
    if (fin) { playing = false; done = true; return false; }
    return true;
  };
  function replay() { if (reduce) { finalState(); return; } reset(); clock = 0; playing = true; done = false; if (visible) H9.loop.run('woven', tick); }
  function init() {
    if (!layout()) return;
    if (reduce || done) { finalState(); return; }
    reset(); simulate(1 / 60); draw(clock);
  }
  // build the cloth when it is about to be seen, or earlier in idle time after load — never inside a scroll
  const near = new Promise(r => { if (reduce) { r(); return; } H9.visible(loom, v => { if (v) r(); }, {margin: '900px 0px'}); setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 200)))(r, {timeout: 3000}), 800); });
  Promise.all([H9.fonts([[font()]]), near]).then(() => {
    init();
    let started = false;
    H9.visible(loom, v2 => {
      visible = v2;
      if (visible && !started && !reduce) { started = true; replay(); }
      else if (visible && playing) H9.loop.run('woven', tick);
    }, {threshold: .35});
    let lastW = w;
    new ResizeObserver(() => { const r = loom.getBoundingClientRect(); if (Math.abs(r.width - lastW) < 2) return; lastW = r.width; layout(); if (playing) { reset(); clock = 0; } else finalState(); }).observe(loom);
  });
  if (btn) { if (reduce) btn.hidden = true; btn.addEventListener('click', replay); }
  window.H9.woven = {replay, get clock() { return clock; }, get glyphs() { return glyphs.length; }, get done() { return done; }};
})();
