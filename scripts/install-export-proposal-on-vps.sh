#!/usr/bin/env bash
# Publish the Export Strategy proposal to the altusconnect.com nginx webroot.
# Run this on the Hostinger VPS (hPanel → VPS → Browser terminal) as root.
set -euo pipefail

BRANCH="${1:-cursor/export-strategy-dashboard-dbe1}"
REPO="mittalsaurabh-bit/AltusConnect-V1"

echo "Looking for the Altus Connect static webroot..."
WEBROOT="${WEBROOT:-}"
# Prefer the live marketing SPA / Next.js demos tree (known to exist on altusconnect.com).
if [ -z "$WEBROOT" ]; then
  demo=$(find /var/www /home /opt /usr/share/nginx /srv /app /data -type d -path '*/demos/ai-finance-executive' 2>/dev/null | head -1)
  if [ -n "$demo" ]; then
    WEBROOT=$(cd "$demo/../.." && pwd)
  fi
fi
if [ -z "$WEBROOT" ]; then
  js=$(find /var/www /home /opt /usr/share/nginx /srv /app /data -name 'main.6be6ffdd.js' 2>/dev/null | head -1)
  if [ -n "$js" ]; then
    WEBROOT=$(cd "$(dirname "$js")/../.." && pwd)
  fi
fi
if [ -z "$WEBROOT" ]; then
  for candidate in /var/www/html /var/www/altusconnect /usr/share/nginx/html /var/www/altusconnect.com/html; do
    if [ -f "$candidate/index.html" ] && { [ -d "$candidate/demos" ] || [ -f "$candidate/asset-manifest.json" ]; }; then
      WEBROOT="$candidate"
      break
    fi
  done
fi
if [ -z "$WEBROOT" ]; then
  while IFS= read -r manifest; do
    dir=$(dirname "$manifest")
    case "$dir" in
      */export-proposal|*/export-proposal/*) continue ;;
      */node_modules/*) continue ;;
    esac
    if [ -f "$dir/index.html" ]; then
      WEBROOT="$dir"
      break
    fi
  done < <(find /var/www /home /opt /usr/share/nginx /srv /app /data -name asset-manifest.json 2>/dev/null | head -50)
fi

if [ -z "$WEBROOT" ]; then
  echo "Could not auto-detect webroot. Pass it as WEBROOT=/path $0"
  exit 1
fi

DEST="$WEBROOT/export-proposal"
echo "Webroot: $WEBROOT"
echo "Install: $DEST"

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
curl -fsSL "https://codeload.github.com/${REPO}/tar.gz/refs/heads/${BRANCH}" -o "$TMP/src.tgz"
tar -xzf "$TMP/src.tgz" -C "$TMP"
SRC=$(find "$TMP" -type d -path '*/deploy/export-proposal' | head -1)
if [ -z "$SRC" ]; then
  echo "deploy/export-proposal not found in ${BRANCH}"
  exit 1
fi

mkdir -p "$DEST"
rm -rf "${DEST:?}/"*
cp -a "$SRC"/. "$DEST"/
echo "Installed $(find "$DEST" -type f | wc -l) files"
echo "Open https://altusconnect.com/export-proposal/carpets/"
