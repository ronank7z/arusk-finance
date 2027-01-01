<script setup>
import { onMounted } from 'vue';
import { Button } from '@/components/ui/button';
import ServerStatusCard from '@/components/ServerStatusCard.vue';

// Legacy finance engine (src/legacy.js) owns the page DOM/logic (extracted verbatim
// from the former single-file app); Vue hosts it and provides shadcn-vue islands.
function legacy(name, ...args) { if (window[name]) window[name](...args); }
onMounted(async () => { await import('./legacy.js'); });
</script>

<template>
<div id="authScreen" class="fixed inset-0 z-[70] bg-[#0A1120] flex items-center justify-center p-4 overflow-y-auto">
    <div class="w-full max-w-[400px] my-8">
      <button onclick="toggleTheme()" id="authThemeToggle" class="absolute top-5 right-5 btn-ghost !px-3 text-[13px]" title="Ganti tema terang/gelap">◐</button>
      <div class="flex items-center justify-center gap-3 mb-5">
        <img src="/logo.svg" alt="ArusKu" class="w-12 h-12 rounded-2xl shadow-lg shadow-teal-500/20">
        <div><div class="font-display font-extrabold text-xl text-white leading-none">ArusKu</div><div class="text-[12px] text-slate-400 mt-1">Finance &amp; Net Worth OS</div></div>
      </div>
      <div class="bg-white rounded-3xl shadow-2xl p-7">
        <div class="grid grid-cols-2 gap-1 bg-slate-100 rounded-full p-1 mb-5">
          <button type="button" id="authTabLogin" onclick="switchAuthTab('login')" class="py-2 rounded-full text-[13px] font-bold bg-[#0F172A] text-white">Masuk</button>
          <button type="button" id="authTabRegister" onclick="switchAuthTab('register')" class="py-2 rounded-full text-[13px] font-bold text-slate-500">Daftar Baru</button>
        </div>
        <div id="authError" class="hidden mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-semibold px-4 py-3"></div>
        <form id="loginForm" onsubmit="return doLogin(event)" class="space-y-4">
          <div><label class="label" for="loginUser">Username</label><input id="loginUser" class="input" autocomplete="username" required></div>
          <div><label class="label" for="loginPass">Password</label><div class="relative"><input id="loginPass" type="password" class="input !pr-11" autocomplete="current-password" required placeholder="••••••••"><button type="button" onclick="togglePwVisibility(this)" aria-label="Tampilkan password" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"><svg class="eye-on w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-off w-5 h-5 hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button></div></div>
          <button class="btn-primary w-full !py-3">Masuk</button>
        </form>
        <form id="registerForm" onsubmit="return doRegister(event)" class="space-y-4 hidden">
          <div><label class="label" for="regUser">Username Baru</label><input id="regUser" class="input" autocomplete="username" required></div>
          <div><label class="label" for="regPass">Password</label><div class="relative"><input id="regPass" type="password" class="input !pr-11" autocomplete="new-password" required placeholder="min. 8 karakter"><button type="button" onclick="togglePwVisibility(this)" aria-label="Tampilkan password" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"><svg class="eye-on w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-off w-5 h-5 hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button></div></div>
          <div><label class="label" for="regPass2">Ulangi Password</label><div class="relative"><input id="regPass2" type="password" class="input !pr-11" autocomplete="new-password" required><button type="button" onclick="togglePwVisibility(this)" aria-label="Tampilkan password" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"><svg class="eye-on w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-off w-5 h-5 hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button></div></div>
          <button class="btn-primary w-full !py-3">Buat Akun Baru</button>
          <p class="text-[12px] text-slate-400 text-center">Pengguna baru mulai dengan data kosong yang terpisah penuh.</p>
        </form>
        <p class="text-[11px] text-slate-400 mt-5 text-center">Data tiap pengguna terpisah &amp; tersimpan di server lokal ini (SQLite).</p>
      </div>
    </div>
  </div>
  <div id="layout" class="flex min-h-screen" style="display:none">

  <!-- ============ SIDEBAR ============ -->
  <aside id="sidebar" class="w-[260px] flex-shrink-0 bg-[#0A1120] text-white flex flex-col sticky top-0 h-screen z-40">
    <div class="px-6 pt-7 pb-5 side-hide">
      <div class="flex items-center gap-3">
        <img src="/logo.svg" alt="ArusKu" class="w-11 h-11 rounded-2xl shadow-lg shadow-teal-500/20">
        <div>
          <div class="font-display font-extrabold text-lg leading-none">ArusKu</div>
          <div class="text-[11px] text-slate-400 mt-1">Finance &amp; Net Worth OS</div>
        </div>
      </div>
    </div>
    <nav class="flex-1 flex flex-col gap-1 px-4 overflow-y-auto" id="mainNav"></nav>
    <div class="p-4 side-hide">
      <div class="rounded-2xl bg-gradient-to-br from-teal-500/20 to-emerald-500/5 border border-teal-400/20 p-4">
        <div class="text-[11px] font-bold text-teal-300 uppercase tracking-wider">Kekayaan Bersih</div>
        <div id="sideNetWorth" class="font-mono tabular-nums font-extrabold text-xl mt-1">—</div>
        <div id="sideNetWorthSub" class="text-[12px] text-slate-400 mt-1">Memuat…</div>
      </div>
      <div class="flex items-center gap-2 mt-4 px-1">
        <div id="sideAvatar" class="w-9 h-9 rounded-full bg-teal-500 flex items-center justify-center font-bold text-sm">R</div>
        <div class="min-w-0">
          <div id="sideUserName" class="text-sm font-semibold truncate">Pengguna</div>
          <div class="text-[11px] text-slate-500">Akun Personal · IDR</div>
        </div>
      </div>
      <div class="flex items-center gap-2 mt-3 px-1">
        <span id="authUserLabel" class="text-[12px] text-slate-400 truncate"></span>
        <button onclick="doLogout()" class="text-[12px] font-bold text-rose-300 hover:text-rose-200 ml-auto flex-shrink-0">Keluar</button>
      </div>
    </div>
  </aside>

  <!-- ============ MAIN ============ -->
  <main class="flex-1 min-w-0 max-w-full overflow-x-clip">
    <header class="sticky top-0 z-30 bg-[#EEF1F6]/85 backdrop-blur-md border-b border-slate-200/70 px-5 lg:px-8 py-4 flex flex-wrap items-center gap-3">
      <div class="mr-auto min-w-0">
        <h1 id="pageTitle" class="font-display font-extrabold text-xl lg:text-2xl truncate">Dashboard</h1>
        <p id="pageSub" class="text-[13px] text-slate-500 truncate">Ringkasan keuangan &amp; kekayaan bersih Anda</p>
      </div>
      <span class="hidden xl:flex items-center gap-2 text-[12px] font-semibold text-slate-500 bg-white border border-slate-200 rounded-full px-3 py-2"><span class="live-dot"></span><span id="fxRateLabel">USD/IDR 16.200</span></span>
      <Button variant="outline" size="sm" class="bg-white font-semibold" @click="legacy('go','report')">PDF Laporan</Button>
      <button onclick="toggleTheme()" id="themeToggle" class="btn-ghost !px-3 text-[13px]" title="Ganti tema terang/gelap" aria-label="Ganti tema">◐</button>
      <Button variant="outline" size="sm" class="bg-white font-semibold" @click="legacy('openAccount')">🏦 <span class="hidden sm:inline">Tambah Rekening</span><span class="sm:hidden">Rekening</span></Button>
      <Button size="sm" class="font-semibold" @click="legacy('openTx')">＋ <span class="hidden sm:inline">Transaksi</span><span class="sm:hidden">Tx</span></Button>
    </header>

    <div class="p-5 lg:p-8 max-w-[1400px] mx-auto">

      <!-- ===== DASHBOARD ===== -->
      <section id="page-dashboard" class="page">
<div id="onboardBanner" class="hidden mb-5 rounded-3xl bg-gradient-to-r from-teal-700 to-emerald-600 text-white p-6 lg:p-7 shadow-lg">
          <div class="font-display font-extrabold text-xl">Mulai dari nol — tiga langkah:</div>
          <div class="grid sm:grid-cols-3 gap-3 mt-4">
            <button onclick="openAccount()" class="text-left bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl p-4 transition"><div class="font-extrabold">1 · Tambah Rekening Manual</div><div class="text-[13px] text-teal-50/90 mt-1">Bank, e-wallet, e-money, kartu kredit — isi saldo sendiri.</div></button>
            <button onclick="openTx()" class="text-left bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl p-4 transition"><div class="font-extrabold">2 · Catat Transaksi</div><div class="text-[13px] text-teal-50/90 mt-1">Pemasukan &amp; pengeluaran pertama Anda.</div></button>
            <button onclick="openHoldingNew()" class="text-left bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl p-4 transition"><div class="font-extrabold">3 · Tambah Investasi</div><div class="text-[13px] text-teal-50/90 mt-1">Saham IDX/AS, kripto, emas — harga bisa diambil online.</div></button>
          </div>
        </div>
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-4 items-start pb-4">
          <div class="flex flex-col gap-4 min-w-0">
            <div class="rounded-3xl overflow-hidden relative text-white" style="background:linear-gradient(120deg,#0A1120 0%,#0B2536 45%,#0F766E 110%)">
            <div class="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-teal-400/20 blur-2xl"></div>
            <div class="absolute right-40 -bottom-24 w-56 h-56 rounded-full bg-cyan-400/10 blur-2xl"></div>
            <div class="relative p-7 lg:p-9">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div class="text-[12px] font-bold tracking-widest text-teal-300 uppercase">Total Kekayaan Bersih · Net Worth</div>
                  <div id="heroNetWorth" class="font-mono tabular-nums text-4xl lg:text-5xl font-extrabold mt-2 tracking-tight">—</div>
                  <div id="heroNetWorthDelta" class="text-sm mt-2 text-teal-200"></div>
                </div>
                <div class="text-right">
                  <div class="text-[11px] text-slate-400 font-semibold">SKOR KESEHATAN</div>
                  <div class="flex items-center gap-2 justify-end mt-1"><span id="healthScore" class="font-display text-3xl font-extrabold text-teal-300">—</span><span class="text-slate-500 text-sm">/100</span></div>
                  <div id="healthLabel" class="text-[12px] text-teal-200 font-semibold"></div>
                </div>
              </div>
              <div class="grid grid-cols-3 gap-4 mt-8 rounded-2xl bg-white/5 border border-white/10 p-4 backdrop-blur">
                <div><div class="text-[11px] text-slate-400 font-semibold">TOTAL ASET</div><div id="heroAssets" class="font-bold mt-1 text-[15px] lg:text-lg text-emerald-300">—</div></div>
                <div><div class="text-[11px] text-slate-400 font-semibold">TOTAL UTANG</div><div id="heroLiab" class="font-bold mt-1 text-[15px] lg:text-lg text-rose-300">—</div></div>
                <div><div class="text-[11px] text-slate-400 font-semibold">RASIO UTANG</div><div id="heroDebtRatio" class="font-bold mt-1 text-[15px] lg:text-lg">—</div></div>
              </div>
              <div class="mt-6">
                <div class="flex justify-between text-[11px] font-semibold text-slate-400 mb-2"><span>TREN KEKAYAAN BERSIH · 6 BULAN</span><span id="heroSparkLabel"></span></div>
                <div class="h-[105px]"><canvas id="sparkChart"></canvas></div>
              </div>
            </div>
          </div>
            <div class="card p-5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div><h3 class="font-bold">Arus Kas 6 Bulan Terakhir</h3><p class="text-[12px] text-slate-500">Pemasukan vs pengeluaran per bulan</p></div>
              <div class="flex gap-4 text-[12px] font-semibold"><span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-emerald-500"></span>Masuk</span><span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-rose-500"></span>Keluar</span></div>
            </div>
            <div class="h-[200px] mt-3"><canvas id="cashflowChart"></canvas></div>
          </div>
            <div class="card p-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div><h3 class="font-display font-extrabold text-lg">Goal Investasi</h3><p class="text-[12px] text-slate-500">Progress dana per tujuan — Dana Darurat, Pensiun, dll.</p></div>
            <div class="flex gap-2"><button onclick="goTab('assets','goals')" class="btn-ghost text-[13px]">Buka Goal</button><button onclick="openGoal()" class="btn-primary text-[13px]">＋ Goal</button></div>
          </div>
          <div id="dashGoals" class="mt-4"></div>
        </div>
            <div class="card p-5">
            <div class="flex items-center justify-between"><h3 class="font-bold">Progres Anggaran</h3><button onclick="goTab('cashflow','budgets')" class="text-[13px] font-bold text-teal-700 hover:underline">Atur →</button></div>
            <div id="dashBudgets" class="mt-4 space-y-4"></div>
          </div>
          </div>
          <div class="flex flex-col gap-4 min-w-0">
            <div class="card p-5">
              <div class="flex items-center justify-between"><h3 class="font-bold" id="dashCashTitle">Arus Kas Bulan Ini</h3><span id="dashMonthLabel" class="badge bg-teal-50 text-teal-700"></span></div>
              <div class="flex items-center gap-2 mt-3">
                <button class="btn-ghost !px-3 !py-1.5 text-[13px]" onclick="dashCashShift(-1)" aria-label="Bulan sebelumnya">‹</button>
                <input id="dashCashMonth" type="month" class="input !w-[150px] !py-1.5" onchange="dashCashSet(this.value)">
                <button id="dashCashNext" class="btn-ghost !px-3 !py-1.5 text-[13px]" onclick="dashCashShift(1)" aria-label="Bulan berikutnya">›</button>
                <span id="dashCashBackWrap" class="hidden"><button class="text-[12px] font-bold text-teal-700 hover:underline" onclick="dashCashSetToday()">Kembali ke bulan ini</button></span>
              </div>
              <div class="mt-3 space-y-3">
                <div class="flex justify-between items-center"><div class="flex items-center gap-3"><span class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">↓</span><div><div class="text-[12px] text-slate-500 font-semibold">Pemasukan</div><div id="sumIncome" class="font-bold">—</div><div id="dashCashIncSub" class="text-[11px] text-slate-400"></div></div></div></div>
                <div class="flex justify-between items-center"><div class="flex items-center gap-3"><span class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-black">↑</span><div><div class="text-[12px] text-slate-500 font-semibold">Pengeluaran</div><div id="sumExpense" class="font-bold">—</div><div id="dashCashExpSub" class="text-[11px] text-slate-400"></div></div></div></div>
                <div class="border-t border-dashed pt-3 flex justify-between items-center"><div class="text-[12px] text-slate-500 font-semibold">Selisih / Tabungan</div><div id="sumNet" class="font-display font-extrabold text-lg">—</div></div>
                <div>
                  <div class="flex justify-between text-[12px] font-semibold"><span class="text-slate-500">Tingkat tabungan</span><span id="sumSaveRate"></span></div>
                  <div class="prog mt-2"><div id="saveRateBar" style="background:linear-gradient(90deg,#14B8A6,#0F766E);width:0%"></div></div>
                <p id="dashCashTopCat" class="text-[12px] font-semibold text-slate-500"></p>
                <p class="text-[11px] text-slate-400">Selisih positif = surplus (bisa ditabung/diinvestasikan); negatif = pengeluaran melebihi pemasukan bulan tersebut.</p>
                </div>
              </div>
            </div>
            <div class="card p-5">
              <h3 class="font-bold mb-1">Alokasi Aset</h3>
              <p class="text-[12px] text-slate-500 mb-4">Di mana kekayaan Anda ditempatkan</p>
              <div class="flex items-center gap-4">
                <div class="w-[110px] h-[110px] flex-shrink-0 relative"><canvas id="allocChart"></canvas></div>
                <div id="allocLegend" class="flex-1 space-y-2 text-[13px] min-w-0"></div>
              </div>
            </div>
            <div class="card p-5">
            <div class="flex items-center justify-between"><h3 class="font-bold">Rekening &amp; E-Wallet</h3><button onclick="goTab('assets','accounts')" class="text-[13px] font-bold text-teal-700 hover:underline">Lihat semua →</button></div>
            <div id="dashAccounts" class="mt-4 space-y-3"></div>
          </div>
            <div class="card p-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div><h3 class="font-display font-extrabold text-lg">Dividend Tracker</h3>
            <p class="text-[12px] text-slate-500">Dividen diterima dari saham IDX &amp; AS · ditampilkan dalam <b id="dashDivCurLabel">USD</b> — ganti USD/Rupiah di halaman Dividen</p></div>
            <div class="flex gap-2"><button onclick="goTab('assets','dividends')" class="btn-ghost text-[13px]">Buka Tracker</button><button onclick="openDividend()" class="btn-primary text-[13px]">＋ Catat Dividen</button></div>
          </div>
          <div id="dashDividends" class="mt-4"></div>
        </div>
            <div class="card p-5">
            <div class="flex items-center justify-between"><h3 class="font-bold">Portofolio Teratas</h3><button onclick="goTab('assets','investments')" class="text-[13px] font-bold text-teal-700 hover:underline">Lihat →</button></div>
            <div id="dashHoldings" class="mt-4 space-y-3"></div>
          </div>
            <div class="card p-5">
            <div class="flex items-center justify-between"><h3 class="font-bold">Transaksi Terakhir</h3><button onclick="goTab('cashflow','transactions')" class="text-[13px] font-bold text-teal-700 hover:underline">Lihat →</button></div>
            <div id="dashRecent" class="mt-3 divide-y divide-slate-100"></div>
          </div>
          </div>
        </div>
</section>

<section id="page-cashflow" class="page hidden">
  <div id="subnav-cashflow" class="subnav mb-4"></div>
  <div class="subpane" data-sub="transactions"><div class="grid grid-cols-3 gap-4 mb-5" id="txSummary"></div>
        <div class="card p-5 mb-5">
          <div class="grid grid-cols-2 lg:grid-cols-6 gap-3">
            <div class="col-span-2"><label class="label">Cari</label><input id="txQ" class="input" placeholder="Cari catatan, kategori…" oninput="renderTransactions()"></div>
            <div><label class="label">Tipe</label><select id="txType" class="input" onchange="renderTransactions()"><option value="">Semua</option><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option><option value="transfer">Transfer</option></select></div>
            <div><label class="label">Kategori</label><select id="txCat" class="input" onchange="renderTransactions()"></select></div>
            <div><label class="label">Rekening</label><select id="txAcc" class="input" onchange="renderTransactions()"></select></div>
            <div><label class="label">Bulan</label><input id="txMonth" type="month" class="input" onchange="renderTransactions()"></div>
          </div>
          <div class="flex flex-wrap gap-2 mt-4">
            <button onclick="openTx()" class="btn-primary text-[13px]">＋ Transaksi Baru</button>
            <button onclick="exportCSV()" class="btn-ghost text-[13px]">⬇ Ekspor CSV</button>
            <label class="btn-ghost text-[13px] cursor-pointer">⬆ Import CSV<input type="file" accept=".csv" class="hidden" onchange="importCSV(event)"></label>
            <button onclick="if(confirm('Hapus semua filter?')){document.getElementById('txQ').value='';document.getElementById('txType').value='';document.getElementById('txMonth').value='';renderTransactions()}" class="btn-ghost text-[13px]">Reset Filter</button>
            <span class="text-[12px] text-slate-400 self-center ml-auto">Format CSV import: tanggal,nominal,tipe,kategori,catatan,rekening — sama seperti hasil ekspor, atau file mutasi bank (tanggal &amp; nominal akan dibaca otomatis)</span>
          </div>
        </div>
        <div class="card overflow-hidden min-w-0">
          <div class="table-scroll w-full overflow-x-auto"><table class="w-full min-w-[820px]"><thead><tr class="bg-slate-50/70 whitespace-nowrap"><th>Tanggal</th><th>Catatan</th><th>Kategori</th><th>Rekening</th><th class="!text-right">Nominal</th><th></th></tr></thead><tbody id="txTable"></tbody></table></div>
          <div id="txEmpty" class="hidden text-center py-16 text-slate-400"><div class="text-4xl mb-2">🧾</div><div class="font-semibold text-slate-600">Belum ada transaksi</div><p class="text-sm mt-1">Tambahkan pemasukan / pengeluaran pertama Anda.</p></div>
        </div></div>
  <div class="subpane hidden" data-sub="budgets"><div class="card p-6 mb-5 flex flex-wrap items-end gap-4">
          <div><label class="label">Bulan Anggaran</label><input id="budgetMonth" type="month" class="input !w-[190px]" onchange="state.settings.budgetMonth=this.value;save();renderBudgets()"></div>
          <div class="flex-1 min-w-[220px]">
            <div class="flex justify-between text-[13px] font-semibold mb-2"><span id="budgetOverallLabel">Total terpakai</span><span id="budgetOverallVal"></span></div>
            <div class="prog !h-3"><div id="budgetOverallBar" style="background:linear-gradient(90deg,#14B8A6,#F59E0B);width:0%"></div></div>
          </div>
          <button onclick="openBudget()" class="btn-primary">＋ Atur Anggaran</button>
        </div>
        <div id="budgetGrid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-4"></div>
        <div id="budgetNoBudget" class="card p-6 mt-2"></div></div>
  <div class="subpane hidden" data-sub="categories"><div class="grid grid-cols-1 lg:grid-cols-2 gap-5 pb-4">
          <div class="card p-6"><h3 class="font-display font-extrabold text-lg text-emerald-700">● Kategori Pemasukan</h3><div id="catIncome" class="mt-4 space-y-2"></div></div>
          <div class="card p-6"><h3 class="font-display font-extrabold text-lg text-rose-700">● Kategori Pengeluaran</h3><div id="catExpense" class="mt-4 space-y-2"></div></div>
        </div>
        <div class="card p-6">
          <h3 class="font-bold">Tambah Kategori Baru</h3>
          <div class="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-4 items-end">
            <div class="col-span-2"><label class="label">Nama Kategori</label><input id="newCatName" class="input" placeholder="mis. Transport Online, Kesehatan, Hadiah…"></div>
            <div><label class="label">Tipe</label><select id="newCatType" class="input"><option value="expense">Pengeluaran</option><option value="income">Pemasukan</option></select></div>
            <div><label class="label">Warna</label><input id="newCatColor" type="color" class="input !p-1 h-[44px]" value="#0F766E"></div>
            <button onclick="addCategory()" class="btn-primary">＋ Tambah Kategori</button>
          </div>
        </div></div>
</section>

<section id="page-assets" class="page hidden">
  <div id="subnav-assets" class="subnav mb-4"></div>
  <div class="subpane" data-sub="accounts"><div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6" id="accSummary"></div>
        <div class="card p-6 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div><h3 class="font-display font-extrabold text-lg">Rekening Dikelola Manual</h3>
          <p class="text-[13px] text-slate-500 mt-1 max-w-2xl">Tambahkan bank (BCA, Mandiri, BRI, BNI, CIMB, Jenius, Jago, SeaBank…), e-wallet (GoPay, OVO, DANA, ShopeePay, LinkAja), e-money (Mandiri e-Money, BRIZZI, TapCash), tunai, kartu kredit, atau pinjaman — lalu sesuaikan saldo kapan pun lewat Edit. Mutasi juga bisa masuk lewat import CSV di menu Transaksi.</p></div>
          <button onclick="openAccount()" class="btn-primary">＋ Tambah Rekening Manual</button>
        </div>
        <div id="accountsGroups" class="space-y-8 pb-4"></div></div>
  <div class="subpane hidden" data-sub="investments"><div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5" id="invSummary"></div>
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">
          <div class="xl:col-span-2 card p-6">
            <div class="flex flex-wrap justify-between gap-2"><div><h3 class="font-bold">Nilai Portofolio vs Modal</h3>
            <div id="invChartGainBadge" class="inline-flex items-center gap-2 mt-1 text-[13px] font-bold"></div><p class="text-[12px] text-slate-500">Saham IDX &amp; AS, reksa dana pasar uang, SBN, kripto, dan emas</p><p id="invUpdatedLabel" class="text-[12px] text-teal-700 font-semibold mt-1"></p></div><button id="btnUpdatePrices" onclick="updatePrices()" class="btn-ghost text-[13px]">⟳ Ambil Harga Real-Time (Online)</button></div>
            <div class="h-[230px] mt-4"><canvas id="invChart"></canvas></div>
          </div>
          <div class="card p-6">
            <h3 class="font-bold">Alokasi per Kelas Aset</h3><p class="text-[12px] text-slate-500 mb-4">Diversifikasi investasi Anda</p>
            <div class="h-[170px] flex justify-center"><canvas id="invAllocChart"></canvas></div>
            <div id="invAllocLegend" class="mt-4 space-y-2 text-[13px]"></div>
          </div>
        </div>
        <div class="card p-5 min-w-0">
          <div class="flex flex-wrap items-center gap-2 mb-4">
            <div id="invTabs" class="flex gap-2 flex-wrap"></div>
            <button onclick="openHoldingNew()" class="btn-primary text-[13px] ml-auto">＋ Tambah Investasi</button>
          </div>
          <div class="table-scroll w-full overflow-x-auto -mx-5 px-5"><table class="w-full min-w-[900px]"><thead><tr class="bg-slate-50/70 whitespace-nowrap"><th>Aset</th><th>Kelas</th><th>Goal</th><th class="!text-right">Jumlah</th><th class="!text-right">Harga Beli</th><th class="!text-right">Harga Kini</th><th class="!text-right">Nilai (Rp)</th><th class="!text-right">P/L</th><th></th></tr></thead><tbody id="invTable"></tbody></table></div>
          <div id="invEmpty" class="hidden text-center py-14 text-slate-400"><div class="text-4xl mb-2">📈</div><div class="font-semibold text-slate-600">Portofolio masih kosong</div><p class="text-sm mt-1">Tambahkan saham IDX/AS, reksa dana pasar uang, kripto, atau emas.</p></div>
          <p class="text-[12px] text-slate-400 mt-4">Harga saham IDX (.JK) &amp; AS diambil real-time online dari Yahoo Finance, kripto dari CoinGecko, emas dari futures GC=F, dan kurs USD/IDR dari open.er-api.com — gratis tanpa API key. Reksa dana, pasar uang &amp; SBN tetap input manual (NAB), karena tidak ada API publik gratis untuk NAV-nya.</p>
        </div>
        <div class="card overflow-hidden min-w-0 mt-5">
          <div class="px-6 pt-5 pb-1">
            <h3 class="font-display font-extrabold text-lg">Riwayat Pencairan &amp; Realisasi</h3>
            <p class="text-[12px] text-slate-500 mt-0.5">Penjualan investasi Anda · laba/rugi terealisasi dihitung dari harga rata-rata beli · total Rp dikonversi dengan kurs saat ini</p>
            <div id="liqSummary" class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4"></div>
          </div>
          <div class="table-scroll w-full overflow-x-auto mt-2"><table class="w-full min-w-[920px]"><thead><tr class="bg-slate-50/70 whitespace-nowrap"><th>Tanggal</th><th>Aset</th><th class="!text-right">Jumlah</th><th class="!text-right">Harga Jual</th><th class="!text-right">Hasil Penjualan</th><th class="!text-right">Realisasi Laba/Rugi</th><th></th></tr></thead><tbody id="liqTable"></tbody></table></div>
          <div id="liqEmpty" class="hidden text-center py-10 text-slate-400"><div class="font-semibold text-slate-600">Belum ada pencairan</div><p class="text-sm mt-1">Klik tombol “Cairkan” di baris investasi untuk menjual sebagian atau seluruh kepemilikan.</p></div>
        </div>
        <div class="card p-6 mt-5">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div><h3 class="font-display font-extrabold text-lg">Kategori Instrumen Investasi</h3>
            <p class="text-[12px] text-slate-500 mt-1">Atur kelas aset yang dipakai di form tambah investasi, tab filter, chart alokasi, dan pengecualian ticker. Kategori bawaan bisa dihapus bila tidak terpakai; kategori yang sedang dipakai investasi tidak bisa dihapus.</p></div>
            <button onclick="openInstrumentCategory()" class="btn-primary text-[13px]">＋ Tambah Kategori Instrumen</button>
          </div>
          <div id="instrumentCategories" class="flex flex-wrap gap-2 mt-4"></div>
        </div>
        <div class="card overflow-hidden min-w-0 mt-5">
          <div class="px-6 pt-5 pb-1 flex flex-wrap items-center justify-between gap-3">
            <div><h3 class="font-display font-extrabold text-lg">Riwayat Transaksi Investasi</h3>
            <p class="text-[12px] text-slate-500 mt-0.5">Semua beli &amp; jual tercatat di sini — jumlah dan harga rata-rata posisi <b>dihitung dari riwayat ini</b>, bukan diedit langsung. Ticker yang sama selalu satu posisi.</p></div>
            <button onclick="openHoldingNew()" class="btn-primary text-[13px]">＋ Beli / Tambah Investasi</button>
          </div>
          <div class="table-scroll w-full overflow-x-auto mt-2"><table class="w-full min-w-[920px]"><thead><tr class="bg-slate-50/70 whitespace-nowrap"><th>Tanggal</th><th>Tipe</th><th>Aset</th><th class="!text-right">Jumlah</th><th class="!text-right">Harga/Unit</th><th class="!text-right">Fee</th><th class="!text-right">Total</th><th>Rekening</th><th></th></tr></thead><tbody id="invTxTable"></tbody></table></div>
          <div id="invTxEmpty" class="hidden text-center py-10 text-slate-400"><div class="font-semibold text-slate-600">Belum ada transaksi investasi</div><p class="text-sm mt-1">Klik “＋ Beli / Tambah Investasi” untuk mencatat pembelian pertama.</p></div>
          <p class="text-[12px] text-slate-400 px-6 pb-5">Menambah ticker yang sudah dimiliki akan menggabung ke posisi yang sama dengan harga rata-rata baru terhitung otomatis. Ubah/hapus transaksi lama akan menghitung ulang posisi.</p>
        </div></div>
  <div class="subpane hidden" data-sub="dividends"><div class="card p-5 mb-5 flex flex-wrap items-center gap-4">
          <div class="mr-auto">
            <div class="font-bold">Mata Uang Tampilan Dividen</div>
            <p id="divRateInfo" class="text-[12px] text-slate-500 mt-0.5"></p>
          </div>
          <div class="flex bg-slate-100 rounded-full p-1">
            <button id="divCurUSD" onclick="setDivCurrency('USD')" class="px-5 py-2 rounded-full text-[13px] font-bold transition">US $ (USD)</button>
            <button id="divCurIDR" onclick="setDivCurrency('IDR')" class="px-5 py-2 rounded-full text-[13px] font-bold transition">Rp (IDR)</button>
          </div>
          <button onclick="openDividend()" class="btn-primary text-[13px]">＋ Catat Dividen</button>
        </div>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5" id="divSummary"></div>
        <div class="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">
          <div class="xl:col-span-2 card p-6">
            <h3 class="font-bold">Dividen Diterima per Bulan</h3>
            <p class="text-[12px] text-slate-500">12 bulan terakhir · net setelah pajak · dikonversi ke mata uang tampilan</p>
            <div class="h-[230px] mt-4"><canvas id="divChart"></canvas></div>
          </div>
          <div class="card p-6">
            <h3 class="font-bold">Ringkasan per Aset</h3>
            <p class="text-[12px] text-slate-500 mb-4">Total diterima &amp; dividend yield 12 bulan terakhir</p>
            <div id="divPerAsset" class="space-y-3"></div>
          </div>
        </div>
        <div class="card overflow-hidden min-w-0">
          <div class="px-6 pt-5 pb-1 flex flex-wrap items-center justify-between gap-2"><h3 class="font-display font-extrabold text-lg">Riwayat Dividen</h3><span class="text-[12px] text-slate-400">Tanggal di masa depan = terjadwal</span></div>
          <div class="table-scroll w-full overflow-x-auto"><table class="w-full min-w-[920px]"><thead><tr class="bg-slate-50/70 whitespace-nowrap"><th>Tanggal</th><th>Aset</th><th class="!text-right">Per Lembar × Saham</th><th class="!text-right">Kotor</th><th class="!text-right">Pajak</th><th class="!text-right">Net Diterima</th><th></th></tr></thead><tbody id="divTable"></tbody></table></div>
          <div id="divEmpty" class="hidden text-center py-14 text-slate-400"><div class="text-5xl mb-2 font-black text-slate-200">%</div><div class="font-semibold text-slate-600">Belum ada dividen tercatat</div><p class="text-sm mt-1">Catat dividen pertama saham IDX/AS Anda — tombol +Dividen juga ada di tiap baris halaman Investasi.</p></div>
        </div>
        <p class="text-[12px] text-slate-400 mt-4 pb-4">Konversi USD↔IDR memakai kurs saat ini (<span id="divRateInfo2"></span>) — perbarui di Pengaturan atau saat “Ambil Harga Real-Time”. Pajak bawaan: IDX 10%, AS 30% (withholding) — bisa diubah per catatan.</p></div>
  <div class="subpane hidden" data-sub="goals"><div class="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div><h3 class="font-display font-extrabold text-xl">Goal Investasi</h3><p class="text-[13px] text-slate-500 mt-1 max-w-2xl">Tag fungsi tiap investasi per tujuan — satu goal bisa berisi gabungan saham, RDPU, RDPT, emas, dll. Satu investasi juga bisa dibagi ke beberapa goal.</p></div>
          <button class="btn-primary" onclick="openGoal()">＋ Tambah Goal</button>
        </div>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5" id="goalSummary"></div>
        <div id="goalGrid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"></div>
        <div class="card p-6 mt-5 mb-4">
          <h3 class="font-bold mb-1">Belum Teralokasi ke Goal</h3>
          <p class="text-[12px] text-slate-400 mb-4">Investasi yang jumlahnya belum penuh ter-tag. Klik Atur Goal untuk membaginya.</p>
          <div id="goalUnallocated"></div>
        </div></div>
</section>

<section id="page-report" class="page hidden">
<div class="card p-6 mb-5">
          <h3 class="font-display font-extrabold text-lg">Laporan PDF — Ringkasan Net Worth</h3>
          <p class="text-[13px] text-slate-500 mt-1 max-w-3xl">Buat PDF ringkasan keuangan Anda untuk dibagikan ke financial planner: posisi net worth, arus kas per kategori, aktivitas investasi &amp; dividen, anggaran vs realisasi, tren bulanan, dan lampiran transaksi pada periode yang dipilih.</p>
          <div class="mt-5">
            <label class="label">Periode Laporan</label>
            <div class="flex flex-wrap gap-2">
              <label class="chip !py-2.5 flex items-center gap-2"><input type="radio" name="repMode" value="now" checked onchange="repModeChange()" class="accent-teal-700"> Sekarang (snapshot + 12 bulan terakhir)</label>
              <label class="chip !py-2.5 flex items-center gap-2"><input type="radio" name="repMode" value="monthly" onchange="repModeChange()" class="accent-teal-700"> Bulanan</label>
              <label class="chip !py-2.5 flex items-center gap-2"><input type="radio" name="repMode" value="yearly" onchange="repModeChange()" class="accent-teal-700"> Tahunan</label>
              <label class="chip !py-2.5 flex items-center gap-2"><input type="radio" name="repMode" value="custom" onchange="repModeChange()" class="accent-teal-700"> Kustom</label>
            </div>
          </div>
          <div id="repMonthWrap" class="hidden mt-4 max-w-[220px]"><label class="label">Bulan</label><input id="repMonth" type="month" class="input" onchange="renderReport()"></div>
          <div id="repYearWrap" class="hidden mt-4 max-w-[220px]"><label class="label">Tahun</label><input id="repYear" type="number" min="2000" max="2100" step="1" class="input" onchange="renderReport()"></div>
          <div id="repCustomWrap" class="hidden mt-4 grid grid-cols-2 gap-3 max-w-[460px]">
            <div><label class="label">Dari Tanggal</label><input id="repFrom" type="date" class="input" onchange="renderReport()"></div>
            <div><label class="label">Sampai Tanggal</label><input id="repTo" type="date" class="input" onchange="renderReport()"></div>
          </div>
          <div class="mt-6">
            <div id="repPLabel" class="text-[12px] font-bold text-teal-700 mb-2"></div>
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div class="rounded-2xl bg-slate-50 border border-slate-100 p-4"><div class="text-[11px] font-bold text-slate-400 tracking-wide">NET WORTH AWAL</div><div id="repPOpen" class="font-display font-extrabold text-lg mt-1">—</div></div>
              <div class="rounded-2xl bg-slate-50 border border-slate-100 p-4"><div class="text-[11px] font-bold text-slate-400 tracking-wide">NET WORTH AKHIR</div><div id="repPClose" class="font-display font-extrabold text-lg mt-1">—</div></div>
              <div class="rounded-2xl bg-slate-50 border border-slate-100 p-4"><div class="text-[11px] font-bold text-slate-400 tracking-wide">PERUBAHAN</div><div id="repPChange" class="font-display font-extrabold text-lg mt-1">—</div></div>
              <div class="rounded-2xl bg-slate-50 border border-slate-100 p-4"><div class="text-[11px] font-bold text-slate-400 tracking-wide">AKTIVITAS PERIODE</div><div id="repPInfo" class="text-[13px] font-semibold text-slate-600 mt-2">—</div></div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3 mt-6">
            <button class="btn-primary" onclick="generatePDF()">Unduh PDF</button>
            <span id="repStatus" class="text-[13px] text-slate-500"></span>
          </div>
          <p class="text-[12px] text-slate-400 mt-4">Nilai investasi memakai harga terkini saat PDF dibuat (aplikasi tidak menyimpan harga historis); konversi USD→Rp memakai kurs saat ini. Saldo historis direkonstruksi dari riwayat transaksi Anda.</p>
        </div>
        <div class="card p-6">
          <h3 class="font-bold">Tips untuk financial planner</h3>
          <ul class="list-disc pl-5 text-sm text-slate-600 mt-3 space-y-1.5">
            <li>Pilih <b>Tahunan</b> untuk review satu tahun penuh, <b>Bulanan</b> untuk bahan diskusi rutin, atau <b>Kustom</b> untuk periode sejak mulai tracking.</li>
            <li>Lampiran transaksi di akhir PDF berguna bila planner ingin menelusuri pengeluaran besar tertentu.</li>
            <li>Perbarui harga investasi dulu (menu Investasi → Ambil Harga Real-Time) agar angka di PDF memakai harga terbaru.</li>
          </ul>
        </div>
</section>

<section id="page-settings" class="page hidden">
<ServerStatusCard />
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 pb-4">
          <div class="card p-6">
            <h3 class="font-display font-extrabold text-lg">Profil &amp; Mata Uang</h3>
            <div class="space-y-4 mt-5">
              <div><label class="label">Nama Anda</label><input id="setUserName" class="input"></div>
              <div class="grid grid-cols-2 gap-3">
                <div><label class="label">Kurs USD/IDR</label><input id="setUsdRate" type="number" class="input"></div>
                <div><label class="label">Mata Uang Utama</label><select class="input" disabled><option>IDR — Rupiah Indonesia</option></select></div>
              </div>
              <div class="rounded-2xl border border-slate-200 p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div><div class="text-[13px] font-bold">Cycle Bulanan (Periode Arus Kas &amp; Anggaran)</div><div id="cyclePreview" class="text-[12px] text-slate-400 mt-1"></div></div>
                </div>
                <div class="flex flex-wrap items-center gap-2 mt-3">
                  <label class="text-[12px] font-semibold text-slate-500">Mulai tanggal</label>
                  <input id="setCycleDay" type="number" min="1" max="28" step="1" class="input !w-[85px] font-mono" onchange="saveSettings()">
                  <button type="button" data-cycle-preset="1" onclick="setCycleDayPreset(1)" class="chip !py-1.5 !text-[12px]">1 · Kalender</button>
                  <button type="button" data-cycle-preset="8" onclick="setCycleDayPreset(8)" class="chip !py-1.5 !text-[12px]">8 · 8–7</button>
                  <button type="button" data-cycle-preset="25" onclick="setCycleDayPreset(25)" class="chip !py-1.5 !text-[12px]">25 · 25–24</button>
                </div>
                <p class="text-[11px] text-slate-400 mt-2">Contoh: mulai tanggal 8 → cycle 8 Des 2026 s.d. 7 Jan 2027. Berlaku untuk Arus Kas, Transaksi, Anggaran, Grafik, Goal &amp; Laporan PDF. Pilih 1 untuk bulan kalender biasa (1–akhir bulan).</p>
              </div>
              <button onclick="saveSettings()" class="btn-primary">Simpan Pengaturan</button> <button id="btnFx" onclick="refreshFXBtn()" class="btn-ghost text-[13px]">⟳ Perbarui Kurs USD/IDR (Online)</button> <span id="fxUpdatedLabel" class="text-[12px] text-slate-400 ml-2"></span>
              <p class="text-[12px] text-slate-400">Kurs dipakai untuk mengkonversi saham AS (AAPL, NVDA, dst.) ke Rupiah dalam perhitungan kekayaan bersih.</p>
            </div>
          </div>
          <div class="card p-6">
            <h3 class="font-display font-extrabold text-lg">Data &amp; Integrasi</h3>
            <div class="space-y-3 mt-5">
              <div class="flex gap-3"><button onclick="exportJSON()" class="btn-ghost flex-1 text-[13px]">⬇ Ekspor Semua Data (JSON)</button><label class="btn-ghost flex-1 text-[13px] text-center cursor-pointer">⬆ Import JSON<input type="file" accept=".json" class="hidden" onchange="importJSON(event)"></label></div>
              <button onclick="exportCSV()" class="btn-ghost w-full text-[13px]">⬇ Ekspor Transaksi (CSV / Excel)</button>
              <div class="rounded-2xl bg-teal-50 border border-teal-200 p-4 text-[13px] text-teal-800"><b>Harga investasi real-time (online, gratis tanpa API key):</b> saham IDX &amp; AS dari Yahoo Finance, kripto dari CoinGecko, emas dari GC=F, kurs USD/IDR dari open.er-api.com. Rekening bank/e-wallet dikelola manual (atau import mutasi CSV). Reksa dana/pasar uang/SBN memakai NAB manual.</div>
              <button onclick="resetData()" class="w-full rounded-xl border-2 border-rose-200 text-rose-600 font-bold text-[13px] py-3 hover:bg-rose-50">⟲ Kosongkan Semua Data (Mulai Fresh)</button>
              <button onclick="wipeData()" class="w-full rounded-xl bg-rose-600 text-white font-bold text-[13px] py-3 hover:bg-rose-700">Hapus Semua Data &amp; Mulai Kosong</button>
            </div>
          </div>
          <div class="card p-6 lg:col-span-2">
            <h3 class="font-display font-extrabold text-lg">Backup &amp; Pulihkan Data Akun Ini</h3>
            <p class="text-[13px] text-slate-500 mt-1">Unduh seluruh data akun yang sedang Anda pakai sebagai satu file backup, lalu pulihkan kapan saja — misalnya setelah pindah perangkat/server atau untuk berjaga-jaga. Backup hanya berisi data akun ini; memulihkannya hanya menimpa data akun ini, tidak menyentuh akun pengguna lain.</p>
            <div class="flex flex-wrap gap-3 mt-4">
              <button onclick="exportJSON()" class="btn-primary text-[13px]">⬇ Unduh Backup (.json)</button>
              <label class="btn-ghost text-[13px] cursor-pointer">⬆ Pulihkan dari Backup (.json)<input id="backupFileInput" type="file" accept=".json,application/json" class="hidden" onchange="importJSON(event)"></label>
            </div>
            <p class="text-[12px] text-slate-400 mt-3">File backup berisi seluruh data keuangan akun ini (rekening, transaksi, investasi, dividen, goal, anggaran) — simpan di tempat privat, jangan dibagikan ke publik.</p>
          </div>
          <div class="card p-6 lg:col-span-2">
            <h3 class="font-display font-extrabold text-lg">Tentang ArusKu</h3>
            <p class="text-sm text-slate-600 mt-3 leading-relaxed">Platform all-in-one untuk melacak kekayaan bersih: rekening bank Indonesia (BCA, Mandiri, BRI, BNI, CIMB Niaga, Danamon, Permata, Jenius, Jago, Blu, SeaBank, BSI), e-wallet (GoPay, OVO, DANA, ShopeePay, LinkAja), e-money (Mandiri e-Money, BRIZZI, TapCash), kartu kredit &amp; pinjaman, pemasukan/pengeluaran manual, anggaran per kategori, serta tracker investasi saham IDX, saham AS, reksa dana &amp; pasar uang, SBN, kripto, emas, dividend tracker dengan tampilan USD/Rupiah, dan pencairan investasi dengan realisasi laba/rugi. Data tersimpan di server lokal MVP (SQLite `data/arusk.db`, hanya di mesin Anda) saat dibuka lewat server, atau di localStorage browser saat dibuka langsung sebagai file.</p>
          </div>
        </div>
</section>

    </div>
    <footer class="text-center text-[12px] text-slate-400 pb-8 px-6">ArusKu · <span id="storageModeLabel">Data di browser (localStorage)</span> · Bukan nasihat investasi — lakukan riset sebelum berinvestasi</footer>
  </main>
</div>

<!-- ============ MODALS ============ -->
<div id="modalWrap" class="hidden fixed inset-0 z-50 modal-bg flex items-end sm:items-center justify-center p-0 sm:p-6" onclick="if(event.target===this)closeModals()">
  <div class="modal-box bg-white w-full sm:max-w-[620px] max-h-[94vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl">

    <!-- Transaction -->
    <form id="formTx" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveTx(event)">
      <div class="flex justify-between items-center mb-5"><h3 id="txModalTitle" class="font-display font-extrabold text-xl">Transaksi Baru</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div class="grid grid-cols-3 gap-2 mb-5" id="txTypeBtns">
        <button type="button" data-t="income" onclick="setTxType('income')" class="tx-type-btn rounded-xl py-3 font-bold text-sm border-2">↓ Pemasukan</button>
        <button type="button" data-t="expense" onclick="setTxType('expense')" class="tx-type-btn rounded-xl py-3 font-bold text-sm border-2">↑ Pengeluaran</button>
        <button type="button" data-t="transfer" onclick="setTxType('transfer')" class="tx-type-btn rounded-xl py-3 font-bold text-sm border-2">⇄ Transfer</button>
      </div>
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Nominal (Rp)</label><div id="txAmountBox" data-unit="IDR"></div>
        <input id="txAmount" inputmode="decimal" autocomplete="off" required class="input font-mono tabular-nums" placeholder="1.000.000" oninput="onMoneyInput('txAmount','IDR','txAmountUnit')">
        <div id="txAmountUnit" class="flex flex-wrap gap-1.5 mt-2"></div></div>
          <div><label class="label">Tanggal</label><input id="txDate" type="date" required class="input"></div>
        </div>
        <div id="txCatRow"><label class="label">Kategori</label><select id="txCategory" class="input"></select></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label" id="txAccLabel">Rekening</label><select id="txAccount" class="input"></select></div>
          <div id="txToRow" class="hidden"><label class="label">Ke Rekening Tujuan</label><select id="txToAccount" class="input"></select></div>
          <div id="txNoteWrap"><label class="label">Catatan</label><input id="txNote" class="input" placeholder="mis. Gaji bulanan, Kopi, Bensin…"></div>
        </div>
      </div>
      <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button class="btn-primary flex-1" id="txSaveBtn">Simpan Transaksi</button></div>
      <p class="text-[12px] text-slate-400 mt-3">Saldo rekening terkait akan otomatis diperbarui.</p>
    </form>

    <!-- Account -->
    <form id="formAccount" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveAccount(event)">
      <datalist id="providerList"></datalist><div class="flex justify-between items-center mb-5"><h3 id="accModalTitle" class="font-display font-extrabold text-xl">Tambah Rekening Manual</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Nama Rekening</label><input id="accName" required class="input" placeholder="mis. BCA Tahapan"></div>
          <div><label class="label">Penyedia / Bank</label><input id="accProvider" required class="input" list="providerList" placeholder="mis. BCA"></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Jenis</label><select id="accType" class="input"><option>Bank</option><option>E-Wallet</option><option>E-Money</option><option>Cash</option><option>Credit Card</option><option>Loan</option><option>Other</option></select></div>
          <div><label class="label">4 Digit Terakhir (opsional)</label><input id="accMasked" maxlength="4" class="input" placeholder="4821"></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label" id="accBalLabel">Saldo (Rp)</label><input id="accBalance" inputmode="decimal" autocomplete="off" required class="input font-mono tabular-nums" placeholder="0" oninput="onMoneyInput('accBalance','IDR','accBalUnit')">
          <div id="accBalUnit" class="flex flex-wrap gap-1.5 mt-2"></div></div>
          <div><label class="label">Warna Kartu</label><input id="accColor" type="color" class="input !p-1 h-[44px]" value="#0F766E"></div>
        </div>
        <div id="accLimitRow" class="hidden"><label class="label">Limit Kartu Kredit (Rp, opsional)</label><input id="accLimit" inputmode="decimal" autocomplete="off" class="input font-mono tabular-nums" placeholder="20.000.000" oninput="onMoneyInput('accLimit','IDR','accLimitUnit')">
          <div id="accLimitUnit" class="flex flex-wrap gap-1.5 mt-2"></div></div>
      </div>
      <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button class="btn-primary flex-1">Simpan Rekening</button></div>
    </form>

    <!-- Holding -->
    <form id="formHolding" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveHolding(event)">
      <div class="flex justify-between items-center mb-5"><h3 id="holdModalTitle" class="font-display font-extrabold text-xl">Tambah Investasi</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <datalist id="tickerList"></datalist>
      <datalist id="fundList">
        <option value="Sucorinvest Money Market Fund"></option>
        <option value="Manulife Dana Kas II"></option>
        <option value="Bareksa Pasar Uang"></option>
        <option value="Bibit Dana Pasar Uang"></option>
        <option value="CIMB Principal Money Market"></option>
        <option value="Investa Pasar Uang"></option>
        <option value="Syailendra Dana Kas"></option>
        <option value="Trimegah Kas Utama"></option>
        <option value="Majoris Pasar Uang Indonesia"></option>
        <option value="Danamas Stabil"></option>
      </datalist>
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label" id="holdTickerLabel">Kode / Ticker</label><input id="holdTicker" required class="input" list="tickerList" placeholder="BBCA / AAPL / BTC" oninput="suggestHolding()"></div>
          <div><label class="label">Kelas Aset</label><button type="button" class="text-[11px] font-bold text-teal-700 hover:underline float-right" onclick="openInstrumentCategory()">＋ Kategori Baru</button><select id="holdMarket" class="input" onchange="applyHoldingMode();suggestHolding()"><option>IDX</option><option>US</option><option>RDPU</option><option>RDPT</option><option>SBN</option><option>Crypto</option><option>Gold</option></select></div>
        </div>
        <div id="holdExistHint" class="hidden rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-[12px] text-amber-800"></div>
        <div id="holdModeInfo" class="hidden rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-[12px] text-slate-600"></div>
        <div><label class="label">Nama Aset</label><input id="holdName" required class="input" list="fundList" placeholder="mis. Bank Central Asia, Apple Inc., Sucorinvest Money Market" oninput="suggestHolding()"></div>
        <div id="holdDateRow" class="grid grid-cols-2 gap-3">
          <div><label class="label">Tanggal Beli</label><input id="holdDate" type="date" required class="input"></div>
          <div><label class="label">Catatan (opsional)</label><input id="holdNote" class="input" placeholder="mis. Beli saat koreksi, nabung rutin…"></div>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div><label class="label" id="holdQtyLabel">Jumlah Beli (lembar/unit/gram/koin)</label><input id="holdQty" type="number" step="any" min="0" required class="input" placeholder="100"></div>
          <div><label class="label">Mata Uang</label><select id="holdCurrency" class="input"><option>IDR</option><option>USD</option></select></div>
          <div><label class="label" id="holdPriceLabel">Harga Beli per Unit</label><input id="holdAvg" type="number" step="any" min="0" required class="input" placeholder="0"></div>
        </div>
        <div id="holdCurrentRow"><label class="label" id="holdCurrentLabel">Harga Terkini per Unit</label><input id="holdCurrent" type="number" step="any" min="0" required class="input" placeholder="0"><p class="text-[12px] text-slate-400 mt-1">Saham AS isi USD, IDX isi Rp. Setelah tersimpan, klik “Ambil Harga Real-Time” di halaman Investasi untuk menarik harga terbaru dari internet. Reksa dana/pasar uang isi NAB manual.</p></div>
      </div>
      <div id="holdFeeRow"><label class="label" id="holdFeeLabel">Biaya / Fee Beli</label><input id="holdFee" type="number" step="any" min="0" class="input" value="0"></div>
        <label id="holdCreateTxRow" class="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 cursor-pointer hover:border-teal-500">
          <input id="holdCreateTx" type="checkbox" class="w-4 h-4 accent-teal-700" onchange="applyHoldingMode()">
          <span class="text-[13px]"><b>Bayar dari rekening</b> (Transaksi: kategori Investasi)</span>
        </label>
        <div id="holdAccountRow" style="display:none"><label class="label">Dibayar dari Rekening</label><select id="holdAccount" class="input"></select></div>
        <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button id="holdSaveBtn" class="btn-primary flex-1">Simpan Pembelian</button></div>
    </form>

    <!-- Investment transaction (edit buy) -->
    <form id="formInvestTx" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveInvestTxEdit(event)">
      <div class="flex justify-between items-center mb-5"><h3 id="invTxModalTitle" class="font-display font-extrabold text-xl">Ubah Transaksi Beli</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div class="space-y-4">
        <div id="invTxInfo" class="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-[12px] text-slate-600"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Tanggal Beli</label><input id="invTxDate" type="date" required class="input"></div>
          <div><label class="label">Catatan (opsional)</label><input id="invTxNote" class="input"></div>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div><label class="label">Jumlah (lembar)</label><input id="invTxQty" type="number" step="any" min="0" required class="input" oninput="recalcInvTxPreview()"></div>
          <div><label class="label" id="invTxPriceLabel">Harga Beli per Unit</label><input id="invTxPrice" type="number" step="any" min="0" required class="input" oninput="recalcInvTxPreview()"></div>
          <div><label class="label" id="invTxFeeLabel">Fee</label><input id="invTxFee" type="number" step="any" min="0" class="input" oninput="recalcInvTxPreview()"></div>
        </div>
        <div id="invTxPreview" class="rounded-2xl bg-teal-50 border border-teal-100 px-4 py-3 text-[13px] text-slate-600"></div>
        <label class="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 cursor-pointer hover:border-teal-500">
          <input id="invTxCreateTx" type="checkbox" class="w-4 h-4 accent-teal-700" onchange="$('invTxAccountRow').style.display=this.checked?'block':'none'">
          <span class="text-[13px]"><b>Bayar dari rekening</b> (Transaksi: kategori Investasi)</span>
        </label>
        <div id="invTxAccountRow" style="display:none"><label class="label">Dibayar dari Rekening</label><select id="invTxAccount" class="input"></select></div>
      </div>
      <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button class="btn-primary flex-1">Simpan &amp; Hitung Ulang</button></div>
    </form>

    <!-- Liquidation / Pencairan -->
    <form id="formLiquidation" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveLiquidation(event)">
      <div class="flex justify-between items-center mb-5"><h3 id="liqModalTitle" class="font-display font-extrabold text-xl">Cairkan / Jual Investasi</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div class="space-y-4">
        <div><label class="label">Investasi yang Dicairkan</label><select id="liqHolding" class="input" onchange="onLiqHoldingChange()"></select>
        <div id="liqInfo" class="text-[12px] text-slate-500 mt-2"></div></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Jumlah Dijual (lembar/unit/gram)</label>
            <div class="flex gap-2"><input id="liqQty" type="number" step="any" min="0" required class="input" placeholder="0" oninput="recalcLiqPreview()"><button type="button" onclick="setLiqAllQty()" class="btn-ghost text-[12px] !px-3 flex-shrink-0">Semua</button></div></div>
          <div><label class="label">Tanggal Pencairan</label><input id="liqDate" type="date" required class="input"></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label" id="liqPriceLabel">Harga Jual per Unit</label><input id="liqPrice" type="number" step="any" min="0" required class="input" placeholder="0" oninput="recalcLiqPreview()"></div>
          <div><label class="label" id="liqFeeLabel">Biaya / Fee Transaksi</label><input id="liqFee" type="number" step="any" min="0" class="input" value="0" oninput="recalcLiqPreview()"></div>
        </div>
        <div><label class="label">Catatan (opsional)</label><input id="liqNote" class="input" placeholder="mis. Butuh dana untuk renovasi, rebalancing…"></div>
        <div id="liqPreview" class="rounded-2xl bg-teal-50 border border-teal-100 px-4 py-3 text-[13px] text-slate-600"></div>
        <label class="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 cursor-pointer hover:border-teal-500">
          <input id="liqCreateTx" type="checkbox" class="w-4 h-4 accent-teal-700" onchange="onLiqHoldingChange(true)">
          <span class="text-[13px]"><b>Uang hasil pencairan masuk ke rekening</b> (Transaksi: kategori Pencairan Investasi · dividen USD dikonversi ke Rp dengan kurs saat ini)</span>
        </label>
        <div id="liqAccountRow" style="display:none"><label class="label">Masuk ke Rekening</label><select id="liqAccount" class="input"></select></div>
      </div>
      <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button id="liqSaveBtn" class="btn-primary flex-1">Cairkan Sekarang</button></div>
    </form>

    <!-- Instrument Category -->
    <form id="formInstrumentCat" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveInstrumentCategory(event)">
      <div class="flex justify-between items-center mb-5"><h3 id="instCatModalTitle" class="font-display font-extrabold text-xl">Tambah Kategori Instrumen</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div class="space-y-4">
        <div><label class="label">Nama Kategori</label><input id="instCatName" required class="input" placeholder="mis. Obligasi Korporasi, REITs, Private Equity, Efek Syariah…"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Label Tampilan (opsional)</label><input id="instCatLabel" class="input" placeholder="mis. Obligasi Korporasi"></div>
          <div><label class="label">Warna</label><input id="instCatColor" type="color" class="input !p-1 h-[44px]" value="#0F766E"></div>
        </div>
        <label class="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 cursor-pointer hover:border-teal-500">
          <input id="instCatNoTicker" type="checkbox" class="w-4 h-4 accent-teal-700">
          <span class="text-[13px]"><b>Tanpa Ticker</b> — identitas investasi memakai nama produk (seperti RDPU/RDPT, cocok untuk reksa dana, dana kelolaan, obligasi tanpa kode)</span>
        </label>
        <label class="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 cursor-pointer hover:border-teal-500">
          <input id="instCatManualPrice" type="checkbox" class="w-4 h-4 accent-teal-700" checked>
          <span class="text-[13px]"><b>Harga Manual (tidak diambil online)</b> — harga/NAB diisi sendiri (aktif otomatis untuk RDPU/RDPT/SBN)</span>
        </label>
      </div>
      <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button class="btn-primary flex-1">Simpan Kategori</button></div>
    </form>

    <!-- Investment Goal -->
    <form id="formGoal" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveGoal(event)">
      <div class="flex justify-between items-center mb-5"><h3 id="goalModalTitle" class="font-display font-extrabold text-xl">Tambah Goal Investasi</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div class="space-y-4">
        <div><label class="label">Nama Goal</label><input id="goalName" required class="input" placeholder="mis. Dana Darurat, Pensiun, DP Rumah…"></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Target (Rp)</label><input id="goalTarget" type="number" min="0" step="any" class="input" placeholder="50.000.000"></div>
          <div><label class="label">Deadline (opsional)</label><input id="goalDeadline" type="date" class="input"></div>
        </div>
        <div class="grid grid-cols-3 gap-3 items-end">
          <div><label class="label">Warna</label><input id="goalColor" type="color" class="input !p-1 h-[44px]" value="#0F766E"></div>
          <div class="col-span-2"><label class="label">Catatan (opsional)</label><input id="goalNote" class="input" placeholder="mis. 6× pengeluaran bulanan"></div>
        </div>
      </div>
      <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button class="btn-primary flex-1">Simpan Goal</button></div>
    </form>

    <!-- Goal allocation per holding -->
    <form id="formAllocation" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveAllocation(event)">
      <div class="flex justify-between items-center mb-5"><h3 id="allocModalTitle" class="font-display font-extrabold text-xl">Atur Alokasi Goal</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div class="space-y-4">
        <div><label class="label">Investasi</label><select id="allocHolding" class="input" onchange="loadAllocRows()"></select>
        <div id="allocInfo" class="text-[12px] text-slate-500 mt-2"></div></div>
        <div class="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3">
          <span class="text-[12px] font-semibold text-slate-500">Alokasikan semua sisa ke:</span>
          <select id="allocAllGoal" class="input !w-[190px]"></select>
          <button type="button" class="btn-ghost text-[12px] !py-2" onclick="allocAllToGoal()">Semua → Goal Ini</button>
        </div>
        <div id="allocGoalRows" class="space-y-2"></div>
        <div id="allocPreview" class="rounded-2xl bg-teal-50 border border-teal-100 px-4 py-3 text-[13px] text-slate-600"></div>
        <p class="text-[12px] text-slate-400">Isi jumlah (lembar/unit/gram) per goal. Kosong/0 = tidak dialokasikan. Sisa yang belum diisi tetap “belum teralokasi”.</p>
      </div>
      <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button class="btn-primary flex-1">Simpan Alokasi</button></div>
    </form>

    <!-- Change password -->
    <form id="formChangePass" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveChangePassword(event)">
      <div class="flex justify-between items-center mb-5"><h3 class="font-display font-extrabold text-xl">Ganti Password</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div id="pwForceNote" class="hidden rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-[13px] text-amber-800 mb-4">Ini login pertama Anda dengan password sementara — wajib mengganti password sebelum melanjutkan. File password awal akan terhapus otomatis.</div>
      <div id="pwError" class="hidden mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-semibold px-4 py-3"></div>
      <div class="space-y-4">
        <div><label class="label">Password Saat Ini</label><div class="relative"><input id="pwCurrent" type="password" class="input !pr-11" autocomplete="current-password" required><button type="button" onclick="togglePwVisibility(this)" aria-label="Tampilkan password" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"><svg class="eye-on w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-off w-5 h-5 hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button></div></div>
        <div><label class="label">Password Baru (min. 8 karakter)</label><div class="relative"><input id="pwNew" type="password" class="input !pr-11" autocomplete="new-password" required><button type="button" onclick="togglePwVisibility(this)" aria-label="Tampilkan password" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"><svg class="eye-on w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-off w-5 h-5 hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button></div></div>
        <div><label class="label">Ulangi Password Baru</label><div class="relative"><input id="pwNew2" type="password" class="input !pr-11" autocomplete="new-password" required><button type="button" onclick="togglePwVisibility(this)" aria-label="Tampilkan password" class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"><svg class="eye-on w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><svg class="eye-off w-5 h-5 hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></button></div></div>
      </div>
      <div class="flex gap-3 mt-7">
        <button type="button" id="pwCancelBtn" onclick="closeModals()" class="btn-ghost flex-1">Batal</button>
        <button type="button" onclick="doLogout()" class="btn-ghost flex-1 !text-rose-600">Keluar</button>
        <button class="btn-primary flex-1">Simpan Password</button>
      </div>
    </form>

    <!-- Dividend -->
    <form id="formDividend" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveDividend(event)">
      <div class="flex justify-between items-center mb-5"><h3 id="divModalTitle" class="font-display font-extrabold text-xl">Catat Dividen</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div class="space-y-4">
        <div><label class="label">Aset Pembagi Dividen</label><select id="divHolding" class="input" onchange="onDivAssetChange()"></select></div>
        <div id="divManualRow" class="grid grid-cols-3 gap-3" style="display:none">
          <div><label class="label">Ticker</label><input id="divTickerManual" class="input" placeholder="mis. BBCA"></div>
          <div><label class="label">Nama Aset</label><input id="divNameManual" class="input" placeholder="Nama perusahaan"></div>
          <div><label class="label">Mata Uang</label><select id="divCurrencyManual" class="input" onchange="onDivAssetChange(true)"><option>IDR</option><option>USD</option></select></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Tanggal Dibayar</label><input id="divDate" type="date" required class="input"></div>
          <div><label class="label">Catatan (opsional)</label><input id="divNote" class="input" placeholder="mis. Dividen kuartalan, interim…"></div>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div><label class="label" id="divPerShareLabel">Dividen per Lembar</label><input id="divPerShare" type="number" step="any" min="0" required class="input" placeholder="0.26 / 250" oninput="recalcDivPreview()"></div>
          <div><label class="label">Jumlah Saham (lembar)</label><input id="divShares" type="number" step="any" min="0" required class="input" placeholder="10" oninput="recalcDivPreview()"></div>
          <div><label class="label">Pajak Dividen (%)</label><input id="divTaxPct" type="number" step="any" min="0" max="100" class="input" value="0" oninput="recalcDivPreview()"><p class="text-[11px] text-slate-400 mt-1">Bawaan: IDX 10% · AS 30%</p></div>
        </div>
        <div id="divPreview" class="rounded-2xl bg-teal-50 border border-teal-100 px-4 py-3 text-[13px] text-slate-600"></div>
        <label class="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 cursor-pointer hover:border-teal-500">
          <input id="divCreateTx" type="checkbox" class="w-4 h-4 accent-teal-700" onchange="onDivAssetChange(true)">
          <span class="text-[13px]"><b>Catatkan sebagai pemasukan</b> di Transaksi (kategori Dividen &amp; Bunga, nominal net setelah pajak — dividen USD dikonversi ke Rp dengan kurs saat ini)</span>
        </label>
        <div id="divAccountRow" style="display:none"><label class="label">Masuk ke Rekening</label><select id="divAccount" class="input"></select></div>
      </div>
      <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button class="btn-primary flex-1">Simpan Dividen</button></div>
    </form>

    <!-- Budget -->
    <form id="formBudget" class="modal-pane p-6 lg:p-8 hidden" onsubmit="return saveBudget(event)">
      <div class="flex justify-between items-center mb-5"><h3 class="font-display font-extrabold text-xl">Atur Anggaran Bulanan</h3><button type="button" onclick="closeModals()" class="text-2xl text-slate-400 hover:text-slate-700 leading-none">×</button></div>
      <div class="space-y-4">
        <div><label class="label">Kategori Pengeluaran</label><select id="budCategory" class="input"></select></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="label">Limit per Bulan (Rp)</label><input id="budAmount" type="number" min="0" required class="input" placeholder="3.000.000"></div>
          <div><label class="label">Bulan</label><input id="budMonth" type="month" required class="input"></div>
        </div>
      </div>
      <div class="flex gap-3 mt-7"><button type="button" onclick="closeModals()" class="btn-ghost flex-1">Batal</button><button class="btn-primary flex-1">Simpan Anggaran</button></div>
    </form>

  </div>
</div>

<div id="toasts" class="fixed bottom-5 right-5 z-[60] space-y-2 w-[330px] max-w-[92vw]"></div>

</template>
