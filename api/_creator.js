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

module.exports = { BOOK_CREATOR_PCT, creatorEarnings, isSameBuyer };
