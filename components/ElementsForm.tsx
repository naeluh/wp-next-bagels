'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import updateAction from '../lib/updateAction';
import { useStateMachine } from 'little-state-machine';
import type { Quote } from '../lib/pricing';
import { fetchPostJSON } from '../utils/api-helpers';
import { formatAmountForDisplay } from '../utils/stripe-helpers';
import * as config from '../config';
import {
  CardElement,
  Elements,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import getStripe from '../utils/get-stripejs';
import Button from './Button';
import Input from './Input';
import AddressForm from './AddressForm';
import SuccessfulPaymentResponse from './SuccessfulPaymentResponse';
import OrderDetails from './OrderDetails';

const CARD_OPTIONS = {
  iconStyle: 'solid' as const,
  style: {
    base: {
      iconColor: '#fad113',
      color: '#000',
      fontWeight: '500',
      fontSize: '16px',
      fontSmoothing: 'antialiased',
      ':-webkit-autofill': {
        color: '#000',
      },
      '::placeholder': {
        color: '#000',
      },
    },
    invalid: {
      iconColor: '#000',
      color: '#fad113',
    },
  },
};

const Form = () => {
  const router = useRouter();
  const { actions, state } = useStateMachine({ actions: { updateAction } });
  // Always the server's price, so what is shown is what is charged.
  const [quote, setQuote] = useState<(Quote & { codeError?: string }) | null>(
    null
  );
  const [code, setCode] = useState('');
  const [input, setInput] = useState({
    cardholderName: '',
    cardholderEmail: '',
    cardholderPhone: '',
    addressOne: '',
    addressTwo: '',
    city: '',
    state: '',
    zip: state?.data?.brunchBag.address.zip,
  });
  // source: which part of the form an error belongs to ('card' or 'details').
  const [payment, setPayment] = useState<{ status: string; source?: string }>({
    status: 'initial',
  });
  const [errorMessage, setErrorMessage] = useState('');

  const oldState = state?.data;
  // Copy of the paid order; the cart is reset right after payment succeeds.
  const [paidOrder, setPaidOrder] = useState(oldState);

  const stripe = useStripe();
  const elements = useElements();
  const ref = useRef<HTMLSpanElement>(null);

  const cart = {
    bagelSelections: oldState.bagelSelections,
    products: oldState.products,
    brunchBag: { bags: oldState.brunchBag.bags },
  };

  const updateQuote = async () => {
    try {
      const answer = await fetchPostJSON('/api/quote', { cart, code });
      if (!answer.lines) throw new Error(answer.message);
      setQuote(answer);
      clearError('order');
    } catch (error) {
      setPayment({ status: 'error', source: 'order' });
      setErrorMessage((error as Error).message);
    }
  };

  // if total cost is 0 we dont need to checkout.
  // Redirect back to the bagels page
  useEffect(() => {
    if (state?.data?.totalCost === 0) {
      router.push(`/`);
    } else {
      updateQuote();
    }
  }, []);

  const forceReflow = (ref: React.RefObject<HTMLSpanElement | null>) => {
    const el = ref.current;

    if (el) {
      const initialDisplay = el.style.display;

      el.style.display = 'none';
      el.offsetHeight;
      el.style.display = initialDisplay;
    }
  };

  useEffect(() => {
    if (stripe && elements) {
      forceReflow(ref);
    }
  }, [stripe, elements, ref]);

  const PaymentStatus = ({ status }: { status: string }) => {
    switch (status) {
      case 'processing':
      case 'requires_payment_method':
      case 'requires_confirmation':
        return <h2>Processing...</h2>;

      case 'requires_action':
        return <h2>Authenticating...</h2>;

      case 'succeeded':
        return <h2>Payment Succeeded 🥳</h2>;

      case 'error':
        return (
          <>
            <h2>Error 😭</h2>
            <p className='error-message'>{errorMessage}</p>
          </>
        );

      default:
        return null;
    }
  };

  // Editing the part of the form an error belongs to clears that error, so it
  // shows only while the problem it describes can still be there.
  const clearError = (source: string) =>
    setPayment(p =>
      p.status === 'error' && p.source === source ? { status: 'initial' } : p
    );

  const handleInputChange: React.ChangeEventHandler<HTMLInputElement> = e => {
    clearError('details');
    setInput({
      ...input,
      [e.currentTarget.name]: e.currentTarget.value,
    });
  };

  const handleSubmit: React.FormEventHandler<HTMLFormElement> = async e => {
    e.preventDefault();
    // Abort if form isn't valid
    if (!e.currentTarget.reportValidity()) return;
    setPayment({ status: 'processing' });

    // Create a PaymentIntent. The server prices the cart again and refuses if
    // the result differs from the total shown here.
    const response = await fetchPostJSON('/api/payment_intents', {
      cart,
      code, // as typed: if it wasn't applied yet, the server asks to confirm the new total
      total: quote?.total,
      name: input.cardholderName,
      email: input.cardholderEmail,
      phone: input.cardholderPhone,
      pickup: {
        location: oldState.location && oldState.location.value,
        date: oldState.time && oldState.time.value,
      },
      delivery: {
        date: oldState.brunchBag.deliveryDate,
        addressOne: input.addressOne,
        addressTwo: input.addressTwo,
        city: input.city,
        state: input.state,
        zip: input.zip,
      },
    }).catch((error: Error) => ({ message: error.message }));

    if (!response.client_secret) {
      if (response.quote) setQuote(response.quote);
      setPayment({ status: 'error', source: 'details' });
      setErrorMessage(response.message ?? 'An unknown error occured');
      return;
    }
    setPayment(response);

    // Get a reference to a mounted CardElement. Elements knows how
    // to find your CardElement because there can only ever be one of
    // each type of element.
    const cardElement = elements!.getElement(CardElement);

    // Use your card Element with other Stripe.js APIs
    const { error, paymentIntent } = await stripe!.confirmCardPayment(
      response.client_secret,
      {
        payment_method: {
          card: cardElement!,
          billing_details: {
            name: input.cardholderName,
            email: input.cardholderEmail,
            phone: input.cardholderPhone,
          },
        },
      }
    );

    if (error) {
      setPayment({ status: 'error', source: 'card' });
      setErrorMessage(error.message ?? 'An unknown error occured');
    } else if (paymentIntent) {
      setPayment(paymentIntent);

      // The receipt is emailed by /api/webhooks when Stripe confirms the payment.
      // Reset Value on 'succeeded'
      setPaidOrder(oldState);
      actions.updateAction({
        bagelSelections: [],
        products: {},
        location: '',
        time: '',
        formattedDate: '',
        formattedLocation: '',
        totalCost: 0,
        brunchBagData: [],
        brunchBag: {
          bags: [],
          deliveryDate: null,
          address: {
            addressOne: null,
            addressTwo: null,
            city: null,
            state: null,
            zip: null,
          },
        },
      });
    }
  };

  return (
    <article>
      {['succeeded'].includes(payment.status) ? (
        <SuccessfulPaymentResponse oldState={paidOrder} input={input} />
      ) : (
        <>
          <OrderDetails currentState={state} />
          <form onSubmit={handleSubmit} className='mb-8'>
            <fieldset className='elements-style my-4'>
              <AddressForm handleInputChange={handleInputChange} />

              <legend className='text-xl font-serif font-black'>
                Your payment details:
              </legend>

              <Input
                placeholder={'Cardholder name'}
                type={'text'}
                name={'cardholderName'}
                onChange={handleInputChange}
                required
              />

              <Input
                placeholder={'Cardholder email'}
                type={'email'}
                name={'cardholderEmail'}
                onChange={handleInputChange}
                required
              />

              <Input
                placeholder={'Cardholder phone'}
                type={'phone'}
                name={'cardholderPhone'}
                onChange={handleInputChange}
                required
              />

              <span ref={ref}>
                <CardElement
                  options={CARD_OPTIONS}
                  className='bg-white w-full border-8 border-m-black p-4 my-4 block focus:outline-hidden focus:ring-2 ring-m-yellow'
                  onChange={e => {
                    if (e.error) {
                      setPayment({ status: 'error', source: 'card' });
                      setErrorMessage(
                        e.error.message ?? 'An unknown error occured'
                      );
                    } else {
                      clearError('card');
                    }
                  }}
                />
              </span>
            </fieldset>
            <PaymentStatus status={payment.status} />
            <div className='flex items-center my-4'>
              <input
                value={code}
                onChange={e => setCode(e.target.value)}
                onKeyDown={e => {
                  // Enter applies the code instead of paying.
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  updateQuote();
                }}
                placeholder='Discount code'
                aria-label='Discount code'
                className='bg-white w-full border-8 border-m-black placeholder-m-black text-m-black p-4 mr-4 uppercase placeholder:normal-case'
              />
              <Button type='button' text='Apply' onClick={updateQuote} />
            </div>
            {quote?.codeError && (
              <p className='text-m-red mb-4'>{quote.codeError}</p>
            )}
            {quote && quote.discount > 0 && (
              <p className='mb-4'>
                Discount ({quote.code}):&nbsp;-
                {formatAmountForDisplay(quote.discount, config.CURRENCY)}
              </p>
            )}
            <p className='mb-4'>
              Processing Fee:&nbsp;
              {quote && formatAmountForDisplay(quote.fee, config.CURRENCY)}
            </p>
            <p className='text-2xl font-serif'>
              Total:&nbsp;
              <span className='font-sans' id='checkout-total'>
                {quote && formatAmountForDisplay(quote.total, config.CURRENCY)}
              </span>
            </p>
            <Button
              type={'submit'}
              text={`Pay`}
              disabled={
                !['initial', 'succeeded', 'error'].includes(payment.status) ||
                !stripe ||
                !quote
              }
              style={{ transition: 'all .15s ease' }}
              onClick={() => {}}
              fullWidth={false}
            />
          </form>
        </>
      )}

      {/*  <PrintObject content={payment} /> */}
    </article>
  );
};

// app/checkout/page.tsx is a server component, so the Stripe provider lives here.
export default function ElementsForm() {
  // The cart lives in sessionStorage, which the server can't read, so render
  // after hydration; otherwise server and client markup differ.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  if (!mounted) return null;

  return (
    <Elements stripe={getStripe()}>
      <Form />
    </Elements>
  );
}
