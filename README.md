# ArusKu — Finance Tracker MVP (Vue 3 + Vite + shadcn-vue + SQLite)

All-in-one finance tracker & net worth untuk Indonesia: rekening manual (bank/e-wallet/
e-money), transaksi, anggaran, investasi (IDX & AS, reksa dana/pasar uang, SBN, kripto,
emas) dengan harga real-time online, dividend tracker (USD/Rp), pencairan investasi, dan
ledger beli/jual di mana ticker selalu unik per posisi.

## Stack
- **Frontend:** Vue 3 + Vite + Tailwind CSS 3, komponen **shadcn-vue** (`src/components/ui/`: Button, Card, Badge, Input, Label — reka-ui + cva), ikon lucide-vue-next, Chart.js.
- **Backend:** `server.mjs` — server Node.js tanpa dependensi npm untuk runtime; API state di `GET/PUT /api/state`, health di `/api/health`.
- **Database:** **SQLite** via `node:sqlite` bawaan Node ≥ 22.5 (`data/arusk.db`, tabel `app_state`); otomatis fallback ke `data/state.json` di Node lama, dan file JSON lama **dimigrasi otomatis** ke SQLite saat pertama jalan (backup `state.json.migrated`).

## Struktur
```
index.html                  Entry Vite
src/main.js                 Bootstrap Vue
src/App.vue                 Shell aplikasi (host Vue + komponen shadcn)
src/legacy.js               Mesin finance hasil migrasi dari app single-file
                            (semua fitur & logika lama dipertahankan apa adanya)
src/components/ui/          Komponen shadcn-vue (button/card/badge/input/label)
src/components/ServerStatusCard.vue  Kartu status server/SQLite (halaman Pengaturan)
src/lib/utils.js            cn() clsx + tailwind-merge
server.mjs                  Server prod: sajikan dist/ + API SQLite
vite.config.js              Alias @/ + proxy /api -> :8787 untuk mode dev
systemd/arusku.service      Template unit autostart (diisi install.sh)
build.sh / run.sh / install.sh
```

## Development
Butuh Node ≥ 18 (build) dan ≥ 22.5 untuk SQLite bawaan (di bawah itu fallback JSON).
```bash
npm install
npm run dev        # Vite dev server http://localhost:5173 (API ter-proxy ke :8787)
node server.mjs    # terminal lain: backend + data SQLite di http://127.0.0.1:8787
```

## Build & jalan (produksi lokal)
```bash
./build.sh         # atau: npm run build  -> dist/
./run.sh           # atau: node server.mjs
# buka http://127.0.0.1:8787
```

## Autostart di Linux (systemd)
```bash
./install.sh               # npm install bila perlu + build + install + enable service
./install.sh --uninstall   # nonaktifkan autostart (data tetap tersimpan)
```
- Terinstall di `~/.local/share/arusk/`; service `arusku` (systemd `--user`, restart otomatis).
- Autostart saat login; agar jalan sebelum login: `sudo loginctl enable-linger $USER` (sudah dicoba otomatis oleh installer).
- Log: `journalctl --user -u arusku -f` · Stop: `systemctl --user stop arusku`
- Bila systemd tidak tersedia, installer memakai autostart desktop (XDG).

## Data
- **SQLite** `data/arusk.db` adalah sumber kebenaran saat aplikasi dibuka lewat server;
  satu baris state JSON di tabel `app_state`. Backup = salin file ini (atau ekspor JSON
  dari Pengaturan). Reset bersih: tombol “Kosongkan Semua Data” di Pengaturan.
- Dibuka tanpa server (static hosting): fallback localStorage browser.

## Catatan MVP / batasan
- Server bind `127.0.0.1` saja (satu pengguna lokal), tanpa autentikasi.
- Harga online: Yahoo Finance (IDX `.JK`/AS), CoinGecko (kripto), GC=F (emas),
  open.er-api.com (kurs) — gratis tanpa API key; reksa dana/pasar uang input NAB manual.
- `src/legacy.js` adalah mesin aplikasi eksisting yang di-host Vue (langkah migrasi
  bertahap); komponen baru dibuat sebagai SFC Vue + shadcn di `src/components/`.
- Alat pencatatan pribadi, bukan nasihat investasi.
