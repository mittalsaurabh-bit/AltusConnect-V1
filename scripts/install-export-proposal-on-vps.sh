#!/usr/bin/env bash
# Publish the carpets Export Strategy proposal onto altusconnect.com.
# Run as root in hPanel → VPS → Browser terminal.
set -euo pipefail

BRANCH="${1:-cursor/fix-export-proposal-redirect-827d}"
REPO="mittalsaurabh-bit/AltusConnect-V1"
LIVE="https://altusconnect.com/export-proposal/carpets/"
MARKETING_ETAG="6a69b80b-3b4b"

echo "Looking for the Altus Connect static webroot..."
WEBROOT="${WEBROOT:-}"

if [ -z "$WEBROOT" ] && command -v nginx >/dev/null 2>&1; then
  WEBROOT=$(nginx -T 2>/dev/null | awk '
    /server_name/ && /altusconnect\.com/ { hit=1 }
    hit && $1 == "root" {
      gsub(/;/, "", $2)
      print $2
      exit
    }
  ')
fi

# Prefer the live marketing SPA / Next.js demos tree.
if [ -z "$WEBROOT" ]; then
  demo=$(find /var/www /home /opt /usr/share/nginx /srv /app /data /root /www -type d -path '*/demos/ai-finance-executive' 2>/dev/null | head -1)
  if [ -n "$demo" ]; then
    WEBROOT=$(cd "$demo/../.." && pwd)
  fi
fi
if [ -z "$WEBROOT" ]; then
  js=$(find /var/www /home /opt /usr/share/nginx /srv /app /data /root /www -name 'main.6be6ffdd.js' 2>/dev/null | head -1)
  if [ -n "$js" ]; then
    WEBROOT=$(cd "$(dirname "$js")/../.." && pwd)
  fi
fi
if [ -z "$WEBROOT" ]; then
  for candidate in \
    /var/www/html \
    /var/www/altusconnect \
    /usr/share/nginx/html \
    /var/www/altusconnect.com/html \
    /home/*/public_html \
    /var/www/*/html
  do
    for path in $candidate; do
      if [ -f "$path/index.html" ] && { [ -d "$path/demos" ] || [ -d "$path/blog" ] || [ -f "$path/asset-manifest.json" ]; }; then
        WEBROOT="$path"
        break 2
      fi
    done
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
  done < <(find /var/www /home /opt /usr/share/nginx /srv /app /data /root /www -name asset-manifest.json 2>/dev/null | head -50)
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

if [ ! -f "$DEST/carpets/index.html" ] || ! grep -q '/export-proposal/carpets/static/js/' "$DEST/carpets/index.html"; then
  echo "Install looks wrong: $DEST/carpets/index.html is missing proposal assets"
  exit 1
fi

# Stop the marketing SPA catch-all from swallowing this path.
SNIPPET="/etc/nginx/snippets/altus-export-proposal.conf"
NGINX_SRC=$(find "$TMP" -type f -path '*/deploy/nginx/altus-export-proposal.conf' | head -1)
if [ -d /etc/nginx/snippets ]; then
  if [ -n "${NGINX_SRC:-}" ]; then
    cp "$NGINX_SRC" "$SNIPPET"
  else
    cat > "$SNIPPET" <<EOF
location = /export-proposal {
    return 301 /export-proposal/carpets/;
}
location ^~ /export-proposal/ {
    try_files \$uri \$uri/ /export-proposal/carpets/index.html;
}
EOF
  fi
  site=$(grep -l 'altusconnect.com' /etc/nginx/sites-enabled/* /etc/nginx/conf.d/* /etc/nginx/nginx.conf 2>/dev/null | head -1 || true)
  if [ -n "${site:-}" ] && ! grep -q 'altus-export-proposal.conf' "$site"; then
    python3 - "$site" "$SNIPPET" <<'PY' || true
import pathlib, sys
site = pathlib.Path(sys.argv[1])
snippet = sys.argv[2]
text = site.read_text()
inc = f"    include {snippet};\n"
if "altus-export-proposal.conf" in text:
    raise SystemExit(0)
needles = [
    "    location /",
    "\tlocation /",
    "location /",
    "    location ^~ /",
]
replaced = False
for needle in needles:
    if needle in text:
        text = text.replace(needle, inc + needle, 1)
        replaced = True
        break
if not replaced:
    raise SystemExit(0)
site.write_text(text)
print(f"Inserted nginx include into {site}")
PY
  fi
  if nginx -t 2>/dev/null; then
    nginx -s reload || systemctl reload nginx || true
  else
    echo "nginx -t failed; left files in place without reloading nginx"
  fi
fi

echo "Installed $(find "$DEST" -type f | wc -l) files"
echo "Local file: $DEST/carpets/index.html"
if command -v curl >/dev/null; then
  echo -n "Live check: "
  headers=$(curl -fsSI "$LIVE" || true)
  echo "$headers" | tr -d '\r' | grep -iE '^(HTTP/|etag:|content-length:)' || true
  if echo "$headers" | grep -q "$MARKETING_ETAG"; then
    echo "WARNING: live URL still serves the marketing homepage. nginx is not using $DEST yet."
  fi
  curl -fsS "$LIVE" | grep -o '<title>[^<]*</title>' || true
fi
echo "Open $LIVE"
