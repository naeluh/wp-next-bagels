'use client';

import React, { useEffect } from 'react';
import updateAction from '../lib/updateAction';
import { useStateMachine } from 'little-state-machine';
import type { Product, Settings } from '../lib/types';
import { formatAmountForDisplay } from '../utils/stripe-helpers';

type Props = {
  settings: Settings;
  products: Product[];
};

// Running total while ordering. The amount charged is priced again on the
// server (lib/pricing.ts), which also adds fees and discounts.
const TotalCost = ({ settings, products }: Props) => {
  const { actions, state } = useStateMachine({ actions: { updateAction } });
  const { bagelSelections, brunchBag, products: picked } = state.data;

  let cost = 0;
  for (const { bagelSetType } of bagelSelections) {
    cost +=
      bagelSetType === 'dozen' ? settings.dozenPrice : settings.halfDozenPrice;
  }
  for (const { type } of brunchBag.bags) {
    cost += type === 'large' ? settings.brunchBags.large : settings.brunchBags.small;
  }
  for (const { name, price } of products) cost += price * (picked[name] ?? 0);
  cost = Math.round(cost * 100) / 100;

  useEffect(() => {
    actions.updateAction({
      totalCost: cost,
    });
  }, [cost]);

  return (
    <div>
      <p className='text-2xl font-serif font-black'>
        Total:{' '}
        <span className='font-normal font-sans'>
          {formatAmountForDisplay(cost, 'usd')}
        </span>
      </p>
    </div>
  );
};

export default TotalCost;
