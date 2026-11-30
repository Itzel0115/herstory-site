(() => {
  'use strict';
  const H9 = window.H9, HM = window.HM;
  const sec = document.querySelector('.folio');
  if (!sec || !HM || !H9) return;
  const $ = s => sec.querySelector(s);
  const stage = $('.fo-stage'), box = $('.fo-bookbox'), baseCv = $('.fo-base'), cv = $('.fo-canvas'), svg = $('.fo-thread'), btn = $('.fo-toggle');
  const content = $('.fo-content');
  const reduce = H9.reduce, NS = 'http://www.w3.org/2000/svg', PI = Math.PI;
  document.documentElement.classList.add('fo-live');
  if (reduce) sec.classList.add('fo-static');

  const MAT = {
    cover: {k: 26, c: 9.6, drag: .05, sag: .015, flutter: 0, fq: 0, curl: .035, bounce: .2},
    words: {k: 58, c: 8.8, drag: .62, sag: .36, flutter: .11, fq: 12, curl: .1, bounce: .06},
    art: {k: 44, c: 12.8, drag: .09, sag: .04, flutter: 0, fq: 0, curl: .012, bounce: .24},
    life: {k: 14, c: 5.2, drag: 1.05, sag: .85, flutter: .06, fq: 4.5, curl: 0, bounce: .03},
  };
  const WIN = {cover: [.02, .24], words: [.2, .44], art: [.38, .62], life: [.54, .8]};
  const LINES = [.78, .92], THREAD = [.84, .98];
  const N = 34; // slices per leaf

  let W = 0, H = 0, mode = 'wide', dpr = 1, tdpr = 1, ctx = null, G = null, leaves = [], world = null, shadowCv = null, blockCv = null;
  let p = reduce ? 1 : 0, start = 0, span = 1, inView = true, dirty = true;
  let manual = reduce ? 1 : 0, mFrom = 0, mTo = 0, mT0 = 0;
  let lines = reduce ? 1 : 0, thread = reduce ? 1 : 0;
  const sp = (x, a, b) => HM.clamp((x - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);

  function tex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * tdpr)); c.height = Math.max(1, Math.round(h * tdpr));
    const g = c.getContext('2d', {willReadFrequently: true}); g.setTransform(tdpr, 0, 0, tdpr, 0, 0);
    draw(g, w, h);
    return c;
  }
  function marble(g, w, h, seed) {
    // broad 'stone and wave' marbling: two low-frequency warps, few colours, crisp boundaries with dark veins
    const s = 1.5, cw = Math.ceil(w / s), ch = Math.ceil(h / s);
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const m = c.getContext('2d', {willReadFrequently: true}), img = m.createImageData(cw, ch), d = img.data;
    const pal = [[163, 18, 58], [240, 226, 200], [43, 46, 158], [232, 150, 170], [246, 236, 214], [196, 140, 52], [110, 18, 56], [240, 226, 200]];
    const sc = 1.6 / Math.max(w, 1) * 300;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const X = x * s / 300 * sc * 1.1, Y = y * s / 300 * sc * 1.1;
      const wx = HM.fbm(X * .7, Y * .7, seed, 3), wy = HM.fbm(X * .7 + 5.2, Y * .7 + 1.3, seed + 7, 3);
      const v = Y * .55 + 1.25 * HM.fbm(X * .9 + 2.2 * wx, Y * .9 + 2.2 * wy, seed + 13, 3) + .025 * Math.sin(X * 60 + wy * 4);
      const f = ((v * 1.6) % 1 + 1) % 1 * pal.length, i = Math.floor(f), t = f - i;
      const a = pal[i], b = pal[(i + 1) % pal.length], k = smooth(HM.clamp((t - .84) / .16));
      let r = a[0] + (b[0] - a[0]) * k, gg = a[1] + (b[1] - a[1]) * k, bb = a[2] + (b[2] - a[2]) * k;
      const vein = 1 - .42 * Math.max(0, 1 - Math.abs(t - .95) / .025); r *= vein; gg *= vein; bb *= vein;
      const o = (y * cw + x) * 4; d[o] = r; d[o + 1] = gg; d[o + 2] = bb; d[o + 3] = 255;
    }
    m.putImageData(img, 0, 0);
    g.save(); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); g.restore();
    // fine paper grain over the colour
    g.save(); g.fillStyle = g.createPattern(HM.grainTile(2), 'repeat'); g.fillRect(0, 0, w, h); g.restore();
  }
  const gutter = (g, w, h, side) => { // soft shadow toward the binding (side: 'left' or 'right' edge)
    const x0 = side === 'left' ? 0 : w, x1 = side === 'left' ? w * .16 : w * .84;
    const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(60,40,20,.26)'); gr.addColorStop(.35, 'rgba(60,40,20,.08)'); gr.addColorStop(1, 'rgba(60,40,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  };
  function tab(g, x, y, tw, th, col, ink, label, side) {
    const r = Math.min(6, tw * .25);
    g.save();
    g.shadowColor = 'rgba(30,20,10,.25)'; g.shadowBlur = 1.5; g.shadowOffsetX = side === 'right' ? 1 : -1; g.shadowOffsetY = 1;
    g.beginPath();
    if (side === 'right') { g.moveTo(x, y); g.lineTo(x + tw - r, y); g.quadraticCurveTo(x + tw, y, x + tw, y + r); g.lineTo(x + tw, y + th - r); g.quadraticCurveTo(x + tw, y + th, x + tw - r, y + th); g.lineTo(x, y + th); }
    else { g.moveTo(x + tw, y); g.lineTo(x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.lineTo(x, y + th - r); g.quadraticCurveTo(x, y + th, x + r, y + th); g.lineTo(x + tw, y + th); }
    g.closePath(); g.fillStyle = col; g.fill(); g.restore();
    g.save(); g.beginPath(); g.rect(x, y, tw, th); g.clip(); HM.paper(g, x, y, tw, th, {base: col, seed: 9, fibres: .3, mottle: .05}); g.restore();
    g.save(); g.translate(x + tw * (side === 'right' ? .78 : .22), y + th / 2); g.rotate(PI / 2);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${Math.max(8, Math.min(tw * .26, th / 7.2)).toFixed(1)}px Bahnschrift, Arial, sans-serif`;
    g.fillText(label, 0, 0);
    g.restore();
  }
  function body(g, w, h, side, edge, seed) {
    const pts = side === 'right'
      ? [[0, 1], [w, 1], [w, h - 1], [0, h - 1]]
      : [[0, 1], [w, 1], [w, h - 1], [0, h - 1]];
    const r = HM.rng(seed), out = [];
    // only the fore-edge is irregular; spine, head and tail stay straight
    const amp = edge === 'deckle' ? 3.2 : edge === 'fray' ? 1.6 : .6;
    const n = Math.round(h / 5);
    if (side === 'right') { out.push([0, 1]); for (let i = 0; i <= n; i++) { const y = 1 + (h - 2) * i / n; out.push([w - amp - (HM.fbm(y / 22, 1, seed, 3) - .5) * amp * 2 - r() * amp * .6, y]); } out.push([0, h - 1]); }
    else { out.push([w, 1]); for (let i = 0; i <= n; i++) { const y = 1 + (h - 2) * i / n; out.push([amp + (HM.fbm(y / 22, 1, seed, 3) - .5) * amp * 2 + r() * amp * .6, y]); } out.push([w, h - 1]); }
    void pts;
    return out;
  }

  function buildTextures() {
    const {Lc, Ll, tab: tw, Hp} = G, th = Hp * .13;
    const tabsY = {words: Hp * .07, art: Hp * .27, life: Hp * .47, world: Hp * .67};
    const T = {};
    T.cover = {
      len: Lc,
      front: tex(Lc, Hp, (g, w, h) => {
        marble(g, w, h, 2026);
        // quarter binding: dark book-cloth spine and two corners
        const sw = w * .085;
        g.fillStyle = '#2E2421'; g.fillRect(0, 0, sw, h);
        HM.weave(g, 0, 0, sw, h, {warp: '#3A2C28', weft: '#2A201D', cell: 3, r: HM.rng(4)});
        g.fillStyle = 'rgba(255,240,220,.12)'; g.fillRect(sw - 1.5, 0, 1.5, h);
        for (const [cy, s] of [[0, 1], [h, -1]]) { g.beginPath(); g.moveTo(w, cy); g.lineTo(w - w * .2, cy); g.lineTo(w, cy + s * w * .2); g.closePath(); g.fillStyle = '#2E2421'; g.fill(); }
        // pasted catalogue label
        const lx = w * .3, ly = h * .24, lw = w * .5, lh = h * .17;
        g.save(); g.shadowColor = 'rgba(20,10,10,.3)'; g.shadowBlur = 2; g.shadowOffsetY = 1; g.fillStyle = '#F4ECDC'; g.fillRect(lx, ly, lw, lh); g.restore();
        HM.paper(g, lx, ly, lw, lh, {base: '#F4ECDC', seed: 31, fibres: .5, mottle: .04});
        g.strokeStyle = '#1B1915'; g.lineWidth = 1.2; g.strokeRect(lx + 5, ly + 5, lw - 10, lh - 10); g.lineWidth = .6; g.strokeRect(lx + 8, ly + 8, lw - 16, lh - 16);
        g.fillStyle = '#1B1915'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `700 ${(lw * .13).toFixed(1)}px Bahnschrift, Arial, sans-serif`; g.fillText('HERSTORY', lx + lw / 2, ly + lh * .42);
        g.font = `italic 400 ${(lw * .085).toFixed(1)}px "Cormorant Garamond", Georgia, serif`; g.fillText('Archive  ·  I – IV', lx + lw / 2, ly + lh * .72);
        // light sheen and worn edges
        const sh = g.createLinearGradient(0, 0, w, h); sh.addColorStop(0, 'rgba(255,250,240,.12)'); sh.addColorStop(.5, 'rgba(255,250,240,0)'); sh.addColorStop(1, 'rgba(30,10,10,.12)');
        g.fillStyle = sh; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(40,20,10,.35)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
      }),
      back: tex(Lc, Hp, (g, w, h) => { // inside of the cover as it lies on the left: endpaper, marbled turn-ins, spine at the right
        const t = w * .05;
        marble(g, w, h, 2026);
        g.fillStyle = '#EFE6D3'; g.fillRect(t, t, w - t - w * .02, h - 2 * t);
        HM.paper(g, t, t, w - t - w * .02, h - 2 * t, {base: '#EFE6D3', seed: 32, fibres: .8, mottle: .05});
        g.strokeStyle = 'rgba(120,100,70,.06)'; g.lineWidth = 1; // laid lines
        for (let y = t + 3; y < h - t; y += 3.2) { g.beginPath(); g.moveTo(t, y); g.lineTo(w - w * .02, y); g.stroke(); }
        g.strokeStyle = 'rgba(120,100,70,.09)'; for (let x = t + 22; x < w; x += 46) { g.beginPath(); g.moveTo(x, t); g.lineTo(x, h - t); g.stroke(); }
        g.fillStyle = '#2E2421'; g.fillRect(w - w * .02, 0, w * .02, h);
        gutter(g, w, h, 'right');
      }),
    };
    const wordsBody = (g, w, h, mirror) => {
      const base = mirror ? '#F1E9D6' : '#EDE3CB';
      const pts = body(g, w, h, mirror ? 'left' : 'right', 'deckle', 41);
      g.save(); HM.polyPath(g, pts); g.clip();
      HM.paper(g, 0, 0, w, h, {base, seed: 42, fibres: 1.6, mottle: .07});
      const ink = mirror ? 'rgba(91,58,34,.07)' : 'rgba(91,58,34,.2)';
      g.strokeStyle = ink; g.lineWidth = 1;
      const c0 = w * .1, c1 = w * .9, n = 11;
      for (let i = 0; i <= n; i++) { const x = mirror ? w - (c0 + (c1 - c0) * i / n) : c0 + (c1 - c0) * i / n; g.beginPath(); g.moveTo(x, h * .08); g.lineTo(x, h * .9); g.stroke(); }
      g.beginPath(); g.moveTo(mirror ? w - c0 : c0, h * .08); g.lineTo(mirror ? w - c1 : c1, h * .08); g.stroke();
      if (!mirror) {
        // ink washes and a tide-line: traces of use, no writing
        const r = HM.rng(43);
        for (let i = 0; i < 22; i++) HM.stroke(g, w * (.6 + r() * .25), h * (.62 + r() * .1), -.3 + r() * .4, 24 + r() * 30, 10 + r() * 10, HM.mix('#6B4A2A', '#8A6A45', r()), .03 + r() * .035, r);
        g.strokeStyle = 'rgba(140,100,50,.18)'; g.lineWidth = 2; g.beginPath(); g.ellipse(w * .3, h * .34, w * .12, h * .06, .2, 0, PI * 2); g.stroke();
        // a pasted reading slip
        g.save(); g.translate(w * .48, h * .82); g.rotate(-.025);
        HM.scrap(g, [[-w * .3, -h * .04], [w * .3, -h * .045], [w * .29, h * .045], [-w * .3, h * .04]], {seed: 44, torn: false, base: '#F7F2E6', draw: (c, b) => { c.strokeStyle = 'rgba(43,53,80,.3)'; c.lineWidth = .8; for (let y = b.y + 8; y < b.y + b.h - 3; y += 7) { c.beginPath(); c.moveTo(b.x + 6, y); c.lineTo(b.x + b.w - 6, y); c.stroke(); } }});
        g.restore();
      }
      // fold crease
      const fy = h * .41, fg = g.createLinearGradient(0, fy - 9, 0, fy + 9); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(.48, 'rgba(90,70,40,.15)'); fg.addColorStop(.52, 'rgba(255,255,250,.5)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = fg; g.fillRect(0, fy - 9, w, 18);
      gutter(g, w, h, mirror ? 'right' : 'left');
      g.restore();
      g.strokeStyle = 'rgba(150,130,100,.5)'; g.lineWidth = .7; HM.polyPath(g, pts); g.stroke();
    };
    let painting = null;
    const paint = (w, h) => {
      if (painting) return painting;
      const P = {verm: '#D8341F', carmine: '#A3123A', rose: '#E58FA5', coral: '#F0694A', wine: '#6E1238', blush: '#F3B8B5', ultra: '#2B2E9E', gold: '#D9A23A'};
      painting = tex(w, h, (g) => {
        g.fillStyle = P.carmine; g.fillRect(0, 0, w, h);
        const pal = [P.carmine, P.rose, P.coral, P.wine, P.blush, P.verm, P.rose];
        HM.brushField(g, w, h, {seed: 191, count: Math.round(w * h / 110), colorAt: (x, y, r) => r() < .03 ? P.gold : pal[Math.floor(HM.clamp(HM.fbm(x / 140, y / 140, 3, 3) * 1.15 + (r() - .5) * .25) * (pal.length - 1))], angleAt: (x, y) => -.9 + HM.fbm(x / 260, y / 260, 2, 2) * 1.8, len: [12, 46], width: [3, 10]});
      });
      return painting;
    };
    const artFront = (g, w, h) => {
      const pts = body(g, w, h, 'right', 'cut', 51);
      g.save(); HM.polyPath(g, pts); g.clip();
      HM.paper(g, 0, 0, w, h, {base: '#EFE6D8', seed: 52, fibres: .6, mottle: .05});
      const px = w * .09, py = h * .07, pw = w * .8, ph = h * .74;
      g.drawImage(paint(pw, ph), px, py, pw, ph);
      // collage crossing the painting's edge
      g.save(); g.translate(px + pw * .82, py + ph * .2);
      HM.scrap(g, [[-pw * .22, -pw * .01], [pw * .01, -pw * .22], [pw * .22, -pw * .01], [pw * .01, pw * .21]], {seed: 53, torn: false, base: '#EFE7DA', draw: (c, b) => { c.save(); c.beginPath(); c.arc(0, 0, pw * .17, 0, PI * 2); c.clip(); HM.halftone(c, -pw * .18, -pw * .18, pw * .36, pw * .36, {col: '#2B2E9E', step: 4.5, angle: .3, size: (u, v) => .35 + .8 * Math.hypot(u - .3, v - .3)}); c.restore(); }});
      g.restore();
      g.save(); g.translate(px + pw * .05, py + ph * .9); g.rotate(-.32);
      HM.scrap(g, [[-pw * .3, -h * .018], [pw * .32, -h * .02], [pw * .31, h * .018], [-pw * .3, h * .02]], {seed: 54, torn: false, base: '#1B1915', shadow: .4});
      g.restore();
      g.save(); g.translate(px + pw * .2, py + ph * .14); g.rotate(.18);
      HM.scrap(g, [[-pw * .14, -ph * .06], [pw * .15, -ph * .055], [pw * .13, ph * .065], [-pw * .15, ph * .06]], {seed: 55, base: '#F3B8B5', draw: (c, b) => HM.halftone(c, b.x, b.y, b.w, b.h, {col: '#A3123A', step: 4, angle: .78, size: (u, v) => v * .9})});
      g.restore();
      const r = HM.rng(56);
      for (let i = 0; i < 16; i++) { const x = px + r() * pw * 1.05, y = py + r() * ph, s = 2 + r() * 6; g.fillStyle = r() < .5 ? '#E8C468' : '#C9952E'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s * .3); g.lineTo(x + s * .6, y + s); g.lineTo(x - s * .2, y + s * .6); g.closePath(); g.fill(); }
      g.strokeStyle = 'rgba(27,25,21,.35)'; g.lineWidth = .7; g.beginPath(); g.moveTo(px, py + ph + 14); g.lineTo(px + pw * .34, py + ph + 14); g.stroke();
      gutter(g, w, h, 'left');
      g.restore();
    };
    const artBack = (g, w, h) => {
      const pts = body(g, w, h, 'left', 'cut', 51);
      g.save(); HM.polyPath(g, pts); g.clip();
      HM.paper(g, 0, 0, w, h, {base: '#E8DDCC', seed: 57, fibres: .6, mottle: .06});
      const r = HM.rng(58); // paint that bled through the card, mirrored
      for (let i = 0; i < 26; i++) { const x = w * (.15 + r() * .7), y = h * (.1 + r() * .7); const gr = g.createRadialGradient(x, y, 0, x, y, 8 + r() * 26); gr.addColorStop(0, 'rgba(163,18,58,.07)'); gr.addColorStop(1, 'rgba(163,18,58,0)'); g.fillStyle = gr; g.fillRect(x - 40, y - 40, 80, 80); }
      g.strokeStyle = 'rgba(27,25,21,.3)'; g.lineWidth = .7; g.beginPath(); g.moveTo(w * .55, h * .9); g.lineTo(w * .86, h * .9); g.stroke();
      gutter(g, w, h, 'right');
      g.restore();
    };
    const lifeFront = (g, w, h) => {
      const pts = body(g, w, h, 'right', 'fray', 61);
      g.save(); HM.polyPath(g, pts); g.clip();
      HM.weave(g, 0, 0, w, h, {warp: '#1B4A3F', weft: '#123228', cell: Math.max(4, w / 70), r: HM.rng(62)});
      // a slow rose fold across the lower third
      const r = HM.rng(63), cloth = ['#E58FA5', '#F3B8B5', '#C9667E', '#8E2E4E', '#F6D2CC'];
      for (let k = 0; k < 70; k++) {
        const off = (k / 70 - .5) * h * .13, col = cloth[Math.floor(HM.clamp(.5 + Math.sin(k / 6) * .5 + (r() - .5) * .2) * (cloth.length - 1))];
        g.strokeStyle = HM.rgb(col, .5 + r() * .4); g.lineWidth = .8 + r() * 1.8; g.beginPath();
        for (let x = -10; x <= w + 10; x += 10) { const y = h * .76 + off + Math.sin(x / w * 4.2 + k * .02) * h * .035; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.stroke();
      }
      // gold tally stitches, grouped in fives (an abstract measure, not data)
      g.lineCap = 'round';
      const rows = 6, per = 3;
      for (let row = 0; row < rows; row++) for (let gp = 0; gp < per; gp++) {
        const x0 = w * (.16 + gp * .24), y0 = h * (.1 + row * .085);
        for (let k = 0; k < 5; k++) {
          const a = k < 4 ? [x0 + k * w * .035, y0] : [x0 - w * .012, y0 + h * .05], b = k < 4 ? [x0 + k * w * .035 + (r() - .5) * 2, y0 + h * .055] : [x0 + w * .13, y0 + h * .006];
          if (row * per + gp > 14 && k === 4) continue; // the last count is unfinished
          g.strokeStyle = '#6B4A12'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
          g.strokeStyle = '#D9A23A'; g.lineWidth = 2.2; g.stroke();
          g.strokeStyle = 'rgba(255,240,190,.7)'; g.lineWidth = .7; g.setLineDash([2, 2.5]); g.stroke(); g.setLineDash([]);
        }
      }
      gutter(g, w, h, 'left');
      g.restore();
      // frayed threads at the fore-edge
      const rf = HM.rng(64); g.lineCap = 'round';
      for (let y = 2; y < h - 2; y += 3) { if (rf() < .45) continue; const x = pts[Math.min(pts.length - 2, 1 + Math.round(y / (h - 2) * (pts.length - 3)))][0]; g.strokeStyle = rf() < .5 ? '#2C6A5A' : '#1B4A3F'; g.lineWidth = .9; g.beginPath(); g.moveTo(x - 1, y); g.quadraticCurveTo(x + 3, y + (rf() - .5) * 3, x + 3 + rf() * 5, y + (rf() - .5) * 6); g.stroke(); }
    };
    const lifeBack = (g, w, h) => {
      const pts = body(g, w, h, 'left', 'fray', 61);
      g.save(); HM.polyPath(g, pts); g.clip();
      HM.weave(g, 0, 0, w, h, {warp: '#143F35', weft: '#0F2C24', cell: Math.max(4, w / 70), r: HM.rng(65)}); // the same cloth, seen from behind
      g.fillStyle = 'rgba(10,25,20,.18)'; g.fillRect(0, 0, w, h);
      // the reverse of the gold embroidery: long floats between the counts, mirrored
      g.strokeStyle = 'rgba(217,162,58,.7)'; g.lineWidth = 1.6; g.lineCap = 'round';
      for (let row = 0; row < 6; row++) for (let gp = 0; gp < 3; gp++) { const x0 = w - w * (.16 + gp * .24), y0 = h * (.1 + row * .085); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 - w * .14, y0 + h * .01); g.stroke(); }
      gutter(g, w, h, 'right');
      g.restore();
    };
    const worldFront = (g, w, h) => {
      const pts = body(g, w, h, 'right', 'cut', 71);
      g.save(); HM.polyPath(g, pts); g.clip();
      HM.paper(g, 0, 0, w, h, {base: '#CDE7DB', seed: 72, fibres: .5, mottle: .04});
      for (let x = 0; x < w; x += 10) { g.strokeStyle = `rgba(43,46,158,${x % 50 ? .07 : .16})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, h); g.stroke(); }
      for (let y = 0; y < h; y += 10) { g.strokeStyle = `rgba(43,46,158,${y % 50 ? .07 : .16})`; g.beginPath(); g.moveTo(0, y + .5); g.lineTo(w, y + .5); g.stroke(); }
      // pencil drawings: elevation of nested door frames, each narrower than the last; plan below
      g.strokeStyle = 'rgba(43,46,158,.5)'; g.lineWidth = 1;
      const ex = w * .5, base = h * .52, fr = worldFrames(w, h);
      for (const f of fr) { g.strokeRect(ex - f.w / 2, base - f.h, f.w, f.h); g.strokeRect(ex - f.w / 2 + f.t, base - f.h + f.t, f.w - 2 * f.t, f.h - f.t); }
      g.beginPath(); g.moveTo(w * .1, base); g.lineTo(w * .9, base); g.stroke();
      const py = h * .68;
      fr.forEach((f, i) => { const y = py + i * h * .035; g.fillStyle = 'rgba(43,46,158,.45)'; g.fillRect(ex - f.w / 2, y, f.t, h * .012); g.fillRect(ex + f.w / 2 - f.t, y, f.t, h * .012); });
      g.fillStyle = 'rgba(43,46,158,.6)'; g.font = `600 ${Math.max(8, w * .024).toFixed(1)}px Bahnschrift, Arial, sans-serif`;
      g.fillText('ELEVATION', w * .1, h * .1); g.fillText('PLAN', w * .1, py - 8);
      gutter(g, w, h, 'left');
      g.restore();
    };
    const tabColors = {words: ['#8A6A45', '#F6EFE2', 'I · HER WORDS'], art: ['#E58FA5', '#1B1915', 'II · HER ART'], life: ['#163A32', '#F2ECE1', 'III · HER LIFE'], world: ['#BFE2D3', '#2B2E9E', 'IV · HER WORLD']};
    const withTab = (name, side, fn) => (g, w, h) => {
      const bw = w - tw;
      if (side === 'right') { fn(g, bw, h); const [c, i, l] = tabColors[name]; tab(g, bw - 2, tabsY[name], tw + 2, th, c, i, l, 'right'); }
      else { g.save(); g.translate(tw, 0); fn(g, bw, h); g.restore(); const [c, i, l] = tabColors[name]; tab(g, 0, tabsY[name], tw + 2, th, c, i, l, 'left'); }
    };
    const len = Ll + tw;
    T.words = {len, body: Ll, front: tex(len, Hp, withTab('words', 'right', (g, w, h) => wordsBody(g, w, h, false))), back: tex(len, Hp, withTab('words', 'left', (g, w, h) => wordsBody(g, w, h, true)))};
    T.art = {len, body: Ll, front: tex(len, Hp, withTab('art', 'right', artFront)), back: tex(len, Hp, withTab('art', 'left', artBack))};
    T.life = {len, body: Ll, front: tex(len, Hp, withTab('life', 'right', lifeFront)), back: tex(len, Hp, withTab('life', 'left', lifeBack))};
    T.world = {len, body: Ll, front: tex(len, Hp, withTab('world', 'right', worldFront))};
    return T;
  }
  function bitmap(c, done) {
    if (!window.createImageBitmap || !c || !c.width) return;
    createImageBitmap(c).then(b => { done(b); c.width = c.height = 0; H9.stats.bitmaps = (H9.stats.bitmaps || 0) + 1; }).catch(() => {});
  }
  function worldFrames(w, h) { const out = []; let fw = w * .62, fh = h * .34; for (let i = 0; i < 4; i++) { out.push({w: fw, h: fh, t: Math.max(3, fw * .07)}); fw *= .78; fh *= .9; } return out; }
  function worldLines() { // setting-out lines in leaf-local coordinates, drawn in order
    const w = G.Ll, h = G.Hp, ex = w * .5, base = h * .52, py = h * .68, fr = worldFrames(w, h), seg = [];
    fr.forEach((f, i) => {
      const y = py + i * h * .035 - 6, x0 = ex - f.w / 2, x1 = ex + f.w / 2;
      seg.push([x0, y - 6, x0, y + 2], [x1, y - 6, x1, y + 2], [x0, y - 2, x1, y - 2], [x0 - 4, y + 2, x0 + 4, y - 6], [x1 - 4, y + 2, x1 + 4, y - 6]);
    });
    const f0 = fr[0], lx = ex - f0.w / 2 - 14;
    seg.push([lx, base - f0.h, lx, base], [lx - 5, base - f0.h, ex - f0.w / 2 - 2, base - f0.h], [lx - 4, base - f0.h + 4, lx + 4, base - f0.h - 4], [lx - 4, base + 4, lx + 4, base - 4]);
    let total = 0; for (const s of seg) { s.len = Math.hypot(s[2] - s[0], s[3] - s[1]); total += s.len; }
    return {seg, total};
  }

  function buildBase() {
    const {ctx: g} = HM.canvas(W, H, Math.min(dpr, 1.25), baseCv);
    HM.paper(g, 0, 0, W, H, {base: '#F2ECE1', seed: 41, fibres: 1.1, mottle: .045});
    const cs = getComputedStyle(content), pad = parseFloat(cs.paddingLeft), gap = parseFloat(cs.columnGap) || 0;
    const cols = cs.gridTemplateColumns.split(' ').map(parseFloat).filter(Boolean);
    const cr = content.getBoundingClientRect(), sr = stage.getBoundingClientRect(), ox = cr.left - sr.left + pad;
    g.strokeStyle = 'rgba(27,25,21,.075)'; g.lineWidth = 1;
    let x = ox;
    cols.forEach(w => { for (const xx of [x, x + w]) { g.beginPath(); g.moveTo(Math.round(xx) + .5, 0); g.lineTo(Math.round(xx) + .5, H); g.stroke(); } x += w + gap; });
    g.strokeStyle = 'rgba(27,25,21,.035)';
    for (let y = 64; y < H; y += 64) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(W, y + .5); g.stroke(); }
    g.fillStyle = 'rgba(27,25,21,.3)'; g.font = '600 10px Bahnschrift, Arial, sans-serif';
    x = ox; cols.forEach((w, i) => { g.fillText(String(i + 1).padStart(2, '0'), x + 3, H - 10); x += w + gap; });
  }
  function softRect(w, h, pad, alpha) {
    const s = 8, c = document.createElement('canvas'); c.width = Math.ceil((w + pad * 2) / s); c.height = Math.ceil((h + pad * 2) / s);
    const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = `rgba(40,26,12,${alpha})`; g.filter = 'blur(2px)'; g.fillRect(pad / s, pad / s, w / s, h / s);
    return c;
  }

  function layout() {
    const sr = stage.getBoundingClientRect(), br = box.getBoundingClientRect();
    W = Math.round(sr.width); H = Math.round(sr.height);
    if (!W || !br.width) return false;
    mode = W >= 1100 || (W >= 900 && W / H > 1.2) ? 'wide' : W >= 700 ? 'mid' : 'narrow';
    dpr = HM.dpr(1.5); tdpr = dpr; // textures at the canvas resolution: no resampling per slice
    const Lc = br.width / 1.055;
    G = {sx: br.left - sr.left, top: br.top - sr.top, Hp: br.height, Lc, Ll: Lc * .92, tab: Lc * .135};
    G.cy = G.top + G.Hp / 2; G.rot = mode === 'wide' ? -.02 : -.012;
    G.D = Lc * 3.6; G.cam = [G.sx - Lc * .15, G.cy - G.Hp * .22];
    const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 64;
    start = H9.pageTop(sec) - hh; span = Math.max(1, sec.offsetHeight - stage.offsetHeight);
    ctx = HM.canvas(W, H, dpr, cv, {gpu: true}).ctx;
    buildBase();
    const T = buildTextures();
    const prev = Object.fromEntries(leaves.map(l => [l.name, l]));
    leaves = ['cover', 'words', 'art', 'life'].map((name, idx) => {
      const o = prev[name];
      return {name, idx, mat: MAT[name], len: T[name].len, L: name === 'cover' ? Lc : G.Ll, tex: T[name], th: o ? o.th : 0, v: 0, X: new Float32Array(N + 1), Z: new Float32Array(N + 1), lift: 0};
    });
    world = {tex: T.world, lines: worldLines()};
    shadowCv = document.createElement('canvas');
    blockCv = softRect(G.Lc, G.Hp, 24, .32);
    // GPU path: Chrome keeps only a limited number of canvases accelerated; the rest fall back to software and are
    // re-uploaded on every drawImage (dozens per frame here). Immutable sources become ImageBitmaps once ready.
    const gen = G;
    bitmap(blockCv, b => { if (G === gen) { blockCv = b; compKey = ''; } });
    for (const k of ['cover', 'words', 'art', 'life']) for (const side of ['front', 'back']) bitmap(T[k][side], b => { if (G === gen) { T[k][side] = b; compKey = ''; dirty = true; } });
    bitmap(T.world.front, b => { if (G === gen) { T.world.front = b; compKey = ''; dirty = true; } });
    compKey = '';
    buildThread();
    if (reduce || !H9.loop) snapAll();
    readScroll(true);
    dirty = true;
    render(performance.now());
    sec.classList.add('fo-ready');
    if (!reduce) {
      wake();
      // pre-render the resting poses in idle time, one per task, so no bake during scrolling has to draw slices
      const jobs = leaves.flatMap(l => [[l, 0], [l, PI]]), gen = G;
      const idle = window.requestIdleCallback || (f => setTimeout(f, 30));
      const next = dl => { if (G !== gen || !jobs.length) return; if (dl && dl.timeRemaining && dl.timeRemaining() < 10 && !dl.didTimeout) { idle(next, {timeout: 4000}); return; } const [l, th] = jobs.shift(); sprite(l, th); idle(next, {timeout: 4000}); }; // only in real idle time
      idle(next);
    }
    return true;
  }

  function targets(pe) { return {cover: PI * sp(pe, ...WIN.cover), words: PI * sp(pe, ...WIN.words), art: PI * sp(pe, ...WIN.art), life: PI * sp(pe, ...WIN.life)}; }
  function snapAll() { const pe = eff(performance.now()), t = targets(pe); leaves.forEach(l => { l.th = t[l.name]; l.v = 0; }); lines = sp(pe, ...LINES); thread = sp(pe, ...THREAD); }
  function eff(now) {
    if (mT0) { const k = HM.clamp((now - mT0) / 3400); manual = HM.lerp(mFrom, mTo, HM.ease(k)); if (k >= 1) mT0 = 0; }
    return Math.max(p, manual);
  }
  function step(dt, now) {
    const pe = eff(now), t = targets(pe);
    let moving = !!mT0;
    const sub = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / sub;
    for (const l of leaves) {
      const m = l.mat, tgt = t[l.name];
      for (let i = 0; i < sub; i++) {
        l.v += (m.k * (tgt - l.th) - m.c * l.v) * h;
        l.th += l.v * h;
        if (l.th > PI) { l.th = PI; if (l.v > 0) l.v = -l.v * m.bounce; }
        if (l.th < 0) { l.th = 0; if (l.v < 0) l.v = -l.v * m.bounce; }
      }
      if (Math.abs(tgt - l.th) < 4e-4 && Math.abs(l.v) < 4e-3) { l.th = tgt; l.v = 0; } else moving = true;
    }
    const lt = sp(pe, ...LINES), tt = sp(pe, ...THREAD), a = 1 - Math.exp(-dt * 5);
    lines += (lt - lines) * a; thread += (tt - thread) * a;
    if (Math.abs(lt - lines) < 1e-3) lines = lt; else moving = true;
    if (Math.abs(tt - thread) < 1e-3) thread = tt; else moving = true;
    return moving;
  }

  function bend(l, now) {
    const m = l.mat, n = N, ds = l.len / n, th = l.th, vc = HM.clamp(l.v / 4, -1, 1), env = Math.min(1, Math.abs(l.v) * .6);
    const s2 = Math.sin(2 * th) * .5, cth = Math.cos(th), tsec = now / 1000;
    let X = 0, Z = 0, zmax = 0;
    l.X[0] = 0; l.Z[0] = 0;
    for (let i = 0; i < n; i++) {
      const u = (i + .5) * ds / l.L;
      let phi = th - m.drag * Math.pow(u, 1.3) * vc - m.sag * Math.pow(u, 1.6) * s2 + m.curl * u * u * u * u * cth;
      if (m.flutter && env > .01) phi += m.flutter * u * u * Math.sin(tsec * m.fq - u * 5) * env;
      X += Math.cos(phi) * ds; Z += Math.sin(phi) * ds;
      if (Z < 0) Z = 0;
      l.X[i + 1] = X; l.Z[i + 1] = Z; if (Z > zmax) zmax = Z;
    }
    l.lift = zmax;
  }
  const B = [1, 0, 0, 1, 0, 0];
  function baseMatrix() { // dpr × rotation about the spine centre
    const c = Math.cos(G.rot), s = Math.sin(G.rot), px = G.sx, py = G.cy;
    B[0] = dpr * c; B[1] = dpr * s; B[2] = -dpr * s; B[3] = dpr * c;
    B[4] = dpr * (px - c * px + s * py); B[5] = dpr * (py - s * px - c * py);
  }
  const setB = () => ctx.setTransform(B[0], B[1], B[2], B[3], B[4], B[5]);
  function drawLeaf(l) {
    const {X, Z} = l, n = N, ds = l.len / n, top = G.top, bot = G.top + G.Hp, cx = G.cam[0], cy = G.cam[1], D = G.D, sx = G.sx;
    const tf = l.tex.front, tb = l.tex.back, srcH = tf.height, k = tf.width / l.len, su = ds * k, bodyEnd = (l.tex.body || l.len) / ds;
    const lx = -.45, lz = 1, ln = Math.hypot(lx, lz);
    for (let i = 0; i < n; i++) {
      const k0 = D / (D - Z[i]), k1 = D / (D - Z[i + 1]);
      const x0 = cx + (sx + X[i] - cx) * k0, x1 = cx + (sx + X[i + 1] - cx) * k1;
      if (Math.abs(x1 - x0) < .04) continue;
      const t0 = cy + (top - cy) * k0, t1 = cy + (top - cy) * k1, b0 = cy + (bot - cy) * k0, b1 = cy + (bot - cy) * k1;
      const front = x1 > x0, over = Math.min(1.2, su * .25);
      setB();
      if (front) {
        ctx.transform((x1 - x0) / su, (t1 - t0) / su, 0, (b0 - t0) / srcH, x0, t0);
        const sxp = i * su, sw = Math.min(su + over, tf.width - sxp);
        if (sw > 0) ctx.drawImage(tf, sxp, 0, sw, srcH, 0, 0, sw, srcH);
      } else {
        ctx.transform((x0 - x1) / su, (t0 - t1) / su, 0, (b1 - t1) / srcH, x1, t1);
        const sxp = (n - 1 - i) * su, sw = Math.min(su + over, tb.width - sxp);
        if (sw > 0) ctx.drawImage(tb, sxp, 0, sw, srcH, 0, 0, sw, srcH);
      }
      // shading from the slice's normal (light from the upper left), body only — the tab is never shaded as a rectangle
      if (i < bodyEnd - .5) {
        const dx = X[i + 1] - X[i], dz = Z[i + 1] - Z[i], L = Math.hypot(dx, dz) || 1;
        let nx = -dz / L, nz = dx / L; if (!front) { nx = -nx; nz = -nz; }
        const dot = (nx * lx + nz * lz) / ln, flat = lz / ln, d = dot - flat;
        if (d < -.01) { ctx.fillStyle = `rgba(30,18,8,${Math.min(.5, -d * .7).toFixed(3)})`; ctx.fillRect(0, 0, su + over, srcH); }
        else if (d > .01) { ctx.fillStyle = `rgba(255,250,236,${Math.min(.18, d * .5).toFixed(3)})`; ctx.fillRect(0, 0, su + over, srcH); }
      }
    }
  }
  function drawShadow(l) { // cast shadow of a lifted leaf, softened by low resolution; only its bounding box is blitted
    if (l.lift < 3) return;
    const s = 6, w = Math.ceil(W / s), h = Math.ceil(H / s);
    if (shadowCv.width !== w || shadowCv.height !== h) { shadowCv.width = w; shadowCv.height = h; }
    const g = shadowCv.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    g.setTransform(B[0] / dpr / s, B[1] / dpr / s, B[2] / dpr / s, B[3] / dpr / s, B[4] / dpr / s, B[5] / dpr / s);
    const {X, Z} = l, top = G.top, bot = G.top + G.Hp;
    let x0 = Infinity, x1 = -Infinity;
    g.beginPath();
    for (let i = 0; i <= N; i++) { const x = G.sx + X[i] + Z[i] * .5; x0 = Math.min(x0, x); x1 = Math.max(x1, x); g.lineTo(x, top + Z[i] * .28); }
    for (let i = N; i >= 0; i--) g.lineTo(G.sx + X[i] + Z[i] * .5, bot + Z[i] * .28);
    g.closePath();
    g.fillStyle = 'rgba(40,24,10,' + (.14 + .14 * HM.clamp(l.lift / (G.Lc * .4))).toFixed(3) + ')'; g.fill();
    const pad = 40, bx = Math.max(0, Math.floor((x0 - pad) / s)), bw = Math.min(w - bx, Math.ceil((x1 - x0 + pad * 2) / s) + 2), by = Math.max(0, Math.floor((top - pad * 2) / s)), bh = Math.min(h - by, Math.ceil((G.Hp + pad * 4) / s));
    if (bw <= 0 || bh <= 0) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(shadowCv, bx, by, bw, bh, bx * s, by * s, bw * s, bh * s);
  }
  let comp = null, compKey = '';
  const isRest = l => l.v === 0 && (l.th === 0 || l.th === PI);
  function bakeComposite(rest) {
    if (!comp || comp.width !== cv.width || comp.height !== cv.height) { comp = document.createElement('canvas'); comp.width = cv.width; comp.height = cv.height; }
    const main = ctx; ctx = comp.getContext('2d'); // GPU-backed: it is blitted every frame
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, comp.width, comp.height);
    setB(); ctx.drawImage(blockCv, G.sx - 24 + 6, G.top - 24 + 8, G.Lc + 48, G.Hp + 48);
    if (leaves[0].th === PI && leaves[0].v === 0) ctx.drawImage(blockCv, G.sx - G.Lc - 24 + 6, G.top - 24 + 8, G.Lc + 48, G.Hp + 48);
    const fx = G.sx + G.Ll;
    [['#BFE2D3', 0], ['#1B4A3F', 1], ['#E8DDCC', 2], ['#EDE3CB', 3]].forEach(([c, i]) => { ctx.fillStyle = c; ctx.fillRect(fx - 1 + i * .6, G.top + 3 + i * .6, 2.2, G.Hp - 6); });
    ctx.drawImage(world.tex.front, G.sx, G.top, world.tex.len, G.Hp);
    for (const l of order(rest)) { const sp2 = sprite(l, l.th); setB(); ctx.drawImage(sp2.c, sp2.x, sp2.y, sp2.w, sp2.h); }
    ctx = main;
    H9.stats.folioBakes = (H9.stats.folioBakes || 0) + 1;
  }
  function sprite(l, th) {
    l.sprites = l.sprites || {};
    const key = th === 0 ? 'r' : 'l';
    if (l.sprites[key]) return l.sprites[key];
    const keep = [l.th, l.v]; l.th = th; l.v = 0; bend(l, 0);
    const {X, Z} = l, cx = G.cam[0], cy = G.cam[1], D = G.D;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i <= N; i++) { const k = D / (D - Z[i]), x = cx + (G.sx + X[i] - cx) * k; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, cy + (G.top - cy) * k); y1 = Math.max(y1, cy + (G.top + G.Hp - cy) * k); }
    x0 = Math.floor(x0 - 2); y0 = Math.floor(y0 - 2); x1 = Math.ceil(x1 + 2); y1 = Math.ceil(y1 + 2);
    const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * dpr); c.height = Math.ceil((y1 - y0) * dpr);
    const main = ctx, saved = B.slice();
    ctx = c.getContext('2d', {willReadFrequently: true}); B[0] = dpr; B[1] = 0; B[2] = 0; B[3] = dpr; B[4] = -x0 * dpr; B[5] = -y0 * dpr;
    drawLeaf(l);
    ctx = main; for (let i = 0; i < 6; i++) B[i] = saved[i];
    l.th = keep[0]; l.v = keep[1]; bend(l, 0);
    const out = (l.sprites[key] = {c, x: x0, y: y0, w: c.width / dpr, h: c.height / dpr}), gen = G;
    bitmap(c, b => { if (G === gen) out.c = b; });
    return out;
  }
  const order = list => list.slice().sort((a, b) => { // painter's order: flattest first, most upright last; ties by stack position
    const ka = -Math.abs(a.th - PI / 2), kb = -Math.abs(b.th - PI / 2);
    if (Math.abs(ka - kb) > 1e-4) return ka - kb;
    return a.th > PI / 2 ? a.idx - b.idx : b.idx - a.idx;
  });
  function render(now) {
    if (!ctx || !G) return;
    const T0 = performance.now(), S = H9.stats;
    S.folioDraws = (S.folioDraws || 0) + 1;
    baseMatrix();
    for (const l of leaves) bend(l, now);
    const rest = leaves.filter(isRest), moving = leaves.filter(l => !isRest(l));
    const key = leaves.map(l => isRest(l) ? l.th.toFixed(2) : 'm').join(',') + '|' + G.Lc.toFixed(1) + '|' + W;
    if (key !== compKey) { const tb = performance.now(); bakeComposite(rest); compKey = key; S.folioBakeMs = (S.folioBakeMs || 0) + performance.now() - tb; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(comp, 0, 0);
    const cover = leaves[0];
    if (!isRest(cover) && cover.th > 1.7) { setB(); ctx.globalAlpha = HM.clamp((cover.th - 1.7) / 1.2); ctx.drawImage(blockCv, G.sx - G.Lc - 24 + 6, G.top - 24 + 8, G.Lc + 48, G.Hp + 48); ctx.globalAlpha = 1; }
    if (lines > 0) { // IV: setting-out lines, drawn progressively on the drafting sheet
      setB();
      let budget = world.lines.total * lines;
      ctx.strokeStyle = '#2B2E9E'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.beginPath();
      for (const s of world.lines.seg) { if (budget <= 0) break; const k = Math.min(1, budget / s.len); ctx.moveTo(G.sx + s[0], G.top + s[1]); ctx.lineTo(G.sx + s[0] + (s[2] - s[0]) * k, G.top + s[1] + (s[3] - s[1]) * k); budget -= s.len; }
      ctx.stroke();
    }
    const tm = performance.now();
    for (const l of order(moving)) { drawShadow(l); drawLeaf(l); }
    S.folioLeafMs = (S.folioLeafMs || 0) + performance.now() - tm; S.folioMoving = (S.folioMoving || 0) + moving.length;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawThread();
    S.folioMs = (S.folioMs || 0) + performance.now() - T0;
    H9.log.folio = Math.max(p, manual);
    dirty = false;
  }

  let tailPath = null, maskPath = null, needle = null;
  const rotPt = (x, y) => { const c = Math.cos(G.rot), s = Math.sin(G.rot), dx = x - G.sx, dy = y - G.cy; return [G.sx + c * dx - s * dy, G.cy + s * dx + c * dy]; };
  const rel = el => { const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect(); return {x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height}; };
  function buildThread() {
    svg.replaceChildren();
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const st = [.17, .5, .83].map(f => G.top + G.Hp * f);
    // binding: the thread wraps the spine at three stations (pamphlet stitch), knotted at the middle
    let stitches = '';
    for (const y of st) { const a = rotPt(G.sx - 6, y - 1), b = rotPt(G.sx + 10, y + 1.5); stitches += `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)} `; }
    const a1 = rotPt(G.sx + 3, st[0] + 4), a2 = rotPt(G.sx + 3, st[2] - 4);
    stitches += `M${a1[0].toFixed(1)},${a1[1].toFixed(1)} L${a2[0].toFixed(1)},${a2[1].toFixed(1)}`;
    const knot = rotPt(G.sx - 4, st[1]);
    const loose = `M${knot[0].toFixed(1)},${knot[1].toFixed(1)} C${(knot[0] - 10).toFixed(1)},${(knot[1] + 14).toFixed(1)} ${(knot[0] - 4).toFixed(1)},${(knot[1] + 26).toFixed(1)} ${(knot[0] - 16).toFixed(1)},${(knot[1] + 40).toFixed(1)}`;
    // the long tail: off the spine, across the left page, into the underline of the entrance
    const cta = rel($('.fo-cta')), under = cta.y + cta.h + 3;
    const pts = [knot];
    if (mode === 'wide') pts.push([knot[0] - G.Lc * .35, knot[1] + G.Hp * .28], [cta.x + cta.w + 70, under - 34], [cta.x + cta.w + 8, under]);
    else pts.push([knot[0] - Math.min(G.Lc * .2, knot[0] * .5), Math.min(under - 60, knot[1] + G.Hp * .45)], [cta.x + cta.w + 36, under - 22], [cta.x + cta.w + 6, under]);
    // the curve arrives at the right end of the entrance, then runs straight back along it; the needle lies on the underline
    const tail = HM.catmull(pts) + ` L${(cta.x + Math.min(56, cta.w * .5)).toFixed(1)},${under.toFixed(1)}`;
    const defs = document.createElementNS(NS, 'defs'), mask = document.createElementNS(NS, 'mask');
    mask.id = 'fo-reveal'; mask.setAttribute('maskUnits', 'userSpaceOnUse'); mask.setAttribute('x', 0); mask.setAttribute('y', 0); mask.setAttribute('width', W); mask.setAttribute('height', H);
    maskPath = document.createElementNS(NS, 'path');
    maskPath.setAttribute('d', tail); maskPath.setAttribute('fill', 'none'); maskPath.setAttribute('stroke', '#fff'); maskPath.setAttribute('stroke-width', '16');
    maskPath.setAttribute('pathLength', '1'); maskPath.setAttribute('stroke-dasharray', '1 2'); maskPath.setAttribute('stroke-linecap', 'butt');
    mask.append(maskPath); defs.append(mask); svg.append(defs);
    const layer = (d, masked) => { const g = document.createElementNS(NS, 'g'); if (masked) g.setAttribute('mask', 'url(#fo-reveal)'); for (const c of ['t-shadow', 't-body', 't-ply']) { const p2 = document.createElementNS(NS, 'path'); p2.setAttribute('class', c); p2.setAttribute('d', d); g.append(p2); } svg.append(g); return g; };
    layer(stitches + ' ' + loose, false);
    tailPath = layer(tail, true).querySelector('.t-body');
    const kn = document.createElementNS(NS, 'circle'); kn.setAttribute('cx', knot[0]); kn.setAttribute('cy', knot[1]); kn.setAttribute('r', 3.4); kn.setAttribute('fill', '#A3261A'); svg.append(kn);
    needle = document.createElementNS(NS, 'g'); needle.setAttribute('class', 't-needle');
    needle.innerHTML = '<path d="M-3,-2.2 L46,-0.4 L52,0 L46,0.4 L-3,2.2 Z" fill="#B9BEC4" stroke="#5E646B" stroke-width=".7"/><ellipse cx="2" cy="0" rx="3.2" ry=".9" fill="#F2ECE1" stroke="#5E646B" stroke-width=".5"/>';
    const L = tailPath.getTotalLength(), e = tailPath.getPointAtLength(L), e0 = tailPath.getPointAtLength(Math.max(0, L - 12)); // once per layout, never per frame
    needle.setAttribute('transform', `translate(${e.x.toFixed(1)},${e.y.toFixed(1)}) rotate(${(Math.atan2(e.y - e0.y, e.x - e0.x) * 180 / PI).toFixed(1)})`);
    svg.append(needle);
    drawThread();
  }
  let lastThread = -1;
  function drawThread() {
    if (!maskPath) return;
    const q = Math.round(thread * 1000) / 1000;
    if (q === lastThread) return;
    lastThread = q;
    maskPath.setAttribute('stroke-dashoffset', (1 - q).toFixed(3));
    needle.style.opacity = HM.clamp((q - .97) / .03);
    H9.log.thread = q;
  }

  function readScroll(silent) {
    if (reduce) return;
    p = HM.clamp((H9.scrollY - start) / span);
    if (!silent) wake();
  }
  const tick = (now, dt) => {
    const moving = step(dt, now);
    if (!inView) { snapAll(); dirty = true; return false; }
    render(now);
    return moving;
  };
  function wake() { if (!G) return; if (reduce) { render(performance.now()); return; } H9.loop.run('folio', tick); }
  H9.onScroll(() => readScroll(false));
  H9.visible(stage, v => { inView = v; if (v && dirty) wake(); });
  H9.onLayout(() => { if (G) { layout(); } });

  if (btn) {
    if (reduce) btn.hidden = true;
    const labels = H9.zh ? ['翻閱檔案', '合上檔案'] : ['Leaf through', 'Close the folio'];
    btn.addEventListener('click', () => {
      const now = performance.now();
      eff(now);
      mFrom = manual; mTo = mTo > .5 ? 0 : 1; mT0 = now;
      btn.setAttribute('aria-pressed', String(mTo === 1));
      btn.querySelector('span').textContent = labels[mTo];
      wake();
    });
  }
  H9.fonts([['700 40px Bahnschrift'], ['italic 400 20px "Cormorant Garamond"']]).then(() => { layout(); });
  window.H9.folio = {
    get progress() { return Math.max(p, manual); }, get mode() { return mode; }, get thread() { return thread; }, get lines() { return lines; },
    get angles() { return leaves.map(l => +l.th.toFixed(3)); }, get settled() { return !H9.loop.active.includes('folio'); },
  };
})();
