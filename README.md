# efind24 mail server

Tiny Express + Nodemailer service that receives the website contact form
and emails it through a Gmail account.

## 1. Install

```bash
cd server
npm install
```

## 2. Configure Gmail credentials

Gmail no longer accepts your normal password for SMTP. You must use a
**Google App Password**:

1. Sign in to the Gmail account that will send the mail.
2. Enable 2-Step Verification: https://myaccount.google.com/security
3. Create an app password: https://myaccount.google.com/apppasswords
   - App: "Mail", Device: "Other" → name it `efind24`.
4. Copy the 16-character password.

Then create `server/.env` (copy from `.env.example`):

```env
GMAIL_USER=your.address@gmail.com
GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
MAIL_TO=manureddyv123@gmail.com
PORT=5000
CORS_ORIGIN=http://localhost:5173
```

## 3. Run

```bash
npm run dev      # auto-reload on file changes
# or
npm start
```

You should see:

```
[server] listening on http://localhost:5000
[mailer] SMTP ready — sending as your.address@gmail.com
```

## 4. How the frontend reaches it

`vite.config.js` proxies `/api/*` to `http://localhost:5000`, so during
`npm run dev` in the project root the React form posts to `/api/contact`
and the proxy forwards it to this server. In production, deploy this
server separately and point the frontend at its URL (or set up the same
reverse-proxy rule on your host).

## Endpoints

- `GET  /api/health`  → `{ ok: true }`
- `POST /api/contact` → body `{ name, email, phone, subject, message }`
- `POST /api/enquiry` → body `{ category, fields }` where `category` is `Trademark` or `Copyright` and `fields` is `{ name, phone, business, businessType, place, subject }` (name + phone + subject required).
- `POST /api/quote`   → body `{ service, fields }` where `service` is one of:
  - `Trademark Registration`, `Trademark Objection`, `Trademark Certification`,
    `Trademark Opposition`, `Trademark Hearing`, `Trademark Rectification`,
    `Trademark Renewal`, `Expedited Trademark Registration`,
    `Copyright Registration`, `Copyright Objection`
  - and `fields` is the page's form payload (e.g. `{ applicationNumber, brandName, class }`).
