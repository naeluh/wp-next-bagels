import type { MetadataRoute } from 'next';
import { settings } from '../lib/content';
import { pages } from '../lib/pages';

const SITE = 'https://mamalagels.com';
const ROUTES = [
  '',
  '/bagels',
  ...(settings.brunchBags.enabled ? ['/brunch-bag'] : []),
  '/checkout',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [...ROUTES, ...pages.map(({ slug }) => `/${slug}`)].map(path => ({
    url: SITE + path,
    lastModified,
    changeFrequency: 'daily',
    priority: 0.7,
  }));
}
