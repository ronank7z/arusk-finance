#!/usr/bin/env bash
# Deploy ArusKu ke server tujuan dalam SATU perintah (untuk iterasi dev).
# Pakai: ./scripts/deploy.sh [user@host]     (default: root@192.168.254.10)
# Env:   REMOTE_DIR=/root/arusk-finance     (default)
#        SSH_KEY=path/key                   (default: ~/.ssh/arusk_deploy bila ada;
#                                            bila tidak ada, ssh/scp akan prompt password di terminal)
# Alur: snapshot DB terbaru -> bundle tar -> upload -> di server: docker compose up --build
#       (fallback ./remote-install.sh bila docker tidak ada) -> verifikasi health+state.
# CATATAN: volume data di server TIDAK ditimpa oleh arusk.db dari bundle bila sudah berisi
#          (entrypoint hanya mengimpor ke volume kosong). Kode selalu diperbarui.
set -euo pipefail
cd "$(dirname "$0")/.."
DEST="${1:-root@192.168.254.10}"
REMOTE_DIR="${REMOTE_DIR:-/root/arusk-finance}"
SSH_OPTS=()
KEY="${SSH_KEY:-$HOME/.ssh/arusk_deploy}"
[ -f "$KEY" ] && SSH_OPTS=(-i "$KEY")

echo "== Snapshot database terbaru =="
python3 - <<'PY'
import sqlite3, pathlib
src = pathlib.Path.home() / ".local/share/arusk/data/arusk.db"
if src.exists():
    con = sqlite3.connect(src); bak = sqlite3.connect("arusk.db"); con.backup(bak); bak.close()
    st = con.execute("SELECT state FROM app_state WHERE id=1").fetchone()
    con.close()
    import json
    s = json.loads(st[0]) if st else {}
    print(f"snapshot arusk.db: accounts={len(s.get('accounts',[]))} holdings={len(s.get('holdings',[]))}")
else:
    print("DB lokal tidak ditemukan — bundle tanpa arusk.db")
PY

echo "== Build bundle =="
tar czf /tmp/arusk-server-bundle.tar.gz \
  --exclude=node_modules --exclude=dist --exclude=data --exclude=.git \
  --exclude=arusk-state.json --exclude=arusk-mvp.tar.gz --exclude=arusk-server-bundle.tar.gz \
  -C . . 2>/dev/null || tar czf /tmp/arusk-server-bundle.tar.gz \
  --exclude=node_modules --exclude=dist --exclude=data --exclude=.git \
  --exclude=arusk-state.json --exclude=arusk-mvp.tar.gz --exclude=arusk-server-bundle.tar.gz \
  -C . .
ls -lh /tmp/arusk-server-bundle.tar.gz

echo "== Upload ke $DEST =="
scp "${SSH_OPTS[@]}" /tmp/arusk-server-bundle.tar.gz "$DEST:/tmp/arusk-server-bundle.tar.gz"

echo "== Deploy di server ($REMOTE_DIR) =="
ssh "${SSH_OPTS[@]}" "$DEST" "REMOTE_DIR='$REMOTE_DIR' bash -s" <<'REMOTE'
set -e
mkdir -p "${REMOTE_DIR:-/root/arusk-finance}"
tar xzf /tmp/arusk-server-bundle.tar.gz -C "${REMOTE_DIR:-/root/arusk-finance}"
cd "${REMOTE_DIR:-/root/arusk-finance}"
chmod +x remote-install.sh
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  echo "[deploy] memakai docker compose"
  docker compose up -d --build
elif command -v docker-compose >/dev/null 2>&1; then
  echo "[deploy] memakai docker-compose"
  docker-compose up -d --build
else
  echo "[deploy] docker tidak ada — memakai remote-install.sh (node+systemd/nohup)"
  ./remote-install.sh
fi
REMOTE

IP=$(echo "$DEST" | cut -d@ -f2)
echo "== Verifikasi http://$IP:8787 =="
for i in 1 2 3 4 5; do
  curl -fsS "http://$IP:8787/api/health" && break || sleep 2
done
echo
curl -s "http://$IP:8787/api/state" | python3 -c "import json,sys; st=(json.load(sys.stdin).get('state') or {}); print('accounts=',len(st.get('accounts',[])),'holdings=',len(st.get('holdings',[])),'tx=',len(st.get('transactions',[])),'user=',st.get('settings',{}).get('userName'))" || true
echo "SELESAI — buka: http://$IP:8787"
