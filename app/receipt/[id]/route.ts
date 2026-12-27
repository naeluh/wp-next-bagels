import Stripe from 'stripe';
import { isSigned, orderHtml } from '../../../lib/mail';
import { readOrder } from '../../../lib/order';

const notFound = () => new Response('Receipt not found', { status: 404 });

/** Online copy of a receipt, built from the Stripe payment on every visit. */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isSigned(id, new URL(req.url).searchParams.get('key'))) {
    return notFound();
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const payment = await stripe.paymentIntents.retrieve(id);
  const order = payment.status === 'succeeded' && readOrder(payment);
  if (!order) return notFound();

  return new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mamalagels Bagels Order</title></head><body>${orderHtml(order)}</body></html>`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex',
        'Referrer-Policy': 'no-referrer',
      },
    }
  );
}
