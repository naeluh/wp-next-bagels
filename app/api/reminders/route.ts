import Stripe from 'stripe';
import { addDays, today } from '../../../lib/dates';
import { sendReminder } from '../../../lib/mail';
import { readOrder } from '../../../lib/order';

export const maxDuration = 60;

/**
 * Daily job (vercel.json): reminds customers the day before and the morning of
 * their pickup or brunch-bag delivery.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const { origin } = new URL(req.url);
  let sent = 0;
  let failed = 0;

  for (const [when, day] of [
    ['today', today()],
    ['tomorrow', addDays(today(), 1)],
  ]) {
    for (const field of ['pickupDay', 'brunchDay']) {
      const query = `status:'succeeded' AND metadata['${field}']:'${day}'`;
      for await (const { id } of stripe.paymentIntents.search({
        query,
        limit: 100,
      })) {
        try {
          // Search lags by up to a minute, so read the payment itself.
          const payment = await stripe.paymentIntents.retrieve(id);
          const order = readOrder(payment);
          const mark = `reminded_${field}_${when}`;
          if (!order || payment.metadata[mark]) continue;
          await sendReminder(order, when, origin);
          await stripe.paymentIntents.update(id, {
            metadata: { [mark]: 'yes' },
          });
          sent++;
        } catch (error) {
          console.error(`Reminder for ${id} failed`, error);
          failed++;
        }
      }
    }
  }
  return Response.json({ sent, failed }, { status: failed ? 500 : 200 });
}
