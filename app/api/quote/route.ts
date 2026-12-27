import * as content from '../../../lib/content';
import { today } from '../../../lib/dates';
import { CodeError, OrderError, priceOrder } from '../../../lib/pricing';

/** Prices a cart for display. A bad code still returns the undiscounted price. */
export async function POST(req: Request) {
  const { cart, code } = (await req.json().catch(() => null)) ?? {};
  try {
    try {
      return Response.json(priceOrder(cart, content, code, today()));
    } catch (error) {
      if (!(error instanceof CodeError)) throw error;
      const quote = priceOrder(cart, content, '', today());
      return Response.json({ ...quote, codeError: error.message });
    }
  } catch (error) {
    if (!(error instanceof OrderError)) throw error;
    return Response.json({ message: error.message }, { status: 400 });
  }
}
