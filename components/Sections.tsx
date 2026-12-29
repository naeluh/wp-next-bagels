import React from 'react';
import Image from 'next/image';
import { bagels, locations, products } from '../lib/content';
import type { Section } from '../lib/types';
import { formatAmountForDisplay } from '../utils/stripe-helpers';
import BagelDefinition from './BagelDefinition';
import BagelDetails from './BagelDetails';
import BagelList from './BagelList';
import Button from './Button';
import FeaturedBagel from './FeaturedBagel';
import LocationsTimes from './LocationsTimes';
import PostBody from './PostBody';
import PostTitle from './PostTitle';
import ProductFeature from './ProductFeature';
import SpecialRequestForm from './SpecialRequestForm';

const HEADING =
  'text-4xl md:text-6xl font-bold tracking-tighter leading-tight font-serif mb-4 text-black';

const Photo = ({ src, alt }: { src: string; alt: string }) => (
  <Image
    src={src}
    alt={alt}
    width={800}
    height={600}
    className='w-full h-auto object-cover'
  />
);

// One page section, as picked in Pages CMS. A new type needs a case here, a
// member in the Section type and a block in .pages.yml.
const renderSection = (s: Section) => {
  switch (s.type) {
    case 'featuredBagel':
      return <FeaturedBagel {...s} />;
    case 'photoQuote':
      return <BagelDefinition {...s} />;
    case 'intro':
      return <BagelList {...s} />;
    case 'bagelMenu':
      return <BagelDetails bagels={bagels} />;
    case 'productFeature':
      return <ProductFeature {...s} />;
    case 'locations':
      return (
        <LocationsTimes
          heading={s.heading}
          locations={locations.filter(l => l.showOnPage)}
        />
      );
    case 'specialRequest':
      return <SpecialRequestForm />;
    case 'text':
      return (
        <section className='max-w-4xl mx-auto my-12'>
          {s.heading && <PostTitle>{s.heading}</PostTitle>}
          <PostBody content={s.body ?? ''} />
        </section>
      );
    case 'promotion':
      return (
        <section className='w-full px-5 py-6 flex-col md:flex-row flex md:items-center mb-16 border-m-yellow border-8'>
          {s.photo && (
            <div className='flex-1 mb-6 md:mb-0 md:mr-8'>
              <Photo src={s.photo} alt={s.heading ?? ''} />
            </div>
          )}
          <div className='flex-1'>
            {s.heading && <h2 className={HEADING}>{s.heading}</h2>}
            {s.text && (
              <p className='text-lg leading-relaxed mb-4 whitespace-pre-line'>
                {s.text}
              </p>
            )}
            {s.buttonLabel && s.buttonLink && (
              <Button link url={s.buttonLink} text={s.buttonLabel} />
            )}
          </div>
        </section>
      );
    case 'products':
      if (products.length === 0) return null;
      return (
        <section className='mb-12'>
          {s.heading && (
            <h2 className={`${HEADING} text-center`}>{s.heading}</h2>
          )}
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 my-8'>
            {products.map(p => (
              <div key={p.name} className='border-8 border-black p-6 text-center'>
                {p.photo && <Photo src={p.photo} alt={p.name} />}
                <h3 className='text-3xl font-semibold tracking-tighter leading-tight font-serif my-2'>
                  {p.name}
                </h3>
                <p className='text-xl font-bold'>
                  {formatAmountForDisplay(p.price, 'usd')}
                </p>
                {p.description && <p>{p.description}</p>}
              </div>
            ))}
          </div>
          <Button link url='bagels' text='Order Now' />
        </section>
      );
  }
};

export default function Sections({ sections }: { sections?: Section[] }) {
  return sections?.map((section, index) => (
    <React.Fragment key={index}>{renderSection(section)}</React.Fragment>
  ));
}
