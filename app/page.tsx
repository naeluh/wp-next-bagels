import type { Metadata } from 'next';
import Container from '../components/Container';
import Sections from '../components/Sections';
import home from '../content/home.json';
import type { Page } from '../lib/types';

const { title, description, sections } = home as Page;

export const metadata: Metadata = { title, description };

export default function Home() {
  return (
    <Container>
      <Sections sections={sections} />
    </Container>
  );
}
