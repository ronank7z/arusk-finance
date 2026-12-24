#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[ -f dist/index.html ] || ./build.sh
export PORT="${PORT:-8787}"
echo "ArusKu (Vue+Vite+SQLite) di http://127.0.0.1:${PORT} (Ctrl+C untuk berhenti)"
exec node server.mjs
