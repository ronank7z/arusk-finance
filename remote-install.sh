#!/usr/bin/env bash
# Dijalankan DI server tujuan (mis. root@192.168.254.10) setelah clone/ekstrak repo.
# - Memastikan Node >= 22.5 + npm ada (unduh Node portable resmi bila kurang)
# - Build Vite, install service autostart dengan bind 0.0.0.0 (akses via IP LAN)
# - Mengimpor arusk-state.json bila file itu ada di folder ini
set -euo pipefail
cd "$(dirname "$0")"
export HOST="${HOST:-0.0.0.0}"
export PORT="${PORT:-8787}"

need_portable_node() {
  command -v node >/dev/null 2>&1 || return 0
  command -v npm >/dev/null 2>&1 || return 0
  local v maj min
  v=$(node --version | sed 's/^v//')
  maj=${v%%.*}; min=$(echo "$v" | cut -d. -f2)
  [ "$maj" -gt 22 ] && return 1
  [ "$maj" -eq 22 ] && [ "$min" -ge 5 ] && return 1
  return 0
}

if need_portable_node; then
  case "$(uname -m)" in
    x86_64)        NODE_ARCH=x64 ;;
    aarch64|arm64) NODE_ARCH=arm64 ;;
    armv7l)        NODE_ARCH=armv7l ;;
    *) echo "Arsitektur $(uname -m) tidak didukung skrip portable ini — install Node 22 LTS manual dulu."; exit 1 ;;
  esac
  NODE_VER=v22.14.0
  NODE_DIR="/usr/local/lib/node-$NODE_VER-linux-$NODE_ARCH"
  echo "Node/npm belum memenuhi syarat — mengunduh Node $NODE_VER portable (linux-$NODE_ARCH)..."
  rm -rf "$NODE_DIR"
  mkdir -p /usr/local/lib
  curl -fsSL "https://nodejs.org/dist/$NODE_VER/node-$NODE_VER-linux-$NODE_ARCH.tar.xz" \
    | tar -xJ -C /usr/local/lib
  export PATH="$NODE_DIR/bin:$PATH"
  hash -r || true
fi

echo "Node: $(node --version)  npm: $(npm --version)"
[ -d node_modules ] || npm install --no-audit --no-fund

# Import database SQLite (arusk.db di folder ini) SEBELUM service pertama kali jalan.
# Aman untuk re-run: DB yang sudah ada di server TIDAK ditimpa kecuali FORCE_DB_IMPORT=1.
imported_db=0
DB_SRC=""
for cand in "./arusk.db" "$HOME/arusk.db" "/root/arusk.db"; do
  [ -f "$cand" ] && DB_SRC="$cand" && break
done
if [ -n "$DB_SRC" ]; then
  DATA_DIR="${ARUSK_DATA_DIR:-${DATA_DIR:-$HOME/.local/share/arusk/data}}"
  mkdir -p "$DATA_DIR"
  if [ -f "$DATA_DIR/arusk.db" ] && [ "${FORCE_DB_IMPORT:-0}" != "1" ]; then
    echo "Database sudah ada di server ($DATA_DIR/arusk.db) — import $DB_SRC dilewati. Pakai FORCE_DB_IMPORT=1 untuk menimpa."
  else
    [ -f "$DATA_DIR/arusk.db" ] && cp "$DATA_DIR/arusk.db" "$DATA_DIR/arusk.db.bak-before-import"
    cp "$DB_SRC" "$DATA_DIR/arusk.db"
    imported_db=1
    echo "Database SQLite diimpor dari $DB_SRC ke $DATA_DIR/arusk.db"
  fi
else
  echo "PERINGATAN: arusk.db tidak ditemukan (./arusk.db, ~/arusk.db) — server akan mulai dengan database KOSONG."
  echo "  Kirim file-nya dulu: scp arusk.db root@192.168.254.10:/root/ lalu jalankan ulang skrip ini."
fi

./install.sh

if [ "$imported_db" = "0" ] && [ -f arusk-state.json ]; then
  echo "Mengimpor data dari arusk-state.json ..."
  curl -sS -X PUT -H 'Content-Type: application/json' --data-binary @arusk-state.json \
    "http://127.0.0.1:$PORT/api/state" >/dev/null && echo "Import data selesai."
fi

if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -qi "Status: active"; then
  ufw allow "$PORT/tcp" >/dev/null 2>&1 && echo "Firewall ufw: port $PORT/tcp dibuka." || true
fi

IP=$(hostname -I 2>/dev/null | awk '{print $1}')
echo ""
echo "SELESAI — buka: http://${IP:-192.168.254.10}:$PORT"
echo "Perhatian: bind 0.0.0.0 tanpa login — siapa pun di LAN yang sama bisa membuka/mengubah data."
