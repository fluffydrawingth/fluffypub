// Cloudflare entry point. Lets the Vercel-style handlers in api/ answer
// Cloudflare requests unchanged. Vercel never loads this file.
// Each file is loaded on its first request, not at startup. api/_lib.js needs
// the Supabase keys as soon as it loads, and Cloudflare would reject a first
// deployment made before those keys have been entered.
const handlers = {
  analytics: () => import('../api/analytics.js'),
  artists: () => import('../api/artists.js'),
  auth: () => import('../api/auth.js'),
  categories: () => import('../api/categories.js'),
  community: () => import('../api/community.js'),
  orders: () => import('../api/orders.js'),
  pages: () => import('../api/pages.js'),
  products: () => import('../api/products.js'),
  promptpay: () => import('../api/promptpay.js'),
  theme: () => import('../api/theme.js'),
  upload: () => import('../api/upload.js'),
  users: () => import('../api/users.js'),
};

// Mirrors the rewrites in vercel.json. Keep the two in step.
function route(url, query) {
  if (url.pathname === '/robots.txt') { query.type = 'robots'; return handlers.pages; }
  if (url.pathname === '/sitemap.xml') { query.type = 'sitemap'; return handlers.pages; }
  if (url.pathname === '/api/color-lab') return handlers.pages;
  const name = url.pathname.slice('/api/'.length);
  return Object.hasOwn(handlers, name) ? handlers[name] : null;
}

async function run(load, request, url, query) {
  let body = {};
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const text = await request.text();
    try { body = text ? JSON.parse(text) : {}; } catch { body = text; }
  }

  let status = 200;
  let out = null;
  const sent = new Headers();
  const res = {
    setHeader: (k, v) => { sent.set(k, v); return res; },
    status: s => { status = s; return res; },
    json: d => { sent.set('content-type', 'application/json; charset=utf-8'); out = JSON.stringify(d); return res; },
    end: d => { out = d ?? null; return res; },
    redirect: (s, to) => { status = s; sent.set('location', to); return res; },
  };

  try {
    const { default: handler } = await load();
    await handler({ method: request.method, query, body, headers: Object.fromEntries(request.headers), url: url.pathname + url.search }, res);
  } catch (e) {
    console.error('Handler crashed:', e.stack || e.message);
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
  return new Response(out, { status, headers: sent });
}

// Browsers must always re-check; only Cloudflare's cache keeps the copy.
function forBrowser(response) {
  const copy = new Response(response.body, response);
  copy.headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return copy;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const query = {};
    for (const [k, v] of url.searchParams) query[k] = k in query ? [].concat(query[k], v) : v;

    const handler = route(url, query);
    if (!handler) return Response.json({ error: 'Not found' }, { status: 404 });

    // Same rule as Vercel: cache only what a handler marks as public
    // (s-maxage), and never for a signed-in request.
    const cacheable = request.method === 'GET' && !request.headers.has('authorization');
    if (cacheable) {
      const hit = await caches.default.match(request);
      if (hit) return forBrowser(hit);
    }

    const response = await run(handler, request, url, query);
    if (!/s-maxage/.test(response.headers.get('cache-control') || '')) return response;
    if (cacheable && response.status === 200) ctx.waitUntil(caches.default.put(request, response.clone()));
    return forBrowser(response);
  },
};
