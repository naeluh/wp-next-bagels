import React from 'react';
import Bagel from './Bagel';
import type { Bagel as BagelType } from '../lib/types';

type Props = {
  bagels: BagelType[];
};

const BagelDetails = ({ bagels }: Props) => {
  return (
    <section className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12'>
      {bagels.map(({ name, description }) => (
        <Bagel
          title={name}
          desc={description}
          key={name}
        />
      ))}
    </section>
  );
};

export default BagelDetails;
