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

  // Email: a page cannot know which mail service someone uses, and on computers "mailto:" opens whatever the system has
  // registered (often an Outlook nobody set up), so computers get a choice. Phones open their default mail app straight
  // away; the chooser only appears there if nothing opened. Without scripts the links are plain mailto links.
  const mail = $('#mail'), copy = $('.mail__copy .btn');
  const ask = () => { if (!mail.open) { copy.textContent = 'Copy'; mail.showModal(); } };
  $$('a[href^="mailto:"]:not(.mail__app)').forEach(a => a.addEventListener('click', e => {
    if (!mail.showModal) return;
    if (!touch) { e.preventDefault(); ask(); return; }
    const off = new AbortController(), left = () => off.abort(), t = setTimeout(() => { off.abort(); if (!document.hidden) ask(); }, 1800);
    off.signal.addEventListener('abort', () => clearTimeout(t)); addEventListener('blur', left, { signal: off.signal }); addEventListener('pagehide', left, { signal: off.signal }); document.addEventListener('visibilitychange', left, { signal: off.signal });
  }));
  mail.addEventListener('click', e => { if (e.target === mail || e.target.closest('.mail__x, a')) mail.close(); });
  // Gmail and Outlook stretch one new message over the whole tab, so it opens in a window of its own, the size of a letter.
  $$('.mail__web').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    const w = Math.min(720, screen.availWidth), h = Math.min(760, screen.availHeight), win = open(a.href, 'letter', `popup,width=${w},height=${h},left=${Math.round(screenX + (outerWidth - w) / 2)},top=${Math.round(screenY + (outerHeight - h) / 2)}`);
    if (win) { win.opener = null; win.focus(); e.preventDefault(); } // blocked: the link opens a tab as before
  }));
  copy.addEventListener('click', async () => {
    const s = $('.mail__copy span');
    try { await navigator.clipboard.writeText(s.textContent); copy.textContent = 'Copied'; }
    catch { getSelection().selectAllChildren(s); copy.textContent = document.execCommand('copy') ? 'Copied' : 'Selected'; } // some in-app browsers block the clipboard
  });

  // Podcasts: the row moves on when the line in the current dot fills up (styles.css, "spot"). It waits while the row is
  // off screen or the mouse is on the middle card, and while an episode plays in the pop-up player below. YouTube loads only after a click.
  const pods = $('.pods'), row = $('.pods__row'), pod = $$('.pod'), pips = $$('.pods__dots i'), P = pod.length; let mid = 0, swiped = false;
  const go = (k, first) => {
    mid = (k + P) % P;
    pod.forEach((c, i) => {
      const o = (i - mid + P + 2) % P - 2, jump = first || Math.abs(o - c.o) > P / 2; c.o = o; // places -2 to 3: a card that goes round the back does so out of sight
      c.classList.toggle('jump', jump); c.style.setProperty('--o', o); c.classList.toggle('on', !o); c.querySelectorAll('button').forEach(b => { b.tabIndex = o ? -1 : 0; });
    });
    pips.forEach((d, i) => d.classList.toggle('on', i === mid));
  };
  go(0, true); pod.forEach((c, i) => { c.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { if (!swiped) show(eps, i); })); c.addEventListener('pointerenter', e => pods.classList.toggle('hold', e.pointerType === 'mouse' && i === mid)); c.addEventListener('pointerleave', () => pods.classList.remove('hold')); });
  $('.pods__prev').addEventListener('click', () => go(mid - 1)); $('.pods__next').addEventListener('click', () => go(mid + 1));
  pods.addEventListener('animationend', e => { if (e.animationName === 'spot') go(mid + 1); });
  // Pop-up player: YouTube links open here, and so does any link with data-video="file.mp4" (a reel, upright). Instagram does
  // not let her reels play inside another page, so a reel without its own file still opens on Instagram.
  const watch = $('#watch'), clips = $$('a[href*="youtube.com/watch"], a[data-video]').filter(a => watch.showModal && !watch.contains(a));
  const vids = clips.map(a => ({ href: a.href, file: a.dataset.video, name: (a.querySelector('b:not(.num), .win__cap > span') || a).textContent }));
  const eps = pod.map(c => ({ href: 'https://www.youtube.com/watch?v=' + c.dataset.yt, name: `${c.querySelector('h3').textContent}: ${c.querySelector('p').textContent}` }));
  let list = vids, cur = 0;
  const show = (from, k) => {
    list = from; cur = (k + list.length) % list.length; const { href, file, name } = list[cur]; if (list === eps) go(cur); // the TV behind keeps up with the episode
    if (!watch.showModal) { open(href, '_blank', 'noopener'); return; }
    const v = document.createElement(file ? 'video' : 'iframe'); pods.classList.add('playing');
    if (file) { v.controls = v.autoplay = v.playsInline = true; v.src = file; } else { v.src = `https://www.youtube-nocookie.com/embed/${new URL(href).searchParams.get('v')}?autoplay=1&rel=0`; v.allow = 'autoplay; encrypted-media; fullscreen'; v.title = name; }
    watch.style.setProperty('--wr', file ? .5625 : 1.7778); $('#watch-t').textContent = name; $('.watch__screen').replaceChildren(v); $('.watch__out').href = href; $('.watch__out span').textContent = href.includes('instagram') ? 'Open on Instagram' : 'Open on YouTube';
    $$('.watch__go').forEach(b => { b.hidden = list.length < 2; }); if (!watch.open) watch.showModal();
  };
  clips.forEach((a, i) => a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); show(vids, i); }));
  $$('.watch__go').forEach(b => b.addEventListener('click', () => show(list, cur + +b.dataset.by)));
  watch.addEventListener('click', e => { if (e.target === watch || e.target.closest('.watch__x, .watch__out')) watch.close(); });
  watch.addEventListener('close', () => { $('.watch__screen').replaceChildren(); pods.classList.remove('playing', 'hold'); });
  watch.addEventListener('keydown', e => { if (list.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) show(list, cur + (e.key === 'ArrowRight' ? 1 : -1)); });
  let sx = 0; row.addEventListener('touchstart', e => { sx = e.touches[0].clientX; swiped = false; }, { passive: true });
  row.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 40) { swiped = true; go(mid + (d < 0 ? 1 : -1)); setTimeout(() => { swiped = false; }, 350); } }, { passive: true });
  new IntersectionObserver(([e]) => pods.classList.toggle('run', e.isIntersecting), { threshold: .4 }).observe(row);
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { row.querySelectorAll('img').forEach(im => { im.loading = 'eager'; }); o.disconnect(); } }, { rootMargin: '600px' }).observe(row);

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
  ring.innerHTML = '<div class="ring__stage">' + Array.from({ length: shots.length }, (_, i) => `<div class="ring__card" style="--i:${i}"><img alt="" decoding="async"><img class="a" alt="" decoding="async"><img class="b" alt="" decoding="async"></div>`).join('') + '</div>';
  const cards = $$('.ring__card');
  const fitRing = () => {
    const vw = ring.clientWidth, phone = small.matches, far = 1.5 / 2.5;
    const room = $('h1').getBoundingClientRect().top - ring.getBoundingClientRect().top, // short windows: smaller pictures, so the ring ends above the headline
      seen = phone ? Math.max(92, vw * .24) : Math.max(120, Math.min(244, Math.max(158, vw * .14), (room - 80) / 1.75)), gap = phone ? 10 : 20, wide = Math.min(vw, 1900);
    const R = phone ? Math.max(300, vw * .8) : Math.max(.48 * wide, Math.min(.6 * wide, (seen + gap) / far / 2 / Math.sin(Math.PI / shots.length)));
    const n = Math.min(shots.length, Math.round(Math.PI / Math.asin((seen + gap) / far / 2 / R))), w = 2 * R * Math.sin(Math.PI / n) - gap / far, tall = w * far * 5 / 4;
    const set = { '--rr': R + 'px', '--n': n, '--rw': w + 'px', '--mid': (phone ? 84 : Math.max(68, Math.min(88, room - 8 - tall * 1.4))) + tall * (phone ? .55 : .7) + 'px' };
    for (const k in set) hero.style.setProperty(k, set[k]);
    cards.forEach((c, i) => { const im = c.children; c.style.display = i < n ? '' : 'none'; if (i >= n || im[0].src) return;
      if (light) im[0].src = `assets/ring/s/${shots[i]}.webp`; else ['', '-a', '-b'].forEach((v, k) => { im[k].src = `assets/ring/c/${shots[i]}${v}.webp`; }); });
  };
  fitRing(); addEventListener('resize', fitRing); document.fonts.ready.then(fitRing);

  // Her portrait: 86 frames, from looking left, through her photograph (straight at the visitor), to looking right.
  // The cursor picks the moment. Files are fetched once, in the size this screen can show; frames are decoded ahead of
  // the turn, off the main thread, and only those near the current one stay in memory.
  // MOVE is how far her face travels between each frame and the next (_source/bake_light.py). The film's steps are uneven,
  // so positions are counted in distance, not frames (at[] and frameAt), and the two nearest frames are mixed: that is
  // what makes the turn follow the mouse on every screen refresh and not step from picture to picture.
  const cv = $('#person'), ctx = cv.getContext('2d'), N = 86, MID = 42, REACH = .8, KEEP = 9;
  const MOVE = '6 14 13 7 14 6 12 6 11 6 12 6 7 14 7 8 15 7 7 16 7 8 8 16 7 15 6 13 7 12 12 10 5 14 11 10 9 9 10 8 5 2 11 16 17 10 20 11 23 22 12 13 13 22 11 11 11 18 9 17 17 10 20 21 11 11 11 21 10 23 23 12 12 13 22 12 13 14 27 13 13 13 24 13 13'.split(' ').map(Number);
  const sum = (a, b) => MOVE.slice(a, b).reduce((x, y) => x + y, 0), L = sum(0, MID), R = sum(MID, N - 1);
  const at = Array.from({ length: N }, (_, i) => i <= MID ? MID * sum(0, i) / L : MID + (N - 1 - MID) * sum(MID, i) / R);
  const frameAt = p => { let i = Math.max(0, Math.min(N - 2, Math.floor(p))); while (i > 0 && at[i] > p) i--; while (i < N - 2 && at[i + 1] <= p) i++; return i + Math.max(0, Math.min(1, (p - at[i]) / (at[i + 1] - at[i]))); };
  const set = light || (cv.clientWidth * devicePixelRatio > 760 ? 'm/' : 'l/');
  const url = i => `assets/person/${set}${String(i).padStart(2, '0')}.webp?3`;
  const files = [], ready = new Map(), busy = new Set(); let shown = -1, pos = MID, vel = 0, px = null, moved = 0, raf = 0, last = 0, on = true;
  const paint = () => {
    const want = frameAt(pos), i = Math.floor(want), mix = Math.round((want - i) * 16) / 16; let a = mix > .5 ? i + 1 : i, b = null, f = 0;
    if (ready.has(i) && ready.has(i + 1) && mix > 0 && mix < 1) { a = i; b = ready.get(i + 1); f = mix; }
    else if (!ready.has(a)) { let best = -1; for (const k of ready.keys()) if (best < 0 || Math.abs(k - want) < Math.abs(best - want)) best = k; if (best < 0) return; a = best; }
    if (a + f === shown) return; const m = ready.get(a);
    if (cv.width !== m.width) { cv.width = m.width; cv.height = m.height; }
    ctx.globalCompositeOperation = 'copy'; ctx.globalAlpha = 1 - f; ctx.drawImage(m, 0, 0);
    if (b) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = f; ctx.drawImage(b, 0, 0); }
    if (shown < 0) cv.classList.add('live'); shown = a + f;
  };
  const decode = async i => {
    if (i < 0 || i >= N || ready.has(i) || busy.has(i) || !files[i]) return; busy.add(i);
    try { ready.set(i, await createImageBitmap(files[i])); } catch { files[i] = null; } busy.delete(i); paint();
  };
  const ahead = () => {
    const c = Math.round(frameAt(pos)); for (let d = 0; d <= KEEP && busy.size < 8; d++) { decode(c + d); decode(c - d); }
    for (const [i, b] of ready) if (Math.abs(i - c) > KEEP + 3 && Math.abs(i - shown) > 1) { b.close(); ready.delete(i); }
  };
  const goal = t => {
    let d = 0; if (touch) d = Math.sin(t / 1430) * .85;
    else if (px !== null) { const r = cv.getBoundingClientRect(), c = r.left + r.width / 2; d = px < c ? Math.max(-1, (px - c) / (c * REACH)) : Math.min(1, (px - c) / ((innerWidth - c) * REACH)); }
    // around her she looks straight at the visitor (frame MID is the photograph itself); beyond that she follows
    if (!touch) d = Math.sign(d) * Math.max(0, Math.abs(d) - .16) / .84;
    const g = d < 0 ? MID * (1 + d) : MID + d * (N - 1 - MID);
    if (g > at[9] && g < at[23]) return g < at[16] ? at[9] : at[23]; // she blinks between these: it plays as she turns, she never rests on it
    return touch || t - moved < 160 ? g : at[Math.round(frameAt(g))]; // the mouse has stopped: settle on one whole, sharp frame
  };
  const step = t => {
    const dt = Math.min(.032, last ? (t - last) / 1000 : .016), g = goal(t), k = 90; last = t;
    vel += (k * (g - pos) - 2 * Math.sqrt(k) * vel) * dt; pos += vel * dt; ahead(); paint();
    raf = on && (touch || Math.abs(g - pos) > .02 || Math.abs(vel) > .02 || t - moved < 200 || (files[Math.round(frameAt(pos))] && Math.abs(shown - frameAt(pos)) > .1)) ? requestAnimationFrame(step) : 0; if (!raf) last = 0;
  };
  const kick = () => { if (!raf && on && !calm) raf = requestAnimationFrame(step); };
  const get = async (i, again = true) => { try { const r = await fetch(url(i)); if (!r.ok || !/^image/.test(r.headers.get('content-type'))) throw 0; files[i] = await r.blob(); kick(); } catch { if (again) { await new Promise(r => setTimeout(r, 600)); return get(i, false); } } }; // a missing frame: its neighbour stands in
  // Her photograph shows at once (the canvas's background, styles.css). The turn works from the first few frames, spread
  // over the whole range, and gets finer as the ones between arrive.
  (async () => {
    await get(MID); await decode(MID); if (calm || navigator.connection?.saveData) return;
    if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true })); // the page itself first
    addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { px = e.clientX; moved = performance.now(); kick(); } }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { px = null; kick(); });
    new IntersectionObserver(([e]) => { on = e.isIntersecting; hero.classList.toggle('off', !on); kick(); }).observe(cv); window.__p = { get shown() { return shown; }, get loaded() { return files.filter(Boolean).length; } };
    const q = [], add = i => { if (i >= (light ? 6 : 0) && i < (light ? 80 : N) && i !== MID && !q.includes(i)) q.push(i); };
    for (const every of [8, 4, 2, 1]) for (let d = every; d <= MID + every; d += every) { add(MID + d); add(MID - d); }
    await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) await get(q.shift()); }));
  })();
})();
