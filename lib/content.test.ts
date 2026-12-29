// Runs before every build: a content mistake stops the deploy and the last
// good version of the site stays live.
import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import { addDays, longDate, openPickupDates, today } from './dates';
import { isSigned, orderHtml } from './mail';
import { orderMetadata, readOrder } from './order';
import { CodeError, OrderError, priceOrder, type Content } from './pricing';

const read = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8'));
const pageFiles = fs.readdirSync('content/pages');
const lists: Record<string, any[]> = Object.fromEntries(
  ['bagels', 'products', 'locations', 'promos'].map(n => [
    n,
    read(`content/${n}.json`),
  ])
);
const settings = read('content/settings.json');
const sections = ['home.json', ...pageFiles.map(f => `pages/${f}`)].flatMap(
  f => read(`content/${f}`).sections ?? []
);

describe('content files', () => {
  test('names and codes are filled in and unique', () => {
    for (const [file, items] of Object.entries(lists)) {
      const keys = items.map(i => (i.code ?? i.name ?? '').trim().toUpperCase());
      expect(keys, file).not.toContain('');
      expect(new Set(keys).size, `duplicate in ${file}`).toBe(keys.length);
    }
  });

  test('prices are positive amounts', () => {
    const prices = [
      settings.dozenPrice,
      settings.halfDozenPrice,
      settings.brunchBags.small,
      settings.brunchBags.large,
      ...lists.products.map(p => p.price),
      ...sections.flatMap(s => s.prices ?? []).map(p => p.price),
      ...lists.promos.map(p => p.value),
    ];
    for (const price of prices) {
      expect(typeof price).toBe('number');
      expect(price).toBeGreaterThan(0);
    }
    for (const p of lists.promos) {
      expect(['percent', 'amount']).toContain(p.type);
      if (p.type === 'percent') expect(p.value).toBeLessThanOrEqual(100);
    }
  });

  test('dates are YYYY-MM-DD', () => {
    const dates = [
      ...lists.locations.flatMap(l => l.dates ?? []),
      ...(settings.brunchBags.blackoutDates ?? []),
      ...[...lists.promos, settings.banner ?? {}].flatMap(p => [p.start, p.end]),
    ].filter(Boolean);
    for (const date of dates) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('photos exist', () => {
    const photos = [...lists.products, ...lists.locations, ...sections]
      .map(x => x.photo)
      .filter(Boolean);
    for (const photo of photos) {
      expect(fs.existsSync(`public${photo}`), photo).toBe(true);
    }
  });

  test('pages have a usable address', () => {
    for (const file of pageFiles) {
      expect(file).toMatch(/^[a-z0-9-]+\.json$/);
      // These would replace a real page or file of the site.
      expect([
        'api', 'bagel', 'bagels', 'brunch-bag', 'checkout', 'favicon',
        'receipt', 'static', 'uploads',
      ]).not.toContain(file.replace('.json', ''));
    }
  });

  // Saving in Pages CMS drops keys that have no field.
  test('.pages.yml has a field for every key', () => {
    const config: any = Bun.YAML.parse(fs.readFileSync('.pages.yml', 'utf8'));
    const check = (value: any, fields: any[], where: string) => {
      for (const [key, inner] of Object.entries<any>(value)) {
        const field = fields.find(f => f.name === key);
        expect(field, `${where}.${key}`).toBeDefined();
        if (field.component) checkSections(inner, where);
        else if (field.fields) {
          for (const item of [inner ?? []].flat()) check(item, field.fields, `${where}.${key}`);
        }
      }
    };
    const checkSections = (items: any[], where: string) => {
      for (const { type, ...rest } of items) {
        const block = config.components.sections.blocks.find(
          (b: any) => b.name === type
        );
        expect(block, `${where}: section ${type}`).toBeDefined();
        check(rest, block.fields, `${where}.${type}`);
      }
    };
    for (const entry of config.content) {
      const files =
        entry.type === 'collection'
          ? pageFiles.map(f => `${entry.path}/${f}`)
          : [entry.path];
      for (const file of files) {
        for (const item of [read(file)].flat()) check(item, entry.fields, file);
      }
    }
  });
});

const DAY = '2026-12-01'; // a Tuesday
const shop: Content = {
  settings: {
    dozenName: "Baker's Dozen",
    dozenPrice: 20,
    halfDozenPrice: 12,
    brunchBags: { enabled: true, small: 15, large: 20, blackoutDates: ['2026-12-13'] },
  },
  bagels: ['Plain', 'Rye', "Baker's Choice"].map(name => ({ name, available: true })),
  products: [{ name: 'Cream Cheese', price: 4.5, available: true }],
  promos: [
    { code: 'TEN', type: 'percent', value: 10, active: true },
    { code: 'BIG', type: 'amount', value: 500, active: true },
    { code: 'OFF', type: 'percent', value: 10, active: false },
    { code: 'OLD', type: 'percent', value: 10, active: true, end: '2026-11-30' },
    { code: 'LASTDAY', type: 'percent', value: 10, active: true, end: DAY },
    { code: 'MIN50', type: 'amount', value: 5, active: true, minimumOrder: 50 },
  ],
};
const dozen = {
  id: 0,
  bagelSetType: 'dozen',
  bagels: [{ key: "Baker's Choice", value: 9 }, { key: 'Plain', value: 3 }, { key: 'Rye', value: 0 }],
};
const small = { id: 0, type: 'small', bagels: [{ key: 'Plain', value: 3 }] };
const price = (cart: unknown, code = '') => priceOrder(cart, shop, code, DAY);

describe('pricing', () => {
  test('dozen + product, with today\'s fees', () => {
    const q = price({ bagelSelections: [dozen], products: { 'Cream Cheese': 2 } });
    // 2.9% of 29 + 0.30 = 1.14, plus 1.00
    expect(q).toMatchObject({ subtotal: 29, discount: 0, fee: 2.14, total: 31.14 });
    expect(q.lines).toEqual([
      "Baker's Dozen: 9 Baker's Choice, 3 Plain + 1 from the baker",
      '2 x Cream Cheese',
    ]);
  });

  test('discount codes', () => {
    const cart = { bagelSelections: [dozen] };
    expect(price(cart, ' ten ')).toMatchObject({ discount: 2, code: 'TEN', total: 19.82 });
    expect(price(cart, 'BIG')).toMatchObject({ discount: 20, total: 1.3 });
    expect(price(cart, 'LASTDAY').discount).toBe(2);
    for (const code of ['OFF', 'OLD', 'MIN50', 'NOPE']) {
      expect(() => price(cart, code), code).toThrow(CodeError);
    }
  });

  test('refuses carts the shop could not have produced', () => {
    const set = (bagels: unknown, bagelSetType = 'dozen') => ({
      bagelSelections: [{ bagelSetType, bagels }],
    });
    for (const cart of [
      null,
      {},
      { bagelSelections: [null] },
      set([{ key: 'Gone', value: 12 }]),
      set([{ key: 'Plain', value: 13 }]),
      set([{ key: 'Plain', value: 15 }, { key: 'Rye', value: -3 }]),
      set([{ key: 'Plain', value: 11.5 }, { key: 'Rye', value: 0.5 }]),
      set([{ key: 'Plain', value: '12' }]),
      set([{ key: 'Plain', value: 12 }], 'free'),
      { products: { Gone: 1 } },
      { products: { 'Cream Cheese': -1 } },
      { products: { 'Cream Cheese': 0 } },
      { brunchBag: { bags: [{ type: 'constructor', bagels: [] }] } },
    ]) {
      expect(() => price(cart), JSON.stringify(cart)).toThrow(OrderError);
    }
    const off = { ...shop, settings: { ...shop.settings, brunchBags: { ...shop.settings.brunchBags, enabled: false } } };
    expect(() => priceOrder({ brunchBag: { bags: [small] } }, off, '', DAY)).toThrow(OrderError);
  });
});

describe('orders', () => {
  const locations = [
    { name: 'Library', address: '1 Main St', dates: ['2026-12-05', '2026-12-03'], pickup: true, showOnPage: true },
  ];
  const content = { locations, settings: shop.settings };
  const contact = { name: '<b>Ann</b>', email: 'ann@example.com', phone: '1' };
  const meta = (checkout: any) =>
    orderMetadata({ ...contact, ...checkout }, price(checkout.cart), content, DAY);

  test('metadata reads back as the same order', () => {
    const sets = Array(12).fill(dozen);
    const cart = { bagelSelections: sets };
    const metadata = meta({ cart, pickup: { location: 'Library', date: '2026-12-05' } });
    expect(Object.values(metadata).every(v => v.length <= 500)).toBe(true);
    expect(Object.keys(metadata).length).toBeLessThan(45);
    const order = readOrder({ id: 'pi_1', amount: 1000, metadata } as any)!;
    expect(order.lines).toEqual(price(cart).lines);
    expect(order).toMatchObject({ pickup: 'Library, 1 Main St', pickupDate: 'Saturday, December 5, 2026', total: 10 });
    expect(orderHtml(order)).not.toContain('<b>Ann');
  });

  test('pickup must be an open date at a real location', () => {
    const cart = { bagelSelections: [dozen] };
    for (const pickup of [undefined, { location: 'Library', date: '2026-12-03' }, { location: 'Nowhere', date: '2026-12-05' }]) {
      expect(() => meta({ cart, pickup })).toThrow(OrderError);
    }
  });

  test('brunch bags need an open Sunday and a delivery address', () => {
    const cart = { brunchBag: { bags: [small] } };
    const delivery = { date: 'Sunday, December 6, 2026', addressOne: '1 Elm', city: 'Poland', state: 'OH', zip: '44514' };
    expect(meta({ cart, delivery })).toMatchObject({ brunchDay: '2026-12-06', brunchSmall: '1', brunchLarge: '0' });
    for (const bad of [{ date: 'Sunday, December 13, 2026' }, { date: 'Monday, December 7, 2026' }, { date: null }, { zip: '90210' }, { addressOne: '' }]) {
      expect(() => meta({ cart, delivery: { ...delivery, ...bad } }), JSON.stringify(bad)).toThrow(OrderError);
    }
  });
});

test('dates follow Ohio, not UTC', () => {
  expect(today(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-01');
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(longDate('2026-12-23')).toBe('Wednesday, December 23, 2026');
  expect(openPickupDates(['2026-12-04', '2026-12-03'], DAY)).toEqual(['2026-12-04']);
});

test('receipt links need the right signature', () => {
  process.env.CRON_SECRET = 'test';
  expect(isSigned('pi_1', null)).toBe(false);
  expect(isSigned('pi_1', 'x'.repeat(64))).toBe(false);
});
