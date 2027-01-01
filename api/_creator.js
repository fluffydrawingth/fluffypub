// Fluffy Creator rules: what an order earns, and when a buyer is the creator.
const BOOK_CREATOR_PCT = 6;

const round2 = n => Math.round(n * 100) / 100;

// Coloring books earn 6% of the price for every copy, or the product's own
// baht-per-copy amount when one is set. "Others" products earn only the amount
// entered on them (none entered means no commission).
function creatorEarnings(lines) {
  return round2(lines.filter(l => l.optionType === 'physical').reduce((sum, l) => {
    // The chosen variant's own amount comes first, then the product's.
    const variant = (l.product.variants || []).find(v => (v.id || '') === (l.optionId || ''));
    const own = [variant?.creator_thb, l.product.affiliate_commission_thb].find(x => x !== null && x !== undefined && x !== '');
    const standard = l.product.shop_section === 'others' ? 0 : l.unitPriceTHB * BOOK_CREATOR_PCT / 100;
    const each = own === undefined ? standard : Number(own);
    return sum + round2(each) * l.qty;
  }, 0));
}

// "name+tag@gmail.com" and "n.ame@gmail.com" are the same mailbox.
function cleanEmail(value) {
  const [name, domain] = String(value || '').trim().toLowerCase().split('@');
  if (!name || !domain) return '';
  const host = domain === 'googlemail.com' ? 'gmail.com' : domain;
  const box = name.split('+')[0];
  return `${host === 'gmail.com' ? box.replace(/\./g, '') : box}@${host}`;
}

// The last 9 digits match 08x… and +66 8x… for the same phone.
function cleanPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length >= 9 ? digits.slice(-9) : '';
}

// Catches a creator ordering through their own code or link without signing in.
function isSameBuyer(creator, email, phone) {
  const mail = cleanEmail(email), tel = cleanPhone(phone);
  return Boolean(
    (mail && [creator?.email, creator?.delivery_email].some(e => cleanEmail(e) === mail)) ||
    (tel && cleanPhone(creator?.phone) === tel)
  );
}

// The shop's own promo codes: they work only between these dates (Thai time)
// and no creator earns from them. The code itself is created in Admin.
const SHOP_PROMOS = {
  FLUFFY10: { from: '2027-01-01T00:00:00+07:00', until: '2027-01-31T23:59:59.999+07:00', th: '1-31 ม.ค. 2570', en: '1-31 January 2027' },
};
const isShopPromo = code => Object.hasOwn(SHOP_PROMOS, code);
// The message to show when a promo code is used outside its dates, else null.
function promoClosed(code, now = Date.now()) {
  if (!isShopPromo(code)) return null;
  const p = SHOP_PROMOS[code];
  if (now >= Date.parse(p.from) && now <= Date.parse(p.until)) return null;
  return `โค้ด ${code} ใช้ได้เฉพาะ ${p.th} / ${code} is valid ${p.en} only.`;
}

module.exports = { BOOK_CREATOR_PCT, creatorEarnings, isSameBuyer, isShopPromo, promoClosed };
