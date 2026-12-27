'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Button from './Button';
import Image from 'next/image';
import updateAction from '../lib/updateAction';
import { useStateMachine } from 'little-state-machine';
import { usePathname } from 'next/navigation';
import useWindowDimensions from '../hooks/useWindowDimensions';
import styles from './Header.module.css';
import type { NavItem } from '../lib/types';

type Props = {
  navItems?: NavItem[];
};

const Header = ({ navItems }: Props) => {
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  const { state } = useStateMachine({ actions: { updateAction } });
  const { products, bagelSelections, brunchBag } = state.data;
  const { bags } = brunchBag;
  const hasProducts = Object.values(products).some(quantity => quantity > 0);
  const [active, setActive] = useState(false);
  const [editBagels, setEditBagels] = useState('');

  useEffect(() => {
    setEditBagels(
      hasProducts || bagelSelections.length > 0 ? 'Edit ' : 'Buy '
    );
  }, [hasProducts, bagelSelections, bags, state]);

  useEffect(() => {
    const html = document.querySelector('html');
    if (html) {
      if (active) {
        html.style.overflow = 'hidden';
      } else {
        html.style.overflow = '';
      }
    }
  }, [active]);

  // Header lives in the root layout and keeps its state across pages, so
  // close the mobile menu whenever the route changes.
  useEffect(() => {
    setActive(false);
  }, [pathname]);

  return (
    <nav
      className={`${
        pathname === '/brunch-bag' || pathname === '/bagels' ? `absolute` : ``
      } ${
        active ? `bg-white z-10 h-screen` : `bg-transparent`
      } lg:h-auto lg:bg-transparent mx-auto px-5 py-5 flex lg:items-center top-0 w-full flex-col lg:flex-row z-10`}
    >
      <div className='flex flex-row justify-between w-full lg:flex-1 mr-4'>
        <Link href='/'>
          <Image
            src='/static/images/mamalagels-notag.png'
            alt='Mamalagels'
            width={175}
            height={88}
            priority
          />
        </Link>
        <div
          onClick={() => setActive(!active)}
          className={`lg:hidden tham tham-e-squeeze tham-w-8 mr-2 ${
            active ? `tham-active` : ``
          }`}
        >
          <div className='tham-box'>
            <div className={['tham-inner font-bold font-sans'].join(' ')}>
              <span
                className={[
                  styles.menuButton,
                  pathname === '/brunch-bag' || pathname === '/bagels'
                    ? styles.variantColor
                    : '',
                  'tham-inner-span',
                ].join(' ')}
              ></span>
            </div>
          </div>
        </div>
      </div>

      <ul
        className={`${
          styles.headerList
        } lg:justify-end lg:flex lg:flex-row ${
          active ? `active` : `hidden`
        }`}
      >
        <li>
          <Button
            link
            url={'bagels'}
            type={''}
            text={`${editBagels}Bagels`}
            disabled={false}
            style={{
              transition: 'all .15s ease',
            }}
            fullWidth={false}
            onClick={() =>
              pathname === '/bagels' &&
              width &&
              width <= 1024 &&
              setActive(!active)
            }
          />
        </li>
        {navItems &&
          navItems.map(({ label, url }, index) => {
            return (
              <li key={index}>
                <Button
                  link
                  url={`${url}`}
                  type={'button'}
                  text={`${label}`}
                  disabled={false}
                  style={{
                    transition: 'all .15s ease',
                  }}
                  fullWidth={false}
                  onClick={() =>
                    pathname === `/${url}` &&
                    width &&
                    width <= 1024 &&
                    setActive(!active)
                  }
                />
              </li>
            );
          })}
      </ul>
    </nav>
  );
};

export default Header;
