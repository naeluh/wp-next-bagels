'use client';

import { useEffect, useState } from 'react';
import AddGroups, { type OrderProps } from './AddGroupsForm';
import Container from './Container';
import FullWidthHero from './FullWidthHero';
import LoadingScreen from './LoadingScreen';

export default function BagelsOrder(props: OrderProps) {
  // The cart lives in sessionStorage, which the server can't read, so render
  // after hydration; otherwise server and client markup differ.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <LoadingScreen />;

  return (
    <>
      <FullWidthHero image={`/static/images/bagels.jpg`} />
      <Container>
        <AddGroups {...props} />
      </Container>
    </>
  );
}
