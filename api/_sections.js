// The shop has two sections for printed goods: coloring books, and everything
// else ("others": stickers, pin badges, postcards...). A product with no shop
// category yet counts as a coloring book. (Underscore file: shared code.)
const { supabase } = require('./_lib');

const BOOKS_SLUG = 'coloring-books';

async function bookCategoryId() {
  const { data } = await supabase.from('product_categories').select('id').eq('slug', BOOKS_SLUG).single();
  return data?.id || null;
}

async function withSections(rows) {
  const bookId = await bookCategoryId();
  return (rows || []).map(p => ({
    ...p,
    shop_section: bookId && p.product_category_id && p.product_category_id !== bookId ? 'others' : 'books',
  }));
}

module.exports = { BOOKS_SLUG, bookCategoryId, withSections };
