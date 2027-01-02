import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { captureRef } from './ref';

export type Route = { path: string; params?: Record<string, string> };
interface RouterCtx { route: Route; navigate: (path: string) => void; }

const RouterContext = createContext<RouterCtx>({ route: { path: '/' }, navigate: () => {} });

// Pages have plain addresses (/products). Older /#/... links, in emails and
// posts already shared, are rewritten to the plain form. Sign-in links from
// Supabase (#access_token=...) are left alone. The homepage is shown as /home.
function tidyAddress(firstLoad = false) {
  const { pathname, search, hash, href, origin } = window.location;
  let next = '';
  if (hash.startsWith('#/')) {
    const [path, hashQuery = ''] = hash.slice(1).split(/\?(.*)/s);
    // On first load keep tracking tags that sit before the # (?utm_source=...).
    const query = new URLSearchParams(firstLoad ? search : '');
    new URLSearchParams(hashQuery).forEach((v, k) => query.set(k, v));
    const q = query.toString();
    next = (path === '/' ? '/home' : path) + (q ? `?${q}` : '');
  } else if (pathname === '/' && !hash) next = `/home${search}`;
  if (next && href !== origin + next) window.history.replaceState(window.history.state, '', next);
}

function currentRoute(): Route {
  const { pathname, search, hash } = window.location;
  return parse(hash.includes('type=') ? hash.slice(1) : pathname + search);
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<Route>(() => { tidyAddress(true); return currentRoute(); });
  const shown = useRef(window.location.href);
  const show = () => {
    captureRef(); // the address may carry a creator ?ref=
    shown.current = window.location.href;
    setRoute(currentRoute());
    window.scrollTo(0,0);
  };
  useEffect(() => {
    captureRef(); // initial load
    // Back/Forward, or a /#/ address typed by hand. Both events can fire for one move.
    const h = () => { tidyAddress(); if (window.location.href !== shown.current) show(); };
    window.addEventListener('hashchange', h);
    window.addEventListener('popstate', h);
    return () => { window.removeEventListener('hashchange', h); window.removeEventListener('popstate', h); };
  }, []);
  const navigate = (path: string) => {
    // Links saved in the admin panel may still be written #/about-us.
    const clean = `/${path.replace(/^\/?#/, '').replace(/^\/+/, '')}`;
    const next = clean === '/' ? '/home' : clean;
    const { pathname, search } = window.location;
    if (next === pathname + search) { if (next === '/home') window.scrollTo(0,0); return; }
    window.history.pushState(null, '', next);
    show();
  };
  return <RouterContext.Provider value={{ route, navigate }}>{children}</RouterContext.Provider>;
}

function parse(hash: string): Route {
  // Supabase auth callbacks arrive as ?access_token=...&type=recovery (no leading slash)
  if (hash.includes('type=recovery')) return { path: '/reset-password' };
  if (hash.includes('type=signup') || hash.includes('type=email_change')) return { path: '/login' };
  // Separate the query string (e.g. /products?cat=Animals) from the path segments.
  const qIdx = hash.indexOf('?');
  const query = qIdx === -1 ? '' : hash.slice(qIdx + 1);
  const pathOnly = qIdx === -1 ? hash : hash.slice(0, qIdx);
  const q = new URLSearchParams(query);
  const p = pathOnly.split('/').filter(Boolean);
  if (!p.length || (p.length === 1 && (p[0] === 'home' || p[0] === 'index.html'))) return { path: '/' };
  if (p[0]==='creative-tools' && p[1]==='color-lab') return { path:'/creative-tools/color-lab', params:{ mode: q.get('mode') || '', post: q.get('post') || '' } };
  if (p[0]==='products' && p[1]) return { path:'/products/:slug', params:{ slug:p[1] } };
  if (p[0]==='products') return { path:'/products', params:{ category: q.get('cat') || '' } };
  if (p[0]==='digital-products') return { path:'/digital-products' };
  if (p[0]==='others') return { path:'/others' };
  if (p[0]==='cart') return { path:'/cart' };
  if (p[0]==='checkout') return { path:'/checkout' };
  if (p[0]==='checkout' && p[1]==='success') return { path:'/checkout/success', params:{ orderId:p[2]||'' } };
  if (p[0]==='artists' && p[1]) return { path:'/artists/:slug', params:{ slug:p[1] } };
  if (p[0]==='artists') return { path:'/artists' };
  if (p[0]==='journal' && p[1]) return { path:'/journal/:slug', params:{ slug:p[1] } };
  if (p[0]==='journal') return { path:'/journal' };
  if (p[0]==='community' && p[1]==='book' && p[2]) return { path:'/community/book/:slug', params:{ slug:p[2] } };
  if (p[0]==='community' && p[1]==='creators') return { path:'/community/creators' };
  if (p[0]==='community' && p[1]==='highlights' && p[2]) return { path:'/community/highlights/:id', params:{ id:p[2] } };
  if (p[0]==='community' && p[1]==='highlights') return { path:'/community/highlights' };
  if (p[0]==='community' && p[1]) return { path:'/community/:id', params:{ id:p[1] } };
  if (p[0]==='community') return { path:'/community' };
  if (p[0]==='creator' && p[1]) return { path:'/creator/:id', params:{ id:p[1] } };
  if (p[0]==='login') return { path:'/login' };
  if (p[0]==='reset-password') return { path:'/reset-password' };
  if (p[0]==='account') return { path:'/account', params:{ tab:p[1]||'' } };
  if (p[0]==='artist-dashboard') return { path:'/artist-dashboard', params:{ tab:p[1]||'overview' } };
  if (p[0]==='admin') return { path:'/admin', params:{ tab:p[1]||'dashboard' } };
  if (p[0]==='pages' && !p[1]) return { path:'/pages' };
  if (p[0]==='pages' && p[1]) return { path:'/pages/:slug', params:{ slug:p[1] } };
  if (p[0]==='guest-order' && p[1]) return { path:'/guest-order/:token', params:{ token:p[1] } };
  if (p[0]==='track-order') return { path:'/track-order' };
  if (p[0]==='free-downloads' && p[1]) return { path:'/free-downloads/:slug', params:{ slug:p[1] } };
  if (p[0]==='free-downloads') return { path:'/free-downloads' };
  // Legal pages — fixed slugs
  if (p[0]==='about-us')          return { path:'/about-us' };
  if (p[0]==='privacy-policy')    return { path:'/privacy-policy' };
  if (p[0]==='terms-of-service')  return { path:'/terms-of-service' };
  if (p[0]==='artist-guidelines') return { path:'/artist-guidelines' };
  if (p[0]==='artist-agreement')  return { path:'/artist-agreement' };
  if (p[0]==='artist-application') return { path:'/artist-application' };
  if (p[0]==='affiliate-guidelines') return { path:'/affiliate-guidelines' };
  if (p[0]==='affiliate-agreement') return { path:'/affiliate-agreement' };
  if (p[0]==='affiliate-application') return { path:'/affiliate-application' };
  if (p[0]==='affiliate-dashboard') return { path:'/affiliate-dashboard' };
  // Any other single-segment path is treated as a legal page slug, so admin-created
  // legal pages (e.g. /contactus) resolve dynamically instead of falling back to Home.
  // LegalPage shows its own "not found" if the slug isn't a published legal page.
  if (p.length === 1) return { path:'/legal-page', params:{ slug:p[0] } };
  return { path:'/' };
}

export const useRouter = () => useContext(RouterContext);
