#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/frontend"
export CI=false
export REACT_APP_PROPOSAL_ONLY=true
export PUBLIC_URL=/export-proposal/carpets
yarn build
DEST="$ROOT/deploy/export-proposal"
rm -rf "$DEST"
mkdir -p "$DEST/carpets"
cp -a build/. "$DEST/carpets/"
cp build/index.html "$DEST/carpets/404.html"
if [ -f public/export-proposal-llms.txt ]; then
  cp public/export-proposal-llms.txt "$DEST/carpets/llms.txt"
  cp public/export-proposal-llms.txt "$DEST/llms.txt"
fi
printf '%s\n' '/export-proposal/*  /export-proposal/carpets/index.html  200' > "$DEST/_redirects"
printf '%s\n' '/*    /export-proposal/carpets/index.html   200' > "$DEST/carpets/_redirects"
cat > "$DEST/index.html" <<'HTML'
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="refresh" content="0;url=/export-proposal/carpets/" />
    <link rel="canonical" href="https://altusconnect.com/export-proposal/carpets/" />
    <title>Export Strategy Proposal</title>
    <script>location.replace("/export-proposal/carpets/" + location.search + location.hash);</script>
  </head>
  <body>
    <p><a href="/export-proposal/carpets/">Open the carpets export proposal</a></p>
  </body>
</html>
HTML
echo "Built $DEST/carpets"
