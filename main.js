(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;
  const small = matchMedia('(max-width: 900px), (max-height: 500px)'), light = small.matches ? 's/' : ''; // small screens read their own, lighter pictures

  // header: solid once the page moves, current section marked, menu on small screens
  const nav = $('#nav'), links = $$('#links a'), menu = $('.nav__menu');
  const stuck = () => { nav.classList.toggle('stuck', scrollY > 8); nav.classList.toggle('past', scrollY > innerHeight * .75); }; stuck(); addEventListener('scroll', stuck, { passive: true });
  const toggle = o => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); };
  menu.addEventListener('click', () => toggle(!nav.classList.contains('open'))); links.forEach(a => a.addEventListener('click', () => toggle(false)));
  addEventListener('pointerdown', e => { if (!nav.contains(e.target)) toggle(false); }); addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  $$('section').forEach(s => seen.observe(s));

  $$('.pod button').forEach(b => b.addEventListener('click', () => {
    const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`; f.allow = 'autoplay; encrypted-media; fullscreen'; f.title = b.getAttribute('aria-label'); b.replaceChildren(f);
  }, { once: true }));

  // Phones: the long stacks are rows to swipe (styles.css), with dots that show where you are.
  $$('.swipe').forEach(row => {
    const items = [...row.children], dots = document.createElement('div'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true'); dots.innerHTML = '<i></i>'.repeat(items.length); row.after(dots);
    const mark = () => { const end = row.scrollLeft + row.clientWidth >= row.scrollWidth - 4, at = end ? items.length - 1 : Math.round(row.scrollLeft / (items[1].offsetLeft - items[0].offsetLeft || 1)); [...dots.children].forEach((d, i) => d.classList.toggle('on', i === at)); };
    dots.children[0].classList.add('on'); row.addEventListener('scroll', mark, { passive: true });
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { row.querySelectorAll('img').forEach(im => { im.loading = 'eager'; }); o.disconnect(); } }, { rootMargin: '600px' }).observe(row); // ready before the first swipe
  });

  // The film ring behind her. The circle's radius follows the screen up to a limit, and the perspective is close (1.5
  // radii), which is what makes the curve read. A frame at the back is seen at 60% of its size.
  // Every frame is a different picture: the circle never holds more frames than there are pictures (17, best first).
  const hero = $('.hero'), ring = $('#ring'), shots = ring.dataset.frames.split(' ');
  ring.innerHTML = '<div class="ring__stage">' + Array.from({ length: shots.length }, (_, i) => `<div class="ring__card" style="--i:${i}"><img alt="" decoding="async"></div>`).join('') + '</div>';
  const cards = $$('.ring__card');
  const fitRing = () => {
    const vw = ring.clientWidth, phone = small.matches, far = 1.5 / 2.5;
    const R = phone ? Math.max(300, vw * .8) : .6 * Math.min(vw, 1900), seen = phone ? Math.max(92, vw * .24) : Math.max(158, Math.min(244, vw * .14)), gap = phone ? 10 : 20;
    const n = Math.min(shots.length, Math.round(Math.PI / Math.asin((seen + gap) / far / 2 / R))), w = 2 * R * Math.sin(Math.PI / n) - gap / far, tall = w * far * 5 / 4;
    const set = { '--rr': R + 'px', '--n': n, '--rw': w + 'px', '--mid': 72 + (phone ? 12 : 0) + tall * (phone ? .55 : .7) + 'px' };
    for (const k in set) hero.style.setProperty(k, set[k]);
    cards.forEach((c, i) => { const im = c.firstChild; c.style.display = i < n ? '' : 'none'; if (i < n && !im.src) im.src = `assets/ring/${light}${shots[i]}.webp`; });
  };
  fitRing(); addEventListener('resize', fitRing);

  // Her portrait, the SixLabs way: 86 frames, from looking left, through her photograph (straight at the visitor),
  // to looking right. The cursor picks the moment. Files are fetched once; frames are decoded ahead of the turn,
  // off the main thread, and only those near the current one stay in memory.
  const cv = $('#person'), ctx = cv.getContext('2d'), N = 86, MID = 42, REACH = .8, KEEP = 9;
  const url = i => `assets/person/${light}${String(i).padStart(2, '0')}.webp?2`;
  const files = [], ready = new Map(), busy = new Set(); let shown = -1, pos = MID, vel = 0, px = null, raf = 0, last = 0, on = true;
  const paint = () => {
    const want = Math.max(0, Math.min(N - 1, Math.round(pos))); let best = -1;
    for (const i of ready.keys()) if (best < 0 || Math.abs(i - want) < Math.abs(best - want)) best = i;
    if (best < 0 || best === shown) return; const b = ready.get(best);
    if (cv.width !== b.width) { cv.width = b.width; cv.height = b.height; }
    ctx.globalCompositeOperation = 'copy'; ctx.drawImage(b, 0, 0); if (shown < 0) cv.classList.add('live'); shown = best;
  };
  const decode = async i => {
    if (i < 0 || i >= N || ready.has(i) || busy.has(i) || !files[i]) return; busy.add(i);
    try { ready.set(i, await createImageBitmap(files[i])); } catch { files[i] = null; } busy.delete(i); paint();
  };
  const ahead = () => {
    const c = Math.round(pos); for (let d = 0; d <= KEEP && busy.size < 8; d++) { decode(c + d); decode(c - d); }
    for (const [i, b] of ready) if (Math.abs(i - c) > KEEP + 5 && i !== shown) { b.close(); ready.delete(i); }
  };
  const goal = t => {
    let d = 0; if (touch) d = Math.sin(t / 1430) * .85;
    else if (px !== null) { const r = cv.getBoundingClientRect(), c = r.left + r.width / 2; d = px < c ? Math.max(-1, (px - c) / (c * REACH)) : Math.min(1, (px - c) / ((innerWidth - c) * REACH)); }
    // around her she looks straight at the visitor (frame MID is the photograph itself); beyond that she follows
    if (!touch) d = Math.sign(d) * Math.max(0, Math.abs(d) - .16) / .84;
    const g = d < 0 ? MID * (1 + d) : MID + d * (N - 1 - MID);
    return g > 9 && g < 23 ? (g < 16 ? 9 : 23) : g; // she blinks between these: it plays as she turns, she never rests on it
  };
  const step = t => {
    const dt = Math.min(.032, last ? (t - last) / 1000 : .016), g = goal(t), k = 90; last = t;
    vel += (k * (g - pos) - 2 * Math.sqrt(k) * vel) * dt; pos += vel * dt; ahead(); paint();
    raf = on && (touch || Math.abs(g - pos) > .05 || Math.abs(vel) > .05 || (files[Math.round(pos)] && shown !== Math.round(pos))) ? requestAnimationFrame(step) : 0; if (!raf) last = 0;
  };
  const kick = () => { if (!raf && on && !calm) raf = requestAnimationFrame(step); };
  const get = async (i, again = true) => { try { const r = await fetch(url(i)); if (!r.ok || !/^image/.test(r.headers.get('content-type'))) throw 0; files[i] = await r.blob(); kick(); } catch { if (again) { await new Promise(r => setTimeout(r, 600)); return get(i, false); } } }; // a missing frame: its neighbour stands in
  // Her photograph shows at once (the canvas's background, styles.css). The turn works from the first few frames, spread
  // over the whole range, and gets finer as the ones between arrive.
  (async () => {
    await get(MID); await decode(MID); if (calm || navigator.connection?.saveData) return;
    if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true })); // the page itself first
    addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { px = e.clientX; kick(); } }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { px = null; kick(); });
    new IntersectionObserver(([e]) => { on = e.isIntersecting; hero.classList.toggle('off', !on); kick(); }).observe(cv); window.__p = { get shown() { return shown; }, get loaded() { return files.filter(Boolean).length; } };
    const q = [], add = i => { if (i >= (light ? 6 : 0) && i < (light ? 80 : N) && i !== MID && !q.includes(i)) q.push(i); };
    for (const every of [8, 4, 2, 1]) for (let d = every; d <= MID + every; d += every) { add(MID + d); add(MID - d); }
    await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) await get(q.shift()); }));
  })();
})();
