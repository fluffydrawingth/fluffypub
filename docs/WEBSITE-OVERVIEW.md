# FluffyPub: Website Summary and Structure

Last updated: 28 December 2026

## 1. What it is

**FluffyPub** ([fluffypub.com](https://fluffypub.com)) is an online shop and community for coloring books and colorists, in Thai and English.

| Area | What it does |
|---|---|
| Shop | Physical and digital books, cart, guest or member checkout, order tracking, downloads |
| Payments | PromptPay QR (Thailand) and PayPal (international) |
| Community | Artwork posts, reactions, creator profiles, highlights |
| Content | Fluffy Journal, free downloads, custom and legal pages |
| Color Lab | Color palettes, marker matching, PNG export, favorites |
| Partners | Artists, and Fluffy Creators (affiliates) |

## 2. Who uses it

| Role | Can do |
|---|---|
| Guest | Browse, buy, track an order |
| Customer | Account, favorites, community, apply to be an artist or creator |
| Artist | Artist dashboard: own products, sales, earnings, profile |
| Fluffy Creator | Affiliate dashboard: codes and commissions |
| Admin | Full admin panel |

## 3. Pages

The site uses its own hash router (`src/lib/router.tsx`), so addresses look like `fluffypub.com/#/products`.

```text
/                               Home
├── /products                   All books
│   └── /products/:slug         Product detail
├── /digital-products           Digital products
├── /free-downloads             Free downloads
│   └── /free-downloads/:slug
├── /artists                    Artists
│   └── /artists/:slug
├── /journal                    Fluffy Journal
│   └── /journal/:slug
├── /community                  Community feed
│   ├── /community/:id          Post
│   ├── /community/creators
│   ├── /community/highlights
│   ├── /community/book/:slug
│   └── /creator/:id            Creator profile
├── /creative-tools/color-lab   Color Lab
├── /cart → /checkout           Buying
├── /track-order, /guest-order/:token
├── /login, /reset-password, /account
├── /artist-dashboard           Artists only
├── /affiliate-dashboard        Signed-in users
├── /admin                      Admin only
└── /about-us, /privacy-policy, /terms-of-service, /pages/:slug, ...
```

### Dashboards

| Dashboard | Sections |
|---|---|
| Account | Orders, Saved, Favorites, Profile |
| Artist | Overview, Profile, Products, Sales, Earnings |
| Admin: shop | Dashboard, Products, Orders, Categories |
| Admin: people | Artists, Artist Requests, Artist Payouts, Creator Requests, Creators |
| Admin: content | Community, Journal, Free Downloads, Legal Pages, Policies |
| Admin: settings | Theme & CMS, Language CMS, Color Lab |

## 4. How it works

```text
Visitor's browser (React app)
        │  /api/...
        ▼
Vercel serverless functions (api/*.js)
        ├── Supabase         database, login, images
        ├── Cloudflare R2    digital files (PDF, ZIP)
        └── Resend           order emails
```

**Stack:** React 18, TypeScript, Vite, Tailwind CSS, Zustand.

## 5. Folder structure

```text
fluffypub/
├── api/                  Server functions (see section 6)
├── src/
│   ├── App.tsx           Routes and layout
│   ├── index.tsx         Entry point
│   ├── pages/            One file per page
│   ├── components/       Navbar, Footer, ProductCard, editors, uploads
│   ├── lib/              api, auth, cart, favorites, lang, theme, router, seo
│   ├── config/           Translations
│   └── color-lab/        Color Lab (copied from the fluffy-color-lab project)
│       ├── app/          Screens and navigation
│       ├── features/     One folder per feature
│       ├── adapters/     Connects Color Lab to FluffyPub
│       ├── components/   Buttons, popovers and other UI
│       ├── shared/       Shared helpers
│       └── locales/      Thai and English text
├── public/               Icons, logo, robots.txt
├── scripts/              Database SQL files and seed script
├── docs/                 Documents
├── dist/                 Built website
└── vercel.json           Hosting and URL rules
```

### Color Lab features

| Folder | Purpose |
|---|---|
| `image-upload` | Load a picture |
| `color-engine` | Pull colors from images and match markers |
| `palette`, `palette-result` | Show, adjust and export palettes |
| `palette-generator`, `random-palette` | Make new palettes |
| `marker-db` | Marker sets and colors |
| `marker-matcher` | Match a palette to your marker sets |
| `curated-palettes`, `favorite-palettes` | Saved palettes |

## 6. Server files (`api/`)

| File | Handles |
|---|---|
| `products.js` | Products |
| `orders.js` | Orders, payment slips, downloads, order emails |
| `artists.js` | Artists, artist requests, artist payouts |
| `users.js` | Profiles, product favorites, affiliates |
| `auth.js` | Sign up, sign in, password reset |
| `community.js` | Posts, reactions, highlights |
| `pages.js` | Pages, journal, legal, free downloads, sitemap; routes Color Lab calls |
| `categories.js` | Categories |
| `theme.js` | Site look and text labels |
| `upload.js` | Image and file uploads |
| `promptpay.js` | PromptPay QR |
| `analytics.js` | Admin statistics |
| `_lib.js`, `_colorLab.js` | Shared code (not separate functions) |

## 7. Database (Supabase)

| Group | Tables |
|---|---|
| People | `profiles`, `artist_requests`, `artist_payouts` |
| Shop | `products`, `categories`, `orders`, `order_email_logs` |
| Affiliates | `affiliate_codes`, `affiliate_requests`, `affiliate_payouts`, `creator_commissions` |
| Community | `community_posts`, `community_comments`, `community_reactions`, `community_tags`, `community_highlights`, `external_books` |
| Content | `journal_articles`, `journal_reactions`, `pages`, `legal_pages`, `free_downloads`, `theme` |
| Color Lab | `color_lab_data`, `color_lab_favorites` |

**Product visibility:** `status = published` is on sale, `status = draft` is hidden, and `active = false` is deleted.

## 8. Publishing and local work

**Publish:** commit, push to `main` (GitHub Desktop), and Vercel deploys automatically. Database changes are run by hand in Supabase → SQL Editor.

**Run locally:**

```bash
npm install
npx vite
```

The website starts on port 3000 and expects the server functions on port 3001.

**Check before publishing:** `npm run build` does not check types. Also run `npx tsc --noEmit`; it already reports some older errors.

## 9. Rules to remember

- Vercel Hobby allows 12 functions and all 12 are used. Add new features to an existing `api/` file.
- A new database table needs permission grants (the SQL is in `HANDOFF.md`).
- Color Lab changes must be made in both `fluffy-color-lab` and `fluffypub/src/color-lab`.

## 10. Things to clean up

- [ ] Remove demo account logins from `README.md`, and change those passwords if they work on the live site.
- [x] Remove download-link fields from the public product data.
- [ ] Add a `.gitignore`; installed libraries (`node_modules`) are saved in the repository.
- [ ] Delete duplicate copies such as `ColorLabPage 2.tsx` and `views 2/`.
- [ ] Update `README.md`: it mentions `npm run dev`, which does not exist.
