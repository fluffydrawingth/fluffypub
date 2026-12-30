// Which shop page a product belongs to. Printed goods are split into coloring
// books and "others" (stickers, badges, gifts); downloads have their own page.
export const isPhysicalProduct = (p: any) =>
  p?.type === 'physical' || p?.is_physical === true || (!p?.is_digital && p?.type !== 'digital' && p?.type !== 'both');

export const isOthers = (p: any) => p?.shop_section === 'others';

// Same rule as api/_pricing.js (the server decides what is charged): change them together.
// Coloring books only: one book pays 25, two or more ship free.
// Any "others" item: one flat fee, unless two or more books already ship it free.
export const SHIPPING_BOOK_THB = 25;
export const SHIPPING_OTHERS_THB = 25;
export function shippingFee(items: { optionType: string; shopSection?: string; qty: number }[]) {
  const qty = (others: boolean) => items
    .filter(i => i.optionType === 'physical' && (i.shopSection === 'others') === others)
    .reduce((s, i) => s + i.qty, 0);
  const books = qty(false);
  if (books >= 2) return 0;
  if (qty(true) > 0) return SHIPPING_OTHERS_THB;
  return books === 1 ? SHIPPING_BOOK_THB : 0;
}

// Stock of a variant. null means no limit (the field was left empty).
export const variantStock = (v: any): number | null => {
  const raw = v?.stock_quantity ?? v?.stock;
  return raw === undefined || raw === null || raw === '' ? null : Number(raw);
};

