import { CURRENCY, MIN_AMOUNT, MAX_AMOUNT } from '../../../config';
import * as content from '../../../lib/content';
import { today } from '../../../lib/dates';
import { orderMetadata, type Checkout } from '../../../lib/order';
import { OrderError, priceOrder } from '../../../lib/pricing';
import { formatAmountForStripe } from '../../../utils/stripe-helpers';

import Stripe from 'stripe';

const validateEmail = (email: string) => {
  const re =
    /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
  return re.test(String(email).toLowerCase());
};

export async function POST(req: Request) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const body: Checkout | null = await req.json().catch(() => null);
  if (!body) {
    return Response.json(
      { statusCode: 400, message: 'Invalid JSON' },
      { status: 400 }
    );
  }
  const { email = '', phone = '', name = '' } = body;

  try {
    // Priced here from content/; the browser's total is only compared, so
    // nobody pays an amount they didn't see.
    const day = today();
    const quote = priceOrder(body.cart, content, body.code, day);
    const amount = quote.total;
    const metadata = orderMetadata(body, quote, content, day);
    if (body.total !== amount) {
      return Response.json(
        {
          statusCode: 409,
          message: `Your total is now $${amount.toFixed(2)}. Please check it and pay again.`,
          quote,
        },
        { status: 409 }
      );
    }
    if (!(amount >= MIN_AMOUNT && amount <= MAX_AMOUNT)) {
      throw new OrderError(`Orders must be under $${MAX_AMOUNT}.`);
    }

    // Validate the email that was passed from the client.
    if (!validateEmail(email)) {
      throw new OrderError('Invalid email.');
    }

    // Create PaymentIntent from body params.
    const params: Stripe.PaymentIntentCreateParams = {
      allowed_payment_method_types: ['card'],
      amount: formatAmountForStripe(amount, CURRENCY),
      currency: CURRENCY,
      description: quote.lines.join(' | ').slice(0, 1000),
      metadata,
    };

    // Create Customer from body params.
    const paramsCustomer: Stripe.CustomerCreateParams = {
      name,
      email,
      phone,
      description: quote.lines.join(' | ').slice(0, 350),
    };

    // Create payment
    const payment_intent: Stripe.PaymentIntent =
      await stripe.paymentIntents.create(params);

    // List current customers
    const customers = await stripe.customers.list();

    // Check it customer exists
    const existingCustomer = customers.data.filter(
      customer =>
        customer.email === email ||
        customer.phone === phone ||
        customer.name === name
    )[0];

    // if customer exists update or create
    if (!existingCustomer) {
      await stripe.customers.create(paramsCustomer);
    } else {
      await stripe.customers.update(existingCustomer.id, paramsCustomer);
    }

    return Response.json(payment_intent);
  } catch (err) {
    if (err instanceof OrderError) {
      return Response.json(
        { statusCode: 400, message: err.message },
        { status: 400 }
      );
    }
    return Response.json(
      { statusCode: 500, message: (err as Error).message },
      { status: 500 }
    );
  }
}
