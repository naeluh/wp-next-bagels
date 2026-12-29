// Shapes of the files in content/ (edited in Pages CMS, see .pages.yml).
// All dates are YYYY-MM-DD.

export type Bagel = { name: string; description?: string; available: boolean };

export type Product = {
  name: string;
  description?: string;
  price: number;
  photo?: string;
  available: boolean;
};

export type Location = {
  name: string;
  address: string;
  photo?: string;
  dates?: string[];
  pickup: boolean;
  showOnPage: boolean;
};

export type Promo = {
  code: string;
  type: 'percent' | 'amount';
  value: number;
  active: boolean;
  start?: string;
  end?: string;
  minimumOrder?: number;
};

export type Settings = {
  dozenName?: string;
  dozenPrice: number;
  halfDozenPrice: number;
  banner?: {
    on?: boolean;
    text?: string;
    link?: string;
    start?: string;
    end?: string;
  };
  brunchBags: {
    enabled: boolean;
    small: number;
    large: number;
    blackoutDates?: string[];
  };
};

export type Section =
  | { type: 'featuredBagel'; title?: string; subtitle?: string; photo?: string }
  | {
      type: 'photoQuote';
      title?: string;
      quote?: string;
      text?: string;
      photo?: string;
    }
  | { type: 'intro'; heading?: string; text?: string; note?: string }
  | { type: 'bagelMenu' }
  | { type: 'products'; heading?: string }
  | {
      type: 'productFeature';
      title?: string;
      subtitle?: string;
      text?: string;
      photo?: string;
      photoSide?: 'left' | 'right';
      prices?: { label: string; price: number; note?: string }[];
      bagelPrices?: boolean;
      flavors?: boolean;
      details?: { label: string; text: string }[];
      buttonLabel?: string;
      buttonLink?: string;
    }
  | { type: 'locations'; heading?: string }
  | { type: 'text'; heading?: string; body?: string }
  | {
      type: 'promotion';
      heading?: string;
      text?: string;
      photo?: string;
      buttonLabel?: string;
      buttonLink?: string;
    }
  | { type: 'specialRequest' };

export type Page = {
  title: string;
  description?: string;
  sections?: Section[];
};

export type SitePage = Page & {
  slug: string;
  published?: boolean;
  showInMenu?: boolean;
  menuLabel?: string;
  menuOrder?: number;
};

export type NavItem = { label: string; url: string };

/** One day of brunch-bag bookings (`/api/bags`). */
export type BookedDay = { day?: string; bags?: { type: string }[] };

export type Option = { label: string; value: string };
