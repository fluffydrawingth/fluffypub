# Running Fluffy Pub on Cloudflare

fluffypub.com runs on Cloudflare Workers, built from `main`. Vercel still builds
`main` too, and is the fallback.

## Cloudflare settings
- Plan: Free. It allows 10 ms of processing per request; if the logs show errors
  for going over it (Error 1102), move to Workers Paid (US$5 a month).
- Build command: `npm run build`
- Deploy command: `sh cloudflare/wrangler.sh deploy` (not plain `wrangler deploy`)
- Production branch: `main`

## Keys (Settings > Variables and Secrets, type "Secret")
Enter them in that section, not in the one under Builds, which the running site
cannot read. Never write them into a file in this project.

SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
RESEND_API_KEY, EMAIL_FROM, PROMPTPAY_ID,
R2_ACCOUNT_ID, R2_BUCKET_NAME, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY

SITE_URL and ADMIN_EMAIL are only needed to override the built-in values.

## Test address
The workers.dev address uses the real database. Delete test orders afterwards.
Digital file uploads from it are blocked unless it is added to the R2 bucket's
CORS rules.

## Domain
DNS is managed in Cloudflare. The domain is registered and renewed through Vercel.

## Keep in step
A new rewrite in vercel.json also needs adding to `route()` in worker.js,
and a new file in api/ needs adding to `handlers` there.

On Cloudflare all api files run in one program, so never sign a user in on the
shared database client in api/_lib.js.

## Order staff

To let a helper pack and ship orders, they register on the site, confirm their
email, and you add that email to the runtime variable `ORDER_STAFF_EMAILS`
(separate several with commas). Remove it to take the access away. Staff see the
dashboard and orders, and can change status and tracking on paid orders only.
