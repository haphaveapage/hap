/* Emails an enquiry from the contact form, the AI project form or the partnership form, using Resend (https://resend.com).
   Vercel environment variables:
     RESEND_API_KEY  required
     ENQUIRY_FROM    optional, once a domain is verified in Resend. Example: 'HAP <hello@yourdomain.com>'
   Without a verified domain, Resend only delivers to the address that owns the Resend account,
   so enquiries go to BUSINESS alone until ENQUIRY_FROM is set, then to TO as well. */
const TO = 'virajrbnv1@gmail.com';
const BUSINESS = 'hap@haveapage.com';
const recipients = () => (process.env.ENQUIRY_FROM ? [BUSINESS, TO] : [BUSINESS]);
const KINDS = ['a website', 'an app', 'a business system', 'something new'];
const LIMIT = 5, WINDOW = 10 * 60 * 1000;

// Best effort: each running copy of this function counts separately and forgets on restart.
const hits = new Map();
function tooMany(ip, now = Date.now()) {
  for (const [k, t] of hits) if (now - t[t.length - 1] > WINDOW) hits.delete(k);
  const recent = (hits.get(ip) || []).filter(t => now - t < WINDOW);
  if (recent.length >= LIMIT) return true;
  hits.set(ip, [...recent, now]);
  return false;
}

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const line = (v, max) => text(v, max).replace(/\s+/g, ' ');
const isEmail = v => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(v);
const isPhone = v => /^[+\d\s().-]+$/.test(v) && v.replace(/\D/g, '').length >= 8;

const isSite = v => /^(https?:\/\/)?([a-z\d-]+\.)+[a-z]{2,}(:\d+)?([/?#]\S*)?$/i.test(v);

/* The two business forms. Options must match the ones in the pages. */
const FORMS = {
  project: {
    subject: b => `AI data project: ${b.type}, from ${b.company}`,
    fields: [
      { name: 'name', label: 'Name', max: 100 },
      { name: 'company', label: 'Company', max: 150 },
      { name: 'email', label: 'Email', max: 200, ok: isEmail },
      { name: 'type', label: 'Project type', max: 60, options: ['LLM Response Evaluation', 'RLHF & Preference Ranking', 'Coding & Reasoning Evaluation', 'AI Agent Testing', 'Data Annotation', 'Data Quality Assurance', 'Other'] },
      { name: 'details', label: 'Project description', max: 5000, long: true }
    ]
  },
  partner: {
    subject: b => `Partnership enquiry: ${b.interest}, from ${b.company}`,
    fields: [
      { name: 'name', label: 'Name', max: 100 },
      { name: 'company', label: 'Company / organisation', max: 150 },
      { name: 'email', label: 'Email', max: 200, ok: isEmail },
      { name: 'website', label: 'Website', max: 200, ok: isSite, optional: true },
      { name: 'role', label: 'Role', max: 100, optional: true },
      { name: 'interest', label: 'Partnership interest', max: 60, options: ['AI Data Partnership', 'Data Annotation & Labelling', 'LLM Evaluation', 'Human Feedback / RLHF', 'AI Agent Testing', 'Project Delivery Partnership', 'Vendor Partnership', 'Subcontracting Opportunity', 'Long-Term Collaboration', 'Other'] },
      { name: 'collaboration', label: 'Expected collaboration', max: 60, options: ['Pilot Project', 'One-Time Project', 'Recurring Projects', 'Long-Term Partnership', 'Exploring Opportunities'] },
      { name: 'details', label: 'Project details', max: 5000, long: true }
    ]
  }
};

/* Each reader returns { error: field } or the parts of the email. */
function readBusiness(form, body) {
  const b = {};
  for (const f of form.fields) {
    const v = b[f.name] = (f.long ? text : line)(body[f.name], f.max);
    if (v ? (f.ok && !f.ok(v)) || (f.options && !f.options.includes(v)) : !f.optional) return { error: f.name };
  }
  return {
    to: recipients(),
    subject: form.subject(b),
    text: form.fields.map(f => (f.long ? `\n${f.label}:\n${b[f.name]}` : `${f.label}: ${b[f.name] || 'not given'}`)).join('\n'),
    reply_to: b.email
  };
}
function readBrief(body) {
  const who = line(body.who, 100), reach = line(body.reach, 200), idea = text(body.idea, 5000);
  const kind = KINDS.includes(body.kind) ? body.kind : 'something new';
  if (!idea) return { error: 'idea' };
  if (!isEmail(reach) && !isPhone(reach)) return { error: 'reach' };
  return {
    to: recipients(),
    subject: `New enquiry: ${kind}${who ? `, from ${who}` : ''}`,
    text: `Name: ${who || 'not given'}\nContact: ${reach}\nNeeds: ${kind}\n\n${idea}`,
    ...(isEmail(reach) && { reply_to: reach })
  };
}

module.exports = async (req, res) => {
  const reply = (code, body) => res.status(code).json(body);
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return reply(405, { error: 'method' }); }

  const { origin } = req.headers;
  if (origin) {
    let host; try { host = new URL(origin).host; } catch {}
    if (host !== req.headers.host) return reply(403, { error: 'origin' });
  }

  let body; try { body = req.body; } catch {}
  if (!body || typeof body !== 'object') return reply(400, { error: 'body' });
  if (text(body.hap_ref, 10)) return reply(200, { ok: true }); // the hidden field: only bots fill it in

  const form = Object.hasOwn(FORMS, body.form) ? FORMS[body.form] : null;
  if (body.form && !form) return reply(400, { error: 'form' });
  const mail = form ? readBusiness(form, body) : readBrief(body);
  if (mail.error) return reply(400, { error: mail.error });

  if (tooMany(req.headers['x-real-ip'] || 'unknown')) return reply(429, { error: 'limit' });
  if (!process.env.RESEND_API_KEY) { console.error('RESEND_API_KEY is not set'); return reply(503, { error: 'setup' }); }

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ENQUIRY_FROM || 'HAP website <onboarding@resend.dev>',
        ...mail
      })
    });
    if (!r.ok) { console.error('Resend refused the email, status', r.status); return reply(502, { error: 'send' }); }
    return reply(200, { ok: true });
  } catch (e) { console.error('Could not reach Resend:', e.name); return reply(502, { error: 'send' }); }
};
