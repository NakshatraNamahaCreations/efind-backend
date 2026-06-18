import nodemailer from 'nodemailer';

const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;

if (!GMAIL_USER || !GMAIL_APP_PASSWORD) {
  console.warn(
    '[mailer] GMAIL_USER or GMAIL_APP_PASSWORD missing — copy server/.env.example to server/.env and fill it in.'
  );
}

export const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_APP_PASSWORD,
  },
});

export async function verifyTransport() {
  try {
    await transporter.verify();
    console.log(`[mailer] SMTP ready — sending as ${GMAIL_USER}`);
  } catch (err) {
    console.error('[mailer] SMTP verification failed:', err.message);
  }
}

const escapeHtml = (s = '') =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

export function buildContactEmail({ name, email, phone, subject, message }) {
  const safe = {
    name: escapeHtml(name),
    email: escapeHtml(email),
    phone: escapeHtml(phone),
    subject: escapeHtml(subject),
    message: escapeHtml(message).replace(/\n/g, '<br/>'),
  };

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #eee;border-radius:8px;overflow:hidden">
      <div style="background:#0b3d2e;color:#fff;padding:18px 24px">
        <h2 style="margin:0;font-size:18px">New Contact Form Submission</h2>
        <p style="margin:4px 0 0;font-size:12px;opacity:.85">Ezy Filings &mdash; efind24.com</p>
      </div>
      <div style="padding:20px 24px;color:#222;font-size:14px;line-height:1.6">
        <p><strong>Name:</strong> ${safe.name}</p>
        <p><strong>Email:</strong> ${safe.email}</p>
        <p><strong>Phone:</strong> ${safe.phone}</p>
        <p><strong>Subject:</strong> ${safe.subject}</p>
        <hr style="border:none;border-top:1px solid #eee;margin:16px 0"/>
        <p><strong>Message:</strong></p>
        <p>${safe.message}</p>
      </div>
    </div>
  `;

  const text =
    `New contact form submission\n\n` +
    `Name: ${name}\n` +
    `Email: ${email}\n` +
    `Phone: ${phone}\n` +
    `Subject: ${subject}\n\n` +
    `Message:\n${message}\n`;

  return { html, text };
}

const camelToTitle = (s = '') =>
  String(s)
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (c) => c.toUpperCase())
    .trim();

export function buildQuoteEmail({ service, fields }) {
  const entries = Object.entries(fields || {});

  const rows = entries
    .map(
      ([k, v]) => `
        <tr>
          <td style="padding:8px 14px;font-weight:600;color:#444;background:#fafafa;border-bottom:1px solid #eee;width:200px">
            ${escapeHtml(camelToTitle(k))}
          </td>
          <td style="padding:8px 14px;color:#222;border-bottom:1px solid #eee">
            ${escapeHtml(v == null || v === '' ? '—' : v)}
          </td>
        </tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #eee;border-radius:8px;overflow:hidden">
      <div style="background:#0b3d2e;color:#fff;padding:18px 24px">
        <h2 style="margin:0;font-size:18px">New Quote Request — ${escapeHtml(service)}</h2>
        <p style="margin:4px 0 0;font-size:12px;opacity:.85">Ezy Filings &mdash; efind24.com</p>
      </div>
      <div style="padding:20px 24px;color:#222;font-size:14px;line-height:1.6">
        <table style="width:100%;border-collapse:collapse;border:1px solid #eee;border-radius:6px;overflow:hidden">
          ${rows || `<tr><td style="padding:12px">No fields submitted.</td></tr>`}
        </table>
      </div>
    </div>
  `;

  const text =
    `New quote request — ${service}\n\n` +
    (entries.length
      ? entries.map(([k, v]) => `${camelToTitle(k)}: ${v || '—'}`).join('\n')
      : 'No fields submitted.') +
    '\n';

  return { html, text };
}

export async function sendQuoteMail({ service, fields }) {
  const { html, text } = buildQuoteEmail({ service, fields });
  const to = process.env.MAIL_TO || GMAIL_USER;

  return transporter.sendMail({
    from: `"Ezy Filings Website" <${GMAIL_USER}>`,
    to,
    subject: `[Quote] ${service}`,
    text,
    html,
  });
}

export function buildEnquiryEmail({ category, fields }) {
  const labels = {
    name: 'Contact person name',
    phone: 'Contact number',
    business: 'Business name',
    businessType: 'Business type',
    place: 'Place of business',
    subject: 'Subject of enquiry',
  };

  const order = ['name', 'phone', 'business', 'businessType', 'place', 'subject'];
  const entries = order
    .filter((k) => fields && fields[k] != null && String(fields[k]).trim() !== '')
    .map((k) => [labels[k] || camelToTitle(k), fields[k]]);

  const rows = entries
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:8px 14px;font-weight:600;color:#444;background:#fafafa;border-bottom:1px solid #eee;width:200px;vertical-align:top">
            ${escapeHtml(label)}
          </td>
          <td style="padding:8px 14px;color:#222;border-bottom:1px solid #eee;white-space:pre-wrap">
            ${escapeHtml(val)}
          </td>
        </tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #eee;border-radius:8px;overflow:hidden">
      <div style="background:#0b3d2e;color:#fff;padding:18px 24px">
        <h2 style="margin:0;font-size:18px">New ${escapeHtml(category)} Enquiry</h2>
        <p style="margin:4px 0 0;font-size:12px;opacity:.85">Ezy Filings &mdash; efind24.com</p>
      </div>
      <div style="padding:20px 24px;color:#222;font-size:14px;line-height:1.6">
        <table style="width:100%;border-collapse:collapse;border:1px solid #eee;border-radius:6px;overflow:hidden">
          ${rows || `<tr><td style="padding:12px">No fields submitted.</td></tr>`}
        </table>
      </div>
    </div>
  `;

  const text =
    `New ${category} enquiry\n\n` +
    entries.map(([label, val]) => `${label}: ${val}`).join('\n') +
    '\n';

  return { html, text };
}

export async function sendEnquiryMail({ category, fields }) {
  const { html, text } = buildEnquiryEmail({ category, fields });
  const to = process.env.MAIL_TO || GMAIL_USER;

  return transporter.sendMail({
    from: `"Ezy Filings Website" <${GMAIL_USER}>`,
    to,
    subject: `[Enquiry] ${category} — ${fields?.name || 'New lead'}`,
    text,
    html,
  });
}

export async function sendContactMail(payload) {
  const { html, text } = buildContactEmail(payload);
  const to = process.env.MAIL_TO || GMAIL_USER;

  return transporter.sendMail({
    from: `"Ezy Filings Website" <${GMAIL_USER}>`,
    to,
    replyTo: payload.email,
    subject: `[Website] ${payload.subject || 'New enquiry'} — ${payload.name}`,
    text,
    html,
  });
}
