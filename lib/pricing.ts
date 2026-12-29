// The one place an order is checked and priced. The browser sends a cart and
// maybe a code; amounts always come from content/.
import {
  BRUNCH_BAGELS,
  BRUNCH_BAGS,
  DOZEN_NAME,
  bakersBonus,
} from './constants';
import { isWithin } from './dates';
import type { Bagel, Product, Promo, Settings } from './types';

/** Problems the customer can fix; the message is shown to them. */
export class OrderError extends Error {}
export class CodeError extends OrderError {}

export type Content = {
  settings: Settings;
  bagels: Bagel[]; // available only
  products: Product[]; // available only
  promos: Promo[];
};

export type Quote = {
  subtotal: number;
  discount: number;
  fee: number;
  total: number;
  code?: string;
  lines: string[]; // what was ordered, for the receipt
};

type Picked = { key: string; value: number }[];

const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const list = (value: unknown) =>
  Array.isArray(value) ? value.slice(0, 100) : [];

function pickBagels(picked: unknown, names: string[], amount: number) {
  const chosen = (list(picked) as Picked).filter(b => b?.value !== 0);
  for (const b of chosen) {
    if (!names.includes(b?.key)) {
      throw new OrderError(
        `${b?.key} bagels are no longer available. Please edit your order.`
      );
    }
    if (!Number.isInteger(b.value) || b.value < 0) {
      throw new OrderError('Please check the bagel amounts in your order.');
    }
  }
  if (chosen.reduce((sum, b) => sum + b.value, 0) !== amount) {
    throw new OrderError(`Please pick ${amount} bagels for each set.`);
  }
  return chosen.map(b => `${b.value} ${b.key}`).join(', ');
}

function findPromo(
  promos: Promo[],
  typed: string,
  subtotal: number,
  day: string
) {
  const code = typed.trim().toUpperCase();
  const promo = promos.find(p => p.code.trim().toUpperCase() === code);
  if (!promo?.active || !isWithin(day, promo.start, promo.end)) {
    throw new CodeError(`The code ${code} isn't valid.`);
  }
  if (promo.minimumOrder && subtotal < promo.minimumOrder) {
    throw new CodeError(
      `The code ${code} needs an order of at least $${promo.minimumOrder}.`
    );
  }
  return { ...promo, code };
}

export function priceOrder(
  cart: unknown,
  { settings, bagels, products, promos }: Content,
  code: unknown,
  day: string
): Quote {
  const { bagelSelections, products: picked, brunchBag } = (cart ?? {}) as {
    bagelSelections?: unknown;
    products?: Record<string, number>;
    brunchBag?: { bags?: unknown };
  };
  const names = bagels.map(b => b.name);
  const dozenName = settings.dozenName || DOZEN_NAME;
  const lines: string[] = [];
  let subtotal = 0;

  for (const set of list(bagelSelections)) {
    const half = set?.bagelSetType === 'halfDozen';
    if (!half && set?.bagelSetType !== 'dozen') {
      throw new OrderError('Please check the bagels in your order.');
    }
    const text = pickBagels(set.bagels, names, half ? 6 : 12);
    const bonus = half ? '' : ` ${bakersBonus(dozenName)}`.trimEnd();
    lines.push(`${half ? 'Half Dozen' : dozenName}: ${text}${bonus}`);
    subtotal += half ? settings.halfDozenPrice : settings.dozenPrice;
  }

  for (const [name, quantity] of Object.entries(picked ?? {})) {
    if (quantity === 0) continue;
    const product = products.find(p => p.name === name);
    if (!product) {
      throw new OrderError(
        `${name} is no longer available. Please edit your order.`
      );
    }
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 100) {
      throw new OrderError(`Please check the amount of ${name}.`);
    }
    lines.push(`${quantity} x ${name}`);
    subtotal += product.price * quantity;
  }

  const bags = list(brunchBag?.bags);
  if (bags.length > 0 && !settings.brunchBags.enabled) {
    throw new OrderError('Brunch bags are not available right now.');
  }
  for (const bag of bags) {
    const type: unknown = bag?.type;
    if (type !== 'small' && type !== 'large') {
      throw new OrderError('Please check the brunch bags in your order.');
    }
    const text = pickBagels(
      bag.bagels,
      names.filter(n => BRUNCH_BAGELS.includes(n)),
      BRUNCH_BAGS[type].bagels
    );
    lines.push(
      `${type === 'small' ? 'Small' : 'Large'} Brunch Bag: ${text}, ${BRUNCH_BAGS[type].extras}`
    );
    subtotal += settings.brunchBags[type];
  }

  subtotal = round(subtotal);
  if (lines.length === 0) throw new OrderError('Your cart is empty.');

  let discount = 0;
  let applied: string | undefined;
  if (typeof code === 'string' && code.trim()) {
    const promo = findPromo(promos, code, subtotal, day);
    applied = promo.code;
    discount = Math.min(
      subtotal,
      round(
        promo.type === 'percent' ? (subtotal * promo.value) / 100 : promo.value
      )
    );
    lines.push(`Discount ${promo.code}: -$${discount.toFixed(2)}`);
  }

  const goods = round(subtotal - discount);
  // Card fee (2.9% + 30c) plus $1 handling, or $3 with a brunch-bag delivery.
  const fee = round(round(goods * 0.029 + 0.3) + (bags.length > 0 ? 3 : 1));
  return {
    subtotal,
    discount,
    fee,
    total: round(goods + fee),
    code: applied,
    lines,
  };
}
