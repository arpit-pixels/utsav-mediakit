/* The three scenes: her reels behind shutters, the flight through her talks, the house that builds itself.
   Everything moves by transform and opacity, or on a small 2D canvas that is only drawn while the page scrolls.
   Without scripts, with reduced motion, or on a phone held sideways, all three stay the plain rows they are in the HTML. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 901px) and (min-height: 501px)'), tall = matchMedia('(min-height: 560px)');
  const clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), part = (t, a, b) => clamp((t - a) / (b - a)), ease = t => t * t * (3 - 2 * t);

  // Edge light: the pointer lights the stroke of the card it is over (styles.css, .card).
  if (matchMedia('(hover: hover)').matches) $$('.card').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--gx', e.clientX - r.left + 'px'); c.style.setProperty('--gy', e.clientY - r.top + 'px'); }));

  // Built Desi: the shutters open one after another when the house front is on screen.
  { const see = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('open', e.isIntersecting)), { threshold: .45 }); $$('.win').forEach(w => see.observe(w)); }

  // One loop for both scroll scenes. It sleeps when nothing on screen has moved.
  const scenes = []; let asleep = true;
  const wake = () => { if (asleep) { asleep = false; requestAnimationFrame(tick); } };
  const tick = () => {
    let busy = false;
    for (const s of scenes) {
      if (!s.on || !s.near) continue; const r = s.el.getBoundingClientRect(), span = r.height - innerHeight, goal = -r.top / span; // under 0 while the scene is still coming in
      const d = goal - s.at; s.v = s.fresh ? 0 : d; s.at = s.fresh || Math.abs(d) < .0004 ? goal : s.at + d * .16; s.fresh = false; if (s.at !== goal) busy = true; s.draw(s.at, s.v * span / innerHeight, -r.top / innerHeight);
    }
    if (busy) requestAnimationFrame(tick); else asleep = true;
  };
  addEventListener('scroll', wake, { passive: true });
  const scene = (el, ok, setup, draw) => {
    const s = { el, on: false, near: false, at: 0, fresh: true, draw };
    const fit = () => { s.on = ok(); el.classList.toggle('scene', s.on); if (s.on) setup(); s.fresh = true; wake(); };
    new IntersectionObserver(([e]) => { s.near = e.isIntersecting; s.fresh = true; wake(); }, { rootMargin: '20%' }).observe(el);
    scenes.push(s); addEventListener('resize', fit); calm.addEventListener('change', fit); fit(); document.fonts.ready.then(fit); return s;
  };
  const sheet = (v, w, h) => { const d = Math.min(devicePixelRatio || 1, w < 900 ? 2 : 1.5); v.width = Math.round(w * d); v.height = Math.round(h * d); const c = v.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); return c; };

  const half = W => Math.max(Math.min(1080, W - Math.max(80, Math.min(280, W * .11))), W * .486) / 2; // half the width everything is composed on (scenes.css, --g)

  // Talks: a walk down a corridor. t = how far a picture is ahead (1 = the next room), and it is seen at 1 / (1 + t) of its size.
  { const el = $('#talks .talks'), list = $('.tiles', el), items = $$('.tile', list), N = items.length, v = $('canvas', el), names = $('.talks__names', el); let c, W, H, shown = -1, side0 = [];
    items.forEach((it, i) => { const b = document.createElement('button'); b.textContent = $('b', it).textContent; b.addEventListener('click', () => { const r = el.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (i + .5) / N * (r.height - innerHeight), behavior: 'smooth' }); }); names.append(b); });
    const pics = items.map(i => $('.tile__img', i)), words = items.map(i => $('.tile__t', i));
    scene(el, () => wide.matches && !calm.matches, () => { W = innerWidth; H = innerHeight; c = sheet(v, W, H); const place = () => { side0 = pics.map(e => half(W) - e.offsetWidth / 2); wake(); }; list.querySelectorAll('img').forEach(i => { i.loading = 'eager'; if (!i.complete) i.addEventListener('load', place, { once: true }); }); place(); }, (p, speed) => { // every picture ends on the edge of the grid
      const q = clamp(p, 0, .9999) * N, room = Math.floor(q), f = q - room, cam = room - .5 + ease(part(f, 0, .3)) * .5 + ease(part(f, .7, 1)) * .5 + clamp(p, -1, 0) * 1.5, now = clamp(Math.round(cam), 0, N - 1); // it stands still for the middle of every room
      items.forEach((it, i) => {
        const t = i - cam, s = t > -.62 ? 1 / (1 + t * 1.1) : 3.2, o = t < 0 ? 1 - part(-t, .12, .5) : t < 1 ? 1 - .93 * ease(part(t, .1, .9)) : .07 * (1 - part(t, 1, 2.5)), side = i % 2 ? -1 : 1, on = o > .01;
        pics[i].style.visibility = on ? 'visible' : 'hidden'; if (on) { pics[i].style.opacity = o.toFixed(3); pics[i].style.transform = `translate(-50%, -50%) translate(${(side * side0[i] * s).toFixed(1)}px, 0) scale(${s.toFixed(4)})`; }
        const w = 1 - part(Math.abs(t), .12, .4); words[i].style.opacity = w.toFixed(3); words[i].style.transform = `translate(${(-side * t * 90).toFixed(1)}px, -50%)`; it.style.pointerEvents = w > .5 ? 'auto' : 'none'; it.style.zIndex = N - i;
      });
      if (now !== shown) { shown = now; [...names.children].forEach((b, i) => b.classList.toggle('on', i === now)); items.forEach((it, i) => { it.tabIndex = i === now ? 0 : -1; }); }
      // the corridor: door frames and the four long edges, drawn with a split that opens with speed
      c.clearRect(0, 0, W, H); const cx = W / 2, cy = H / 2 + 57, w = Math.min(W * .62, half(W) * 1.16), h = H * .4, ca = .8 + Math.min(5, Math.abs(speed) * 14), D = t => 1 / (1 + t * 1.1);
      const rect = (t, a) => { const s = D(t), x = cx - w * s, y = cy - h * s; a *= part(y, 176, 236); if (a < .004) return; for (const [dx, col] of [[-ca * s, '255, 92, 92'], [ca * s, '92, 150, 255'], [0, '196, 210, 245']]) { c.strokeStyle = `rgba(${col}, ${(dx ? a * .55 : a).toFixed(3)})`; c.lineWidth = dx ? 1.2 : 1; c.strokeRect(x + dx, y, w * 2 * s, h * 2 * s); } };
      const first = Math.ceil((cam - .7) * 2); for (let k = first + 11; k >= first; k--) { const t = k / 2 - cam; if (t > -.75) rect(t, .34 * (1 - part(t, .5, 5)) * part(t, -.75, -.3)); }
      const far = D(5), g = 'rgba(196, 210, 245, .1)'; c.strokeStyle = g; c.lineWidth = 1; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.beginPath(); c.moveTo(cx + sx * w * 2.4, cy + sy * h * 2.4); c.lineTo(cx + sx * w * far, cy + sy * h * far); c.stroke(); }
    }); }

  // How I work with brands: the plan, the walls, the house, the lights. The photographs lie exactly on the drawing.
  { const el = $('#process'), art = $('.build__art', el), v = $('canvas', art), imgs = $$('img', art), steps = $$('.step', el); let c, W, H, box, step = -1, lit = null, fromTop = 0;
    scene(el, () => !calm.matches && tall.matches, () => {
      W = art.clientWidth; H = art.clientHeight; c = sheet(v, W, H); const tx = wide.matches ? $('.sec-head', el).getBoundingClientRect().right + 40 : 0; el.style.setProperty('--tx', tx + 'px'); // the house stays right of the words
      const w = wide.matches ? Math.min(.95 * Math.max(W, H * 16 / 9), (Math.min(W - 20, W / 2 + half(W) * 1.62) - tx) / .588) : Math.min(W * 1.62, H * 1.5 * 16 / 9), h = w * 9 / 16;
      box = wide.matches ? { x: tx - .345 * w, y: (H - h) / 2, w, h } : { x: W / 2 - .645 * w, y: H / 2 - .57 * h, w, h };
      el.style.setProperty('--rx', box.x + w + 'px');
      imgs.forEach(i => { i.loading = 'eager'; Object.assign(i.style, { left: box.x + 'px', top: box.y + 'px', width: w + 'px', height: h + 'px' }); });
    }, (p, speed, screens) => {
      const plan = wide.matches ? part(p, -.12, .24) : part(p, -.27, .14), rise = part(p, .27, .66), real = ease(part(p, .64, .76));
      c.clearRect(0, 0, W, H); if (real < 1) House.draw(c, box, plan, rise, 1, .7 + Math.min(4, Math.abs(speed) * 10)); imgs[0].style.opacity = real.toFixed(3);
      const s = p < .3 ? 0 : p < .63 ? 1 : 2, l = p > .8; if (s !== step) { step = s; steps.forEach((e, i) => { e.classList.toggle('on', i === s); e.classList.toggle('past', i < s); }); } if (l !== lit) { lit = l; el.classList.toggle('lit', l); }
      el.style.setProperty('--p', clamp(p).toFixed(4));
    }); }
  // The closing wall only moves while it can be seen (scenes.css, .finale)
  { const el = $('#contact'); new IntersectionObserver(([e]) => el.classList.toggle('near', e.isIntersecting)).observe(el); }
})();
