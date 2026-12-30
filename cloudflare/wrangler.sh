#!/bin/sh
# Runs Cloudflare's tool with the two build settings this project needs.
# Without them the bundler picks browser versions of some libraries, and the
# PromptPay QR, download links and digital file uploads fail.
# Usage: sh cloudflare/wrangler.sh deploy
export WRANGLER_BUILD_PLATFORM=node
export WRANGLER_BUILD_CONDITIONS=workerd,worker
exec ${WRANGLER:-npx --yes wrangler@4.177.0} "$@"
