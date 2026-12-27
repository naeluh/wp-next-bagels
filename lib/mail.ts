// Order emails: the template (ported from the old receipts server), signed
// links to the online copy, and sending through Mailgun.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Order } from './order';

const SITE = 'https://www.mamalagels.com';
const inProduction = () => process.env.VERCEL_ENV === 'production';

const escape = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const row = (html: string) =>
  `<tr><td style="padding:14px 0 0;font-size:16px;font-weight:bold">${html}</td></tr>`;

export function orderHtml(order: Order, heading = '') {
  const field = (label: string, value?: string) =>
    value ? row(`${label}: ${escape(value)}`) : '';
  return `
<table style="border:12px solid #fad113;border-collapse:collapse;color:#5e6166;font-family:sans-serif;width:100%;max-width:644px;margin:0 auto">
  <tr><td style="padding:16px 0" align="center">
    <img src="${SITE}/static/images/mamalagels-notag.png" alt="Mamalagels" width="196" style="width:196px">
  </td></tr>
  <tr><td style="padding:0 8%">
    <table style="border-collapse:collapse;width:100%">
      ${heading && `<tr><td style="font-size:16px;font-weight:bold;text-align:center">${escape(heading)}</td></tr>`}
      ${field('Pickup Location', order.pickup)}
      ${field('Pickup Time', order.pickupDate)}
      ${field('Brunch Bag Delivery Address', order.address)}
      ${field('Brunch Bag Delivery Date', order.deliveryDate)}
      ${field('Name', order.name)}
      ${field('Phone', order.phone)}
      ${field('Email address', order.email)}
      ${row(`Order Details:<br>${order.lines.map(escape).join('<br>')}`)}
      ${row(`Total Cost: $${order.total.toFixed(2)}`)}
    </table>
  </td></tr>
  <tr><td style="padding:28px 0;text-align:center;font-size:15px">
    <b>Mamalagels</b><br><br>
    <a href="${SITE}/" style="color:inherit">Visit Us Online</a>
  </td></tr>
</table>`;
}

// The receipt page shows contact details, so its link is signed: knowing or
// guessing a payment id isn't enough to open it.
const sign = (id: string, secret: string) =>
  createHmac('sha256', secret).update(`receipt:${id}`).digest('hex');

export function isSigned(id: string, signature: string | null) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !signature) return false;
  const expected = Buffer.from(sign(id, secret));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

const receiptUrl = (id: string, origin: string) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return ''; // a receipt without the link beats no receipt
  return `${inProduction() ? SITE : origin}/receipt/${id}?key=${sign(id, secret)}`;
};

const linkHtml = (id: string, origin: string) => {
  const url = receiptUrl(id, origin);
  return url
    ? `<p style="text-align:center"><a href="${url}">Click here to view your order online</a>, thanks!</p>`
    : '';
};

export const sendReceipt = (order: Order, origin: string) =>
  send(
    order.email,
    'Mamalagels Bagels Order Receipt',
    linkHtml(order.id, origin) + orderHtml(order)
  );

export const sendReminder = (order: Order, when: string, origin: string) =>
  send(
    order.email,
    'Mamalagels Bagels Order Reminder',
    `<p style="text-align:center">This is a reminder email, your order will be ready ${when}!</p>
<p style="text-align:center">If you have any questions, please email <a href="mailto:mamalagels@gmail.com">mamalagels@gmail.com</a></p>` +
      linkHtml(order.id, origin) +
      orderHtml(order, 'Order Reminder')
  );

async function send(to: string, subject: string, html: string) {
  const { MAILGUN_API_KEY, MAILGUN_DOMAIN, ORDER_EMAIL } = process.env;
  if (!MAILGUN_API_KEY || !MAILGUN_DOMAIN) {
    if (inProduction()) {
      throw new Error('MAILGUN_API_KEY and MAILGUN_DOMAIN are not set');
    }
    console.log(
      `\n--- EMAIL (not sent: no Mailgun key) ---\nTo: ${to}\nBcc: ${ORDER_EMAIL}\nSubject: ${subject}\n${html}\n--- END EMAIL ---\n`
    );
    return;
  }
  const body = new FormData();
  body.set('from', "Mamalagels <no-reply@mamalagels.com>");
  body.set('to', to);
  if (ORDER_EMAIL) body.set('bcc', ORDER_EMAIL);
  body.set('subject', subject);
  body.set('html', html);
  const res = await fetch(
    `https://api.mailgun.net/v3/${MAILGUN_DOMAIN}/messages`,
    {
      method: 'POST',
      headers: { Authorization: `Basic ${btoa(`api:${MAILGUN_API_KEY}`)}` },
      body,
    }
  );
  if (!res.ok) {
    throw new Error(`Mailgun answered ${res.status}: ${await res.text()}`);
  }
}
