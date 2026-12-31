const { supabase, requireAuth, json } = require('./_lib');
const { bookCategoryId } = require('./_sections');

// Product types for the "Others" shop section (sticker, pin badge, postcard...).
// They live in product_categories; "categories" below are the coloring themes.
async function productTypes(req, res) {
  const { id } = req.query;
  if (req.method === 'GET') {
    // Added for shops set up before postcards were a type; does nothing afterwards.
    await supabase.from('product_categories').upsert(
      { slug: 'postcards', name_th: 'โปสการ์ด', name_en: 'Postcards', sort_order: 4 },
      { onConflict: 'slug', ignoreDuplicates: true },
    );
    const { data, error } = await supabase.from('product_categories').select('id,slug,name_th,name_en,sort_order').order('sort_order');
    if (error) return json(res, 400, { error: error.message });
    return json(res, 200, (data || []).filter(t => t.slug !== 'coloring-books'));
  }

  const user = await requireAuth(req, res, ['admin']); if (!user) return;
  const name_en = String(req.body?.name_en || '').trim();
  const name_th = String(req.body?.name_th || '').trim() || name_en;
  if (!name_en) return json(res, 400, { error: 'English name required' });

  if (req.method === 'POST') {
    const slug = name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `type-${Date.now().toString(36)}`;
    const { data, error } = await supabase.from('product_categories').insert({ slug, name_en, name_th, sort_order: 10 }).select().single();
    if (error) return json(res, 400, { error: /duplicate/i.test(error.message) ? 'That type already exists.' : error.message });
    return json(res, 201, data);
  }

  if (req.method === 'PUT' && id) {
    const { data: type } = await supabase.from('product_categories').select('slug,name_en').eq('id', id).single();
    if (!type || type.slug === 'coloring-books') return json(res, 404, { error: 'Not found' });
    const { data, error } = await supabase.from('product_categories').update({ name_en, name_th, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    if (error) return json(res, 400, { error: error.message });
    // Products show their type names, so rename this one on them too. A product
    // may have other types as well: those stay.
    const { data: items } = await supabase.from('products').select('id,category,categories').neq('product_category_id', await bookCategoryId());
    const renamed = n => (n === type.name_en ? name_en : n);
    for (const item of (items || []).filter(p => (p.categories || []).includes(type.name_en))) {
      await supabase.from('products').update({ category: renamed(item.category), categories: item.categories.map(renamed) }).eq('id', item.id);
    }
    return json(res, 200, data);
  }

  return json(res, 405, { error: 'Method not allowed' });
}

module.exports = async function handler(req, res) {
  const { id } = req.query;
  if (req.query.resource === 'product-types') return productTypes(req, res);

  // GET all active categories (public)
  if (req.method === 'GET' && !id) {
    const isAdmin = req.headers.authorization ? true : false;
    let q = supabase.from('categories').select('*').order('sort_order').order('name');
    // Public only sees active; admin sees all
    const user = req.headers.authorization ? (await require('./_lib').getUser(req)) : null;
    if (!user || user.role !== 'admin') q = q.eq('active', true);
    const { data, error } = await q;
    if (error) return json(res, 400, { error: error.message });
    return json(res, 200, data || []);
  }

  // POST create
  if (req.method === 'POST') {
    const user = await requireAuth(req, res, ['admin']); if (!user) return;
    const { name, slug, icon, icon_type = 'emoji', active = true, sort_order = 0 } = req.body || {};
    if (!name) return json(res, 400, { error: 'name required' });
    const cleanSlug = (slug || name).toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    const { data, error } = await supabase.from('categories')
      .insert({ name, slug: cleanSlug, icon: icon || '🎨', icon_type, active, sort_order })
      .select().single();
    if (error) return json(res, 400, { error: error.message });
    return json(res, 201, data);
  }

  // PUT update
  if (req.method === 'PUT' && id) {
    const user = await requireAuth(req, res, ['admin']); if (!user) return;
    const { name, slug, icon, icon_type, active, sort_order } = req.body || {};
    const updates = { updated_at: new Date().toISOString() };
    if (name       !== undefined) updates.name       = name;
    if (slug       !== undefined) updates.slug       = slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
    if (icon       !== undefined) updates.icon       = icon;
    if (icon_type  !== undefined) updates.icon_type  = icon_type;
    if (active     !== undefined) updates.active     = active;
    if (sort_order !== undefined) updates.sort_order = sort_order;
    const { data, error } = await supabase.from('categories').update(updates).eq('id', id).select().single();
    if (error) return json(res, 400, { error: error.message });
    return json(res, 200, data);
  }

  // DELETE
  if (req.method === 'DELETE' && id) {
    const user = await requireAuth(req, res, ['admin']); if (!user) return;
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) return json(res, 400, { error: error.message });
    return json(res, 200, { success: true });
  }

  return json(res, 405, { error: 'Method not allowed' });
};
