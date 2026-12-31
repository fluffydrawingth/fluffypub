// Which shop page a product belongs to. Printed goods are split into coloring
// books and "others" (stickers, badges, gifts); downloads have their own page.
export const isPhysicalProduct = (p: any) =>
  p?.type === 'physical' || p?.is_physical === true || (!p?.is_digital && p?.type !== 'digital' && p?.type !== 'both');

export const isOthers = (p: any) => p?.shop_section === 'others';

// An "others" item can have several product types.
export const productTypeIds = (p: any): string[] =>
  p?.product_type_ids?.length ? p.product_type_ids : p?.product_category_id ? [p.product_category_id] : [];
export const categoryLabel = (p: any): string => {
  const label = isOthers(p) && p?.categories?.length ? p.categories.join(', ') : p?.category;
  return label && label !== 'Others' ? label : '';
};

// Same rule as api/_pricing.js: change them together.
// Free shipping: two or more coloring books, or products worth 500 baht or more.
// Otherwise one flat fee: the book fee, or the "others" fee if any such item is in the order.
export const FREE_SHIPPING_MIN_THB = 500;
export const SHIPPING_BOOK_THB = 25;
export const SHIPPING_OTHERS_THB = 25;
export function shippingFee(items: { optionType: string; shopSection?: string; qty: number; unitPriceTHB: number }[]) {
  const qty = (others: boolean) => items
    .filter(i => i.optionType === 'physical' && (i.shopSection === 'others') === others)
    .reduce((s, i) => s + i.qty, 0);
  const books = qty(false);
  const value = items.reduce((s, i) => s + i.unitPriceTHB * i.qty, 0);
  if (books >= 2 || value >= FREE_SHIPPING_MIN_THB) return 0;
  if (qty(true) > 0) return SHIPPING_OTHERS_THB;
  return books === 1 ? SHIPPING_BOOK_THB : 0;
}

// Stock of a variant. null means no limit (the field was left empty).
export const variantStock = (v: any): number | null => {
  const raw = v?.stock_quantity ?? v?.stock;
  return raw === undefined || raw === null || raw === '' ? null : Number(raw);
};

// What the artist gets for one printed item: the chosen variant's own amount,
// else the product's amount, else 100 baht.
export const DEFAULT_PHYSICAL_ROYALTY_THB = 100;
const amount = (x: any) => (x === undefined || x === null || x === '' ? null : Number(x));
export const physicalRoyaltyTHB = (product: any, optionId?: string): number => {
  const variant = (product?.variants || []).find((v: any) => (v.id || '') === (optionId || ''));
  return amount(variant?.artist_royalty_thb) ?? amount(product?.artist_physical_royalty_thb) ?? DEFAULT_PHYSICAL_ROYALTY_THB;
};

// Artist share of a digital sale when the product has no rate of its own. It
// changed from 80% to 70% at the start of 2027; orders placed before that keep
// the old rate, so earlier earnings do not change.
export const DIGITAL_ROYALTY_PCT = 70;
const DIGITAL_ROYALTY_CHANGED = Date.parse('2027-01-01T00:00:00+07:00');
export const defaultDigitalRoyaltyPct = (orderDate?: string) =>
  orderDate && Date.parse(orderDate) < DIGITAL_ROYALTY_CHANGED ? 80 : DIGITAL_ROYALTY_PCT;
