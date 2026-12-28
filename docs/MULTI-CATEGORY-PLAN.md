# FluffyPub: Plan for a Multi-Category Store

28 December 2026. Phase 0 fixes are live (`60c645d2`). The database step (`scripts/migrate_product_categories.sql`) was run on the live database on 2026-12-29.

## What was built (2026-12-29)

A simpler version of this plan, chosen after review. The menu has three shop entries:
**Coloring Books** (`/products`), **Digital Products** (`/digital-products`) and
**Others** (`/others`, shown only once a published item exists). In Admin each product
is either a Coloring Book or Others. "Others" is a `product_categories` row with slug
`others`, created the first time an item is saved there. The Shop dropdown, homepage
category cards, per-category attributes and collections below were not built.

Rules for Others items (they do not use the coloring book defaults):

- **Type:** each has a product type (Stickers, Pin Badges, Postcards, ...), managed in
  Admin → Categories.
- **Artist royalty and Fluffy Creator earning:** entered in ฿ per item on each product,
  both required, the same for every variant.
- **Shipping:** one flat ฿25 per order. An order with two or more coloring books ships
  free, including any Others items in it. The amount is set in `api/_pricing.js` and
  `src/lib/shop.ts`.
- **Creator earning per order:** the usual amount once if the order has a coloring book,
  plus the per-item amounts of Others products.
- **Not decided yet:** whether the ฿10 code discount (orders of ฿200 or more) should
  count Others items. It currently counts any physical item.

## Decisions needed before building

| # | Question | Recommendation |
|---|---|---|
| 1 | Today's categories (Animals, Fantasy, Girl, Kawaii, Seasonal) are coloring **themes**, not product types. Keep them as themes and add a new level for Coloring Books, Stickers, etc.? | Yes |
| 2 | Shipping today: 1 item ฿25, 2 or more free. Two cheap stickers would ship free. What should the rule be? | ฿25, free above a spending amount you choose |
| 3 | Artist royalty defaults to ฿100 per physical item, more than a sticker may cost. What for merchandise? | A percentage set per product, with no ฿ default |
| 4 | Creators earn ฿20 per physical **order**. Keep that, or set commission per product? | Keep it, and let you exclude products |

## 1. Current architecture

| Part | Today | Fit for the new store |
|---|---|---|
| Format | `is_physical` / `is_digital` on each product | Already separate. Keep. |
| Category | `category` and `categories` store theme **names** as text | Renaming a category disconnects its products |
| Variants and stock | `variants` JSON: name, price, stock | Good base; add SKU |
| Buying physical items | Only possible through a variant | Every sticker or badge needs at least one variant |
| `physical_stock` column | Not used at checkout | Variant stock is what counts |
| Stock control | Reduced when payment is confirmed; not checked when ordering | Can oversell |
| Homepage | Already has "Browse by Category" (themes) | New "Shop by Category" is a second, different section |
| "Featured Collections" | A hand-picked product list, not a collection | Name clashes with product collections |
| Shop page | Physical products only | "All Products" in the menu means physical |

Live today: 10 products (9 physical, 1 digital), 5 themes. Homepage order: hero, featured, artists, categories, newsletter.

The SQL files in `scripts/` do not create the `categories` table or the `products.categories` column. Export the real schema from Supabase before writing the final migration.

### Problems found during the review (fixed in phase 0)

The fixes were tested against a fake database, not live data. Commission settings already turned off by earlier saves must be turned on again by hand.

1. **Saving a product turns off its creator commission.** The admin product list does not return the commission fields, so the edit form shows them as off and Save writes that back. It also resets the rate to 5% and the minimum prices to defaults. Check the products where you had turned commission on.
2. **Checkout trusts prices sent by the browser.** `api/orders.js` uses the item prices, shipping and total it receives. A changed request could order at any price. Check payment slips against real prices until fixed.
3. **Artist accounts can do more through the server than the dashboard shows.** They can create a published product with their own royalty rate, and change price and status of their products.
4. **Public product data includes download-link fields.** No listed product had a link filled in when last checked.

## 2. Proposed database changes

All additive. Nothing is deleted or renamed, and existing columns keep their meaning.

| Change | Purpose |
|---|---|
| New `product_categories` | Coloring Books, Stickers, ...: Thai and English name and description, cover, order, visibility, attribute list |
| `products.product_category_id` | One category per product; existing products become Coloring Books |
| `products.attributes` | Dimensions, material, quantity per set, and so on |
| `products.sku` | Product SKU (variant SKUs live inside `variants`) |
| `products.affiliate_eligible`, `affiliate_commission_thb` | Per-product affiliate settings |
| New `collections`, `product_collections` | Group products across categories |
| `orders.items` (no schema change) | Record royalty and category at the time of sale |

The existing `categories` table stays as **Themes**. Page count stays in `products.pages`. Royalty stays in the existing royalty columns.

### Migration (run on 2026-12-29)

The SQL is in [`scripts/migrate_product_categories.sql`](../scripts/migrate_product_categories.sql). The new tables have row level security on with no public access, because only the server reads them.

## 3. Files to change

No new files in `api/`, so the count stays at 12.

| File | Change |
|---|---|
| `api/categories.js` | Add `?resource=product-categories` and `?resource=collections`, with eligibility counts |
| `api/products.js` | New fields; return commission fields to admin; limit what artists can set |
| `api/orders.js` | Recalculate prices and shipping, check stock, record royalty and category |
| `api/users.js` | Affiliate reporting with per-product settings |
| `src/lib/api.ts` | New calls |
| `src/lib/router.tsx` | `#/products?type=stickers` and `?collection=`; `?cat=` keeps working |
| `src/lib/cart.tsx` | New shipping rule, stock limit |
| `src/components/Navbar.tsx` | Shop dropdown (desktop) and expandable group (mobile) |
| `src/components/ProductCard.tsx` | Category label, out-of-stock state |
| `src/pages/HomePage.tsx` | "Shop by Category" after the hero |
| `src/pages/ProductsPage.tsx` | Category filter, then themes; neutral wording |
| `src/pages/ProductDetailPage.tsx` | Show only attributes that have values; shipping text |
| `src/pages/CartPage.tsx`, `CheckoutPage.tsx` | Shipping and price-changed messages |
| `src/pages/AdminPage.tsx` | Categories, Themes, Collections, attribute fields, settings |
| `src/pages/ArtistDashboardPage.tsx` | Use recorded royalty |
| `src/pages/CommunityPage.tsx`, `CommunityPostPage.tsx` | Book pickers list coloring books only |
| `scripts/migrate_product_categories.sql` | The migration above |

## 4. Backward compatibility

- Product URLs and slugs do not change. `?cat=` links keep filtering by theme.
- Existing products become Coloring Books automatically. No re-entry.
- A product saved without a category defaults to Coloring Books.
- Old orders have no recorded royalty, so reports calculate them as they do now.
- Carts already saved in browsers keep working. If a price changed, the buyer is told before paying.
- Digital downloads, PromptPay and PayPal steps are not redesigned.
- The new section and menu items stay hidden until a second category has a published, in-stock product.

**Eligible category:** visible, with at least one published physical product that is in stock. Digital Products stays a separate menu item.

## 5. Implementation phases

Each phase can be published on its own.

| Phase | Work | Check before moving on |
|---|---|---|
| 0. Fixes | The four problems above; export the schema | Test order with a changed price is refused; commission survives a save |
| 1. Data | Migration, then server support | Shop, checkout and admin work as before |
| 2. Admin | Categories, attributes, product form | Create a hidden test sticker |
| 3. Money rules | Shipping, stock, royalty, affiliate | Test orders: book only, sticker only, mixed, digital |
| 4. Storefront | Menu, homepage section, filters, product page, wording | Thai and English, desktop and mobile |
| 5. Collections | Admin and filtered listing | Collection mixing two categories |

Do not publish a sticker or badge before phase 3 is live.

## 6. Risks

| Risk | How to reduce it |
|---|---|
| Migrations run by hand on the live database; no separate test database found | Back up first; additive SQL only; run before publishing code |
| Real schema differs from `scripts/` | Export the schema first |
| Changing royalty on a product changes past months' reports | Record royalty on each new order |
| `AdminPage.tsx` is about 6,600 lines | Change only the needed sections; no refactor |
| Type check already reports errors, and there are no automated tests | Compare errors before and after; test orders each phase |
| Shipping is worked out in several places | Change `cart.tsx`, `orders.js` and page text together |
| Community and homepage wording assumes books | Review text in both languages in phase 4 |
