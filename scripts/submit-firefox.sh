#!/usr/bin/env bash
set -euo pipefail

# Submits the Firefox build for public listing on AMO.
#   pnpm submit:firefox            new version of an already listed add-on
#   pnpm submit:firefox --first    first submission, also creates the listing from store/amo-metadata.json

for v in WEB_EXT_API_KEY WEB_EXT_API_SECRET; do
  if [ -z "${!v:-}" ]; then
    echo "error: $v is not set (AMO signing keys must come from the environment)" >&2
    exit 1
  fi
done

cd "$(dirname "$0")/.."

metadata=()
case "${1:-}" in
  "") ;;
  --first) metadata=(--amo-metadata=store/amo-metadata.json) ;;
  *) echo "usage: $0 [--first]" >&2; exit 1 ;;
esac

version=$(node -p "require('./package.json').version")
pnpm exec wxt zip -b firefox
pnpm exec web-ext sign \
  --channel=listed \
  --source-dir=.output/firefox-mv3 \
  --upload-source-code=".output/awesome-list-analyzer-${version}-sources.zip" \
  --approval-timeout=0 \
  --artifacts-dir=.output/signed \
  "${metadata[@]}"
