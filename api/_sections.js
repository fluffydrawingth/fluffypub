// The shop has two sections for printed goods: coloring books, and everything
// else ("others": stickers, pin badges, postcards...). A product with no shop
// category yet counts as a coloring book. (Underscore file: shared code.)
const { supabase } = require('./_lib');

const BOOKS_SLUG = 'coloring-books';

async function bookCategoryId() {
  const { data } = await supabase.from('product_categories').select('id').eq('slug', BOOKS_SLUG).single();
  return data?.id || null;
}

// An "others" item can have several product types (a design sold as a sticker
// and as a pin badge). product_category_id is the first one; all their English
// names are in `categories`.
async function withSections(rows) {
  const { data } = await supabase.from('product_categories').select('id,slug,name_en');
  const types = data || [];
  const bookId = types.find(t => t.slug === BOOKS_SLUG)?.id || null;
  return (rows || []).map(p => {
    const others = Boolean(bookId && p.product_category_id && p.product_category_id !== bookId);
    const product_type_ids = others
      ? types.filter(t => t.id !== bookId && (t.id === p.product_category_id || (p.categories || []).includes(t.name_en))).map(t => t.id)
      : [];
    return { ...p, shop_section: others ? 'others' : 'books', product_type_ids };
  });
}

module.exports = { BOOKS_SLUG, bookCategoryId, withSections };
