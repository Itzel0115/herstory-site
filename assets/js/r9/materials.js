(() => {
  'use strict';
  const HM = window.HM = {};

  HM.rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 982451653); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967295; };
  HM.vnoise = (x, y, s = 0) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  HM.fbm = (x, y, s = 0, o = 4) => { let f = 0, amp = .5, fr = 1, n = 0; for (let i = 0; i < o; i++) { f += amp * HM.vnoise(x * fr, y * fr, s + i * 17); n += amp; fr *= 2; amp *= .5; } return f / n; };
  HM.lerp = (a, b, t) => a + (b - a) * t;
  HM.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  HM.ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  HM.span = (p, a, b) => HM.clamp((p - a) / (b - a));

  const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  HM.rgb = (c, a = 1) => { const [r, g, b] = Array.isArray(c) ? c : hex(c); return a === 1 ? `rgb(${r|0},${g|0},${b|0})` : `rgba(${r|0},${g|0},${b|0},${a})`; };
  HM.shade = (c, k) => { const v = Array.isArray(c) ? c : hex(c); return v.map(x => k >= 0 ? x + (255 - x) * k : x * (1 + k)); };
  HM.mix = (a, b, t) => { const x = Array.isArray(a) ? a : hex(a), y = Array.isArray(b) ? b : hex(b); return x.map((v, i) => v + (y[i] - v) * t); };
  HM.pick = (r, list) => list[Math.floor(r() * list.length) % list.length];

  HM.canvas = (w, h, dpr = 1, el, {gpu = false} = {}) => {
    const c = el || document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
    const ctx = c.getContext('2d', gpu ? {} : {willReadFrequently: true});
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return {c, ctx, w, h, dpr};
  };
  HM.dpr = (cap = 1.5) => Math.min(cap, window.devicePixelRatio || 1);

  const tileCache = {};
  HM.grainTile = (seed = 3) => {
    if (tileCache[seed]) return tileCache[seed];
    const s = 192, c = document.createElement('canvas'); c.width = c.height = s;
    const ctx = c.getContext('2d', {willReadFrequently: true}), img = ctx.createImageData(s, s), r = HM.rng(seed);
    for (let i = 0; i < s * s; i++) { const v = r(), k = i * 4; const d = v < .5 ? 0 : 255; img.data[k] = img.data[k + 1] = img.data[k + 2] = d; img.data[k + 3] = Math.abs(v - .5) * 34; }
    ctx.putImageData(img, 0, 0);
    // a few wrapped fibres so the tile reads as paper, not noise
    for (let f = 0; f < 26; f++) {
      const x = r() * s, y = r() * s, a = r() * Math.PI, L = 6 + r() * 16;
      ctx.strokeStyle = r() < .5 ? 'rgba(90,70,40,.16)' : 'rgba(255,255,255,.4)'; ctx.lineWidth = .6;
      for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { ctx.beginPath(); ctx.moveTo(x + ox, y + oy); ctx.quadraticCurveTo(x + ox + Math.cos(a) * L * .5 + 2, y + oy + Math.sin(a) * L * .5 - 2, x + ox + Math.cos(a) * L, y + oy + Math.sin(a) * L); ctx.stroke(); }
    }
    return (tileCache[seed] = c);
  };
  HM.paper = (ctx, x, y, w, h, {base = '#F2ECE1', seed = 1, fibres = 1, mottle = .05} = {}) => {
    const r = HM.rng(seed);
    ctx.save();
    ctx.fillStyle = HM.rgb(base); ctx.fillRect(x, y, w, h);
    for (let i = 0; i < 14; i++) {
      const cx = x + r() * w, cy = y + r() * h, rad = (.2 + r() * .5) * Math.max(w, h);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      const dark = r() < .55;
      g.addColorStop(0, dark ? `rgba(120,95,60,${mottle * (.4 + r() * .6)})` : `rgba(255,252,244,${mottle * 1.4})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    }
    ctx.fillStyle = ctx.createPattern(HM.grainTile(seed % 5 + 1), 'repeat');
    ctx.fillRect(x, y, w, h);
    const n = Math.round(w * h / 2600 * fibres);
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const fx = x + r() * w, fy = y + r() * h, a = r() * Math.PI * 2, L = 5 + r() * 22;
      ctx.strokeStyle = r() < .6 ? `rgba(105,82,52,${.05 + r() * .09})` : `rgba(255,255,250,${.25 + r() * .3})`;
      ctx.lineWidth = .4 + r() * .6;
      ctx.beginPath(); ctx.moveTo(fx, fy);
      ctx.bezierCurveTo(fx + Math.cos(a + .6) * L * .4, fy + Math.sin(a + .6) * L * .4, fx + Math.cos(a - .5) * L * .7, fy + Math.sin(a - .5) * L * .7, fx + Math.cos(a) * L, fy + Math.sin(a) * L);
      ctx.stroke();
    }
    ctx.restore();
  };

  HM.stroke = (ctx, x, y, a, L, W, col, al, r) => {
    const n = Math.max(3, Math.min(9, Math.round(W / 1.5)));
    const nx = -Math.sin(a), ny = Math.cos(a), cu = (r() - .5) * .7;
    ctx.lineCap = 'round';
    for (let b = 0; b < n; b++) {
      const off = (b / (n - 1) - .5) * W, sx = x + nx * off, sy = y + ny * off;
      const lb = L * (.7 + r() * .3), ex = sx + Math.cos(a) * lb, ey = sy + Math.sin(a) * lb;
      const mx = (sx + ex) / 2 + nx * cu * L * .35, my = (sy + ey) / 2 + ny * cu * L * .35;
      ctx.globalAlpha = al * (.45 + r() * .55);
      ctx.strokeStyle = HM.rgb(HM.shade(col, (r() - .5) * .22));
      ctx.lineWidth = W / n * (1.3 + r() * .8);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  HM.brushField = (ctx, w, h, {seed = 1, count = 1500, colorAt, angleAt, len = [16, 60], width = [3, 12], alpha = [.6, .95], x0 = 0, y0 = 0}) => {
    const r = HM.rng(seed);
    for (let i = 0; i < count; i++) {
      const x = x0 + r() * w, y = y0 + r() * h;
      const a = angleAt ? angleAt(x, y, r) : HM.fbm(x / 260, y / 260, seed, 3) * Math.PI * 2.4;
      const col = colorAt(x, y, r);
      if (!col) continue;
      HM.stroke(ctx, x, y, a, HM.lerp(len[0], len[1], r()), HM.lerp(width[0], width[1], r()), col, HM.lerp(alpha[0], alpha[1], r()), r);
    }
  };

  HM.brushFieldChunked = async (ctx, w, h, {seed = 1, count = 1500, colorAt, angleAt, len = [16, 60], width = [3, 12], alpha = [.6, .95], x0 = 0, y0 = 0}, alive = () => true, budget = 6) => {
    const r = HM.rng(seed); let t = performance.now();
    for (let i = 0; i < count; i++) {
      const x = x0 + r() * w, y = y0 + r() * h;
      const a = angleAt ? angleAt(x, y, r) : HM.fbm(x / 260, y / 260, seed, 3) * Math.PI * 2.4;
      const col = colorAt(x, y, r);
      if (col) HM.stroke(ctx, x, y, a, HM.lerp(len[0], len[1], r()), HM.lerp(width[0], width[1], r()), col, HM.lerp(alpha[0], alpha[1], r()), r);
      if ((i & 7) === 7 && performance.now() - t > budget) { await new Promise(res => setTimeout(res, 0)); if (!alive()) return false; t = performance.now(); }
    }
    return true;
  };

  HM.catmull = pts => {
    if (pts.length < 3) return pts.length === 2 ? `M${pts[0]} L${pts[1]}` : '';
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d;
  };
  HM.catmullCanvas = (ctx, pts) => {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      ctx.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
  };

  HM.yarn = (ctx, pts, {col, w = 6, r = Math.random, shadow = true}) => {
    const path = () => { ctx.beginPath(); HM.catmullCanvas(ctx, pts); };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (shadow) { ctx.translate(1.5, 2.5); path(); ctx.strokeStyle = 'rgba(20,8,12,.35)'; ctx.lineWidth = w + 1.5; ctx.stroke(); ctx.translate(-1.5, -2.5); }
    path(); ctx.strokeStyle = HM.rgb(HM.shade(col, -.38)); ctx.lineWidth = w + 1.2; ctx.stroke();
    path(); ctx.strokeStyle = HM.rgb(col); ctx.lineWidth = w; ctx.stroke();
    ctx.setLineDash([w * .45, w * .55]); ctx.lineDashOffset = r() * w;
    path(); ctx.strokeStyle = HM.rgb(HM.shade(col, -.3), .55); ctx.lineWidth = w * .82; ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(-w * .14, -w * .18);
    path(); ctx.strokeStyle = HM.rgb(HM.shade(col, .45), .55); ctx.lineWidth = w * .22; ctx.stroke();
    ctx.restore();
  };

  HM.weave = (ctx, x, y, w, h, {warp, weft, cell = 9, r = Math.random}) => {
    for (let j = 0; j * cell < h + cell; j++) for (let i = 0; i * cell < w + cell; i++) {
      const over = (i + j) % 2 === 0, cx = x + i * cell, cy = y + j * cell;
      const base = over ? warp : weft, jitter = (r() - .5) * .12;
      const g = over ? ctx.createLinearGradient(cx, 0, cx + cell, 0) : ctx.createLinearGradient(0, cy, 0, cy + cell);
      g.addColorStop(0, HM.rgb(HM.shade(base, -.35 + jitter))); g.addColorStop(.5, HM.rgb(HM.shade(base, .12 + jitter))); g.addColorStop(1, HM.rgb(HM.shade(base, -.4 + jitter)));
      ctx.fillStyle = g; ctx.fillRect(cx, cy, cell + .5, cell + .5);
    }
  };

  HM.halftone = (ctx, x, y, w, h, {col, step = 7, angle = .26, size = () => .7}) => {
    ctx.save(); ctx.fillStyle = HM.rgb(col);
    const cx = x + w / 2, cy = y + h / 2, R = Math.hypot(w, h) / 2 + step;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    for (let v = -R; v < R; v += step) for (let u = -R; u < R; u += step) {
      const px = cx + u * ca - v * sa, py = cy + u * sa + v * ca;
      if (px < x - step || px > x + w + step || py < y - step || py > y + h + step) continue;
      const s = size((px - x) / w, (py - y) / h);
      if (s <= .02) continue;
      ctx.beginPath(); ctx.arc(px, py, step * .5 * Math.min(1.2, s), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  HM.torn = (poly, {seed = 1, amp = 5, step = 6, teeth = .5} = {}) => {
    const r = HM.rng(seed), out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step));
      const nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1);
      for (let k = 0; k < n; k++) {
        const t = k / n, d = (HM.fbm((i * 50 + t * L) / 40, i, seed, 3) - .5) * amp * 2 + (r() - .5) * amp * teeth;
        out.push([a[0] + (b[0] - a[0]) * t + nx * d, a[1] + (b[1] - a[1]) * t + ny * d]);
      }
    }
    return out;
  };
  HM.cut = (poly, {seed = 1, amp = 1.2} = {}) => HM.torn(poly, {seed, amp, step: 28, teeth: .2});
  HM.polyPath = (ctx, pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); };
  HM.edgeHairs = (ctx, pts, {r = Math.random, density = .5, col = 'rgba(252,249,240,.85)', len = 6} = {}) => {
    ctx.save(); ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < pts.length; i++) {
      if (r() > density) continue;
      const a = pts[i], b = pts[(i + 1) % pts.length], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2 + (r() - .5) * 1.4;
      const L = len * (.3 + r());
      ctx.lineWidth = .5 + r() * .7;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + Math.cos(ang) * L, a[1] + Math.sin(ang) * L); ctx.stroke();
    }
    ctx.restore();
  };
  HM.scrap = (ctx, poly, {seed = 1, base = '#F4EEE2', torn = true, draw, hairs = true, shadow = .32} = {}) => {
    const pts = torn ? HM.torn(poly, {seed, amp: 4, step: 5}) : HM.cut(poly, {seed});
    ctx.save();
    ctx.shadowColor = `rgba(20,10,10,${shadow})`; ctx.shadowBlur = 2; ctx.shadowOffsetX = 1; ctx.shadowOffsetY = 1.5;
    HM.polyPath(ctx, pts); ctx.fillStyle = HM.rgb(base); ctx.fill();
    ctx.restore();
    ctx.save(); HM.polyPath(ctx, pts); ctx.clip();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by;
    HM.paper(ctx, bx, by, bw, bh, {base, seed, fibres: .6, mottle: .04});
    if (draw) draw(ctx, {x: bx, y: by, w: bw, h: bh});
    ctx.restore();
    if (torn && hairs) HM.edgeHairs(ctx, pts, {r: HM.rng(seed + 9), density: .35, len: 4});
    return pts;
  };
})();
