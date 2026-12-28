/* ------------------------------------------------------------------
   HAP contact details. The form posts to api/enquiry.js, which emails HAP.
   These are used for the WhatsApp button and if sending fails.
   whatsapp: country code + number, digits only. Example: '91XXXXXXXXXX'
------------------------------------------------------------------- */
const CONTACT = { whatsapp: '919345298433', email: 'virajrbnv1@gmail.com' };

{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (calm) root.classList.add('calm');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
const INK = '#1C1C1E', COR = '#FF6A4D', CREAM = '#F1ECDF';

/* ---------- the logo, with a corner that really folds ---------- */
const HA = 'M0 0h56v88h72V0h56v260h-56V132H56v128H0zM285 0h72L446 260h-62L365.52 206H276.48L258 260H196zM321 75.98L290.86 164H351.14z';
const P = 'M458 0h184v132H514v128H458zM514 44v44h72V44z';
function mark(svg, t) {
  if (!svg.firstChild) svg.innerHTML =
    `<g><path fill="currentColor" d="${HA.slice(0, HA.indexOf('M285'))}"/></g><g><path fill="currentColor" fill-rule="evenodd" d="${HA.slice(HA.indexOf('M285'))}"/></g><g><path class="u" fill="currentColor" d="M514 131h128L514 260z"/><path class="c"/><path fill="currentColor" fill-rule="evenodd" d="${P}"/></g>`;
  const k = Math.cos(clamp(t) * Math.PI), x = 578 + 64 * k, y = 196 + 64 * k;
  const c = $('.c', svg);
  c.setAttribute('d', `M642 132L${x} ${y}L514 260z`);
  c.setAttribute('fill', k > 0 ? 'currentColor' : COR);
  $('.u', svg).style.display = t >= 1 ? 'none' : '';
}
$$('.mark').forEach(s => { s.setAttribute('viewBox', '0 0 642 260'); s.style.aspectRatio = '642/260'; mark(s, 1); });

const brand = $('.brand'), brandMark = $('.brand .mark');
let foldRun = 0;
brand.addEventListener('pointerenter', () => {
  if (calm) return;
  const id = ++foldRun, t0 = performance.now();
  (function step(n) {
    if (id !== foldRun) return;
    const t = clamp((n - t0) / 800);
    mark(brandMark, t < 1 ? .5 + .5 * Math.cos(t * 2 * Math.PI) : 1);
    if (t < 1) requestAnimationFrame(step);
  })(t0);
});

/* ---------- the hero page: a sheet that rolls off the screen ---------- */
const cover = $('#cover'), canvas = $('#page');
const VS = `attribute vec2 a;uniform vec2 R,D;uniform float F,r,S;varying vec2 u;varying float g,z;
void main(){u=a;vec2 p=a*R;float s=dot(p,D),k=s-F,n=s;g=0.;z=0.;
if(k>0.){g=k/r;if(g<3.14159265){n=F+r*sin(g);z=r*(1.-cos(g));}else{n=F-(k-3.14159265*r);z=2.*r;}}
p+=D*(n-s);
if(S>0.){p+=vec2(.35,.6)*z*(.35+S*.22);gl_Position=vec4(p/R*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);return;}
vec2 c=(p-R*.5)/(1.-z/2200.);gl_Position=vec4(c/R*vec2(2.,-2.),-z/3000.,1.);}`;
const FS = `precision highp float;uniform sampler2D T;uniform float M;varying vec2 u;varying float g,z;
void main(){if(M>1.5){if(g<=0.)discard;gl_FragColor=vec4(0.,0.,0.,.05);return;}
vec3 c;if(g<1.5708){c=texture2D(T,u).rgb*(1.-.42*smoothstep(0.,1.5708,g));}
else{float q=clamp((g-1.5708)/1.5708,0.,1.);float l=.70+.30*smoothstep(0.,1.,q)+.10*exp(-pow((q-.62)*5.,2.));c=vec3(1.,.416,.302)*l;}
gl_FragColor=vec4(c,1.);}`;
let gl, loc, count, W = 0, Hh = 0, texReady = false;

function initGL() {
  gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return false;
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return false; }
    gl.attachShader(pr, s);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
  gl.useProgram(pr);
  const nx = 120, ny = 80, v = [], ix = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx, j / ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; ix.push(a, c, b, b, c, d);
  }
  count = ix.length;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  loc = Object.fromEntries(['R', 'D', 'F', 'r', 'S', 'M'].map(n => [n, gl.getUniformLocation(pr, n)]));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
  return true;
}
/* print the real HTML of the cover onto the paper, at the same positions */
function printPage() {
  W = cover.offsetWidth; Hh = cover.offsetHeight;
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE), d = Math.min(devicePixelRatio || 1, 2, max / Math.max(W, Hh));
  canvas.width = Math.round(W * d); canvas.height = Math.round(Hh * d);
  const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
  const x = c.getContext('2d'); x.scale(d, d);
  x.fillStyle = CREAM; x.fillRect(0, 0, W, Hh);
  const o = cover.getBoundingClientRect();
  const b = $('.mark', cover).getBoundingClientRect(), s = b.width / 642;
  x.save(); x.translate(b.left - o.left, b.top - o.top); x.scale(s, s);
  x.fillStyle = COR; x.fill(new Path2D('M512 130H642V132L514 260H512z'));
  x.fillStyle = INK; x.fill(new Path2D(HA), 'evenodd'); x.fill(new Path2D(P), 'evenodd'); x.restore();
  x.fillStyle = INK; x.textBaseline = 'alphabetic';
  for (const l of $$('.ln', cover)) {
    const r = l.getBoundingClientRect(), st = getComputedStyle(l), f = parseFloat(st.fontSize);
    x.font = `800 semi-expanded ${f}px Archivo, Arial, sans-serif`;
    if ('letterSpacing' in x) x.letterSpacing = st.letterSpacing;
    x.fillText(l.textContent, r.left - o.left, r.top - o.top + f * .87);
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.viewport(0, 0, canvas.width, canvas.height);
  texReady = true;
}
function drawPage(t, lift) {
  const n = Math.hypot(1, .8), dx = 1 / n, dy = .8 / n, L = W * dx + Hh * dy, big = .13 * L;
  const r = mix(20, big, smooth(t * 1.6)), F = mix(L - lift, -big - 40, t);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(loc.R, W, Hh); gl.uniform2f(loc.D, dx, dy); gl.uniform1f(loc.F, F); gl.uniform1f(loc.r, r);
  const draw = (S, M) => { gl.uniform1f(loc.S, S); gl.uniform1f(loc.M, M); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); };
  gl.enable(gl.DEPTH_TEST); draw(0, 0);
  gl.disable(gl.DEPTH_TEST); for (let i = 1; i <= 5; i++) draw(i * 1.4, 2);
  gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
  draw(0, 1);
}

/* ---------- statement, word by word ---------- */
const say = $('#say');
say.innerHTML = say.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
const words = $$('span', say);

/* ---------- services sheet ---------- */
$('#petals').innerHTML = Array.from({ length: 10 }, (_, i) => `<ellipse cx="100" cy="48" rx="19" ry="42" fill="${i % 2 ? '#FF6A4D' : '#F1ECDF'}" transform="rotate(${i * 36} 100 100)"/>`).join('');
const sheet = $('#sheet'), faces = $$('.face', sheet), kinds = $$('.kinds li'), scene = $('.scene'), shade = $('.scene .shadow');
const SIZES = [[580, 400, 10], [270, 540, 38], [360, 490, 2]];
faces.forEach((f, i) => f.style.transform = `rotateY(${i * 180}deg)`);
function setSheet(q, time) {
  const i = Math.min(1, Math.floor(q)), e = smooth((q - i - .3) / .4), a = SIZES[i], b = SIZES[i + 1];
  const w = mix(a[0], b[0], e), h = mix(a[1], b[1], e), idx = i + (e > .5 ? 1 : 0);
  const s = Math.min(scene.clientWidth / 610, scene.clientHeight / 600, 1.3);
  sheet.style.width = w + 'px'; sheet.style.height = h + 'px'; sheet.style.borderRadius = mix(a[2], b[2], e) + 'px';
  const bob = calm ? 0 : Math.sin(time / 1100) * 7;
  sheet.style.transform = `translate(-50%,-50%) translateY(${bob - Math.sin(e * Math.PI) * 50}px) scale(${s}) rotateX(calc(${7 - bob * .25}deg + var(--tip,0)*1deg)) rotateZ(${mix(-3, 3, (q % 2) / 2)}deg) rotateY(calc(${(i + e) * 180 - 12}deg + var(--spin,0)*1deg))`;
  shade.style.transform = `scaleX(${(w / 580 + .3) * (1 - Math.sin(e * Math.PI) * .5)})`;
  faces.forEach((f, j) => f.classList.toggle('on', j === idx));
  kinds.forEach((k, j) => k.classList.toggle('on', j === idx));
}

/* ---------- work ---------- */
const projects = $$('.project');

/* ---------- AmazeTrack feature sheet ---------- */
const feats = $('#amazeAll');
$('#amazeOpen').addEventListener('click', () => feats.showModal());
$('#amazeClose').addEventListener('click', () => feats.close());
feats.addEventListener('click', e => { if (e.target !== feats) return; const r = feats.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) feats.close(); });

/* ---------- projects counter ---------- */
const roll = $('#roll');
roll.setAttribute('role', 'img');
roll.innerHTML = [...'3'].map(c => /\d/.test(c) ? `<span data-d="${c}">${Array.from({ length: 11 + +c }, (_, i) => `<b>${i % 10}</b>`).join('')}</span>` : `<span><b>${c}</b></span>`).join('');
const spin = on => $$('[data-d]', roll).forEach(s => s.style.transform = on ? `translateY(${-(10 + +s.dataset.d) * 1.08}em)` : '');
if (calm) spin(true); else new IntersectionObserver(e => e[0].isIntersecting && spin(true), { threshold: .8 }).observe(roll);

/* ---------- main loop ---------- */
const hero = $('#hero'), services = $('#services'), slides = $$('.slide'), deck = $('#deck'), cards = $$('.card'), foot = $('#foot'), huge = $('.huge');
const nav = $('#nav'), zones = $$('[data-nav]'), herofoot = $('#herofoot'), corner = $('#corner');
let vh = innerHeight, useGL = false, peel = 0, intro = 1, introAt = 0, near = 0, nearT = 0, qs = 0, dealt = 0, lastY = scrollY, hideNav = false;
const through = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - vh)); };
const seen = el => { const r = el.getBoundingClientRect(); return r.bottom > -100 && r.top < vh + 100; };

function measure() {
  vh = innerHeight;
  projects.forEach(p => p.style.top = calm ? '' : Math.min(0, vh - p.offsetHeight) + 'px');
  if (useGL && (cover.offsetWidth !== W || cover.offsetHeight !== Hh)) printPage();
}
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  nearT = clamp(1 - Math.hypot(innerWidth - e.clientX, vh - e.clientY) / 520);
}, { passive: true });
corner.addEventListener('click', () => scrollTo({ top: hero.offsetTop + (hero.offsetHeight - vh) * .5, behavior: calm ? 'auto' : 'smooth' }));

function frame(now) {
  /* hero */
  if (seen(hero)) {
    const h = through(hero), goal = clamp(h / .5);
    peel += (goal - peel) * .14; if (Math.abs(goal - peel) < .0004) peel = goal;
    if (introAt) { const k = clamp((now - introAt) / 1700); intro = 1 - (1 - Math.pow(1 - k, 3)); }
    near += (nearT - near) * .1;
    const t = Math.max(peel, intro);
    if (useGL) {
      const small = Math.min(1, W / 900);
      canvas.style.visibility = t >= .999 ? 'hidden' : '';
      if (t < .999) drawPage(t, (150 + near * 190 + Math.sin(now / 900) * 10) * mix(.3, 1, small));
    } else cover.style.transform = `translateY(${-t * 105}%)`;
    const fade = clamp(1 - t * 12);
    herofoot.style.opacity = fade; herofoot.style.visibility = fade ? '' : 'hidden';
    corner.style.visibility = fade ? '' : 'hidden';
    const lit = (h - .2) / .62 * (words.length + 3);
    words.forEach((w, i) => w.style.opacity = mix(.12, 1, clamp(lit - i)));
  }
  /* services */
  if (seen(services)) { const g = through(services) * 2; qs += (g - qs) * .16; setSheet(qs, now); }
  /* work */
  projects.forEach((p, i) => {
    const r = p.getBoundingClientRect();
    if (r.top > vh || r.bottom < 0) return;
    p.style.setProperty('--p', smooth((vh - r.top) / (vh * .95)).toFixed(4));
    const nx = projects[i + 1];
    if (nx) { const c = clamp((vh - nx.getBoundingClientRect().top) / vh); p.firstElementChild.style.transform = c ? `scale(${1 - c * .12}) rotate(${-c * 3}deg)` : ''; }
  });
  /* numbers */
  slides.forEach(s => { const r = s.parentNode.getBoundingClientRect(); if (r.top < vh && r.bottom > 0) {
    const y = r.top + s.offsetTop, k = clamp((vh - y) / (vh * .62)); s.style.transform = `translateX(${s.dataset.from * 2.4 * (1 - smooth(k))}vw) skewX(var(--sk,0deg))`; } });
  /* team: dealt from one stack */
  if (seen(deck)) {
    const r = deck.getBoundingClientRect(), g = clamp((vh * .98 - r.top) / (vh * .62));
    dealt += (g - dealt) * .14; const mid = deck.clientWidth / 2;
    const row = cards[0].offsetTop;
    cards.forEach((c, i) => {
      const e = 1 - smooth(dealt * 1.45 - i * .15), x = mid - (c.offsetLeft - deck.offsetLeft + c.offsetWidth / 2);
      c.style.transform = e > .001 ? `translate(${x * e}px,${(row - c.offsetTop) * e + e * 40}px) rotate(${(i - 1.5) * 9 * e}deg)` : '';
    });
  }
  /* footer logo folds itself */
  if (seen(foot)) { const r = huge.getBoundingClientRect(); mark(huge, smooth((vh - r.top - r.height * .55) / (r.height * .42))); }
  /* nav */
  const y = scrollY;
  if (Math.abs(y - lastY) > 4) { hideNav = y > lastY && y > 60; lastY = y; }
  nav.classList.toggle('hide', hideNav || intro > .3 || (peel > .06 && peel < .97));
  const z = zones.filter(s => s.getBoundingClientRect().top <= 40).pop();
  nav.classList.toggle('home', z === hero && peel < .97);
  nav.classList.toggle('cream', !!z && (z === hero ? peel > .5 : z.dataset.nav === 'cream'));
  requestAnimationFrame(frame);
}

function still() { /* reduced motion: finished state, no loop */
  const pick = () => { sheet.style.width = '580px'; const s = Math.min(scene.clientWidth / 610, 1); sheet.style.transform = `translate(-50%,-50%) scale(${s})`; };
  pick(); addEventListener('resize', pick);
  words.forEach(w => w.style.opacity = 1);
  const tint = () => { const z = zones.filter(s => s.getBoundingClientRect().top <= 40).pop(); nav.classList.toggle('cream', !!z && (z === hero ? scrollY > vh - 60 : z.dataset.nav === 'cream')); };
  addEventListener('scroll', tint, { passive: true });
}

if (calm) still();
else Promise.race([document.fonts.load('800 semi-expanded 60px Archivo').then(() => document.fonts.ready), new Promise(r => setTimeout(r, 2500))]).then(() => {
  try { if (initGL()) { useGL = true; root.classList.add('gl'); printPage(); } } catch (e) { console.warn(e); useGL = false; root.classList.remove('gl'); }
  canvas.addEventListener('webglcontextlost', () => { useGL = false; root.classList.remove('gl'); });
  if (scrollY > 40) intro = 0; else introAt = performance.now() + 150;
  measure(); addEventListener('resize', measure); addEventListener('load', measure);
  requestAnimationFrame(frame);
});

/* ---------- contact ---------- */
const form = $('#brief'), note = $('#note'), send = $('#send'), plane = $('#plane');
const field = n => form.elements[n].value.trim();
const stop = (n, words) => { note.textContent = words; form.elements[n].focus(); };
const reachable = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || (/^[+\d\s().-]+$/.test(v) && v.replace(/\D/g, '').length >= 8);
$('#viaWa').addEventListener('click', () => {
  if (!field('idea')) return stop('idea', 'Tell us a little about your idea first.');
  const who = field('who'), msg = `Hi HAP${who ? `, I’m ${who}` : ''}. I need ${field('kind')}.\n\n${field('idea')}`;
  open(`https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  note.textContent = 'Opening WhatsApp. Press send there to reach us.';
});
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (send.disabled) return;
  if (!reachable(field('reach'))) return stop('reach', 'Add a phone number or email so we can reply.');
  if (!field('idea')) return stop('idea', 'Tell us a little about your idea first.');
  send.disabled = true; note.textContent = 'Sending…';
  let ok = false, status = 0;
  try {
    const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    ok = r.ok; status = r.status;
  } catch {}
  send.disabled = false;
  if (!ok) {
    note.textContent = status === 429 ? 'That’s a lot of messages. Please wait a few minutes, or use WhatsApp.' : `That didn’t send. Please use WhatsApp instead, or email ${CONTACT.email}.`;
    return;
  }
  note.textContent = 'Sent. We’ll get back to you soon.';
  form.reset();
  form.dispatchEvent(new Event('sent'));
  if (calm) return;
  const box = $('#contact').getBoundingClientRect(), b = send.getBoundingClientRect(), x = b.left, y = b.top - box.top - 30;
  plane.animate([
    { opacity: 0, transform: `translate(${x}px,${y}px) scale(.2) rotate(20deg)` },
    { opacity: 1, transform: `translate(${x - 60}px,${y - 30}px) scale(.8) rotate(8deg)`, offset: .18 },
    { opacity: 1, transform: `translate(${box.width * .3}px,${y * .55}px) scale(1) rotate(-14deg)`, offset: .5 },
    { opacity: 1, transform: `translate(${box.width * .62}px,${y * .35}px) scale(1.1) rotate(6deg)`, offset: .75 },
    { opacity: 1, transform: `translate(${box.width + 80}px,-160px) scale(1.3) rotate(-18deg)` }
  ], { duration: 2400, easing: 'cubic-bezier(.45,.05,.4,1)' });
});
$('#yr').textContent = new Date().getFullYear();
}
