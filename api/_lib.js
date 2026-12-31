const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Single client with service role
const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

function getToken(req) {
  const auth = req.headers['authorization'] || '';
  return auth.startsWith('Bearer ') ? auth.slice(7) : null;
}

// Order staff help with packing and shipping: they can view the dashboard and
// orders and move paid orders along, nothing else. Their account stays a normal
// one; they are listed by email in ORDER_STAFF_EMAILS (comma separated).
function isOrderStaff(authUser) {
  if (!authUser?.email || !authUser.email_confirmed_at) return false;
  return String(process.env.ORDER_STAFF_EMAILS || '').toLowerCase().split(/[,;\s]+/).includes(authUser.email.toLowerCase());
}

async function getUser(req) {
  const token = getToken(req);
  if (!token) return null;
  try {
    // Verify the bearer token with Supabase Auth before trusting any claims.
    // This rejects forged, expired, or otherwise invalid JWTs while keeping the
    // existing profile/role model as the source of app authorization.
    const { data: authData, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !authData?.user?.id) {
      if (authErr) console.error('getUser auth verification error:', authErr.message);
      return null;
    }
    const authUser = authData.user;
    const userId = authUser.id;
    
    // Get profile from DB. Use select('*') so a not-yet-migrated column can NEVER
    // break auth — every existing column is returned (affiliate_enabled, payout_*,
    // role, artist_id, …) and missing ones are simply absent. This avoids the class
    // of bug where adding a column to a curated select logs users out / drops flags.
    const email = authUser.email || '';
    const { data: profile, error: fetchErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profile) {
      if (profile.affiliate_enabled === undefined) profile.affiliate_enabled = false;
      profile.order_staff = isOrderStaff(authUser);
      return profile;
    }

    // Only create a row when the profile is genuinely missing (PGRST116 = no rows).
    // Any other error is transient — never fall through, because the create path below
    // would clobber an existing artist/admin row's role back to 'customer'.
    if (fetchErr && fetchErr.code && fetchErr.code !== 'PGRST116') {
      console.error('getUser profile fetch error (not creating):', fetchErr.message);
      return null;
    }

    // No profile row — create one now (first login or missing row).
    // Use insert (not upsert) so we can never overwrite an existing row's role.
    const { data: created } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        email: email,
        name: authUser.user_metadata?.name || email.split('@')[0] || '',
        role: 'customer',
      })
      .select('*')
      .single();

    // If the insert raced/conflicted, re-read the existing row rather than assume customer.
    if (created) return created;
    const { data: reread } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    return reread || { id: userId, email, name: email.split('@')[0], role: 'customer' };
  } catch (e) {
    console.error('getUser error:', e.message);
    return null;
  }
}

function json(res, status, data) {
  // API responses must never be cached. Caching /me (and other endpoints) is what made
  // newly-approved artists/affiliates keep seeing stale role/affiliate_enabled until a
  // hard refresh — the route guard then redirected them away. no-store fixes that at root.
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.status(status).json(data);
}

// For responses that are genuinely public and identical for every caller —
// no admin/auth branching on this exact URL, ever (that's the whole safety
// condition; see json()'s comment above for why every OTHER response stays
// no-store). Lets Vercel's Edge Network serve repeat hits straight from
// cache with no function invocation and no DB round trip, instead of every
// visitor paying full cold-start + query latency for data that rarely
// changes (theme config, public product/artist listings). Use json(), not
// this, for anything whose output depends on who's asking.
function jsonPublic(res, status, data, maxAgeSeconds = 60) {
  res.setHeader('Cache-Control', `public, s-maxage=${maxAgeSeconds}, stale-while-revalidate=${maxAgeSeconds * 5}`);
  res.status(status).json(data);
}

async function requireAuth(req, res, roles) {
  const user = await getUser(req);
  if (!user) { json(res, 401, { error: 'Not authenticated' }); return null; }
  if (roles && !roles.includes(user.role)) { json(res, 403, { error: 'Forbidden' }); return null; }
  return user;
}

// The shop owner, or order staff.
async function requireOrderAccess(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return null;
  if (user.role !== 'admin' && !user.order_staff) { json(res, 403, { error: 'Forbidden' }); return null; }
  return user;
}

// What order staff receive: no private order link and no download files.
function forStaff(order) {
  if (!order) return order;
  const { access_token, ...rest } = order;
  if (Array.isArray(rest.items)) rest.items = rest.items.map(({ digital_download_url, r2_key, ...item }) => item);
  return rest;
}

async function getThemeBranding() {
  try {
    const { data } = await supabase.from('theme').select('config').eq('id', 1).single();
    const cfg = data?.config || {};
    return {
      logoText: cfg.logoText || 'Fluffy Pub',
      logoEmoji: cfg.logoEmoji || '🐰',
      logoImageDataUrl: cfg.logoUrl || cfg.logoImageCrop?.croppedDataUrl || null,
      primaryColor: cfg.primaryColor || '#f472b6',
    };
  } catch {
    return { logoText: 'Fluffy Pub', logoEmoji: '🐰', logoImageDataUrl: null, primaryColor: '#f472b6' };
  }
}

module.exports = { supabase, getToken, getUser, json, jsonPublic, requireAuth, requireOrderAccess, isOrderStaff, forStaff, getThemeBranding };
