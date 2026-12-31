// /api/products, /api/products?id=xxx
const { supabase, requireAuth, getUser, json, jsonPublic } = require('./_lib');
const { BOOKS_SLUG, bookCategoryId, withSections, hideAmounts } = require('./_sections');

const PRODUCT_SELECT = 'id,title,slug,price,original_price,artist_id,artist_name,artist_slug,category,categories,description,description_th,description_en,rich_description,image,cover_image_url,type,is_physical,is_digital,pages,rating,reviews,tags,search_keywords,featured,bestseller,is_new,is_hot,active,status,shipping_required,shipping_note,digital_download_url,download_instruction,physical_stock,variants,title_th,title_en,price_thb,price_usd,r2_key,r2_file_name,file_size,file_type,created_at,product_category_id,artist_physical_royalty_thb,digital_platform_fee_thb,digital_platform_fee_usd,digital_artist_royalty_percent,commission_enabled,creator_commission_percent,minimum_price_thb,minimum_price_usd,affiliate_commission_thb';
// What anyone can see. No download links, file keys, royalty or commission settings.
const PUBLIC_SELECT = 'id,title,slug,price,original_price,artist_id,artist_name,artist_slug,category,categories,description,description_th,description_en,rich_description,image,cover_image_url,type,is_physical,is_digital,pages,rating,reviews,tags,search_keywords,featured,bestseller,is_new,is_hot,active,status,shipping_required,shipping_note,physical_stock,variants,title_th,title_en,price_thb,price_usd,file_size,file_type,created_at,product_category_id';

// Where a saved product is listed. "Others" items need a product type and their
// own artist royalty and creator amount: the coloring book defaults do not apply.
async function shopFields(body) {
  if (body.shop_section !== 'others') {
    const id = await bookCategoryId();
    if (!id) return { error: 'Coloring book category not found' };
    // Optional: this book's own creator amount per copy. Empty means the standard 6%.
    const own = body.affiliate_commission_thb;
    if (own === undefined) return { product_category_id: id };
    if (own !== null && own !== '' && !(Number(own) >= 0)) return { error: 'Creator amount per copy must be 0 or more.' };
    return { product_category_id: id, affiliate_commission_thb: own === null || own === '' ? null : Number(own) };
  }
  const ids = Array.isArray(body.product_type_ids) && body.product_type_ids.length ? body.product_type_ids : [body.product_category_id].filter(Boolean);
  const { data: found } = ids.length
    ? await supabase.from('product_categories').select('id,slug,name_en,sort_order').in('id', ids).order('sort_order')
    : { data: [] };
  const types = (found || []).filter(t => t.slug !== BOOKS_SLUG);
  if (!types.length || types.length !== new Set(ids).size) return { error: 'Choose a product type.' };
  const royalty = Number(body.artist_physical_royalty_thb ?? NaN);
  const creator = Number(body.affiliate_commission_thb ?? NaN);
  if (!(royalty >= 0)) return { error: 'Enter the artist royalty per item (0 if none).' };
  if (!(creator >= 0)) return { error: 'Enter the Fluffy Creator earning per item (0 if none).' };
  return {
    product_category_id: types[0].id, category: types[0].name_en, categories: types.map(t => t.name_en),
    artist_physical_royalty_thb: royalty, affiliate_commission_thb: creator,
  };
}

// A variant's own artist and creator amounts are optional, but never negative.
const badVariantAmount = variants => (Array.isArray(variants) ? variants : []).some(v =>
  [v?.artist_royalty_thb, v?.creator_thb].some(x => x !== undefined && x !== null && x !== '' && !(Number(x) >= 0)));

module.exports = async function handler(req, res) {
  const id = req.query.id;

  // GET /api/products?mine=1 — artist's own products (any status, incl. pending/rejected)
  if (req.method === 'GET' && req.query.mine) {
    const user = await requireAuth(req, res, ['artist']);
    if (!user) return;
    const effectiveArtistId = user.artist_id || user.id;
    const { data, error } = await supabase.from('products').select(PRODUCT_SELECT).eq('artist_id', effectiveArtistId).order('created_at', { ascending: false });
    if (error) return json(res, 500, { error: error.message });
    return json(res, 200, await withSections(data));
  }

  // GET all products
  if (req.method === 'GET' && !id) {
    const isAdmin = req.query.admin === '1';
    // This variant includes hidden products, so it is for signed-in admins only.
    if (isAdmin && !(await requireAuth(req, res, ['admin']))) return;
    const selectCols = isAdmin ? PRODUCT_SELECT : PUBLIC_SELECT;
    // Admin sees all active products regardless of status (draft, pending, published).
    // Public sees only active+published. Deleting a product only sets active=false;
    // artist payouts ask for those too, so old sales keep their royalty amounts.
    let q = supabase.from('products').select(selectCols).order('created_at', { ascending: false });
    if (!(isAdmin && req.query.include_deleted === '1')) q = q.eq('active', true);
    if (!isAdmin) q = q.eq('status', 'published');
    const { data, error } = await q;
    if (error) return json(res, 500, { error: error.message });
    // The admin variant is a different URL (?admin=1) — different cache
    // key — so only the plain public listing is safe to edge-cache here.
    if (isAdmin) return json(res, 200, await withSections(data));
    return jsonPublic(res, 200, hideAmounts(await withSections(data)), 60);
  }

  // GET single product by id or slug
  if (req.method === 'GET' && id) {
    const isUuid = /^[0-9a-f-]{36}$/.test(id);
    const query = isUuid
      ? supabase.from('products').select(PUBLIC_SELECT).eq('id', id)
      : supabase.from('products').select(PUBLIC_SELECT).eq('slug', id);
    const { data, error } = await query.single();
    // Hidden and deleted products must not be reachable by direct link either.
    if (error || !data || data.active === false || data.status !== 'published') return json(res, 404, { error: 'Not found' });
    return json(res, 200, hideAmounts(await withSections([data]))[0]);
  }

  // Creating, changing and deleting products is admin-only: the artist dashboard
  // is read-only.
  // POST create
  if (req.method === 'POST') {
    const user = await requireAuth(req, res, ['admin']);
    if (!user) return;
    const { title, price, category, categories, description = '', rich_description, image = '🎨', cover_image_url, type, is_physical = false, is_digital = true, pages = 0, tags = [], original_price, status = 'published', digital_download_url, download_instruction, physical_stock = 0, shipping_required = false, shipping_note = '', artist_id, title_th, title_en, price_thb, price_usd, description_th, description_en, r2_key, r2_file_name, file_size, file_type, artist_physical_royalty_thb, digital_artist_royalty_percent, commission_enabled, creator_commission_percent, minimum_price_thb, minimum_price_usd, shop_section } = req.body || {};
    if (badVariantAmount(req.body?.variants)) return json(res, 400, { error: 'Variant amounts must be 0 or more.' });
    const shop = await shopFields(req.body || {});
    if (shop.error) return json(res, 400, { error: shop.error });
    // Items in "others" use their product type instead of a coloring theme.
    const theme = shop.category || category;
    // derive type from checkboxes if not provided
    // DB constraint: type only allows 'digital' or 'physical'
    // Use is_physical/is_digital boolean fields for 'both' products
    const finalType = type && (type === 'digital' || type === 'physical') ? type
      : is_physical ? 'physical' : 'digital';
    if (!title || !price || !theme) return json(res, 400, { error: 'title, price, category required' });
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + Date.now().toString(36);
    const finalArtistId = artist_id || user.id;
    // Artists are stored in profiles table (role='artist')
    // Use artist_slug as display name if set, otherwise use name
    const { data: artistProfile } = await supabase
      .from('profiles')
      .select('name, artist_slug')
      .eq('id', finalArtistId)
      .single();
    // Use artist.name as display name (e.g. "Fluffy Drawing"), slug only for URL routing
    const artistName = artistProfile?.name || artistProfile?.artist_slug || '';
    const artistSlug = artistProfile?.artist_slug || '';
    const { search_keywords } = req.body;
    const { data, error } = await supabase.from('products').insert({
      title, slug,
      price: parseFloat(price),
      original_price: original_price ? parseFloat(original_price) : null,
      artist_id: finalArtistId, artist_name: artistName, artist_slug: artistSlug,
      category: theme, categories: shop.categories || (categories && categories.length ? categories : [theme]),
      product_category_id: shop.product_category_id,
      affiliate_commission_thb: shop.affiliate_commission_thb ?? null,
      description, rich_description: rich_description || null,
      image, cover_image_url: cover_image_url || null,
      type: finalType, is_physical: Boolean(is_physical), is_digital: Boolean(is_digital),
      pages: parseInt(pages) || 0, tags,
      search_keywords: search_keywords || null,
      status, is_new: Boolean(req.body.is_new), is_hot: Boolean(req.body.is_hot), active: true,
      digital_download_url: digital_download_url || null,
      download_instruction: download_instruction || null,
      physical_stock: parseInt(physical_stock) || 0,
      shipping_required: Boolean(shipping_required), shipping_note: shipping_note || '',
      variants: Array.isArray(req.body.variants) ? req.body.variants : [],
      title_th: title_th || null, title_en: title_en || null,
      price_thb: price_thb ? parseFloat(price_thb) : null,
      price_usd: price_usd ? parseFloat(price_usd) : null,
      description_th: description_th || null, description_en: description_en || null,
      r2_key: r2_key || null, r2_file_name: r2_file_name || null,
      file_size: file_size || null, file_type: file_type || null,
      artist_physical_royalty_thb: artist_physical_royalty_thb != null ? parseFloat(artist_physical_royalty_thb) : null,
      digital_artist_royalty_percent: digital_artist_royalty_percent != null ? parseFloat(digital_artist_royalty_percent) : null,
      commission_enabled: Boolean(commission_enabled),
      creator_commission_percent: creator_commission_percent ? parseFloat(creator_commission_percent) : 5,
      minimum_price_thb: minimum_price_thb ? parseFloat(minimum_price_thb) : 99,
      minimum_price_usd: minimum_price_usd ? parseFloat(minimum_price_usd) : 2.99,
    }).select().single();
    if (error) return json(res, 400, { error: error.message });
    return json(res, 201, data);
  }

  // PUT update
  if (req.method === 'PUT' && id) {
    const user = await requireAuth(req, res, ['admin']);
    if (!user) return;
    const { data: product } = await supabase.from('products').select('artist_id').eq('id', id).single();
    if (!product) return json(res, 404, { error: 'Not found' });
    if (badVariantAmount(req.body?.variants)) return json(res, 400, { error: 'Variant amounts must be 0 or more.' });
    const allowed = ['title','price','original_price','category','categories','description','description_th','description_en','rich_description','image','cover_image_url','type','is_physical','is_digital','pages','tags','search_keywords','active','status','physical_stock','shipping_required','shipping_note','variants','title_th','title_en','price_thb','price_usd','featured','bestseller','is_new','is_hot','digital_download_url','download_instruction','artist_id','artist_name','r2_key','r2_file_name','file_size','file_type','artist_physical_royalty_thb','digital_platform_fee_thb','digital_platform_fee_usd','digital_artist_royalty_percent','commission_enabled','creator_commission_percent','minimum_price_thb','minimum_price_usd'];
    const updates = { updated_at: new Date().toISOString() };
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    if (req.body.shop_section !== undefined) {
      const shop = await shopFields(req.body);
      if (shop.error) return json(res, 400, { error: shop.error });
      Object.assign(updates, shop);
    }
    // Recalculate type string from boolean fields
    if (updates.is_physical !== undefined || updates.is_digital !== undefined) {
      const ip = updates.is_physical !== undefined ? Boolean(updates.is_physical) : false;
      const id = updates.is_digital !== undefined ? Boolean(updates.is_digital) : true;
      // DB only allows 'digital' or 'physical'; use is_physical/is_digital for 'both'
      updates.type = ip ? 'physical' : 'digital';
    }
    const { data, error } = await supabase.from('products').update(updates).eq('id', id).select().single();
    if (error) return json(res, 400, { error: error.message });
    return json(res, 200, data);
  }

  // DELETE
  if (req.method === 'DELETE' && id) {
    const user = await requireAuth(req, res, ['admin']);
    if (!user) return;
    const { data: product } = await supabase.from('products').select('artist_id').eq('id', id).single();
    if (!product) return json(res, 404, { error: 'Not found' });
    await supabase.from('products').update({ active: false }).eq('id', id);
    return json(res, 200, { success: true });
  }

  return json(res, 405, { error: 'Method not allowed' });
};
