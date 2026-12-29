import Stripe from 'stripe';
import { sendReceipt } from '../../../lib/mail';
import { readOrder } from '../../../lib/order';

export async function POST(req: Request) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  // Stripe signs the raw body, so read it as text before any parsing.
  const body = await req.text();
  const sig = req.headers.get('stripe-signature') ?? '';

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    return new Response(`Webhook Error: ${(err as Error).message}`, {
      status: 400,
    });
  }

  if (event.type === 'payment_intent.succeeded') {
    // Read the payment again: on a retry the event still holds old metadata.
    const payment = await stripe.paymentIntents.retrieve(event.data.object.id);
    const order = readOrder(payment);
    if (order && !payment.metadata.emailed) {
      // A failure here answers 500, and Stripe retries for up to 3 days.
      await sendReceipt(order, new URL(req.url).origin);
      await stripe.paymentIntents.update(payment.id, {
        metadata: { emailed: 'yes' },
      });
    }
  }
  return Response.json({ received: true });
}
