/* AI Data Services and Data Partnerships pages: header, sample comparison, workflow line, enquiry forms. */
{
const EMAIL = 'hap@haveapage.com';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- header ---------- */
const nav = $('#nav');
let lastY = scrollY;
const onScroll = () => {
  const y = scrollY;
  nav.classList.toggle('stuck', y > 20);
  if (Math.abs(y - lastY) > 4) { nav.classList.toggle('hide', y > lastY && y > 120); lastY = y; }
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();
$('#yr').textContent = new Date().getFullYear();

/* ---------- headings rise word by word, cards are dealt in, cards lean towards the cursor ---------- */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  const once = (els, play, threshold) => { const io = new IntersectionObserver(all => all.filter(e => e.isIntersecting).forEach((e, i) => { io.unobserve(e.target); play(e.target, i); }), { threshold }); els.forEach(el => io.observe(el)); };
  const heads = $$('.band h2, .choose h2, .contact h2, .top h1');
  heads.forEach(h => {
    const parts = h.textContent.trim().split(/\s+/); h.textContent = '';
    parts.forEach((t, i) => { const w = document.createElement('span'), s = document.createElement('span'); w.className = 'w'; s.textContent = t; w.append(s); h.append(i ? ' ' : '', w); });
  });
  once(heads, h => $$('.w>span', h).forEach((s, i) => s.animate([{ transform: 'translateY(110%) rotate(8deg)' }, { transform: 'none' }], { duration: 900, delay: i * 70, easing: ease, fill: 'backwards' })), .2);
  once($$('.cards>li, .models>li, .handover>.leaf, .sample, .door'), (el, i) => el.animate([{ opacity: 0, transform: `perspective(900px) translateY(120px) rotateX(-38deg) rotate(${i % 2 ? 5 : -5}deg)` }, { opacity: 1, transform: 'perspective(900px)' }], { duration: 1000, delay: i * 90, easing: ease, fill: 'backwards' }), .05);
  once($$('.kindsof li, .principles li, .plain li'), (el, i) => el.animate([{ clipPath: 'inset(0 100% 0 0)', transform: 'translateX(-40px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], { duration: 900, delay: i * 70, easing: ease, fill: 'backwards' }), 0);
  if (matchMedia('(hover:hover)').matches) $$('.cards>li, .models>li, .sample').forEach(el => {
    el.classList.add('tilt');
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg'); el.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 7 + 'deg'); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}

/* ---------- sample comparison ---------- */
const sample = $('#sample');
if (sample) {
  const picks = $$('.answer', sample), record = $('#record'), blank = $('#blank');
  const OUT = {
    A: ['Response A', 'A is incorrect', 'Sent for a second review. 1900 divides by 100 but not by 400, so it was not a leap year.'],
    B: ['Response B', 'B is correct', 'B applies the full rule. A stops at “divides by 4” and reaches the wrong answer.']
  };
  record.hidden = true; blank.hidden = false;
  picks.forEach(b => {
    b.disabled = false;
    b.addEventListener('click', () => {
      picks.forEach(p => p.setAttribute('aria-pressed', p === b));
      $$('dd', record).forEach((d, i) => d.textContent = OUT[b.dataset.pick][i]);
      record.hidden = false; blank.hidden = true;
    });
  });
}

/* ---------- enquiry forms: post to api/enquiry.js ---------- */
const isEmail = v => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(v);
const isSite = v => /^(https?:\/\/)?([a-z\d-]+\.)+[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test(v);
$$('form[data-enquiry]').forEach(form => {
  const note = $('.note', form), send = $('[type=submit]', form), fields = $$('[data-name]', form);
  form.noValidate = true;
  const problem = el => {
    const v = el.value.trim();
    if (!v) return el.required ? (el.tagName === 'SELECT' ? `Choose an option for ${el.dataset.name}.` : `Enter ${el.dataset.name}.`) : '';
    if (el.type === 'email' && !isEmail(v)) return 'Enter an email address like name@company.com.';
    if (el.name === 'website' && !isSite(v)) return 'Enter a website address like company.com.';
    return '';
  };
  const mark = (el, words) => {
    $(`#${el.id}-err`).textContent = words;
    if (words) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !!words;
  };
  fields.forEach(el => {
    el.addEventListener('blur', () => { if (el.value.trim()) mark(el, problem(el)); });
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid')) mark(el, problem(el)); });
  });
  const say = (words, state = '') => { note.textContent = words; note.dataset.state = state; };
  const failed = words => {
    say(`${words} Your details are still here. You can also email `, 'bad');
    const a = document.createElement('a'); a.href = `mailto:${EMAIL}`; a.textContent = EMAIL; note.append(a, '.');
  };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (send.disabled) return;
    const wrong = fields.filter(el => mark(el, problem(el)));
    if (wrong.length) { say(wrong.length === 1 ? 'One field needs attention.' : `${wrong.length} fields need attention.`, 'bad'); wrong[0].focus(); return; }
    send.disabled = true; say('Sending…');
    let status = 0, body = {};
    try {
      const r = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      status = r.status; body = await r.json().catch(() => ({}));
    } catch {}
    send.disabled = false;
    if (status === 200 && body.ok) { form.reset(); say('Your enquiry has been sent. We’ll reply to the email address you gave.', 'good'); return; }
    const el = status === 400 && fields.find(f => f.name === body.error);
    if (el) { mark(el, 'Please check this field.'); say('One field needs attention.', 'bad'); el.focus(); return; }
    failed(status === 429 ? 'Too many enquiries were sent from your connection. Please wait ten minutes.' : 'Your enquiry didn’t send.');
  });
});

/* a card can choose the matching option in the form */
$$('[data-choose]').forEach(a => a.addEventListener('click', () => {
  const s = $('form[data-enquiry] select'); s.value = a.dataset.choose; s.dispatchEvent(new Event('input'));
}));
}
