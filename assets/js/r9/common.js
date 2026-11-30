(() => {
  'use strict';
  const doc = document.documentElement;
  const zh = doc.lang === 'zh-Hant';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);
  const debug = params.get('debug') === '1';
  const H9 = window.H9 = {zh, reduce, debug, log: {}, stats: {frames: 0, ticks: {}}};

  const tasks = new Map();   // name -> tick(now, dt) => boolean (keep running?)
  let raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60; // clamp: a hidden tab or a long task never makes springs explode
    last = now;
    H9.stats.frames++;
    for (const [name, tick] of tasks) {
      let more = false;
      try { more = tick(now, dt); } catch (e) { console.error(e); }
      H9.stats.ticks[name] = (H9.stats.ticks[name] || 0) + 1;
      if (!more) tasks.delete(name);
    }
    if (tasks.size) raf = requestAnimationFrame(frame); else last = 0;
  }
  H9.loop = {
    run(name, tick) { tasks.set(name, tick); if (!raf) raf = requestAnimationFrame(frame); },
    stop(name) { tasks.delete(name); },
    get active() { return [...tasks.keys()]; },
  };

  const scrollers = new Set();
  H9.scrollY = scrollY;
  H9.onScroll = fn => scrollers.add(fn);
  addEventListener('scroll', () => { H9.scrollY = scrollY; scrollers.forEach(fn => fn(H9.scrollY)); }, {passive: true});

  const layouts = new Set();
  let lt = 0;
  H9.onLayout = fn => { layouts.add(fn); };
  const relayout = () => { H9.scrollY = scrollY; layouts.forEach(fn => fn()); };
  H9.relayout = relayout;
  let lastW = innerWidth, lastH = innerHeight;
  addEventListener('resize', () => {
    // mobile address-bar show/hide changes only the height by a little: ignore it, so nothing re-renders mid-scroll
    if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 120) return;
    lastW = innerWidth; lastH = innerHeight;
    clearTimeout(lt); lt = setTimeout(relayout, 140);
  });
  H9.pageTop = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };

  H9.visible = (el, cb, opts = {}) => {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting, e)), {rootMargin: opts.margin || '0px', threshold: opts.threshold || 0}).observe(el);
  };
  H9.fonts = (list, timeout = 1500) => document.fonts ? Promise.race([Promise.all(list.map(f => document.fonts.load(...[].concat(f)))), new Promise(r => setTimeout(r, timeout))]) : Promise.resolve();

  const switches = [...document.querySelectorAll('[data-language-switch]')];
  switches.forEach(a => { a.dataset.base = a.getAttribute('href'); });
  const syncSwitch = () => switches.forEach(a => a.setAttribute('href', a.dataset.base + (debug ? '?debug=1' : '') + location.hash));
  syncSwitch();
  addEventListener('hashchange', syncSwitch);

  const toggle = document.querySelector('.areas-toggle');
  const menu = document.getElementById('areas-menu');
  if (toggle && menu) {
    const set = open => toggle.setAttribute('aria-expanded', String(open));
    const wrap = toggle.closest('.nav-areas');
    toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
    wrap.addEventListener('keydown', e => { if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { set(false); toggle.focus(); } });
    wrap.addEventListener('focusout', e => { if (!wrap.contains(e.relatedTarget)) set(false); });
    document.addEventListener('click', e => { if (!e.target.closest('.nav-areas')) set(false); });
  }

  const header = document.querySelector('.site-header');
  if (header) new ResizeObserver(() => doc.style.setProperty('--hh', header.offsetHeight + 'px')).observe(header);

  const mark = document.querySelector('.footer-mark');
  if (mark) {
    const fit = () => {
      mark.style.removeProperty('--fm-k');
      const avail = mark.clientWidth - parseFloat(getComputedStyle(mark).paddingLeft) - parseFloat(getComputedStyle(mark).paddingRight);
      const inner = mark.firstElementChild, w = inner.getBoundingClientRect().width;
      if (w > 0 && avail > 0) mark.style.setProperty('--fm-k', Math.min(1.25, avail / w).toFixed(4));
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
    H9.onLayout(fit);
  }

  if (!reduce && 'IntersectionObserver' in window) {
    doc.classList.add('motion-ok');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .12, rootMargin: '0px 0px -6% 0px'});
    document.querySelectorAll('.rise').forEach(n => io.observe(n));
  }

  if (!debug) return;
  doc.classList.add('debug');
  const bar = document.createElement('div');
  bar.className = 'debug-bar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', zh ? '開發檢查工具' : 'Developer tools');
  const mk = (key, label) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.toggle = key; b.textContent = label; b.setAttribute('aria-pressed', 'false'); return b; };
  bar.append(
    Object.assign(document.createElement('strong'), {textContent: 'Round 9 · debug'}),
    mk('grid', zh ? '格線' : 'Grid'), mk('fonts', zh ? '字體' : 'Fonts'), mk('notes', zh ? '原型註記' : 'Notes'),
    Object.assign(document.createElement('output'), {className: 'debug-progress'}),
  );
  const readme = document.createElement('a');
  readme.href = (location.pathname.includes('/en/') ? '../' : '') + (location.pathname.includes('her-words') ? '../' : '') + 'README.md';
  readme.textContent = 'README';
  bar.append(readme);
  document.body.append(bar);
  const ov = document.createElement('div');
  ov.className = 'grid-overlay'; ov.setAttribute('aria-hidden', 'true');
  ov.innerHTML = '<div class="grid">' + '<span></span>'.repeat(12) + '</div>';
  document.body.append(ov);
  let badges = [];
  const placeBadges = () => {
    badges.forEach(b => b.remove()); badges = [];
    if (!doc.classList.contains('show-fonts')) return;
    document.querySelectorAll('[data-font]').forEach(n => {
      const r = n.getBoundingClientRect();
      const b = document.createElement('span');
      b.className = 'font-badge'; b.setAttribute('aria-hidden', 'true');
      b.textContent = n.dataset.font;
      b.style.left = Math.max(4, r.left + scrollX) + 'px';
      b.style.top = Math.max(4, r.top + scrollY - 4) + 'px';
      document.body.append(b); badges.push(b);
    });
  };
  bar.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    doc.classList.toggle('show-' + b.dataset.toggle, on);
    placeBadges();
  }));
  addEventListener('resize', placeBadges);
  const out = bar.querySelector('.debug-progress');
  setInterval(() => { out.value = Object.entries(H9.log).map(([k, v]) => `${k} ${typeof v === 'number' ? v.toFixed(2) : v}`).join(' · ') + ` · loop[${H9.loop.active.join(',')}]`; }, 200);
})();
