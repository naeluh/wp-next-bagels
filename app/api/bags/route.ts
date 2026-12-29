import Stripe from 'stripe';
import { settings } from '../../../lib/content';
import type { BookedDay } from '../../../lib/types';

export const dynamic = 'force-dynamic';

/** Brunch bags already sold per delivery day, counted from paid orders. */
export async function GET() {
  if (!settings.brunchBags.enabled) return Response.json([]);
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const since = Math.floor(Date.now() / 1000) - 60 * 24 * 60 * 60;
  const days: Record<string, { type: string }[]> = {};
  for await (const { metadata } of stripe.paymentIntents.search({
    query: `status:'succeeded' AND -metadata['brunchDay']:null AND created>${since}`,
    limit: 100,
  })) {
    const bags = (days[metadata.brunchDay] ??= []);
    for (let i = 0; i < Number(metadata.brunchLarge); i++) {
      bags.push({ type: 'large' });
    }
    for (let i = 0; i < Number(metadata.brunchSmall); i++) {
      bags.push({ type: 'small' });
    }
  }
  return Response.json(
    Object.entries(days).map(
      ([day, bags]): BookedDay => ({ day: `${day}T00:00:00.000Z`, bags })
    )
  );
}
