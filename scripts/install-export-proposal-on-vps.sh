#!/usr/bin/env bash
# Publish the Export Strategy proposal to the altusconnect.com nginx webroot.
# Run this on the Hostinger VPS (hPanel → VPS → Browser terminal) as root.
set -euo pipefail

BRANCH="${1:-cursor/export-strategy-dashboard-dbe1}"
REPO="mittalsaurabh-bit/AltusConnect-V1"

echo "Looking for the Altus Connect static webroot..."
WEBROOT=""
while IFS= read -r manifest; do
  dir=$(dirname "$manifest")
  case "$dir" in
    */export-proposal) continue ;;
    */node_modules/*) continue ;;
  esac
  if [ -f "$dir/index.html" ]; then
    WEBROOT="$dir"
    break
  fi
done < <(find /var/www /home /opt /usr/share/nginx /srv -name asset-manifest.json 2>/dev/null | head -50)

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
echo "Open https://altusconnect.com/export-proposal/"
