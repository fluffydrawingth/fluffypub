# Running Fluffy Pub on Cloudflare

This branch adds Cloudflare support. The live site still runs on Vercel from `main`.

## Cloudflare settings
- Plan: start on Free. It allows 10 ms of processing per request; if the logs show
  errors for going over it (Error 1102), move to Workers Paid (US$5 a month).
- Build command: `npx vite build`
- Deploy command: `sh cloudflare/wrangler.sh deploy` (not plain `wrangler deploy`)
- Branch: `cloudflare`

## Secrets to enter (Settings > Variables and Secrets, type "Secret")
Use the same values as in Vercel. Never write them into a file in this project.

SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
RESEND_API_KEY, EMAIL_FROM, PROMPTPAY_ID,
R2_ACCOUNT_ID, R2_BUCKET_NAME, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
SITE_URL, ADMIN_EMAIL (only if it is set in Vercel)

## While testing
- The test copy uses the real database. Delete test orders afterwards.
- With SITE_URL = https://fluffypub.com, links in emails open the live site.
- Uploading a digital file may be blocked until the test address is added to
  the R2 bucket's CORS rules.

## Keep in step
A new rewrite in vercel.json also needs adding to `route()` in worker.js,
and a new file in api/ needs adding to `handlers` there.

If a build fails with "The version of Vite used in the project cannot be automatically
configured", Cloudflare built `main`: check the branch and the deploy command.
