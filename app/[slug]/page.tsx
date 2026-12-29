import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Container from '../../components/Container';
import Sections from '../../components/Sections';
import { pages } from '../../lib/pages';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false; // every page is known at build time

export const generateStaticParams = () => pages.map(({ slug }) => ({ slug }));

const getPage = async ({ params }: Props) => {
  const { slug } = await params;
  return pages.find(page => page.slug === slug) ?? notFound();
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { title, description } = await getPage(props);
  return { title, description };
}

export default async function Page(props: Props) {
  const { sections } = await getPage(props);
  return (
    <Container>
      <Sections sections={sections} />
    </Container>
  );
}
