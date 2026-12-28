/* Emails an enquiry from the contact form, using Resend (https://resend.com).
   Vercel environment variables:
     RESEND_API_KEY  required
     ENQUIRY_FROM    optional, once a domain is verified in Resend. Example: 'HAP <hello@yourdomain.com>'
   Without a verified domain, Resend only delivers to the address that owns the Resend account. */
const TO = 'virajrbnv1@gmail.com';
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

  const who = line(body.who, 100), reach = line(body.reach, 200), idea = text(body.idea, 5000);
  const kind = KINDS.includes(body.kind) ? body.kind : 'something new';
  if (!idea) return reply(400, { error: 'idea' });
  if (!isEmail(reach) && !isPhone(reach)) return reply(400, { error: 'reach' });

  if (tooMany(req.headers['x-real-ip'] || 'unknown')) return reply(429, { error: 'limit' });
  if (!process.env.RESEND_API_KEY) { console.error('RESEND_API_KEY is not set'); return reply(503, { error: 'setup' }); }

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ENQUIRY_FROM || 'HAP website <onboarding@resend.dev>',
        to: [TO],
        subject: `New enquiry: ${kind}${who ? `, from ${who}` : ''}`,
        text: `Name: ${who || 'not given'}\nContact: ${reach}\nNeeds: ${kind}\n\n${idea}`,
        ...(isEmail(reach) && { reply_to: reach })
      })
    });
    if (!r.ok) { console.error('Resend refused the email, status', r.status); return reply(502, { error: 'send' }); }
    return reply(200, { ok: true });
  } catch (e) { console.error('Could not reach Resend:', e.name); return reply(502, { error: 'send' }); }
};
