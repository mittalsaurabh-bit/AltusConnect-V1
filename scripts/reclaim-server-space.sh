#!/usr/bin/env bash
# Reclaim disk on an Altus Connect server without changing app behavior.
# Safe: does not delete MongoDB data, env files, source, or frontend/build.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ARCHIVE_DIR="${ALTUS_DATA_ARCHIVE:-$ROOT/data/archive}"
DRY_RUN=0
PURGE_PKG_CACHES=0
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --purge-pkg-caches) PURGE_PKG_CACHES=1 ;;
    -h|--help)
      echo "Usage: $0 [--dry-run] [--purge-pkg-caches]"
      echo "Archives lead dumps and deletes caches/QA artifacts."
      echo "Does not touch MongoDB, .env, source, or frontend/build."
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

bytes() {
  local path="$1"
  if [[ -e "$path" ]]; then
    du -sb "$path" 2>/dev/null | awk '{print $1}'
  else
    echo 0
  fi
}

human() {
  local n="$1"
  awk -v b="$n" 'BEGIN {
    split("B KB MB GB", u, " ");
    i=1;
    while (b>=1024 && i<4) { b/=1024; i++ }
    printf "%.1f %s", b, u[i]
  }'
}

remove_path() {
  local path="$1"
  local size
  size="$(bytes "$path")"
  if [[ "$size" -eq 0 ]]; then
    return
  fi
  echo "  remove $(human "$size")  $path"
  if [[ "$DRY_RUN" -eq 0 ]]; then
    rm -rf "$path"
  fi
  FREED=$((FREED + size))
}

move_if_present() {
  local path="$1"
  local dest_dir="$2"
  local size
  size="$(bytes "$path")"
  if [[ "$size" -eq 0 ]]; then
    return
  fi
  echo "  archive $(human "$size")  $path -> $dest_dir/"
  if [[ "$DRY_RUN" -eq 0 ]]; then
    mkdir -p "$dest_dir"
    mv "$path" "$dest_dir/"
  fi
}

echo "Altus Connect disk reclaim (root: $ROOT)"
if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "(dry run — no files will be changed)"
fi

FREED=0

echo "Archiving lead dumps (kept for MongoDB re-import)..."
shopt -s nullglob
for path in "$ROOT"/purchase_managers_part* "$ROOT"/purchase_managers_test.* "$ROOT"/purchase_managers.csv; do
  move_if_present "$path" "$ARCHIVE_DIR"
done
shopt -u nullglob

echo "Removing caches, logs, and historical QA artifacts..."
remove_path "$ROOT/test_reports"
remove_path "$ROOT/frontend/node_modules/.cache"
remove_path "$ROOT/.cache"
remove_path "$ROOT/.pytest_cache"
remove_path "$ROOT/backend/.pytest_cache"
remove_path "$ROOT/htmlcov"

while IFS= read -r -d '' path; do
  remove_path "$path"
done < <(find "$ROOT" -path "$ROOT/.git" -prune -o \( -name '__pycache__' -o -name '*.pyc' -o -name '.coverage' \) -print0 2>/dev/null)

if [[ "$PURGE_PKG_CACHES" -eq 1 ]]; then
  if command -v npm >/dev/null 2>&1; then
    echo "Clearing npm cache..."
    if [[ "$DRY_RUN" -eq 0 ]]; then
      npm cache clean --force >/dev/null 2>&1 || true
    fi
  fi
  if command -v yarn >/dev/null 2>&1; then
    echo "Clearing yarn cache..."
    if [[ "$DRY_RUN" -eq 0 ]]; then
      yarn cache clean >/dev/null 2>&1 || true
    fi
  fi
  if command -v pip >/dev/null 2>&1; then
    echo "Clearing pip cache..."
    if [[ "$DRY_RUN" -eq 0 ]]; then
      pip cache purge >/dev/null 2>&1 || true
    fi
  fi
fi

echo "Freed approximately $(human "$FREED") from caches and QA artifacts."
echo "MongoDB, .env, source, and frontend/build were left intact."
if [[ -d "$ARCHIVE_DIR" ]]; then
  echo "Lead files (if any) are in: $ARCHIVE_DIR"
  echo "After a successful MongoDB import you can delete that archive to free more disk."
  echo "Re-import example:"
  echo "  curl -X POST \"http://127.0.0.1:8000/api/purchase-managers/import-from-path?file_path=$ARCHIVE_DIR/purchase_managers_part7.csv\""
fi
