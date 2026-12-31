import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useRouter } from '../lib/router';
import ProductCard from '../components/ProductCard';
import { useLang } from '../lib/lang';
import { breadcrumbSchema, useSEO } from '../lib/seo';
import { isOthers, isPhysicalProduct, productTypeIds } from '../lib/shop';

export default function ProductsPage({ section = 'books' }: { section?: 'books' | 'others' }) {
  const others = section === 'others';
  const { theme } = useTheme();
  const { route } = useRouter();
  const { tRaw } = useLang();
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<{ name: string; slug: string; icon: string; icon_type: string }[]>([]);
  const [category, setCategory] = useState(route.params?.category || 'All');
  const [types, setTypes] = useState<any[]>([]);
  const [typeId, setTypeId] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const p = theme.primaryColor;
  const path = others ? '/others' : '/products';
  useSEO({
    title: others ? 'Others' : 'Coloring Books',
    description: others
      ? 'Stickers, badges and cozy gifts from FluffyPub artists.'
      : 'Shop cozy coloring books from FluffyPub artists.',
    path,
    type: 'website',
    jsonLd: breadcrumbSchema([{ name: 'Home', path: '/' }, { name: others ? 'Others' : 'Coloring Books', path }]),
  });

  useEffect(() => {
    api.getProducts().then((d: any) => setAllProducts(Array.isArray(d) ? d : []));
    api.getCategories().then((d: any) => {
      if (Array.isArray(d)) setCategories(d);
    });
    if (others) api.getProductTypes().then((d: any) => { if (Array.isArray(d)) setTypes(d); });
  }, []);

  // Pre-select category when arriving from a homepage category link (/products?cat=…)
  useEffect(() => {
    if (route.params?.category) setCategory(route.params.category);
  }, [route.params?.category]);

  // Only printed goods, and only the ones for this section
  const physicalOnly = allProducts.filter(prod => isPhysicalProduct(prod) && isOthers(prod) === others);

  // Build category tabs from DB + "All"
  const catCounts = physicalOnly.reduce((acc: Record<string, number>, prod: any) => {
    // Count from categories array if available, else fall back to category string
    const cats: string[] = prod.categories && prod.categories.length ? prod.categories : (prod.category ? [prod.category] : []);
    cats.forEach((cat: string) => { acc[cat] = (acc[cat] || 0) + 1; });
    return acc;
  }, {});

  const searchTerm = search.trim().toLowerCase();

  let filtered = physicalOnly.filter(prod => {
    if (others && typeId !== 'All' && !productTypeIds(prod).includes(typeId)) return false;
    if (!others && category !== 'All') {
      const prodCats: string[] = prod.categories && prod.categories.length ? prod.categories : (prod.category ? [prod.category] : []);
      if (!prodCats.includes(category)) return false;
    }
    if (searchTerm) {
      const tags: string = Array.isArray(prod.tags) ? prod.tags.join(' ') : (prod.tags || '');
      const haystack = [
        prod.title,
        prod.title_th,
        prod.title_en,
        prod.description,
        prod.description_th,
        prod.description_en,
        prod.category,
        (prod.categories || []).join(' '),
        tags,
        prod.search_keywords || '',
        prod.artistName || prod.artist_name,
      ].map(v => (v || '').toLowerCase()).join(' ');
      if (!haystack.includes(searchTerm)) return false;
    }
    return true;
  });

  if (sort === 'price_asc') filtered = [...filtered].sort((a, b) => (a.price_thb||0) - (b.price_thb||0));
  else if (sort === 'price_desc') filtered = [...filtered].sort((a, b) => (b.price_thb||0) - (a.price_thb||0));
  else if (sort === 'newest') filtered = [...filtered].sort((a, b) => new Date(b.created_at||0).getTime() - new Date(a.created_at||0).getTime());
  else if (sort === 'popular') {
    // No sales/view data on products yet, so "popular" = the admin's 🔥 Hot flag (same one the
    // card badge uses), newest first within each group.
    const isHot = (x: any) => ((x.is_hot ?? x.isHot) === true ? 1 : 0);
    filtered = [...filtered].sort((a, b) => isHot(b) - isHot(a) || new Date(b.created_at||0).getTime() - new Date(a.created_at||0).getTime());
  }
  else filtered = [...filtered].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

  const selStyle = (active: boolean) => ({
    padding: '8px 18px', borderRadius: 20, border: `1.5px solid ${active ? p : p + '30'}`,
    background: active ? p : 'transparent', color: active ? 'white' : theme.textColor,
    cursor: 'pointer', fontSize: 15, fontWeight: 700, fontFamily: theme.fontFamily,
    display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' as const,
  });

  return (
    <div style={{ fontFamily: theme.fontFamily, background: theme.bgColor, minHeight: '70vh' }}>
      <style>{`@media(max-width:640px){.prod-grid{grid-template-columns:repeat(2,1fr)!important;gap:10px!important;}}`}</style>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '28px 16px' }}>
        {/* Header */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 44, lineHeight: 1, marginBottom: 6 }}>
            {others ? '🎁' : theme.labels?.shop_header_img
              ? <img src={theme.labels.shop_header_img} alt="" style={{ width:52, height:52, objectFit:'cover', borderRadius:12, display:'inline-block', verticalAlign:'middle' }} />
              : (theme.labels?.shop_emoji ?? '📚')}
          </div>
          <h1 style={{ fontSize: 34, fontWeight: 900, color: theme.textColor, margin: '0 0 6px', fontFamily: theme.fontFamily }}>
            {others
              ? tRaw('สินค้าอื่นๆ', 'Others')
              : tRaw(theme.labels?.shop_title_th || 'สมุดระบายสี', theme.labels?.shop_title || 'Coloring Books')}
          </h1>
          <p style={{ color: theme.textColor + '88', margin: 0, fontSize: 17, lineHeight: 1.6 }}>
            {others
              ? tRaw('สติกเกอร์ เข็มกลัด และของขวัญน่ารัก','Stickers, badges and cozy gifts')
              : tRaw('ค้นพบสมุดระบายสีที่คุณชอบ','Discover your perfect coloring book')}
          </p>
        </div>

        {/* Search + Sort */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' as const }}>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder={tRaw('ค้นหาสินค้า...', others ? 'Search products...' : 'Search books...')}
            style={{ flex: 1, minWidth: 200, padding: '10px 16px', borderRadius: 20, border: `1.5px solid ${p}30`, outline: 'none', fontSize: 16, fontFamily: theme.fontFamily, background: 'white' }}
            onFocus={e => e.target.style.borderColor = p} onBlur={e => e.target.style.borderColor = p + '30'} />
          <select value={sort} onChange={e => setSort(e.target.value)}
            style={{ padding: '10px 16px', borderRadius: 20, border: `1.5px solid ${p}30`, outline: 'none', fontSize: 16, fontFamily: theme.fontFamily, background: 'white', cursor: 'pointer', color: theme.textColor }}>
            <option value="featured">{tRaw('แนะนำ','Featured')}</option>
            <option value="popular">{tRaw('ยอดนิยม','Popular')}</option>
            <option value="newest">{tRaw('ใหม่ล่าสุด','Newest')}</option>
            <option value="price_asc">{tRaw('ราคา ต่ำ-สูง','Price: Low–High')}</option>
            <option value="price_desc">{tRaw('ราคา สูง-ต่ำ','Price: High–Low')}</option>
          </select>
        </div>

        {/* Product types (others only), showing the ones that have items */}
        {others && physicalOnly.length > 0 && <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' as const }}>
          <button style={selStyle(typeId === 'All')} onClick={() => setTypeId('All')}>
            {tRaw('ทั้งหมด','All')} ({physicalOnly.length})
          </button>
          {types.map(type => {
            const count = physicalOnly.filter(prod => productTypeIds(prod).includes(type.id)).length;
            return count > 0 && (
              <button key={type.id} style={selStyle(typeId === type.id)} onClick={() => setTypeId(type.id)}>
                {tRaw(type.name_th, type.name_en)} ({count})
              </button>
            );
          })}
        </div>}

        {/* Coloring themes (books only) */}
        {!others && <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' as const }}>
          <button style={selStyle(category === 'All')} onClick={() => setCategory('All')}>
            🎨 {tRaw('ทั้งหมด','All')} ({physicalOnly.length})
          </button>
          {categories.map(cat => {
            const count = catCounts[cat.name] || 0;
            const icon = cat.icon_type === 'image' && cat.icon
              ? <img src={cat.icon} alt={cat.name} loading="lazy" decoding="async" width={16} height={16} style={{ width: 16, height: 16, borderRadius: 3, objectFit: 'cover' }} />
              : <span>{cat.icon}</span>;
            return (
              <button key={cat.name} style={selStyle(category === cat.name)} onClick={() => setCategory(cat.name)}>
                {icon} {cat.name} ({count})
              </button>
            );
          })}
        </div>}

        {/* Results count */}
        <p style={{ color: theme.textColor + '88', fontSize: 15, marginBottom: 16 }}>
          {tRaw(`แสดง ${filtered.length} รายการ`, `Showing ${filtered.length} ${others ? 'item' : 'book'}${filtered.length !== 1 ? 's' : ''}`)}
          {!others && category !== 'All' ? ` ${tRaw('ใน','in')} "${category}"` : ''}
        </p>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center' as const, padding: '60px 24px', color: theme.textColor + '66' }}>
            <div style={{ fontSize: 56, marginBottom: 14 }}>🔍</div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: theme.textColor }}>
              {others && !physicalOnly.length ? tRaw('เร็วๆ นี้', 'Coming soon') : tRaw('ไม่พบสินค้า', others ? 'No products found' : 'No books found')}
            </h3>
            {!(others && !physicalOnly.length) && <p style={{ fontSize: 16 }}>{tRaw('ลองค้นหาหรือเลือกหมวดหมู่อื่น','Try a different search or category')}</p>}
          </div>
        ) : (
          <div className="prod-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 20 }}>
            {filtered.map((prod: any, idx: number) => <ProductCard key={prod.id} product={prod} priority={idx === 0} />)}
          </div>
        )}
      </div>
    </div>
  );
}
