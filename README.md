# Mămălagel's Bagels — mamalagels.com

Ordering site for Mămălagel's Bagels (Youngstown, OH). Customers pick a pickup
location and date, build dozen / half-dozen bagel sets, add products, and pay
with Stripe. Everything editable is a JSON file in `content/`; each change is a
commit, and Vercel rebuilds the site from it. There is no database: Stripe holds
the orders.

## Editing the site

Sign in at [app.pagescms.org](https://app.pagescms.org) with the email the
invitation was sent to, and open this site. Press **Save** and the change is
live a few minutes later.

| To do this | Go to |
| --- | --- |
| Take a bagel off the menu, or bring it back | **Bagels**: open it, switch **Available** |
| Sell something new | **Products**: add an item, set the price, add a photo, switch **For sale** on |
| Show a product on a page, photo beside text | **Pages**: open the page, add the section **Product with photo (side by side)**, one per product. **Photo side** flips it. This only shows the product; to sell it online, add it to **Products** too. |
| Add pickup dates | **Locations and dates**: open the location, add dates. Online orders close 3 days before each date, and past dates disappear by themselves. |
| Change bagel prices or the yellow bar on top | **Prices and banner** |
| Make a discount code | **Discount codes**. This list is public, so don't put secret codes in it. |
| Change the home page | **Home page**: add, drag or remove sections |
| Make a new page | **Pages**: add one. The name in the menu becomes its web address. Add sections, then switch **Published** on. |

If a change doesn't show up after ten minutes, something in it stopped the
build (two bagels with the same name, for example). The last good version of the
site stays up. Undo the change, or look at the failed deployment in Vercel:
its log names the problem.

The menu page's price line, and the prices typed into a product section, are
plain text on that page, so change them there too when prices change. The half
dozen and dozen prices in a product section follow **Prices and banner**.

## Stack

- **Next.js 16** (App Router, Turbopack) · **React 19** · **TypeScript 7** (strict, no JS files)
- **Tailwind CSS 4** (CSS-first config in `styles/index.css`, `@tailwindcss/postcss`)
- **react-hook-form 7** for order forms, **little-state-machine 5** for the cart (persisted to `sessionStorage`, which the server cannot read: render cart-dependent markup after mount, as `Header`, `FooterLinks` and `ElementsForm` do, or hydration fails)
- **SWR 2** for the brunch-bag bookings on `/brunch-bag`
- **Stripe** (`stripe` 23 server SDK, `@stripe/react-stripe-js` 7 Card Element)
- **@react-spring/web 10** for the fade-in cards, **react-select 5**, **react-social-icons 6**, **moment**
- Fonts: Inter + Vollkorn via `next/font/google` (self-hosted at build)
- Package manager: **bun**

## Getting started

```bash
bun install
# create .env.local with the variables below
bun run dev                        # http://localhost:3000 (another port: bun run dev -p 3200)
bun test                           # pricing rules and content checks
bun run build && bun run start     # tests, TypeScript check, production build
```

To try a whole order locally, use Stripe **test** keys and forward the webhook:

```bash
stripe listen --events payment_intent.succeeded --forward-to localhost:3000/api/webhooks
```

Put the `whsec_…` it prints in `STRIPE_WEBHOOK_SECRET`, restart, and pay with
card 4242 4242 4242 4242. Without a Mailgun key the email is printed in the
terminal. Ordering needs a pickup date at least 3 days ahead in
`content/locations.json`.

### Environment variables (`.env.local` / Vercel)

| Name | Notes |
| --- | --- |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key. |
| `STRIPE_SECRET_KEY` | Read per request, so builds don't need it. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the webhook for `payment_intent.succeeded` at `https://www.mamalagels.com/api/webhooks`. Use `www`: the bare domain redirects, and Stripe counts a redirect as a failure. |
| `MAILGUN_API_KEY`, `MAILGUN_DOMAIN` | Order emails. Required in production; elsewhere emails are printed instead. |
| `ORDER_EMAIL` | Gets a copy of every receipt and reminder. Several addresses: separate with commas. |
| `CRON_SECRET` | Protects the reminder job and signs receipt links. Any long random text. Changing it breaks the links in receipts already sent. |

## Project layout

```
content/                what Pages CMS edits (.pages.yml describes the forms)
  settings.json         bagel prices, dozen name, banner, brunch-bag switch
  bagels, products, locations, promos .json
  home.json, pages/     pages, each a list of sections
app/
  layout.tsx            html shell, fonts, Banner, Header + Footer, default metadata
  page.tsx, [slug]/     home and content/pages/*.json, both through components/Sections.tsx
  bagels/, brunch-bag/, checkout/   order flow
  receipt/[id]/         online copy of a receipt, built from the Stripe payment (signed link)
  sitemap.ts, robots.ts
  api/
    quote/              prices a cart, with a discount code
    payment_intents/    checks and prices the order, stores it on the Stripe payment
    webhooks/           emails the receipt when Stripe confirms the payment
    reminders/          daily job (vercel.json): emails the day before and the morning of
    bags/               brunch bags sold per day, counted from Stripe
components/             UI; files with hooks/handlers are 'use client'
lib/
  content.ts, pages.ts  read content/ (server only: promo codes must not reach the browser)
  pricing.ts            the only place an order is priced
  order.ts              order to and from Stripe metadata
  mail.ts               email template, signed receipt links, Mailgun
  dates.ts              dates are YYYY-MM-DD text; "today" is Ohio's
  content.test.ts       runs before every build
  store.ts, updateAction.ts   cart (little-state-machine)
  processDates.ts, processBrunchBags.ts   brunch-bag delivery-date logic
styles/index.css        Tailwind 4 entry: @theme tokens, compat base rules, hamburger menu CSS,
                        site-wide custom rules (in @layer utilities)
```

## Notes

- **Tailwind 4 cascade.** Site-wide custom rules in `styles/index.css` sit inside `@layer utilities`
  so that utilities like `font-black` still beat element rules like `p { font-weight: 500 }`, as in
  Tailwind 2. CSS modules that use `@apply` start with `@reference "../styles/index.css";`.
- **Image qualities.** Next 16 only allows `quality` values that are listed in `images.qualities`
  in `next.config.ts` (currently 50, 75, 100).
- **Cart state.** `useStateMachine({ actions: { updateAction } })`. The store is created when
  `lib/updateAction.ts` is first imported.
- **Prices.** The browser shows amounts but never sets them. Checkout sends the total it displayed,
  and the server refuses if its own price differs.
- **Dozen name.** `dozenName` in `content/settings.json`. While it contains "Baker", each dozen also
  lists "+ 1 from the baker".
- **Brunch bags** are off. Switch on `brunchBags.enabled` in `content/settings.json` to open
  `/brunch-bag`, then link to it from a page or the banner.
- **Adding a field or section type:** add it to `.pages.yml` too. Pages CMS drops keys it doesn't know
  when it saves; `bun test` catches that.
- **This repository is public.** Never put orders or customer details in it.
