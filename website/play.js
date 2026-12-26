/* Things you can touch: springs, throws, falling paper.
   Uses assets/matter.min.js (matter-js 0.20, MIT), loaded only near the pit. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hover = matchMedia('(hover:hover)').matches;
const lim = (v, m) => Math.max(-m, Math.min(m, v));

/* ---------- a piece of paper starts the brief ---------- */
const idea = $('#idea'), pit = $('#pit'), bits = $$('.bit', pit);
let filled = '';
bits.forEach(b => b.addEventListener('click', e => {
  if (e.defaultPrevented) return;
  if (!idea.value.trim() || idea.value === filled) idea.value = filled = b.dataset.idea;
  const k = $(`#brief input[value="${b.dataset.kind}"]`); if (k) k.checked = true;
}));

/* ---------- founders: every dot of the portrait is a small sprung weight ---------- */
const FACES = window.HAP_FACES;
if (FACES) $$('.card').forEach((card, n) => {
  const img = $('.face-dots', card), grid = FACES.d[img.dataset.face], cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
  if (!grid || !g) return;
  cv.className = 'dots'; cv.setAttribute('aria-hidden', 'true'); img.after(cv);
  const at = [...grid].map((c, i) => [i, parseInt(c, 36)]).filter(d => d[1]), N = at.length;
  const hx = new Float32Array(N), hy = new Float32Array(N), rad = new Float32Array(N), x = new Float32Array(N), y = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), wait = new Float32Array(N);
  let pic, dpr = 1, W = 0, H = 0, step = 0, shown = calm, born = 0, run = 0, prev = 0, px = 0, py = 0, near = false, wave = 0, wx = 0, wy = 0;
  /* plain pixels: smooth even on phones and laptops without a graphics card */
  function draw(now) {
    const D = pic.data, w = pic.width, h = pic.height; D.fill(0);
    for (let i = 0; i < N; i++) {
      const k = calm ? 1 : Math.min(1, Math.max(0, (now - born - wait[i]) / 380)); if (!k) continue;
      const r = rad[i] * k * dpr, cx = x[i] * dpr, cy = y[i] * dpr;
      const x1 = Math.max(0, Math.floor(cx - r - 1)), x2 = Math.min(w - 1, Math.ceil(cx + r)), y1 = Math.max(0, Math.floor(cy - r - 1)), y2 = Math.min(h - 1, Math.ceil(cy + r));
      for (let v = y1; v <= y2; v++) for (let u = x1; u <= x2; u++) {
        const dx = u + .5 - cx, dy = v + .5 - cy, al = r + .5 - Math.sqrt(dx * dx + dy * dy);
        if (al > 0) { const o = (v * w + u) * 4; D[o] = D[o + 1] = D[o + 2] = 255; D[o + 3] = Math.min(255, D[o + 3] + al * 255); }
      }
    }
    g.putImageData(pic, 0, 0);
  }
  function size() {
    if (card.clientWidth === W && card.clientHeight === H) return;
    W = card.clientWidth; H = card.clientHeight; step = W / FACES.c;
    dpr = Math.min(devicePixelRatio || 1, 2); const top = H - FACES.r * step;
    cv.width = W * dpr; cv.height = H * dpr; pic = g.createImageData(cv.width, cv.height);
    at.forEach(([i, v], j) => { x[j] = hx[j] = (i % FACES.c + .5) * step; y[j] = hy[j] = top + (Math.floor(i / FACES.c) + .5) * step; rad[j] = step * .52 * Math.sqrt(v / 35); vx[j] = vy[j] = 0; });
    card.classList.add('dotted');
    if (shown) draw(1e12);
  }
  function loop(now) {
    const dt = Math.min(.032, (now - prev) / 1000) / 2; prev = now;
    const R = W * .26, ring = wave ? (now - wave) / 1000 * W * 1.5 : -1; let busy = near || now - born < 2200;
    if (ring > W * 1.9) wave = 0; else if (wave) busy = true;
    for (let s = 0; s < 2; s++) for (let i = 0; i < N; i++) {
      if (now - born < wait[i]) continue;
      let ax = (hx[i] - x[i]) * 130 - vx[i] * 11, ay = (hy[i] - y[i]) * 130 - vy[i] * 11;
      if (near) { const dx = x[i] - px, dy = y[i] - py, q = dx * dx + dy * dy; if (q < R * R) { const l = Math.sqrt(q) || 1, f = (1 - l / R) * W * 2.6 / l; ax += dx * f; ay += dy * f; } }
      if (wave) { const dx = hx[i] - wx, dy = hy[i] - wy, l = Math.hypot(dx, dy) || 1, e = 1 - Math.abs(l - ring) / (W * .09); if (e > 0) { ax += dx / l * e * W * 22; ay += dy / l * e * W * 22; } }
      vx[i] += ax * dt; vy[i] += ay * dt; x[i] += vx[i] * dt; y[i] += vy[i] * dt;
      if (!busy && Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(hx[i] - x[i]) + Math.abs(hy[i] - y[i]) > .6) busy = true;
    }
    if (!busy) { x.set(hx); y.set(hy); vx.fill(0); vy.fill(0); }
    draw(now); run = busy ? requestAnimationFrame(loop) : 0;
  }
  const go = () => { if (!run && shown) { prev = performance.now(); run = requestAnimationFrame(loop); } };
  size(); new ResizeObserver(size).observe(card);
  if (calm) return;
  /* the dots rain in and find their place */
  new IntersectionObserver((e, o) => {
    if (!e[e.length - 1].isIntersecting) return; o.disconnect();
    shown = true; born = performance.now() + n * 170;
    for (let i = 0; i < N; i++) { wait[i] = (1 - (hy[i] / H)) * 650 + Math.random() * 350; x[i] = hx[i] + (Math.random() - .5) * W * .9; y[i] = hy[i] - H * (.25 + Math.random() * .5); }
    go();
  }, { threshold: .35 }).observe(card);
  /* they part around the pointer; a tap sends a ripple */
  const point = e => { const r = card.getBoundingClientRect(); px = (e.clientX - r.left) * W / r.width; py = (e.clientY - r.top) * H / r.height; };
  card.addEventListener('pointermove', e => { point(e); near = true; go(); });
  for (const t of ['pointerleave', 'pointercancel']) card.addEventListener(t, () => near = false);
  card.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') near = false; });
  card.addEventListener('click', e => { point(e); wx = px; wy = py; wave = performance.now(); go(); });
});

if (!calm) {
/* ---------- springs: one loop, asleep when nothing moves ---------- */
const active = new Set(); let last = 0;
function spring(k, c, apply) {
  const s = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, k, c, apply };
  s.wake = () => { if (!active.size) { last = performance.now(); requestAnimationFrame(tick); } active.add(s); };
  s.to = (x, y) => { s.tx = x; s.ty = y; s.wake(); };
  return s;
}
function tick(now) {
  const steps = Math.max(1, Math.min(8, Math.round((now - last) / 4))), dt = .004; last = now;
  for (const s of active) {
    for (let i = 0; i < steps; i++) {
      s.vx += ((s.tx - s.x) * s.k - s.vx * s.c) * dt; s.x += s.vx * dt;
      s.vy += ((s.ty - s.y) * s.k - s.vy * s.c) * dt; s.y += s.vy * dt;
    }
    const e = s.eps || .05;
    if (!s.held && Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) < e && Math.abs(s.vx) + Math.abs(s.vy) < e * 10) { s.x = s.tx; s.y = s.ty; s.vx = s.vy = 0; active.delete(s); }
    s.apply(s);
  }
  if (active.size) requestAnimationFrame(tick);
}
/* hold something, let go, it springs home */
function grab(el, s, { mouseOnly, map = (x, y) => [x, y], grip = 700, gripC = 42 } = {}) {
  const k = s.k, c = s.c; let id = null, x0, y0;
  el.addEventListener('dragstart', e => e.preventDefault());
  el.addEventListener('pointerdown', e => {
    if (id !== null || e.button || (mouseOnly && e.pointerType !== 'mouse')) return;
    id = e.pointerId; x0 = e.clientX - s.x; y0 = e.clientY - s.y; if (s.fresh) { x0 = e.clientX; y0 = e.clientY; }
    el.setPointerCapture(id); s.held = true; s.k = grip; s.c = gripC; el.classList.add('held'); s.wake();
  });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) s.to(...map(e.clientX - x0, e.clientY - y0)); });
  const drop = e => { if (e.pointerId !== id) return; id = null; s.held = false; s.k = k; s.c = c; el.classList.remove('held'); s.to(0, 0); };
  el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
}
const throwable = (el, opt) => {
  const s = spring(120, 9, s => {
    el.style.translate = s.x || s.y ? `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px` : '';
    el.style.rotate = s.x || s.vx ? `${lim(s.vx * .012 + s.x * .02, 28).toFixed(2)}deg` : '';
    el.style.zIndex = active.has(s) ? 5 : '';
  });
  grab(el, s, opt);
};
$$('.card').forEach(c => throwable(c));
if (hover) $$('.phones img').forEach(c => throwable(c, { mouseOnly: true }));

/* the services sheet: drag to twist it */
const scene = $('.scene'), sheet = $('#sheet');
const twist = spring(70, 5, s => { sheet.style.setProperty('--spin', s.x.toFixed(2)); sheet.style.setProperty('--tip', s.y.toFixed(2)); });
twist.fresh = true;
grab(scene, twist, { map: (x, y) => [lim(x * .3, 60), lim(y * -.2, 35)] });

if (hover) {
  /* screenshots lean towards the pointer, with some weight */
  $$('.project').forEach(p => {
    const s = spring(60, 7, s => { p.style.setProperty('--mx', s.x.toFixed(3)); p.style.setProperty('--my', s.y.toFixed(3)); }); s.eps = .002;
    p.addEventListener('pointermove', e => { const r = p.getBoundingClientRect(); s.to((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); });
    p.addEventListener('pointerleave', () => s.to(0, 0));
  });
  /* buttons are a little magnetic */
  $$('.btn').forEach(b => {
    const s = spring(260, 11, s => b.style.translate = s.x || s.y ? `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px` : '');
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); s.to(lim((e.clientX - r.left - r.width / 2 + s.x) * .22, 16), lim((e.clientY - r.top - r.height / 2 + s.y) * .3, 10)); });
    b.addEventListener('pointerleave', () => s.to(0, 0));
  });
}

/* ---------- paper scraps when a button is pressed ---------- */
const air = document.createElement('canvas'), ax = air.getContext('2d');
air.className = 'air'; air.setAttribute('aria-hidden', 'true');
let scraps = [], airT = 0;
function burst(x, y, n) {
  if (!scraps.length) {
    const d = Math.min(devicePixelRatio || 1, 2);
    air.width = innerWidth * d; air.height = innerHeight * d; ax.setTransform(d, 0, 0, d, 0, 0);
    document.body.append(air); airT = performance.now(); requestAnimationFrame(fly);
  }
  const col = ['#FF6A4D', '#F1ECDF', '#FFD25E', '#1C1C1E', '#6D28D9'];
  for (let i = 0; i < n && scraps.length < 160; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 260 + Math.random() * 520;
    scraps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 6 + Math.random() * 11, r: Math.random() * 6, w: (Math.random() - .5) * 12, f: Math.random() * 6, c: col[i % 5] });
  }
}
function fly(now) {
  const dt = Math.min(.034, (now - airT) / 1000); airT = now;
  ax.clearRect(0, 0, innerWidth, innerHeight);
  scraps = scraps.filter(p => p.y < innerHeight + 30);
  for (const p of scraps) {
    p.vy += 1100 * dt; const drag = Math.exp(-1.9 * dt); p.vx *= drag; p.vy *= drag;
    p.f += 7 * dt; p.r += p.w * dt; p.x += (p.vx + Math.sin(p.f) * 60) * dt; p.y += p.vy * dt;
    ax.save(); ax.translate(p.x, p.y); ax.rotate(p.r); ax.scale(1, Math.cos(p.f)); ax.fillStyle = p.c;
    ax.beginPath(); ax.moveTo(-p.s, -p.s); ax.lineTo(p.s, -p.s); ax.lineTo(-p.s, p.s); ax.fill(); ax.restore();
  }
  if (scraps.length) requestAnimationFrame(fly); else air.remove();
}
document.addEventListener('click', e => {
  const b = e.target.closest('.btn'); if (!b || b.type === 'submit') return;
  const r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 14);
});
$('#brief').addEventListener('submit', () => { if (idea.value.trim()) { const r = $('#send').getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 60); } });

/* ---------- the pit: real falling, colliding paper ---------- */
let shake = () => {};
function openPit() {
  const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = Matter;
  pit.classList.add('live');
  let engine, items = [], W = 0, H = 0, on = false, raf = 0, prev = 0, debt = 0, held = null;
  function build() {
    W = pit.clientWidth; H = pit.clientHeight; held = null;
    engine = Engine.create({ enableSleeping: true, positionIterations: 10 });
    engine.gravity.y = 1.15;
    const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true, friction: .6 });
    Composite.add(engine.world, [wall(W / 2, H + 200, W + 1600, 400), wall(-200, H / 2 - 1000, 400, H + 4000), wall(W + 200, H / 2 - 1000, 400, H + 4000), wall(W / 2, -2400, W + 1600, 400)]);
    items = bits.map((el, i) => {
      const w = el.offsetWidth, h = el.offsetHeight, o = { restitution: .38, friction: .45, frictionAir: .012, density: .0012, angle: (Math.random() - .5) * 1.2 };
      const x = w / 2 + 8 + Math.random() * Math.max(0, W - w - 16), y = -h - i * 130;
      const b = el.classList.contains('round') ? Bodies.circle(x, y, w / 2, o) : Bodies.rectangle(x, y, w, h, o);
      return { el, b, w, h };
    });
    Composite.add(engine.world, items.map(i => i.b)); paint();
  }
  const paint = () => items.forEach(({ el, b, w, h }) => el.style.transform = `translate(${(b.position.x - w / 2).toFixed(1)}px,${(b.position.y - h / 2).toFixed(1)}px) rotate(${b.angle.toFixed(4)}rad)`);
  function loop(now) {
    if (!on) return;
    debt = Math.min(debt + now - prev, 50); prev = now;
    while (debt >= 1000 / 60) {
      items.forEach(({ b }) => { if (b.speed > 45) Body.setVelocity(b, { x: b.velocity.x * 45 / b.speed, y: b.velocity.y * 45 / b.speed }); });
      Engine.update(engine, 1000 / 60); debt -= 1000 / 60;
    }
    paint(); raf = requestAnimationFrame(loop);
  }
  build();
  new ResizeObserver(() => { if (pit.clientWidth !== W || pit.clientHeight !== H) build(); }).observe(pit);
  new IntersectionObserver(e => {
    const v = e[e.length - 1].isIntersecting; if (v === on) return;
    on = v; cancelAnimationFrame(raf); if (on) { prev = performance.now(); raf = requestAnimationFrame(loop); }
  }, { rootMargin: '0px 0px -25% 0px' }).observe(pit);

  bits.forEach((el, i) => {
    let moved = 0, sx, sy, id = null;
    const at = e => { const r = pit.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      if (e.button || held) return;
      const b = items[i].b, p = at(e); id = e.pointerId; moved = 0; sx = e.clientX; sy = e.clientY; el.setPointerCapture(id);
      Sleeping.set(b, false);
      held = Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, length: 0, stiffness: .14, damping: .08 });
      Composite.add(engine.world, held); el.classList.add('held');
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== id || !held) return;
      moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy)); held.pointA = at(e);
      items.forEach(({ b }) => Sleeping.set(b, false));
    });
    const drop = e => { if (e.pointerId !== id) return; id = null; if (held) Composite.remove(engine.world, held); held = null; el.classList.remove('held'); };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
    el.addEventListener('click', e => { if (moved > 6) { e.preventDefault(); e.stopImmediatePropagation(); } moved = 0; }, true);
  });
  shake = dy => { if (!on) return; items.forEach(({ b }) => { if (b.position.y < 0) return; Sleeping.set(b, false); Body.setVelocity(b, { x: b.velocity.x + (Math.random() - .5) * Math.abs(dy) * .03, y: b.velocity.y - Math.abs(dy) * .035 }); Body.setAngularVelocity(b, b.angularVelocity + (Math.random() - .5) * Math.abs(dy) * .0008); }); };
}
new IntersectionObserver((e, o) => {
  if (!e[0].isIntersecting) return; o.disconnect();
  const s = document.createElement('script'); s.src = 'assets/matter.min.js'; s.onload = openPit; document.head.append(s);
}, { rootMargin: '1500px 0px' }).observe(pit);

/* ---------- footer: H, A and P stand up like rubber; pull, poke or tap them ---------- */
const huge = $('.huge'), foot = $('#foot');
const letters = $$('g', huge).map((g, i) => {
  g.insertAdjacentHTML('afterbegin', `<rect x="${[0, 190, 452][i]}" width="${[190, 262, 190][i]}" height="260" fill="transparent"/>`); /* the gaps count too */
  const s = spring(150, 12, s => g.setAttribute('transform', `translate(0 260) skewX(${lim(s.x, 32).toFixed(2)}) scale(1 ${Math.max(.01, 1 + s.y).toFixed(4)}) translate(0 -260)`));
  s.eps = .002; s.fresh = true; s.g = g;
  grab(g, s, { grip: 420, gripC: 26, map: (x, y) => { const h = huge.clientHeight || 1; return [lim(-x / h * 45, 32), Math.max(-.7, Math.min(.45, -y / h))]; } });
  g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !s.held && !e.buttons) { s.vy = lim(s.vy - 2.6, 4); s.vx += lim(e.movementX, 12) * -6; s.wake(); } });
  g.addEventListener('click', e => { s.vy = -5; s.wake(); burst(e.clientX, e.clientY, 12); });
  return s;
});
const lie = () => { foot.classList.add('down'); letters.forEach(s => { s.y = s.ty = -1; s.x = s.tx = s.vx = s.vy = 0; s.apply(s); }); };
let risen = 0;
lie();
new IntersectionObserver(e => {
  const r = e[e.length - 1].intersectionRatio;
  if (r >= .3 && !risen) { risen = 1; foot.classList.remove('down'); letters.forEach((s, i) => setTimeout(() => { if (risen) s.to(0, 0); }, i * 130)); }
  else if (!r && risen) { risen = 0; lie(); }
}, { threshold: [0, .3] }).observe(huge);

/* ---------- fast scrolling bends the headlines and rattles the pit ---------- */
const numbers = $('#numbers'), bend = spring(110, 8, s => numbers.style.setProperty('--sk', s.x.toFixed(2) + 'deg'));
let y0 = scrollY;
addEventListener('scroll', () => {
  const dy = lim(scrollY - y0, 120); y0 = scrollY;
  const r = numbers.getBoundingClientRect();
  if (r.top < innerHeight && r.bottom > 0) { bend.vx = lim(bend.vx - dy * 1.1, 160); bend.wake(); }
  if (Math.abs(dy) > 12) shake(dy);
}, { passive: true });
}
}
