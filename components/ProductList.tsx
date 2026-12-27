'use client';

import React, { useEffect } from 'react';
import Image from 'next/image';
import { useStateMachine } from 'little-state-machine';
import updateAction from '../lib/updateAction';
import type { Product } from '../lib/types';
import { formatAmountForDisplay } from '../utils/stripe-helpers';
import styles from './bagelNumberField.module.css';

const MAX = 20; // per product, per order

export default function ProductList({ products }: { products: Product[] }) {
  const { state, actions } = useStateMachine({ actions: { updateAction } });
  const cart = state.data.products;

  // Drop products that were taken off sale since they were added; nothing on
  // the page could remove them otherwise.
  useEffect(() => {
    const kept = Object.entries(cart).filter(([name]) =>
      products.some(p => p.name === name)
    );
    if (kept.length !== Object.keys(cart).length) {
      actions.updateAction({ products: Object.fromEntries(kept) });
    }
  }, []);

  if (products.length === 0) return null;

  const setQuantity = (name: string, quantity: number) =>
    quantity >= 0 &&
    quantity <= MAX &&
    actions.updateAction({ products: { ...cart, [name]: quantity } });

  return (
    <section className='pb-4 my-8 border-b-8 border-m-yellow'>
      <p className='text-xl mb-4'>
        <span className='text-xl font-serif font-black'>More to add</span>:
      </p>
      {products.map(({ name, description, price, photo }) => {
        const quantity = cart[name] ?? 0;
        return (
          <div className={styles.outerNumberContainer} key={name}>
            <div className='flex items-center px-5'>
              {photo && (
                <Image
                  src={photo}
                  alt=''
                  width={96}
                  height={96}
                  className='w-24 h-24 object-cover mr-4'
                />
              )}
              <div>
                <p className='text-xl md:text-2xl tracking-tighter leading-tight font-serif font-black text-black'>
                  {name} - {formatAmountForDisplay(price, 'usd')}
                </p>
                {description && <p>{description}</p>}
              </div>
            </div>
            <div className={styles.numberContainer}>
              <button
                type='button'
                aria-label={`Add ${name}`}
                onClick={() => setQuantity(name, quantity + 1)}
                className={`${styles.add} add-product`}
              >
                <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'>
                  <path
                    d='M20,0V40m20-20H0'
                    fill='none'
                    stroke='#fff'
                    strokeMiterlimit='10'
                    strokeWidth='12'
                  />
                </svg>
              </button>
              <input
                className='quantity font-serif font-black'
                type='number'
                aria-label={`Quantity of ${name}`}
                value={quantity}
                readOnly
              />
              <button
                type='button'
                aria-label={`Remove ${name}`}
                onClick={() => setQuantity(name, quantity - 1)}
                className={`${styles.remove} remove-product`}
              >
                <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'>
                  <line
                    x1='40'
                    y1='20'
                    y2='20'
                    fill='none'
                    stroke='#fff'
                    strokeMiterlimit='10'
                    strokeWidth='12'
                  />
                </svg>
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
