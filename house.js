/* The house in "How I work with brands": a floor plan that draws itself, then rises into a building. Plain 2D canvas,
   drawn only when the scroll moves. House.draw(ctx, box, plan, rise, ink):
   box = where the 16:9 picture lies on the canvas, plan 0..1 = how much of the drawing is on paper, rise 0..1 = from the
   plan seen from above to the finished house, ink = how strong the lines are. At rise 1 it lies exactly under
   assets/house/*.webp, which were painted over this very drawing (_source/house). */
window.House = (() => {
  const PAPER = '#0d1424', mix = (a, b, t) => a + (b - a) * t, clamp = t => Math.max(0, Math.min(1, t)), ease = t => t * t * (3 - 2 * t), part = (t, a, b) => ease(clamp((t - a) / (b - a)));

  // Metres: x to the right, y away from the visitor, z up.
  const WALLS = [ // x, y, width, depth of every ground floor wall
    [0, 6.7, 9, .3], [0, 0, .3, 6.7], [6.4, 0, .5, .3], [8.3, 0, .7, .3], [3.9, 3.6, .2, 3.1], [.3, 3.6, 2.4, .2], [6.2, 3.6, 2.8, .2], [6.2, 5, .2, 1.7],
    [9, 1, .3, 7], [11.7, 1, .3, 7], [9.3, 7.7, 2.4, .3], [9.3, 1, .7, .3], [11, 1, .7, .3]];
  const COLUMNS = [[16.3, 1.8], [16.3, 6.4]];
  const PLAN = []; // everything that is only drawn on paper: [weight, points]
  const line = (w, ...p) => PLAN.push([w, p]), arc = (w, x, y, r, a, b) => PLAN.push([w, Array.from({ length: 25 }, (_, i) => [x + r * Math.cos(mix(a, b, i / 24)), y + r * Math.sin(mix(a, b, i / 24))])]);
  const Q = Math.PI / 2;
  line(1, [-1.2, -1.8], [17.4, -1.8], [17.4, 9], [-1.2, 9], [-1.2, -1.8]);                             // terrace
  line(.7, [.3, .1], [6.4, .1]); line(.7, [.3, .2], [6.4, .2]);                                        // glass front
  line(.7, [6.9, 0], [6.9, -1.4]); arc(.5, 6.9, 0, 1.4, 0, -Q);                                        // front door
  line(.7, [2.7, 3.7], [2.7, 4.8]); arc(.5, 2.7, 3.7, 1.1, 0, Q); line(.7, [6.3, 5], [5.2, 5]); arc(.5, 6.3, 5, 1.1, Math.PI, Math.PI * 1.5);
  for (let i = 0; i < 11; i++) line(.5, [9.3, 2.4 + i * .42], [10.4, 2.4 + i * .42]); line(.5, [10.4, 2.4], [10.4, 6.6]); line(.7, [9.85, 2], [9.85, 6.8]); // stairs
  line(.5, [12, 1.5], [16.8, 1.5], [16.8, 6.9], [12, 6.9]); line(.4, [12, 1.5], [16.8, 6.9]); line(.4, [12, 6.9], [16.8, 1.5]);                                       // car port
  line(.6, [.9, 1], [3.4, 1], [3.4, 1.9], [.9, 1.9], [.9, 1]); line(.6, [.9, 2.3], [1.7, 2.3], [1.7, 3.2], [.9, 3.2], [.9, 2.3]); line(.6, [4.4, 1.2], [5.8, 1.2], [5.8, 2.8], [4.4, 2.8], [4.4, 1.2]); // furniture
  line(.6, [.7, 4.4], [2.6, 4.4], [2.6, 6.4], [.7, 6.4], [.7, 4.4]); line(.6, [6.7, 6.4], [8.7, 6.4], [8.7, 5.8], [6.7, 5.8]); line(.6, [4.4, 6.4], [5.8, 6.4], [5.8, 5.8], [4.4, 5.8], [4.4, 6.4]);
  line(.5, [0, -3], [12, -3]); for (const x of [0, 6.4, 9, 12]) line(.5, [x, -3.3], [x, -2.7]); line(.5, [-2.4, 0], [-2.4, 7]); for (const y of [0, 3.7, 7]) line(.5, [-2.7, y], [-2.1, y]);                 // dimensions
  const TREES = [[-3.4, 5.4, 1.9, 4.6], [19.4, 5, 2.1, 5]]; for (const [x, y, r] of TREES) { arc(.6, x, y, r, 0, Q * 4); arc(.5, x, y, r * .55, 0, Q * 4); arc(.6, x, y, .18, 0, Q * 4); }

  // The camera slides from straight above to a visitor standing on the lawn.
  const camera = (box, t) => {
    const e = ease(t), el = mix(89.5, 9, e) * Math.PI / 180, az = mix(0, -31, e) * Math.PI / 180, f = mix(9, 2.05, part(t, 0, 1)), far = mix(215, 40, part(t, 0, 1)) * mix(1, 1.03, e), T = [mix(8, 7.9, e), mix(2.8, 3, e), mix(0, 3, e)];
    const d = [Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)], eye = T.map((v, i) => v + d[i] * far);
    const r = [Math.cos(az), Math.sin(az), 0], u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]], cx = box.x + box.w * .645, cy = box.y + box.h * mix(.5, .53, e), s = box.h * f * .5;
    return (x, y, z) => { const v = [x - eye[0], y - eye[1], z - eye[2]], w = -(v[0] * d[0] + v[1] * d[1] + v[2] * d[2]); return [cx + (v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) / w * s * 2, cy - (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) / w * s * 2]; };
  };

  const draw = (c, box, plan, rise, ink = 1, split = 0) => {
    const P = camera(box, rise), k = box.h / 900, up = part(rise, .12, .62);
    c.lineJoin = c.lineCap = 'round';
    let W = 1, A = 1, S; const pen = (w, a) => { W = Math.max(.6, w * 1.5 * k); A = a * ink; };
    const path = p => { S = new Path2D(); p.forEach((q, i) => S[i ? 'lineTo' : 'moveTo'](...q)); };
    const go = (w, col, a, dx) => { c.lineWidth = w; c.strokeStyle = `rgba(${col}, ${a})`; if (dx) { c.translate(dx, 0); c.stroke(S); c.translate(-dx, 0); } else c.stroke(S); };
    const out = () => { if (A < .01) return; if (split && A > .3) { go(W * 6, '120, 160, 255', A * .07); go(W, '255, 84, 84', A * .55, -split); go(W, '70, 130, 255', A * .7, split); } go(W, '190, 208, 250', A); };
    const face = (pts, w, a, fill = PAPER) => { path(pts.map(q => P(...q))); S.closePath(); if (fill) { c.fillStyle = fill; c.globalAlpha = Math.min(1, a * 1.1); c.fill(S); c.globalAlpha = 1; } pen(w, a); out(); };
    // a box, seen from the front left: top, front and left side
    const solid = (x, y, w, d, z, h, wt = 1, a = 1, fill) => { const X = x + w, Y = y + d, Z = z + h; if (h <= 0) return;
      face([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], wt, a, fill && fill[0]); face([[x, y, z], [x, Y, z], [x, Y, Z], [x, y, Z]], wt, a, fill && fill[1]); face([[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], wt, a, fill && fill[2]); };
    // a line that is still being drawn: t = how much of it is there
    const stroke = (pts, t) => { if (t <= 0) return; const q = pts.map(p => P(p[0], p[1], 0)); if (t >= 1) { path(q); out(); return; }
      let len = 0; const seg = q.slice(1).map((b, i) => { const l = Math.hypot(b[0] - q[i][0], b[1] - q[i][1]); len += l; return l; }); let left = len * t; S = new Path2D(); S.moveTo(...q[0]);
      for (let i = 0; i < seg.length && left > 0; i++) { const f = Math.min(1, left / seg[i]); S.lineTo(mix(q[i][0], q[i + 1][0], f), mix(q[i][1], q[i + 1][1], f)); left -= seg[i]; } out(); };

    // the paper's grid
    const g = (1 - part(rise, .05, .45)) * part(plan, 0, .2); if (g > 0) { pen(.35, .16 * g); for (let i = -14; i <= 32; i += 2) { stroke([[i, -10], [i, 16]], 1); } for (let j = -10; j <= 16; j += 2) stroke([[-14, j], [32, j]], 1); }
    const all = PLAN.length + WALLS.length, turn = (i, n) => clamp((plan * 1.25 - i / n) / .25);
    const flat = 1 - part(rise, .3, .7); PLAN.forEach(([w, p], i) => { pen(w, (.35 + .5 * w) * (i ? flat : 1)); if (i === 0 || flat > 0) stroke(p, turn(i + WALLS.length, all)); });
    if (up > 0) solid(-1.2, -1.8, 18.6, 10.8, -.35 * up, .35 * up, .8, .7);
    if (flat > 0 && up > 0) PLAN.slice(1).forEach(([w, p]) => { pen(w, (.35 + .5 * w) * flat); stroke(p, 1); });
    if (up <= 0) { WALLS.forEach(([x, y, w, d], i) => { pen(1.5, 1); stroke([[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]], turn(i, all)); }); COLUMNS.forEach(([x, y]) => { pen(1.2, 1); stroke([[x, y], [x + .3, y], [x + .3, y + .3], [x, y + .3], [x, y]], turn(all - 1, all)); }); return; }

    // the walls come up, then the floors land on them, back to front
    const roof = (from, to, lift) => { const t = part(rise, from, to); return [t, (1 - t) * lift]; };
    const tree = ([x, y, r, h]) => { const t = part(rise, .5, .85); if (t <= 0) return; const [ax, ay] = P(x, y, 0), [bx, by] = P(x, y, h * t), R = Math.abs(P(x + r, y, h)[0] - P(x, y, h)[0]) * t; pen(.8, .6 * t); path([[ax, ay], [bx, by]]); out(); for (const [dx, dy, s] of [[0, 0, 1], [-.5, .25, .7], [.5, .3, .72], [.1, -.5, .66]]) { S = new Path2D(); S.arc(bx + dx * R, by + dy * R, R * s, 0, 7); out(); } };
    tree(TREES[1]);
    COLUMNS.slice().reverse().forEach(([x, y]) => solid(x, y, .3, .3, 0, 2.8 * up));
    { const [t, z] = roof(.5, .72, 3); if (t > 0) { c.save(); c.globalAlpha = 1; solid(12, 1.5, 4.8, 5.4, 2.8 + z, .28, 1, t); c.restore(); } }
    const tall = 3 * up, sorted = WALLS.slice().sort((a, b) => (b[1] + b[3] / 2 + (b[0] + b[2] / 2) * .6) - (a[1] + a[3] / 2 + (a[0] + a[2] / 2) * .6)); sorted.forEach(([x, y, w, d]) => solid(x, y, w, d, 0, tall));
    { // the tower
      const t = part(rise, .45, .75); if (t > 0) { solid(9, 1, 3, 7, 0, mix(3, 7.1, t)); const o = part(rise, .7, .85); if (o > 0) { face([[10, 1, 0], [11, 1, 0], [11, 1, 6.3], [10, 1, 6.3]], .8, o); for (let i = 1; i < 6; i++) { pen(.6, .7 * o); path([P(10, 1, i * 1.05), P(11, 1, i * 1.05)]); out(); } } } }
    { // ground floor front
      const o = part(rise, .55, .75); if (o > 0) { solid(0, 0, 9, 7, 0, 3); face([[.5, 0, 0], [6.4, 0, 0], [6.4, 0, 2.75], [.5, 0, 2.75]], .8, o); for (const x of [1.97, 3.45, 4.92]) { pen(.7, .8 * o); path([P(x, 0, 0), P(x, 0, 2.75)]); out(); } face([[7, 0, 0], [8.2, 0, 0], [8.2, 0, 2.6], [7, 0, 2.6]], .8, o); } }
    { const [t, z] = roof(.55, .78, 3.4); if (t > 0) solid(-.9, -1.3, 9.9, 8.3, 3 + z, .3, 1, t); }
    { // upper floor
      const t = part(rise, .62, .86); if (t > 0) { solid(-.6, -1, 9.6, 7.6, 3.3, 3 * t); const o = part(rise, .8, .95); if (o > 0) {
        face([[0, -1, 3.75], [4.6, -1, 3.75], [4.6, -1, 5.95], [0, -1, 5.95]], .8, o); for (const x of [1.53, 3.07]) { pen(.7, .8 * o); path([P(x, -1, 3.75), P(x, -1, 5.95)]); out(); }
        face([[5.3, -1, 3.5], [8.7, -1, 3.5], [8.7, -1, 6.1], [5.3, -1, 6.1]], .8, o); for (let i = 1; i < 14; i++) { pen(.6, .75 * o); const x = 5.3 + i * 3.4 / 14; path([P(x, -1, 3.5), P(x, -1, 6.1)]); out(); }
        face([[-.6, 1, 3.75], [-.6, 4, 3.75], [-.6, 4, 5.95], [-.6, 1, 5.95]], .8, o); } } }
    { const [t, z] = roof(.76, .96, 3); if (t > 0) solid(-1, -1.5, 10.2, 8.5, 6.3 + z, .32, 1, t); }
    tree(TREES[0]);
  };
  return { draw, PAPER };
})();
