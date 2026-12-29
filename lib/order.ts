// Stripe is the order database. Everything a receipt, a reminder or the
// brunch-bag count needs is stored as metadata on the payment.
import moment from 'moment';
import type Stripe from 'stripe';
import zipcodes from '../utils/zipcodes';
import { longDate, openPickupDates } from './dates';
import { OrderError, type Quote } from './pricing';
import type { Location, Settings } from './types';

/** Checkout form as the browser sends it. Untrusted. */
export type Checkout = {
  cart?: unknown;
  code?: string;
  total?: number; // what the customer saw
  name?: string;
  email?: string;
  phone?: string;
  pickup?: { location?: string; date?: string };
  delivery?: {
    date?: string;
    addressOne?: string;
    addressTwo?: string;
    city?: string;
    state?: string;
    zip?: string;
  };
};

const MAX = 500; // Stripe's limit for one metadata value
const text = (value: unknown) => String(value ?? '').trim();

/** Checks pickup and delivery, and returns the order as Stripe metadata. */
export function orderMetadata(
  { cart, name, email, phone, pickup, delivery }: Checkout,
  quote: Quote,
  { locations, settings }: { locations: Location[]; settings: Settings },
  day: string
): Record<string, string> {
  const bags =
    (cart as { brunchBag?: { bags?: { type: string }[] } })?.brunchBag?.bags ??
    [];
  const meta: Record<string, string> = {
    name: text(name),
    email: text(email),
    phone: text(phone),
    code: quote.code ?? '',
  };

  const items = quote.lines.filter(l => !l.startsWith('Discount ')).length;
  if (items > bags.length) {
    const place = locations.find(l => l.pickup && l.name === pickup?.location);
    const date = openPickupDates(place?.dates, day).find(
      d => d === pickup?.date
    );
    if (!place || !date) {
      throw new OrderError(
        'Please go back to the order page and choose a pickup location and date.'
      );
    }
    meta.pickup = `${place.name}, ${place.address}`;
    meta.pickupDay = date;
  }

  if (bags.length > 0) {
    const date = moment.utc(text(delivery?.date), 'dddd, MMMM D, YYYY', true);
    const brunchDay = date.isValid() ? date.format('YYYY-MM-DD') : '';
    if (
      date.day() !== 0 ||
      brunchDay <= day ||
      settings.brunchBags.blackoutDates?.includes(brunchDay)
    ) {
      throw new OrderError('Please choose another brunch bag delivery date.');
    }
    if (!zipcodes().includes(Number(delivery?.zip))) {
      throw new OrderError('Sorry, that zipcode is outside our delivery area.');
    }
    if (!text(delivery?.addressOne) || !text(delivery?.city)) {
      throw new OrderError('Please fill in the delivery address.');
    }
    meta.brunchDay = brunchDay;
    meta.brunchLarge = String(bags.filter(b => b.type === 'large').length);
    meta.brunchSmall = String(bags.filter(b => b.type === 'small').length);
    meta.address = [
      delivery?.addressOne,
      delivery?.addressTwo,
      delivery?.city,
      delivery?.state,
      delivery?.zip,
    ]
      .map(text)
      .filter(Boolean)
      .join(' ');
  }

  for (const key in meta) meta[key] = meta[key].slice(0, MAX);

  // Array.from keeps emoji whole when cutting the order into pieces.
  const characters = Array.from(quote.lines.join('\n'));
  const pieces = Math.ceil(characters.length / MAX);
  if (pieces > 30) {
    throw new OrderError('That order is too big for one checkout. Please split it.');
  }
  for (let i = 0; i < pieces; i++) {
    meta[`order_${i}`] = characters.slice(i * MAX, (i + 1) * MAX).join('');
  }
  return meta;
}

export type Order = {
  id: string;
  lines: string[];
  total: number;
  name: string;
  email: string;
  phone: string;
  pickup?: string;
  pickupDate?: string;
  address?: string;
  deliveryDate?: string;
};

/** Reads an order back from its payment. Null for payments made elsewhere. */
export function readOrder(payment: Stripe.PaymentIntent): Order | null {
  const m = payment.metadata;
  if (!m.order_0) return null;
  let order = '';
  for (let i = 0; m[`order_${i}`]; i++) order += m[`order_${i}`];
  return {
    id: payment.id,
    lines: order.split('\n'),
    total: payment.amount / 100,
    name: m.name,
    email: m.email,
    phone: m.phone,
    pickup: m.pickup,
    pickupDate: m.pickupDay && longDate(m.pickupDay),
    address: m.address,
    deliveryDate: m.brunchDay && longDate(m.brunchDay),
  };
}
