// Which shop page a product belongs to. Printed goods are split into coloring
// books and "others" (stickers, badges, gifts); downloads have their own page.
export const isPhysicalProduct = (p: any) =>
  p?.type === 'physical' || p?.is_physical === true || (!p?.is_digital && p?.type !== 'digital' && p?.type !== 'both');

export const isOthers = (p: any) => p?.shop_section === 'others';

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

