import React from 'react';
import Image from 'next/image';
import { bakersBonus, DOZEN_NAME } from '../lib/constants';
import { bagels, settings } from '../lib/content';
import type { Section } from '../lib/types';
import { formatAmountForDisplay } from '../utils/stripe-helpers';
import Button from './Button';
import FadeInDirection from './FadeInDirection';

type Props = Extract<Section, { type: 'productFeature' }>;

const SMALL_HEADING = 'text-2xl font-bold tracking-tighter leading-tight font-serif';

// The prices the order page charges, so they can't go out of date here.
const bagelPriceRows = () => {
  const dozenName = settings.dozenName || DOZEN_NAME;
  return [
    { label: 'Half Dozen', price: settings.halfDozenPrice, note: '6 bagels' },
    {
      label: dozenName,
      price: settings.dozenPrice,
      note: `12 bagels ${bakersBonus(dozenName)}`.trim(),
    },
  ];
};

// Photo and text side by side, the text box lower and overlapping the photo.
// On phones the photo is always on top.
const ProductFeature = ({
  title,
  subtitle,
  text,
  photo,
  photoSide,
  prices,
  bagelPrices,
  flavors,
  details,
  buttonLabel,
  buttonLink,
}: Props) => {
  const right = photoSide === 'right';
  const priceRows = [
    ...(prices ?? []).filter(p => p.label && p.price),
    ...(bagelPrices ? bagelPriceRows() : []),
  ];
  const detailRows = (details ?? []).filter(d => d.label && d.text);

  return (
    <section className='grid md:grid-cols-2 overflow-x-clip mb-16 md:mb-24'>
      {photo && (
        <FadeInDirection
          x={right ? 80 : -80}
          y={0}
          className={`relative aspect-4/3 md:aspect-auto md:min-h-96 mb-4 md:mb-20 ${
            right ? 'mr-4 md:order-2' : 'ml-4'
          }`}
        >
          <div
            className={`absolute inset-0 bg-m-yellow translate-y-4 ${
              right ? 'translate-x-4' : '-translate-x-4'
            }`}
          />
          <Image
            src={photo}
            alt={title ?? ''}
            fill
            sizes='(min-width: 768px) 50vw, 100vw'
            className='object-cover'
          />
        </FadeInDirection>
      )}
      <FadeInDirection
        x={right ? -80 : 80}
        y={0}
        className={`z-10 bg-white text-black border-8 border-black p-5 md:p-8 lg:p-10 ${
          !photo
            ? 'md:col-span-2'
            : `-mt-12 mx-4 md:mt-20 ${right ? 'md:ml-0 md:-mr-12' : 'md:mr-0 md:-ml-12'}`
        }`}
      >
        {title && (
          <h2 className='text-4xl md:text-6xl font-bold tracking-tighter leading-tight font-serif'>
            {title}
          </h2>
        )}
        {subtitle && <p className={`${SMALL_HEADING} mt-1`}>{subtitle}</p>}
        {text && (
          <p className='text-lg leading-relaxed mt-4 whitespace-pre-line'>
            {text}
          </p>
        )}

        {priceRows.length > 0 && (
          <FadeInDirection y={40} className='mt-6'>
            <dl className='bg-m-yellow px-5 py-2'>
              {priceRows.map(({ label, price, note }, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between gap-4 py-3 ${
                    i > 0 ? 'border-t-2 border-black' : ''
                  }`}
                >
                  <dt className={SMALL_HEADING}>
                    {label}
                    {note && (
                      <span className='block text-base font-medium font-sans'>
                        {note}
                      </span>
                    )}
                  </dt>
                  <dd className='text-3xl font-bold tracking-tighter font-serif'>
                    {formatAmountForDisplay(price, 'usd')}
                  </dd>
                </div>
              ))}
            </dl>
          </FadeInDirection>
        )}

        {flavors && bagels.length > 0 && (
          <>
            <h3 className={`${SMALL_HEADING} mt-6 mb-3`}>
              {bagels.length} flavors
            </h3>
            <ul className='flex flex-wrap gap-2'>
              {bagels.map(({ name }) => (
                <li
                  key={name}
                  className='border-3 border-m-yellow px-2 py-1 font-medium leading-tight'
                >
                  {name}
                </li>
              ))}
            </ul>
          </>
        )}

        {detailRows.length > 0 && (
          <dl className='mt-6 grid sm:grid-cols-[auto_1fr] sm:gap-x-6 sm:gap-y-2'>
            {detailRows.map(({ label, text }, i) => (
              <React.Fragment key={i}>
                <dt className='font-bold font-serif text-lg'>{label}</dt>
                <dd className='mb-2 sm:mb-0 leading-relaxed'>{text}</dd>
              </React.Fragment>
            ))}
          </dl>
        )}

        {buttonLabel && buttonLink && (
          <div className='mt-2 -mb-4 w-fit'>
            <Button link url={buttonLink} text={buttonLabel} />
          </div>
        )}
      </FadeInDirection>
    </section>
  );
};

export default ProductFeature;
