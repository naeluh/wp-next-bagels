'use client';

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import type { Bagel, BookedDay, Product, Settings } from '../lib/types';
import AddBrunchBag from './AddBrunchBag';
import Container from './Container';
import FullWidthHero from './FullWidthHero';
import LoadingScreen from './LoadingScreen';

const fetchJSON = async (url: string): Promise<BookedDay[]> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
};

type Props = { bagels: Bagel[]; products: Product[]; settings: Settings };

export default function BrunchBagOrder({ bagels, products, settings }: Props) {
  const bags = useSWR('/api/bags', fetchJSON);
  // Rendered after hydration for the same reason as BagelsOrder.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <LoadingScreen />;

  return (
    <>
      <FullWidthHero image={`/static/images/brunch-bag.jpg`} />
      <Container classes='container mx-auto px-5 mb-24 lg:mb-20 flex-1 flex flex-col'>
        <AddBrunchBag
          bagelData={bagels}
          products={products}
          settings={settings}
          brunchBag={bags.data}
        />
      </Container>
    </>
  );
}
