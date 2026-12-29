import React from 'react';
import FadeInDirection from './FadeInDirection';
import Image from 'next/image';
import styles from './bagel.module.css';
import { longDate, today } from '../lib/dates';
import type { Location as LocationType } from '../lib/types';

const Location = ({ name, address, photo, dates }: LocationType) => {
  const upcoming = (dates ?? []).filter(d => d && d > today()).sort();

  return (
    <FadeInDirection>
      <div className={styles.bagelContainer}>
        <h5
          className={[
            'text-xl font-bold tracking-tighter leading-tight font-serif mb-2',
            styles.bagelHeader,
          ].join(' ')}
        >
          <span
            className={[
              'w-full h-full relative overflow-hidden block mb-8',
              styles.bagelIcon,
              styles.bagelImage,
            ].join(' ')}
          >
            <Image
              src={photo || `/static/images/tent.jpg`}
              alt={name}
              fill
              style={{
                objectFit: 'cover',
                objectPosition: 'center',
                borderRadius: '0.5em',
              }}
              className={styles.bagelStyles}
            />
          </span>
          <span className={styles.borderBottom}></span>
          <span className={styles.bagelText}>{name}</span>
        </h5>
        <span className='text-base font-normal tracking-tighter leading-tight font-sans text-left mt-2'>
          {address}
          {upcoming.map(date => (
            <span key={date} className='block font-bold mt-2'>
              {longDate(date)}
            </span>
          ))}
        </span>
      </div>
    </FadeInDirection>
  );
};

export default Location;
