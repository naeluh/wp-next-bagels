// Site content. The files in content/ are edited in Pages CMS and bundled at
// build time. Server only: importing this from a client component would ship
// the discount codes to the browser.
import bagelsJson from '../content/bagels.json';
import locationsJson from '../content/locations.json';
import productsJson from '../content/products.json';
import promosJson from '../content/promos.json';
import settingsJson from '../content/settings.json';
import type { Bagel, Location, Product, Promo, Settings } from './types';

export const settings = settingsJson as Settings;
export const promos = promosJson as unknown as Promo[];
export const bagels = (bagelsJson as Bagel[]).filter(b => b.available);
export const products = (productsJson as Product[]).filter(p => p.available);
export const locations = locationsJson as Location[];
export const pickupLocations = locations.filter(l => l.pickup);
