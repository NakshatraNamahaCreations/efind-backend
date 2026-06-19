import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {
  sendContactMail,
  sendQuoteMail,
  sendEnquiryMail,
  verifyTransport,
} from './mailer.js';

const app = express();
const PORT = process.env.PORT || 5000;

const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, cb) {
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.includes('*') || ALLOWED_ORIGINS.includes(origin)) {
      return cb(null, true);
    }
    console.warn(`[cors] rejected origin: ${origin}`);
    return cb(null, false);
  },
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '100kb' }));

console.log('[cors] allowed origins:', ALLOWED_ORIGINS);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/contact', async (req, res) => {
  const { name, email, phone, subject, message } = req.body || {};

  if (!name || !email || !phone || !subject || !message) {
    return res.status(400).json({ ok: false, error: 'All fields are required.' });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ ok: false, error: 'Invalid email address.' });
  }

  try {
    const info = await sendContactMail({ name, email, phone, subject, message });
    console.log(`[contact] mail sent: ${info.messageId}`);
    res.json({ ok: true, messageId: info.messageId });
  } catch (err) {
    console.error('[contact] send failed:', err);
    res.status(500).json({ ok: false, error: 'Failed to send message. Please try again later.' });
  }
});

const SUPPORTED_SERVICES = new Set([
  'Trademark Registration',
  'Trademark Objection',
  'Trademark Certification',
  'Trademark Opposition',
  'Trademark Hearing',
  'Trademark Rectification',
  'Trademark Renewal',
  'Expedited Trademark Registration',
  'Copyright Registration',
  'Copyright Objection',
]);

app.post('/api/quote', async (req, res) => {
  const { service, fields } = req.body || {};

  if (!service || typeof service !== 'string') {
    return res.status(400).json({ ok: false, error: 'service is required.' });
  }
  if (!SUPPORTED_SERVICES.has(service)) {
    return res.status(400).json({ ok: false, error: `Unsupported service: ${service}` });
  }
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
    return res.status(400).json({ ok: false, error: 'fields must be an object.' });
  }

  const hasValue = Object.values(fields).some((v) => v != null && String(v).trim() !== '');
  if (!hasValue) {
    return res.status(400).json({ ok: false, error: 'Please fill in at least one field.' });
  }

  try {
    const info = await sendQuoteMail({ service, fields });
    console.log(`[quote] sent for "${service}": ${info.messageId}`);
    res.json({ ok: true, messageId: info.messageId });
  } catch (err) {
    console.error('[quote] send failed:', err);
    res.status(500).json({ ok: false, error: 'Failed to send. Please try again later.' });
  }
});

const ENQUIRY_CATEGORIES = new Set(['Trademark', 'Copyright']);

app.post('/api/enquiry', async (req, res) => {
  const { category, fields } = req.body || {};

  if (!category || !ENQUIRY_CATEGORIES.has(category)) {
    return res
      .status(400)
      .json({ ok: false, error: 'category must be "Trademark" or "Copyright".' });
  }
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) {
    return res.status(400).json({ ok: false, error: 'fields must be an object.' });
  }

  const name = String(fields.name || '').trim();
  const phone = String(fields.phone || '').trim();
  const subject = String(fields.subject || '').trim();
  if (!name || !phone || !subject) {
    return res.status(400).json({
      ok: false,
      error: 'Contact name, contact number and subject are required.',
    });
  }

  try {
    const info = await sendEnquiryMail({ category, fields });
    console.log(`[enquiry] sent for "${category}" / ${name}: ${info.messageId}`);
    res.json({ ok: true, messageId: info.messageId });
  } catch (err) {
    console.error('[enquiry] send failed:', err);
    res
      .status(500)
      .json({ ok: false, error: 'Failed to send enquiry. Please try again later.' });
  }
});

app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
  verifyTransport();
});
