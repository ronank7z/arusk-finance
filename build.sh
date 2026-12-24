#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null 2>&1 || { echo "Node.js tidak ditemukan."; exit 1; }
if [ ! -d node_modules ]; then echo "node_modules belum ada — jalankan: npm install"; exit 1; fi
if command -v npm >/dev/null 2>&1; then npm run build; else node node_modules/vite/bin/vite.js build; fi
