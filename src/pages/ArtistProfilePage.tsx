import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useRouter } from '../lib/router';
import { useLang } from '../lib/lang';
import ProductCard from '../components/ProductCard';
import { isOthers, productTypeIds } from '../lib/shop';
import { absoluteUrl, breadcrumbSchema, cleanText, useSEO } from '../lib/seo';

export default function ArtistProfilePage({ slug }: { slug: string }) {
  const { theme } = useTheme();
  const { navigate } = useRouter();
  const { tRaw, lang } = useLang();

  const [artist, setArtist] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [freeDownloads, setFreeDownloads] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'books'|'others'|'digital'|'free'>('books');
  const [types, setTypes] = useState<any[]>([]);
  const [typeId, setTypeId] = useState('All');
  const [search, setSearch] = useState('');
  const p = theme.primaryColor;

  const artistName = artist?.name || artist?.artist_slug || 'Artist';
  const artistBio = cleanText(artist?.bio, 'Meet a FluffyPub artist and explore their coloring books, digital products, and free downloads.');
  const artistPath = `/artists/${artist?.artist_slug || artist?.slug || slug}`;
  useSEO({
    title: artistName,
    description: artistBio,
    path: artistPath,
    image: artist?.avatar_url || artist?.cover_image_url,
    type: 'website',
    jsonLd: artist ? [
      {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: artistName,
        description: artistBio,
        image: artist?.avatar_url ? absoluteUrl(artist.avatar_url) : undefined,
        url: `${window.location.origin}/#${artistPath}`,
        sameAs: [
          artist?.website,
          artist?.social_links?.instagram ? `https://instagram.com/${artist.social_links.instagram}` : null,
          artist?.social_links?.twitter ? `https://twitter.com/${artist.social_links.twitter}` : null,
        ].filter(Boolean),
      },
      breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Artists', path: '/artists' }, { name: artistName, path: artistPath }]),
    ] : [],
  });

  useEffect(() => {
    api.getProductTypes().then((d: any) => { if (Array.isArray(d)) setTypes(d); }).catch(() => {});
  }, []);

  useEffect(() => {
    setTypeId('All');
    // Try by slug directly, then fall back to searching the list
    api.getArtistBySlug(slug).then((a: any) => {
      if (a && !a.error) {
        setArtist(a);
        setLoading(false);
        loadFreeDownloads(a.id);
      } else {
        // fallback: search list
        api.getArtists().then((artists: any[]) => {
          const found = Array.isArray(artists) ? artists.find(x => x.artist_slug === slug || x.slug === slug) : null;
          if (found) {
            api.getArtist(found.id).then((full: any) => {
              setArtist(full && !full.error ? full : null);
              if (full && !full.error) loadFreeDownloads(full.id);
              setLoading(false);
            });
          } else {
            setLoading(false);
          }
        });
      }
    });
  }, [slug]);

  const loadFreeDownloads = (artistId: string) => {
    api.getFreeDownloads().then((all: any[]) => {
      if (Array.isArray(all)) setFreeDownloads(all.filter(x => x.artist_id === artistId));
    }).catch(() => {});
  };

  if (loading) return (
    <div style={{ minHeight:'60vh', display:'flex', alignItems:'center', justifyContent:'center', fontSize:32 }}>⏳</div>
  );

  if (!artist) return (
    <div style={{ textAlign:'center', padding:'80px 24px', fontFamily:theme.fontFamily }}>
      <div style={{ fontSize:56 }}>🔍</div>
      <h2 style={{ color:theme.textColor }}>Artist not found</h2>
      <button onClick={()=>navigate('/artists')} style={{ background:p, color:'white', border:'none', cursor:'pointer', padding:'12px 28px', borderRadius:20, marginTop:16, fontSize:15, fontWeight:700, fontFamily:theme.fontFamily }}>← All Artists</button>
    </div>
  );

  const social = artist.social_links || {};
  const allProducts: any[] = artist.products || [];

  // Products with type==='physical' OR is_physical===true go in Physical section
  // Products with type==='digital' OR is_digital===true go in Digital section
  // A "both" product (is_digital=true AND type=physical) appears in both sections
  const showPhysical = allProducts.filter(pr => pr.type === 'physical' || pr.is_physical === true);
  const showDigital  = allProducts.filter(pr => pr.type === 'digital'  || pr.is_digital  === true);
  // Unclassified products (old data with no flags) — show under Physical as fallback
  const unclassified = allProducts.filter(pr => pr.type !== 'physical' && pr.type !== 'digital' && !pr.is_physical && !pr.is_digital);
  const physicalSection = [...showPhysical, ...unclassified];
  const totalCount = allProducts.length + freeDownloads.length;

  // Search within this artist's items (title / category)
  const term = search.trim().toLowerCase();
  const matchP = (pr: any) => !term || `${pr.title||''} ${pr.title_th||''} ${pr.title_en||''} ${pr.category||''}`.toLowerCase().includes(term);
  const matchF = (fd: any) => !term || `${fd.title_en||''} ${fd.title_th||''} ${fd.category||''}`.toLowerCase().includes(term);
  // Coloring books and other goods (stickers, pin badges...) have their own tabs
  const books = physicalSection.filter(pr => !isOthers(pr));
  const others = physicalSection.filter(isOthers);
  const booksShown  = books.filter(matchP);
  const othersShown = others.filter(pr => matchP(pr) && (typeId === 'All' || productTypeIds(pr).includes(typeId)));
  const chip = (active: boolean) => ({
    padding:'7px 16px', borderRadius:20, border:`1.5px solid ${active ? p : p + '30'}`,
    background: active ? p : 'transparent', color: active ? 'white' : theme.textColor,
    cursor:'pointer', fontSize:14, fontWeight:700, fontFamily:theme.fontFamily,
  });
  const digitalShown  = showDigital.filter(matchP);
  const freeShown     = freeDownloads.filter(matchF);

  const fileIcon = (t: string) => t === 'pdf' ? '📄' : t === 'zip' ? '🗜️' : t === 'png' ? '🖼️' : '📁';
  const fileBg   = (t: string) => t === 'pdf' ? '#fee2e2' : t === 'png' ? '#f3e8ff' : '#dbeafe';
  const fileColor= (t: string) => t === 'pdf' ? '#dc2626' : t === 'png' ? '#7c3aed' : '#1d4ed8';

  return (
    <div style={{ fontFamily:theme.fontFamily }}>
      <style>{`
        .artist-header{display:flex;align-items:flex-end;gap:16px;margin-bottom:16px;margin-top:-50px;position:relative;z-index:1;flex-wrap:wrap;}
        .artist-links{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;}
        .artist-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:20px;}
        .artist-tabs{display:flex;gap:4px;margin-bottom:20px;border-bottom:2px solid ${p}15;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;}
        .artist-tabs::-webkit-scrollbar{display:none;}
        .artist-tab{display:flex;align-items:center;gap:6px;padding:10px 16px;border-radius:12px 12px 0 0;border:none;cursor:pointer;font-size:15px;font-weight:700;white-space:nowrap;flex-shrink:0;}
        @media(max-width:640px){
          .artist-header{margin-top:-40px;}
          .artist-grid{grid-template-columns:repeat(2,1fr)!important;gap:10px!important;}
          .artist-tab{padding:8px 12px;font-size:14px;}
        }
      `}</style>

      {/* Cover */}
      <div style={{ height:220, position:'relative', background:`linear-gradient(135deg,${p}30,${theme.secondaryColor||'#c084fc'}30)`, overflow:'hidden' }}>
        {artist.cover_image_url && <img src={artist.cover_image_url} loading="eager" decoding="async" width={1200} height={220} style={{ width:'100%', height:'100%', objectFit:'cover' }} alt="cover" />}
        <button onClick={()=>navigate('/artists')} style={{ position:'absolute', top:16, left:16, background:'rgba(255,255,255,0.9)', border:'none', cursor:'pointer', padding:'7px 14px', borderRadius:20, fontSize:15, fontWeight:700, fontFamily:theme.fontFamily }}>← {tRaw('ศิลปิน','Artists')}</button>
      </div>

      <div style={{ maxWidth:1200, margin:'0 auto', padding:'0 16px 60px', position:'relative' }}>
        {/* Avatar + name */}
        <div className="artist-header">
          <div style={{ width:88, height:88, borderRadius:'50%', border:'4px solid white', boxShadow:`0 4px 20px ${p}30`, background:'white', overflow:'hidden', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:44 }}>
            {artist.avatar_url ? <img src={artist.avatar_url} loading="eager" decoding="async" width={88} height={88} style={{ width:'100%', height:'100%', objectFit:'cover' }} alt={artist.name} /> : '🎨'}
          </div>
          <div style={{ flex:1, minWidth:0, paddingBottom:6 }}>
            <h1 style={{ fontSize:28, fontWeight:900, color:theme.textColor, margin:'0 0 3px', lineHeight:1.2 }}>{artist.name}</h1>
            <div style={{ fontSize:14, color:'#9ca3af' }}>@{artist.artist_slug} · {totalCount} {tRaw('ผลงาน', 'items')}</div>
            <div className="artist-links">
              {artist.website && <a href={artist.website} target="_blank" rel="noreferrer" style={{ padding:'5px 12px', borderRadius:20, background:p+'15', color:p, textDecoration:'none', fontSize:14, fontWeight:700 }}>🌐</a>}
              {social.instagram && <a href={`https://instagram.com/${social.instagram}`} target="_blank" rel="noreferrer" style={{ padding:'5px 12px', borderRadius:20, background:'#fce7f3', color:'#be185d', textDecoration:'none', fontSize:14, fontWeight:700 }}>📷 Instagram</a>}
              {social.twitter && <a href={`https://twitter.com/${social.twitter}`} target="_blank" rel="noreferrer" style={{ padding:'5px 12px', borderRadius:20, background:'#dbeafe', color:'#1d4ed8', textDecoration:'none', fontSize:14, fontWeight:700 }}>🐦 Twitter</a>}
            </div>
          </div>
        </div>

        {/* Bio */}
        {artist.bio && (
          <div style={{ background:'white', borderRadius:16, padding:'16px 18px', marginBottom:20, boxShadow:'0 2px 8px rgba(0,0,0,0.05)', border:`1px solid ${p}15` }}>
            <p style={{ fontSize:16, color:theme.textColor, lineHeight:1.75, margin:0 }}>{artist.bio}</p>
          </div>
        )}

        {/* ── Tabs ── */}
        {totalCount > 0 && (() => {
          const tabs: { key: 'books'|'others'|'digital'|'free'; label: string; labelTh: string; icon: string; count: number; bg: string; color: string }[] = [
            ...(books.length  > 0 ? [{ key: 'books'  as const, label: 'Coloring Books', labelTh: 'สมุดระบายสี', icon: '📚', count: books.length,  bg: '#d1fae5', color: '#065f46' }] : []),
            ...(others.length > 0 ? [{ key: 'others' as const, label: 'Others',         labelTh: 'สินค้าอื่นๆ',  icon: '🎁', count: others.length, bg: '#fce7f3', color: '#9d174d' }] : []),
            ...(showDigital.length  > 0 ? [{ key: 'digital'  as const, label: 'Digital',  labelTh: 'ดิจิทัล', icon: '⬇️', count: showDigital.length,  bg: '#dbeafe', color: '#1d4ed8' }] : []),
            ...(freeDownloads.length> 0 ? [{ key: 'free'     as const, label: 'Free',     labelTh: 'ฟรี',     icon: '🎁', count: freeDownloads.length, bg: '#fef9c3', color: '#854d0e' }] : []),
          ];
          // Auto-select first available tab if current selection has no items
          const validTab = tabs.find(t => t.key === activeTab) ? activeTab : (tabs[0]?.key || 'books');
          if (validTab !== activeTab) setActiveTab(validTab);

          return (
            <>
              {/* Search within this artist's items */}
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={tRaw('ค้นหาผลงานของศิลปินนี้...', 'Search this artist’s items...')}
                style={{ width:'100%', maxWidth:340, padding:'9px 14px', borderRadius:22, border:`1.5px solid ${p}30`, fontSize:16, outline:'none', fontFamily:theme.fontFamily, boxSizing:'border-box', marginBottom:16 }}
                onFocus={e => e.target.style.borderColor = p}
                onBlur={e => e.target.style.borderColor = p + '30'}
              />

              {/* Tab bar — horizontally scrollable on mobile */}
              <div className="artist-tabs">
                {tabs.map(tab => {
                  const active = validTab === tab.key;
                  return (
                    <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                      className="artist-tab"
                      style={{ fontFamily:theme.fontFamily, background: active ? 'white' : 'transparent', color: active ? p : '#9ca3af', borderBottom: active ? `2px solid ${p}` : '2px solid transparent', marginBottom: active ? '-2px' : '0', boxShadow: active ? '0 -2px 8px rgba(0,0,0,0.05)' : 'none' }}>
                      <span>{tab.icon}</span>
                      <span>{lang === 'th' ? tab.labelTh : tab.label}</span>
                      <span style={{ background: active ? tab.bg : '#f3f4f6', color: active ? tab.color : '#9ca3af', borderRadius:20, padding:'1px 7px', fontSize:12.5, fontWeight:800 }}>
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Tab content */}
              {validTab === 'books' && (
                <div className="artist-grid">
                  {booksShown.map((pr:any, idx:number) => (
                    <ProductCard key={pr.id} product={{ ...pr, artistName: artist.name }} priority={idx === 0} />
                  ))}
                </div>
              )}

              {validTab === 'others' && (
                <>
                  <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:16 }}>
                    <button style={chip(typeId === 'All')} onClick={() => setTypeId('All')}>{tRaw('ทั้งหมด','All')} ({others.length})</button>
                    {types.map(type => {
                      const count = others.filter(pr => productTypeIds(pr).includes(type.id)).length;
                      return count > 0 && (
                        <button key={type.id} style={chip(typeId === type.id)} onClick={() => setTypeId(type.id)}>
                          {tRaw(type.name_th, type.name_en)} ({count})
                        </button>
                      );
                    })}
                  </div>
                  <div className="artist-grid">
                    {othersShown.map((pr:any, idx:number) => (
                      <ProductCard key={pr.id} product={{ ...pr, artistName: artist.name }} priority={idx === 0} />
                    ))}
                  </div>
                </>
              )}

              {validTab === 'digital' && (
                <div className="artist-grid">
                  {digitalShown.map((pr:any, idx:number) => (
                    <ProductCard key={pr.id} product={{ ...pr, artistName: artist.name }} priority={idx === 0} />
                  ))}
                </div>
              )}

              {validTab === 'free' && (
                <div className="artist-grid">
                  {freeShown.map((fd:any) => {
                    const fdTitle = (lang === 'th' && fd.title_th) ? fd.title_th : fd.title_en;
                    const ft = fd.file_type || '';
                    return (
                      <div key={fd.id} onClick={() => navigate(`/free-downloads/${fd.slug}`)}
                        style={{ background:'white', borderRadius:16, overflow:'hidden', cursor:'pointer', boxShadow:'0 2px 12px rgba(0,0,0,0.07)', border:`1.5px solid ${p}15` }}
                        onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-3px)';e.currentTarget.style.boxShadow=`0 8px 24px ${p}20`;}}
                        onMouseLeave={e=>{e.currentTarget.style.transform='translateY(0)';e.currentTarget.style.boxShadow='0 2px 12px rgba(0,0,0,0.07)';}}>
                        {/* Square cover */}
                        <div style={{ position:'relative', width:'100%', paddingBottom:'100%', background:`${p}10`, overflow:'hidden' }}>
                          <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:40 }}>
                            {fd.cover_image_url
                              ? <img src={fd.cover_image_url} alt={fdTitle} loading="lazy" decoding="async" width={300} height={300} style={{ width:'100%', height:'100%', objectFit:'cover', position:'absolute', inset:0 }} />
                              : <span>{fileIcon(ft)}</span>
                            }
                          </div>
                          {ft && <span style={{ position:'absolute', bottom:6, left:6, fontSize:10.5, fontWeight:700, background:fileBg(ft), color:fileColor(ft), borderRadius:8, padding:'2px 6px', zIndex:1 }}>{ft.toUpperCase()}</span>}
                          <span style={{ position:'absolute', top:6, right:6, background:'#d1fae5', color:'#065f46', borderRadius:8, padding:'2px 6px', fontSize:10.5, fontWeight:700, zIndex:1 }}>🎁 {tRaw('ฟรี','FREE')}</span>
                        </div>
                        <div style={{ padding:'10px 12px 12px' }}>
                          <div style={{ fontSize:15, fontWeight:800, color:'#1e293b', lineHeight:1.35, overflow:'hidden', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical' as any }}>{fdTitle}</div>
                          <div style={{ fontSize:14, fontWeight:900, color:'#065f46', marginTop:4 }}>🎁 {tRaw('ฟรี','FREE')}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {term && ((validTab==='books'&&booksShown.length===0)||(validTab==='others'&&othersShown.length===0)||(validTab==='digital'&&digitalShown.length===0)||(validTab==='free'&&freeShown.length===0)) && (
                <div style={{ textAlign:'center', padding:'40px', color:'#9ca3af', fontSize:16 }}>{tRaw('ไม่พบผลงานที่ค้นหา','No items match your search.')}</div>
              )}
            </>
          );
        })()}

        {totalCount === 0 && (
          <div style={{ textAlign:'center', padding:'40px', color:'#9ca3af', background:'white', borderRadius:16, fontSize:16 }}>
            {tRaw('ยังไม่มีผลงาน', 'No items yet')}
          </div>
        )}
      </div>
    </div>
  );
}
