#!/usr/bin/env bash
# Install ArusKu MVP (Vue+Vite+SQLite) sebagai service autostart (systemd --user) di Linux.
# Pakai: ./install.sh             -> npm install (bila perlu) + build + install + enable autostart
#        ./install.sh --uninstall -> nonaktifkan service (data di ~/.local/share/arusk/data tetap ada)
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-8787}"
HOST_VAL="${HOST:-127.0.0.1}"
INSTALL_DIR="$HOME/.local/share/arusk"
SERVICE_NAME="arusku.service"
UNIT_DST="$HOME/.config/systemd/user/$SERVICE_NAME"
DESKTOP_DST="$HOME/.config/autostart/arusku.desktop"

if [ "${1:-}" = "--uninstall" ]; then
  systemctl --user disable --now "$SERVICE_NAME" 2>/dev/null || true
  rm -f "$UNIT_DST" "$DESKTOP_DST"
  systemctl --user daemon-reload 2>/dev/null || true
  echo "ArusKu dinonaktifkan dari autostart. Data tetap di $INSTALL_DIR/data"
  exit 0
fi

command -v node >/dev/null 2>&1 || { echo "Node.js tidak ditemukan. Install dulu: sudo pacman -S nodejs npm (Arch) / sudo apt install nodejs npm (Debian/Ubuntu)"; exit 1; }
NODE_BIN="$(command -v node)"

if [ ! -d node_modules ]; then
  echo "== Install dependensi (npm install) =="
  if command -v npm >/dev/null 2>&1; then npm install --no-audit --no-fund;
  else echo "npm tidak ditemukan. Install npm dulu, lalu ulangi: npm install"; exit 1; fi
fi

echo "== Build (Vite) =="
if command -v npm >/dev/null 2>&1; then npm run build; else node node_modules/vite/bin/vite.js build; fi

echo "== Install ke $INSTALL_DIR =="
mkdir -p "$INSTALL_DIR/data"
cp -r dist/. "$INSTALL_DIR/"
cp server.mjs "$INSTALL_DIR/"
rm -f "$INSTALL_DIR/server.js"   # sisa versi JSON lama

installed=0
if command -v systemctl >/dev/null 2>&1; then
  mkdir -p "$(dirname "$UNIT_DST")"
  sed -e "s#__INSTALL_DIR__#$INSTALL_DIR#g" -e "s#__NODE__#$NODE_BIN#g" -e "s#__PORT__#$PORT#g" -e "s#__HOST__#$HOST_VAL#g" \
    systemd/arusku.service > "$UNIT_DST"
  if systemctl --user daemon-reload 2>/dev/null && systemctl --user enable "$SERVICE_NAME" >/dev/null 2>&1 && systemctl --user restart "$SERVICE_NAME" 2>/dev/null; then
    installed=1
    echo "systemd user service terpasang & aktif: $UNIT_DST"
    if loginctl enable-linger "$USER" >/dev/null 2>&1; then
      echo "Linger aktif: service autostart juga sebelum login."
    else
      echo "Catatan: autostart berlaku saat login. Untuk jalan sebelum login: sudo loginctl enable-linger $USER"
    fi
  fi
fi

# Bila --user gagal (sering di server/no-session) dan dijalankan sebagai root dengan systemd sebagai PID 1,
# pakai SYSTEM service saja — autostart saat boot tanpa perlu login sesi user.
if [ "$installed" = "0" ] && [ "$(id -u)" = "0" ] && command -v systemctl >/dev/null 2>&1 && [ "$(ps -p 1 -o comm= 2>/dev/null)" = "systemd" ]; then
  echo "systemd --user tidak tersedia — memasang systemd system service (root)..."
  # Database system service tinggal di /var/lib/arusk (di luar folder aplikasi, tidak ikut ter-reset saat redeploy).
  mkdir -p /var/lib/arusk
  if [ ! -f /var/lib/arusk/arusk.db ] && [ -f "$INSTALL_DIR/data/arusk.db" ]; then
    cp "$INSTALL_DIR/data/arusk.db" /var/lib/arusk/arusk.db
    echo "Database existing dipindahkan sekali ke /var/lib/arusk/arusk.db"
  fi
  cat > /etc/systemd/system/arusku.service <<EOF
[Unit]
Description=ArusKu Finance Tracker (MVP local server)
After=network.target

[Service]
Type=simple
WorkingDirectory=$INSTALL_DIR
Environment=PORT=$PORT
Environment=HOST=$HOST_VAL
Environment=DATA_DIR=/var/lib/arusk
ExecStart=$NODE_BIN $INSTALL_DIR/server.mjs
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
  if systemctl daemon-reload && systemctl enable --now arusku.service; then
    installed=1
    echo "systemd system service terpasang & aktif (autostart saat boot, tanpa login)."
  fi
fi

if [ "$installed" = "0" ]; then
  echo "systemd tidak tersedia/gagal — memakai autostart desktop (XDG) sebagai fallback."
  echo "  PID 1 saat ini: $(ps -p 1 -o comm= 2>/dev/null || echo '?') | systemctl --user: $(systemctl --user status 2>&1 | head -1)"
  echo "  Bila ini container tanpa systemd (PID 1 bukan systemd), autostart desktop TIDAK akan jalan saat boot — pakai Dockerfile (docker run --restart unless-stopped) atau cron @reboot. Lihat README."
  mkdir -p "$(dirname "$DESKTOP_DST")"
  cat > "$DESKTOP_DST" <<EOF
[Desktop Entry]
Type=Application
Name=ArusKu Finance Tracker
Comment=ArusKu MVP (Vue+Vite+SQLite)
Exec=/usr/bin/env HOST=$HOST_VAL PORT=$PORT $NODE_BIN $INSTALL_DIR/server.mjs
Path=$INSTALL_DIR
Terminal=false
X-GNOME-Autostart-enabled=true
EOF
  HOST="$HOST_VAL" PORT="$PORT" nohup "$NODE_BIN" "$INSTALL_DIR/server.mjs" >/dev/null 2>&1 &
  installed=1
fi

sleep 1
if command -v curl >/dev/null 2>&1; then
  curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && echo "Health check OK" || echo "Health check belum merespons — cek: journalctl --user -u arusku -n 30"
elif command -v wget >/dev/null 2>&1; then
  wget -qO- "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && echo "Health check OK" || echo "Health check belum merespons."
fi

echo ""
echo "SELESAI. Buka: http://127.0.0.1:$PORT"
echo "Database SQLite : $INSTALL_DIR/data/arusk.db"
echo "Log service     : journalctl --user -u arusku -f"
echo "Stop service    : systemctl --user stop arusku"
