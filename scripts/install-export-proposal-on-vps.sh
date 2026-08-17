#!/usr/bin/env bash
# Publish the carpets Export Strategy proposal onto altusconnect.com.
# Run as root in hPanel → VPS → Browser terminal.
set -euo pipefail

BRANCH="${1:-cursor/export-strategy-dashboard-dbe1}"
REPO="mittalsaurabh-bit/AltusConnect-V1"
LIVE="https://altusconnect.com/export-proposal/carpets/"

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

if [ ! -f "$DEST/carpets/index.html" ] || ! grep -q '/export-proposal/carpets/static/js/' "$DEST/carpets/index.html"; then
  echo "Install looks wrong: $DEST/carpets/index.html is missing proposal assets"
  exit 1
fi

# Stop the marketing SPA catch-all from swallowing this path.
SNIPPET="/etc/nginx/snippets/altus-export-proposal.conf"
if [ -d /etc/nginx/snippets ]; then
  cat > "$SNIPPET" <<EOF
location ^~ /export-proposal/ {
    try_files \$uri \$uri/ /export-proposal/carpets/index.html;
}
EOF
  conf=$(nginx -T 2>/dev/null | awk '/server_name/ && /altusconnect\.com/ {print FILENAME; exit}')
  # Prefer the file that defines altusconnect.com
  site=$(grep -l 'altusconnect.com' /etc/nginx/sites-enabled/* /etc/nginx/conf.d/* 2>/dev/null | head -1 || true)
  if [ -n "${site:-}" ] && ! grep -q 'altus-export-proposal.conf' "$site"; then
    python3 - "$site" "$SNIPPET" <<'PY' || true
import pathlib, sys
site, snippet = pathlib.Path(sys.argv[1]), sys.argv[2]
text = site.read_text()
inc = f"    include {snippet};\n"
if inc.strip() in text:
    raise SystemExit(0)
needle = "    location /"
if needle not in text:
    needle = "location /"
if needle not in text:
    raise SystemExit(0)
text = text.replace(needle, inc + needle, 1)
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
  curl -fsS "$LIVE" | grep -o '<title>[^<]*</title>' || true
fi
echo "Open $LIVE"
