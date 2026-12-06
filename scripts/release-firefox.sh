#!/usr/bin/env bash
set -euo pipefail

for v in WEB_EXT_API_KEY WEB_EXT_API_SECRET; do
  if [ -z "${!v:-}" ]; then
    echo "error: $v is not set (AMO signing keys must come from the environment)" >&2
    exit 1
  fi
done

cd "$(dirname "$0")/.."
pnpm exec wxt build -b firefox --mv3
pnpm exec web-ext sign \
  --channel=unlisted \
  --source-dir=.output/firefox-mv3 \
  --artifacts-dir=.output/signed
