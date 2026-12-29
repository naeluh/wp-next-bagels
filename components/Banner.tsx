import Link from 'next/link';
import { settings } from '../lib/content';
import { isWithin, today } from '../lib/dates';
import { toHref } from './Button';

/** Site-wide announcement bar, switched on in content/settings.json. */
export default function Banner() {
  const { on, text, link, start, end } = settings.banner ?? {};
  if (!on || !text || !isWithin(today(), start, end)) return null;
  return (
    <p className='bg-m-yellow text-m-black text-center text-lg font-serif font-black px-5 py-3'>
      {link ? (
        <Link href={toHref(link)} className='underline'>
          {text}
        </Link>
      ) : (
        text
      )}
    </p>
  );
}
