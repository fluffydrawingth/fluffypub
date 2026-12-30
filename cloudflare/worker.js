// Cloudflare entry point. Lets the Vercel-style handlers in api/ answer
// Cloudflare requests unchanged. Vercel never loads this file.
import analytics from '../api/analytics.js';
import artists from '../api/artists.js';
import auth from '../api/auth.js';
import categories from '../api/categories.js';
import community from '../api/community.js';
import orders from '../api/orders.js';
import pages from '../api/pages.js';
import products from '../api/products.js';
import promptpay from '../api/promptpay.js';
import theme from '../api/theme.js';
import upload from '../api/upload.js';
import users from '../api/users.js';

const handlers = { analytics, artists, auth, categories, community, orders, pages, products, promptpay, theme, upload, users };

// Mirrors the rewrites in vercel.json. Keep the two in step.
function route(url, query) {
  if (url.pathname === '/robots.txt') { query.type = 'robots'; return pages; }
  if (url.pathname === '/sitemap.xml') { query.type = 'sitemap'; return pages; }
  if (url.pathname === '/api/color-lab') return pages;
  const name = url.pathname.slice('/api/'.length);
  return Object.hasOwn(handlers, name) ? handlers[name] : null;
}

async function run(handler, request, url, query) {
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
