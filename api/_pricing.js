// Works out an order's prices from the products in the database, so numbers sent
// by the browser are never trusted. The option and shipping rules mirror
// ProductCard, ProductDetailPage and lib/cart.tsx: change them together.
// (Underscore file: shared code, not a serverless function.)

const money = n => Math.round(Number(n || 0) * 100) / 100;
const firstPositive = (a, b) => (Number(a) > 0 ? Number(a) : Number(b) > 0 ? Number(b) : null);

const NOT_AVAILABLE = 'สินค้าในตะกร้าบางรายการไม่พร้อมจำหน่าย กรุณาลบแล้วเลือกใหม่ / No longer available, please remove from your cart';
const PRICE_CHANGED = 'ราคาสินค้ามีการเปลี่ยนแปลง กรุณาลบแล้วเพิ่มใหม่ / The price has changed, please remove and add again';

// The variant or digital file this cart line points to, or null if it can't be bought.
function findOption(product, item) {
  if (item.optionType === 'digital') {
    const sellsDigital = product.is_digital || product.type === 'digital' || product.type === 'both';
    if (item.optionId !== 'digital' || !sellsDigital) return null;
    return { name: item.optionName || 'Digital file', thb: firstPositive(product.price_thb), usd: firstPositive(product.price_usd) };
  }
  if (item.optionType !== 'physical') return null;
  const variant = (product.variants || []).find(v => v.enabled !== false && (v.id || '') === (item.optionId || ''));
  if (!variant) return null;
  const raw = variant.stock_quantity ?? variant.stock;
  const stock = raw === undefined || raw === null || raw === '' ? null : Number(raw); // null = no limit
  return { stock, name: variant.name || item.optionName || '', thb: firstPositive(variant.price_thb, product.price_thb), usd: firstPositive(variant.price_usd, product.price_usd) };
}

// Same rule as src/lib/shop.ts: change them together.
// Free shipping: two or more coloring books, or products worth 500 baht or more.
// Otherwise one flat fee: the book fee, or the "others" fee if any such item is in the order.
const FREE_SHIPPING_MIN_THB = 500;
const SHIPPING_BOOK_THB = 25;
const SHIPPING_OTHERS_THB = 25;
function shippingFee(lines) {
  const qty = section => lines
    .filter(l => l.optionType === 'physical' && (l.product.shop_section === 'others') === (section === 'others'))
    .reduce((s, l) => s + l.qty, 0);
  const books = qty('books');
  const value = money(lines.reduce((s, l) => s + l.unitPriceTHB * l.qty, 0));
  if (books >= 2 || value >= FREE_SHIPPING_MIN_THB) return 0;
  if (qty('others') > 0) return SHIPPING_OTHERS_THB;
  return books === 1 ? SHIPPING_BOOK_THB : 0;
}

// Returns { error } or { lines, subtotal_thb, shipping_thb, total_thb, total_usd }.
function priceOrder(items, products, currency) {
  const isUSD = currency === 'USD';
  const byId = new Map((products || []).map(p => [p.id, p]));
  const lines = [];

  for (const item of items) {
    const product = byId.get(item && item.productId);
    if (!product || product.active === false || product.status !== 'published') {
      return { error: product ? `${NOT_AVAILABLE}: ${product.title}` : NOT_AVAILABLE };
    }
    const qty = item.qty === undefined ? 1 : item.qty;
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) return { error: `Invalid quantity: ${product.title}` };

    const option = findOption(product, item);
    if (!option || !option.thb || (isUSD && (item.optionType === 'physical' || !option.usd))) {
      return { error: `${NOT_AVAILABLE}: ${product.title}` };
    }
    if (option.stock !== null && option.stock !== undefined && qty > option.stock) {
      return { error: `${option.stock > 0 ? `เหลือ ${option.stock} ชิ้น / Only ${option.stock} left` : 'สินค้าหมด / Sold out'}: ${product.title} (${option.name})` };
    }
    const seen = isUSD ? item.unitPriceUSD : item.unitPriceTHB;
    if (money(seen) !== money(isUSD ? option.usd : option.thb)) return { error: `${PRICE_CHANGED}: ${product.title}` };

    lines.push({
      product, qty,
      optionId: item.optionId || '',
      optionName: option.name,
      optionType: item.optionType,
      unitPriceTHB: option.thb,
      unitPriceUSD: option.usd,
    });
  }

  const sum = key => money(lines.reduce((s, l) => s + l[key] * l.qty, 0));
  const subtotal_thb = sum('unitPriceTHB');
  const shipping_thb = shippingFee(lines);
  return {
    lines,
    subtotal_thb,
    shipping_thb,
    total_thb: money(subtotal_thb + shipping_thb),
    total_usd: lines.every(l => l.unitPriceUSD) ? sum('unitPriceUSD') : null,
  };
}

module.exports = { priceOrder };
