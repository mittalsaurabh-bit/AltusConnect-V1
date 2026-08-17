#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/frontend"
export CI=false
export REACT_APP_PROPOSAL_ONLY=true
export PUBLIC_URL=/export-proposal
yarn build
DEST="$ROOT/deploy/export-proposal"
rm -rf "$DEST"
mkdir -p "$DEST"
cp -a build/. "$DEST/"
cp build/index.html "$DEST/404.html"
if [ -f public/export-proposal-llms.txt ]; then
  cp public/export-proposal-llms.txt "$DEST/llms.txt"
fi
printf '%s\n' '/*    /export-proposal/index.html   200' > "$DEST/_redirects"
echo "Built $DEST"
