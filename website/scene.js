/* The paper scene: thousands of folded sheets drawn with WebGL2 that rearrange as you scroll.
   <section class="story"> has one .shot per formation (data-form, data-pal).
   <canvas data-form="..."> on its own shows a single formation.
   Without WebGL2, or with reduced motion, the shots simply stack as normal sections. */
{
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const R = Math.random, spread = n => (R() + R() + R() - 1.5) / 1.5 * n;
const INK = [.11, .11, .118], CREAM = [.945, .925, .875], CORAL = [1, .416, .302], SUN = [1, .824, .369], WHITE = [1, 1, 1];
const PAL = { ink: [INK, CREAM, CORAL], coral: [CORAL, INK, CREAM], cream: [CREAM, INK, CORAL], sun: [SUN, INK, WHITE] };

/* ---------- formations: each sheet gets x y z accent, then rotation x y z and size ---------- */
/* fill a shape drawn on a 2D canvas; draw(c, accent) paints one layer in a 400 x 400 box */
function stencil(draw, depth = .16, size = .1) {
  const masks = [false, true].map(accent => {
    const k = document.createElement('canvas'); k.width = k.height = 400;
    const c = k.getContext('2d', { willReadFrequently: true }); draw(c, accent);
    const d = c.getImageData(0, 0, 400, 400).data, on = [];
    for (let i = 3; i < d.length; i += 4) if (d[i] > 128) on.push(i >> 2);
    return on;
  });
  const all = masks[0].length + masks[1].length;
  return () => {
    const n = R() * all | 0, a = n >= masks[0].length, i = a ? masks[1][n - masks[0].length] : masks[0][n];
    return [(i % 400 - 200 + R()) / 95, (200 - (i / 400 | 0) + R()) / 95, spread(depth) + (a ? .22 : 0), +a, spread(.5), spread(.5), spread(.7), size];
  };
}
const type = (c, s, x, px) => { c.font = `800 ${px}px Archivo, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, 212); };
const FORMS = {
  fingerprint() { /* sheets shingled along the ridges of a whorl */
    const gap = .2, field = (x, y) => Math.hypot(x * 1.22, y > 0 ? y : y * .62) + Math.atan2(y, x) / 6.2832 * gap + .07 * Math.sin(x * 2.6 + y * 1.7);
    return () => {
      for (;;) {
        let x = (R() * 2 - 1) * 1.62, y = (R() * 2 - 1) * 2.2;
        if ((x / 1.62) ** 2 + (y / 2.2) ** 2 > 1) continue;
        let gx, gy;
        for (let i = 0; i < 3; i++) {
          const f = field(x, y), e = .01; gx = (field(x + e, y) - f) / e; gy = (field(x, y + e) - f) / e;
          const g = gx * gx + gy * gy || 1, off = f - Math.round(f / gap) * gap; x -= gx * off / g; y -= gy * off / g;
        }
        if (Math.sin(x * 9 + y * 4) * Math.sin(y * 7 - x * 5) > .86) continue; /* small breaks, like a real print */
        const q = (x / 1.62) ** 2 + (y / 2.2) ** 2; if (q > 1.04 || Math.hypot(gx, gy) > 3) continue;
        return [x + spread(.012), y + spread(.012), .75 * (1 - q) + spread(.03), R() < Math.exp(-q * 7) * 1.3 ? 1 : 0, spread(.5), spread(.5), Math.atan2(gy, gx), .088];
      }
    };
  },
  storm() {
    return () => { const a = R() * 6.283, h = R() * 2 - 1, r = (.5 + Math.pow(R(), .6) * 2) * (1.05 + h * .45), t = a + h * 2.4;
      return [Math.cos(t) * r, h * 2.5, Math.sin(t) * r, +(R() < .22), R() * 6, R() * 6, R() * 6, .07 + R() * .1]; };
  },
  compare: () => stencil((c, a) => type(c, a ? 'B' : 'A', a ? 298 : 102, 250), .2),
  question: () => stencil((c, a) => { c.beginPath(); c.rect(0, a ? 262 : 0, 400, a ? 200 : 258); c.clip(); type(c, '?', 200, 400); }, .22),
  document() { /* a page of text, some of it highlighted */
    const words = [];
    for (let r = 0; r < 13; r++) for (let x = -1.45; x < 1.35;) { const w = Math.min(.22 + R() * .6, 1.5 - x); if (r === 12 && x > .1) break; words.push([x, 1.95 - r * .325, w, R() < .24]); x += w + .13; }
    const sum = words.reduce((s, w) => s + w[2], 0);
    return () => { let k = R() * sum, w; for (w of words) if ((k -= w[2]) < 0) break;
      return [w[0] + R() * w[2], w[1] + (R() - .5) * .15, spread(.03) + (w[3] ? .3 : 0), +w[3], spread(.3), spread(.3), spread(.15), .085]; };
  },
  plan() { /* a square lattice */
    return () => { const g = () => (R() * 5 | 0) * .6 - 1.2, p = [g(), g(), g()], i = R() * 3 | 0, dot = R() < .3;
      if (!dot) p[i] = (R() * 2 - 1) * 1.2;
      return [...p.map(v => v + spread(dot ? .1 : .015)), +dot, spread(3), spread(3), spread(3), dot ? .1 : .062]; };
  },
  check: () => stencil((c, a) => {
    c.lineWidth = a ? 50 : 24; c.beginPath();
    if (a) { c.moveTo(118, 205); c.lineTo(178, 264); c.lineTo(290, 140); } else c.arc(200, 200, 172, 0, 7);
    c.stroke(); }, .14),
  mark: () => stencil((c, a) => { c.translate(6, 122); c.scale(.604, .604);
    c.fill(new Path2D(a ? 'M514 132h128L514 260z' : 'M0 0h56v88h72V0h56v260h-56V132H56v128H0zM285 0h72L446 260h-62L365.5 206H276.5L258 260H196zM321 76L291 164H351zM458 0h184v132H514v128H458zM514 44v44h72V44z'), 'evenodd'); }, .16, .085),
  rings() { /* two linked rings */
    return () => { const b = R() < .5, u = R() * 6.283, v = R() * 6.283, r = 1.18 + .27 * Math.cos(v), x = Math.cos(u) * r, y = Math.sin(u) * r, z = .27 * Math.sin(v);
      return [...(b ? [x + .62, z, y] : [x - .62, y, z]), +b, v, u, u, .1]; };
  }
};

const VS = `#version 300 es
in vec3 v;in vec4 P0,R0,P1,R1,S;
uniform float T,time,asp,yaw,pitch,scale,force,shock;uniform vec2 M,off;uniform vec3 bg,main_,acc;out vec3 col;
mat3 rot(vec3 a){vec3 s=sin(a),c=cos(a);return mat3(c.z,s.z,0,-s.z,c.z,0,0,0,1)*mat3(c.y,0,-s.y,0,1,0,s.y,0,c.y)*mat3(1,0,0,0,c.x,s.x,0,-s.x,c.x);}
void main(){
 float k=clamp(T*1.7-S.x*.7,0.,1.);k=k*k*(3.-2.*k);float fly=sin(k*3.14159);
 vec3 p=mix(P0.xyz,P1.xyz,k),r=mix(R0.xyz,R1.xyz,k)+(S.yzw-.5)*9.*fly;
 float a=fly*1.5*(S.y-.2);p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;p+=(S.zwy-.5)*vec3(3.,2.6,3.6)*fly;
 p+=.028*sin(time*vec3(.9,1.1,.8)+S.yzw*40.);r+=.16*sin(time*vec3(1.1,.8,.6)+S.zwy*40.);
 p=rot(vec3(pitch,yaw,0))*p*scale;
 vec2 f=vec2(2.75/asp,2.75);vec3 q=p+vec3(off,0);vec2 d=(q.xy*f/(7.-q.z)-M)*vec2(asp,1.);float l=length(d)+1e-4;
 float g=exp(-l*l*14.)*force;float w=shock<0.?0.:exp(-pow((l-shock*1.7)*5.,2.))*exp(-shock*1.6);
 float u=g+w*1.4;q.xy+=d/l*u*.55;q.z+=u*(.5+S.y*1.2);r+=(S.yzw-.5)*u*8.;
 mat3 m=rot(vec3(pitch,yaw,0))*rot(r);float size=mix(R0.w,R1.w,k)*scale*(1.+fly*.5);
 q+=m*(vec3(v.xy,v.z*.05)*size);vec3 n=m[2];
 float light=.66+.34*abs(dot(n,normalize(vec3(-.35,.55,.76))));
 float on=step(.5,mix(P0.w,P1.w,step(.5,k)));vec3 c=mix(main_,acc,abs(on-v.z));
 col=mix(mix(c*light,c,.25),bg,clamp((.2-q.z)/7.,0.,.6));
 gl_Position=vec4(q.xy*f,-(q.z)*.1*(7.-q.z),7.-q.z);}`;
const FS = `#version 300 es
precision mediump float;in vec3 col;out vec4 o;void main(){o=vec4(col,1);}`;

function paper(canvas, names) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const pr = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(pr, s);
  }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.enable(gl.DEPTH_TEST);
  let N = innerWidth < 861 ? 3400 : 6800, sharp = 1.75, slow = 0;
  const at = n => gl.getAttribLocation(pr, n), U = {};
  for (const n of ['T', 'time', 'asp', 'yaw', 'pitch', 'scale', 'force', 'shock', 'M', 'off', 'bg', 'main_', 'acc']) U[n] = gl.getUniformLocation(pr, n);
  const buffer = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
  const point = (n, size, stride, offset, div) => { const l = at(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, offset); gl.vertexAttribDivisor(l, div); };
  /* one sheet with a folded corner: three triangles of paper, one of flap */
  const [a, b, c, d, e, x] = [[-.5, .65], [.5, .65], [.5, -.35], [.2, -.65], [-.5, -.65], [.2, -.35]];
  buffer([a, b, c, a, c, d, a, d, e].flatMap(p => [...p, 0]).concat([c, d, x].flatMap(p => [...p, 1]))); point('v', 3, 12, 0, 0);
  buffer(Array.from({ length: N * 4 }, R)); point('S', 4, 16, 0, 1);
  const sets = {}; for (const n of new Set(names)) { const next = FORMS[n](), out = []; for (let i = 0; i < N; i++) out.push(...next()); sets[n] = buffer(out); }
  const use = (n, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, sets[n]); point('P' + i, 4, 32, 0, 1); point('R' + i, 4, 32, 16, 1); };
  let W = 0, H = 0;
  const fit = () => { const k = Math.min(devicePixelRatio || 1, sharp); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * k; canvas.height = H * k; gl.viewport(0, 0, canvas.width, canvas.height); };
  new ResizeObserver(fit).observe(canvas); fit();

  const mouse = { x: 9, y: 9, tx: 9, ty: 9, f: 0, tf: 0, shock: -1 };
  const where = ev => { const r = canvas.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2]; };
  addEventListener('pointermove', ev => { const [mx, my] = where(ev); if (mouse.tx === 9) { mouse.x = mx; mouse.y = my; } mouse.tx = mx; mouse.ty = my; mouse.tf = 1; }, { passive: true });
  document.addEventListener('pointerleave', () => mouse.tf = 0);
  canvas.parentNode.addEventListener('pointerdown', ev => { if (ev.target.closest('a,button')) return; [mouse.x, mouse.y] = [mouse.tx, mouse.ty] = where(ev); mouse.shock = 0; });
  addEventListener('pointerup', ev => { if (ev.pointerType !== 'mouse') mouse.tf = 0; });

  return {
    draw({ from, to, T, time, dt, pal, side }) {
      const asp = W / H, tall = asp < .95, half = 2.545, m = mouse;
      /* a slow device gets fewer sheets and softer edges, never slower motion */
      slow = dt > .026 ? slow + 1 : Math.max(0, slow - .5);
      if (slow > 14 && (N > 1800 || sharp > 1)) { slow = 0; N = Math.max(1800, Math.round(N * .65)); if (sharp > 1) { sharp = 1; fit(); } }
      const e = 1 - Math.exp(-dt * 9);
      m.x += (m.tx - m.x) * e; m.y += (m.ty - m.y) * e; m.tf *= Math.exp(-dt * .9); m.f += (m.tf - m.f) * e * .6;
      if (m.shock >= 0 && (m.shock += dt) > 3) m.shock = -1;
      use(from, 0); use(to, 1);
      const px = m.tx === 9 ? 0 : clamp(m.x, -1, 1), py = m.tx === 9 ? 0 : clamp(m.y, -1, 1);
      gl.uniform1f(U.T, T); gl.uniform1f(U.time, time); gl.uniform1f(U.asp, asp);
      gl.uniform1f(U.yaw, Math.sin(time * .35) * .3 + px * .28); gl.uniform1f(U.pitch, Math.sin(time * .27) * .09 - py * .16);
      gl.uniform1f(U.force, m.f); gl.uniform1f(U.shock, m.shock); gl.uniform2f(U.M, m.x, m.y);
      gl.uniform1f(U.scale, side ? (tall ? Math.min(.5, half * asp / 2.2) : Math.min(.96, half * asp / 4.1)) : Math.min(1, half * asp / 2.3) * .92);
      gl.uniform2f(U.off, side && !tall ? half * asp * .47 : 0, side ? half * (tall ? .43 : -.05) : 0);
      gl.uniform3fv(U.bg, pal[0]); gl.uniform3fv(U.main_, pal[1]); gl.uniform3fv(U.acc, pal[2]);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, N);
    }
  };
}

/* ---------- one loop: runs only while the scene is on screen ---------- */
function run(el, step) {
  let raf = 0, last = 0, time = 0, seen = false, paused = false;
  const tick = now => { const dt = Math.min(.4, (now - last) / 1000); last = now; if (!paused) time += dt; step(time, paused ? 0 : dt); raf = requestAnimationFrame(tick); };
  new IntersectionObserver(e => { const on = e[e.length - 1].isIntersecting; if (on === seen) return; seen = on; cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } }).observe(el);
  return () => (paused = !paused);
}
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join()})`;

const flat = () => document.documentElement.classList.add('flat'); /* no scene: the header gets a solid background */
if (calm) flat();

function story(root) {
  const canvas = root.querySelector('canvas'), stage = root.querySelector('.pin'), shots = [...root.querySelectorAll('.shot')], n = shots.length;
  const forms = shots.map(s => s.dataset.form), pals = shots.map(s => PAL[s.dataset.pal]), first = root.hasAttribute('data-enter');
  root.classList.add('live'); root.style.setProperty('--n', n);
  const scene = paper(canvas, ['storm', ...forms]); if (!scene) { root.classList.remove('live'); flat(); return; }
  canvas.addEventListener('webglcontextlost', () => { flat(); root.classList.remove('live'); stage.removeAttribute('style'); shots.forEach(s => s.removeAttribute('style')); });
  const nav = document.querySelector('#nav'), rail = [...root.querySelectorAll('.rail button')], span = n - 1 + .35;
  const reach = () => { const r = root.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)) * span; };
  const go = i => scrollTo({ top: root.getBoundingClientRect().top + scrollY + (root.offsetHeight - innerHeight) * i / span + 2, behavior: 'smooth' });
  rail.forEach((b, i) => b.addEventListener('click', () => go(i)));
  shots.forEach((s, i) => s.addEventListener('focusin', () => { if (Math.abs(p - i) > .3 && s.matches(':has(:focus-visible)')) go(i); }));
  let p = reach(), born = -1;
  const pause = run(root, (time, dt) => {
    if (!root.classList.contains('live')) return;
    if (born < 0) born = time;
    p += (Math.min(reach(), n - 1) - p) * (1 - Math.exp(-Math.max(dt, .016) * 7));
    const i = Math.min(n - 2, Math.floor(p)), T = clamp((p - i - .22) / .62), b = smooth(.36, .64, T), enter = first ? clamp((time - born) / 2.6) : 1;
    const pal = pals[i].map((c, j) => c.map((v, k) => mix(v, pals[i + 1][j][k], b)));
    stage.style.setProperty('--bg', css(pal[0]));
    scene.draw(enter < 1 && p < .2 ? { from: 'storm', to: forms[0], T: enter, time, dt, pal, side: true } : { from: forms[i], to: forms[i + 1], T, time, dt, pal, side: true });
    shots.forEach((s, j) => { const o = j === i ? 1 - clamp(T / .3) : j === i + 1 ? clamp((T - .7) / .3) : 0, dir = j === i ? -1 : 1;
      s.style.opacity = o; s.style.transform = `translateY(${dir * (1 - o) * 70}px)`; s.style.pointerEvents = o > .5 ? '' : 'none'; });
    const now = T < .5 ? i : i + 1; rail.forEach((r, j) => r.setAttribute('aria-current', j === now ? 'step' : 'false')); root.style.setProperty('--at', clamp(p / (n - 1)).toFixed(3));
    root.classList.toggle('light', pals[now][0] === INK);
    const r = root.getBoundingClientRect(), under = r.top <= 40 && r.bottom > 60;
    nav.classList.toggle('over', under); nav.classList.toggle('cream', under && pals[now][0] === INK);
  });
  new IntersectionObserver(e => { if (!e[e.length - 1].isIntersecting) nav.classList.remove('over', 'cream'); }).observe(root);
  const hush = root.querySelector('.hush'); if (hush) hush.addEventListener('click', () => { hush.textContent = pause() ? 'Play motion' : 'Pause motion'; });
}
function single(canvas) {
  const scene = paper(canvas, ['storm', canvas.dataset.form]); if (!scene) return;
  let born = -1; const pal = PAL[canvas.dataset.pal];
  const pause = run(canvas, (time, dt) => { if (born < 0) born = time; scene.draw({ from: 'storm', to: canvas.dataset.form, T: clamp((time - born) / 2.6), time, dt, pal, side: false }); });
  const hush = canvas.parentNode.querySelector('.hush'); hush.hidden = false; hush.addEventListener('click', () => { hush.textContent = pause() ? 'Play motion' : 'Pause motion'; });
}
if (!calm) Promise.race([document.fonts.load('800 60px Archivo'), new Promise(r => setTimeout(r, 1500))]).then(() => {
  document.querySelectorAll('.story').forEach(story); document.querySelectorAll('canvas[data-form]').forEach(single);
});
}
