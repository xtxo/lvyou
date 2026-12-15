(() => {
  'use strict';
  const root = document.documentElement;
  const here = new URL(location.href);
  const base = new URL('../', document.currentScript.src);
  const assets = new URL('./', document.currentScript.src);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pages = ['', 'world/', 'song/', 'era/'].map(path => new URL(path, base).pathname);
  const onRoute = u => u.origin === base.origin && pages.includes(u.pathname);
  const fromScene = u => u && onRoute(u) && pages.slice(2).includes(u.pathname);
  const places = new Map([['nanning','网上南宁'], ['yuanmingyuan','圆明园'], ['tianmen','云上天门']]);
  const clouds = [1, 2, 3].map(n => new URL('cumulus-' + n + '-v4.webp', assets).href);
  let leaving = false, intro, cancelWait = () => {}, primed = false;

  function prime() {
    if (primed || reduced.matches) return;
    primed = true;
    for (const src of clouds) new Image().src = src;
  }
  function warm(event) {
    const el = event.target instanceof Element && event.target.closest('a[href],.pin,.globe-walker,[data-random]');
    if (el && (!el.matches('a') || el.hasAttribute('data-random') || onRoute(new URL(el.href, base)))) prime();
  }
  document.addEventListener('pointerover', warm, {passive:true});
  document.addEventListener('pointerdown', warm, {passive:true});
  document.addEventListener('focusin', warm);

  function heading(url, previous) {
    const site = url.searchParams.get('site');
    switch (url.pathname) {
      case pages[1]:
        if (places.has(site)) return ['飞向', places.get(site)];
        return [fromScene(previous) ? '返回' : '飞向', '旅行基地'];
      case pages[2]: return ['飞向', '清明上河图'];
      case pages[3]: return ['飞向', window.lvTime?.sites.find(s => s.id === site)?.label || '时空漫游'];
      default: return ['返回', '首页'];
    }
  }
  function part(name, parent, text) {
    const node = document.createElement('div');
    node.className = 'lv-' + name;
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }
  function flight(url, kind, previous) {
    const [verb, destination] = heading(url, previous);
    const out = document.createElement('section');
    out.id = 'lv-flight';
    out.className = kind;
    out.setAttribute('aria-label', verb + destination);
    const paint = part('paint', out);
    paint.setAttribute('aria-hidden', 'true');
    part('sky', paint);
    // Far, middle and near banks use different shapes and speeds. Keep the light inward.
    for (const [bank, id] of [['far-west',2],['far-east',3],['ridge',1],
      ['west',1],['east',2],['nose',3],['near-east',1],['near-west',2]]) {
      const layer = part('vapor', paint);
      layer.classList.add('lv-' + bank);
      const img = new Image(920, 514);
      img.src = clouds[id - 1];
      img.alt = '';
      layer.append(img);
    }
    const copy = part('cloud-copy', out);
    copy.setAttribute('role','status');
    const plane = part('flight-mark', copy);
    plane.setAttribute('aria-hidden', 'true');
    // LVYOU's orbit and folded paper plane, redrawn for the high-altitude view.
    plane.innerHTML = '<svg width="240" height="80" viewBox="0 0 240 80" fill="none">' +
      '<path class="lv-trail" d="M2 36c29 33 91 46 127 25 29-17 3-44-21-26-25 19 9 50 60 23l24-16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2 6"/>' +
      '<g class="lv-plane"><path fill="#FFF2BB" d="M170 26 230 6l-24 50-13-17z"/>' +
      '<path fill="#FFBA46" d="m187 34 43-28-24 50-13-17-7 8z"/>' +
      '<path fill="#FFDE78" d="M194 38 230 6l-24 50z"/>' +
      '<path fill="#BD753B" d="m186 47 8-9 4 5z"/></g></svg>';
    part('cloud-brand', copy, 'LVYOU.APP');
    const route = part('cloud-route', copy);
    part('cloud-verb', route, verb);
    part('cloud-title', route, destination);
    part('cloud-status', copy);
    const skip = document.createElement('button');
    skip.className = 'lv-skip';
    skip.type = 'button';
    skip.textContent = '跳过过场';
    skip.hidden = true;
    skip.addEventListener('click', reveal);
    out.append(skip);
    return out;
  }

  function reveal() {
    if (!intro) return;
    cancelWait();
    root.classList.remove('lv-incoming');
    const active = intro;
    intro = null;
    if (reduced.matches) { active.remove(); return; }
    active.querySelector('button').hidden = true;
    active.classList.add('lv-reveal');
    setTimeout(() => active.remove(), 930);
  }

  window.lvTravel = dest => {
    let target;
    try { target = new URL(dest, location.href); } catch { return; }
    if (!onRoute(target)) {
      if (target.protocol === 'https:' || target.protocol === 'http:') location.assign(target.href);
      return;
    }
    if (leaving || (target.pathname === location.pathname && target.search === location.search)) return;
    if (reduced.matches) { location.assign(target.href); return; }
    cancelWait();
    intro?.remove();
    leaving = true;
    prime();
    target.searchParams.set('flight', 'cloud');
    intro = flight(target, 'lv-out', here);
    document.body.append(intro);
    root.classList.add('lv-fly-out');
    setTimeout(() => location.assign(target.href), 570);
  };
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element && e.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self') || a.dataset.noFlight !== undefined) return;
    const t = new URL(a.href, location.href);
    if (!onRoute(t) || (t.pathname === location.pathname && (t.hash || t.search === location.search))) return;
    e.preventDefault();
    window.lvTravel(t.href);
  });
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    leaving = false;
    root.classList.remove('lv-fly-out');
    reveal();
  });

  if (here.searchParams.get('flight') !== 'cloud') return;
  const clean = new URL(here);
  clean.searchParams.delete('flight');
  history.replaceState(history.state, '', clean);
  if (reduced.matches) { root.classList.remove('lv-incoming'); return; }
  const previous = document.referrer ? new URL(document.referrer) : null;
  intro = flight(here, 'lv-in', previous);
  document.body.append(intro);
  root.classList.remove('lv-incoming');

  const began = performance.now();
  const isHome = here.pathname === pages[0];
  let raf = 0, showTimer = 0;
  const ready = () => {
    if (raf || showTimer) return;
    const globe = document.querySelector('#globe');
    const homeReady = isHome && (!globe || globe.classList.contains('no-texture') ||
      !!globe.querySelector('canvas[width][height]'));
    if (!homeReady && !document.body.matches('.ready,.fallback,.lv-ready')) return;
    // The 3D renderers own readiness. Let the ready frame paint before parting the banks.
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        showTimer = setTimeout(reveal, Math.max(0, 420 - (performance.now() - began)));
      });
    });
  };
  const observer = new MutationObserver(ready);
  observer.observe(document.body, isHome ?
    {subtree:true, attributes:true, attributeFilter:['class','width','height'], childList:true} :
    {attributes:true, attributeFilter:['class']});
  const skipTimer = setTimeout(() => {
    intro.querySelector('.lv-skip').hidden = false;
    intro.querySelector('.lv-cloud-brand').hidden = true;
    intro.querySelector('.lv-cloud-status').textContent = '目的地还在加载';
  }, 3500);
  const fallbackTimer = setTimeout(reveal, 16000);
  const onKey = e => { if (e.key === 'Escape' && !leaving) reveal(); };
  document.addEventListener('keydown', onKey);
  cancelWait = () => {
    observer.disconnect();
    cancelAnimationFrame(raf);
    clearTimeout(skipTimer);
    clearTimeout(showTimer);
    clearTimeout(fallbackTimer);
    document.removeEventListener('keydown', onKey);
    cancelWait = () => {};
  };
  ready();
})();
