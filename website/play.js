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
