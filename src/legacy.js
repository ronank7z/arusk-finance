import Chart from 'chart.js/auto';
/* ================= HELPERS ================= */
const $=id=>document.getElementById(id);
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtIDR=n=>'Rp '+(Number(n)||0).toLocaleString('id-ID',{minimumFractionDigits:0,maximumFractionDigits:2});
const fmtShort=n=>{n=Number(n)||0;const a=Math.abs(n);if(a>=1e9)return 'Rp '+(n/1e9).toLocaleString('id-ID',{maximumFractionDigits:2})+' M';if(a>=1e6)return 'Rp '+(n/1e6).toLocaleString('id-ID',{maximumFractionDigits:1})+' jt';if(a>=1e3)return 'Rp '+Math.round(n/1e3).toLocaleString('id-ID')+' rb';return fmtIDR(n)};
const fmtUSD=n=>'$'+Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
const fmtNum=n=>Number(n).toLocaleString('id-ID',{maximumFractionDigits:4});
const todayISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const calMonthKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
const isoDateStr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const cycleStartDay=()=>{const n=Number(state&&state.settings&&state.settings.cycleStartDay);return Number.isInteger(n)&&n>=1&&n<=28?n:1};
const cycleRange=key=>{
  const p=String(key||calMonthKey()).split('-');const y=Number(p[0]),m=Number(p[1])||1,day=cycleStartDay();
  const fromD=new Date(y,m-1,day),toD=new Date(y,m,day-1); // day=1 -> new Date(y,m,0) = akhir bulan berjalan
  return {from:isoDateStr(fromD),to:isoDateStr(toD)};
};
const cycleKey=d=>{
  const dt=typeof d==='string'?new Date(d+'T00:00:00'):(d||new Date());
  const effective=dt.getDate()<cycleStartDay()?new Date(dt.getFullYear(),dt.getMonth()-1,1):dt;
  return calMonthKey(effective);
};
const monthKey=(d=new Date())=>cycleKey(d);
const daysAgoISO=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const fmtDate=iso=>{try{return new Date(iso+'T00:00:00').toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}catch(e){return iso}};
const fmtMonth=key=>{
  try{
    if(cycleStartDay()===1)return new Date(key+'-01T00:00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'});
    const r=cycleRange(key);const a=new Date(r.from+'T00:00:00'),b=new Date(r.to+'T00:00:00');
    return a.toLocaleDateString('id-ID',{day:'numeric',month:'short'})+' – '+b.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
  }catch(e){return key}
};
const fmtCycle=key=>{
  try{
    if(cycleStartDay()===1)return new Date(key+'-01T00:00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'});
    const r=cycleRange(key);const a=new Date(r.from+'T00:00:00'),b=new Date(r.to+'T00:00:00');
    return a.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})+' – '+b.toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
  }catch(e){return key}
};
const pct=(a,b)=>b?Math.round(a/b*100):0;
const DEFAULT_MARKETS=['IDX','US','RDPU','RDPT','SBN','Crypto','Gold'];
const DEFAULT_MARKET_LABELS={IDX:'Saham IDX 🇮🇩',US:'Saham AS 🇺🇸',RDPU:'RDPU (Pasar Uang)',RDPT:'RDPT (Pendapatan Tetap)',SBN:'SBN / Obligasi',Crypto:'Kripto',Gold:'Emas'};
const DEFAULT_MARKET_COLORS={IDX:'#1D4ED8',US:'#7C3AED',RDPU:'#0D9488',RDPT:'#0284C7',SBN:'#DB2777',Crypto:'#F59E0B',Gold:'#CA8A04'};
const NO_TICKER_MARKETS=['RDPU','RDPT'];
function holdCode(o){if(o&&o.ticker)return o.ticker;const w=((o&&o.name)||'').trim().split(/\s+/).filter(Boolean);return w.length?w.map(x=>x[0]).join('').toUpperCase().slice(0,5):'—'}
const normName=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
/* --- Dividend display currency: USD default (US stocks native), IDR = converted at CURRENT rate --- */
const divCur=()=>state.settings.divCurrency||'USD';
function toDisplay(amt,currency){const d=divCur();if(currency===d)return amt;if(currency==='USD'&&d==='IDR')return amt*rate();if(currency==='IDR'&&d==='USD')return amt/rate();return amt}
const fmtDisp=(amt,currency)=>divCur()==='IDR'?fmtIDR(toDisplay(amt,currency)):fmtUSD(toDisplay(amt,currency));
const fmtNative=(amt,currency)=>currency==='USD'?fmtUSD(amt):fmtIDR(amt);
function fmtShortDisp(v){if(divCur()==='IDR')return fmtShort(v);const a=Math.abs(v);if(a>=1e6)return '$'+(v/1e6).toLocaleString('id-ID',{maximumFractionDigits:2})+' jt';if(a>=1e3)return '$'+(v/1e3).toLocaleString('id-ID',{maximumFractionDigits:1})+' rb';return fmtUSD(v)}
const divGross=d=>d.perShare*d.shares;
const divTax=d=>divGross(d)*(Math.max(0,Math.min(100,d.taxPct||0)))/100;
const divNet=d=>divGross(d)-divTax(d);
function toast(msg,ok=true){const t=document.createElement('div');t.className='toast rounded-2xl px-5 py-4 shadow-xl text-sm font-semibold text-white '+(ok?'bg-[#0F172A]':'bg-rose-600');t.innerHTML=msg;$('toasts').appendChild(t);setTimeout(()=>{t.style.opacity='0';t.style.transition='.3s';setTimeout(()=>t.remove(),320)},3400)}

/* --- Merge duplicate tickers (same market+ticker) into one position & build opening ledger from pre-ledger data --- */
function migrateInvestments(){
  if(!state.settings)state.settings={userName:'Pengguna',usdRate:16200,budgetMonth:monthKey(),divCurrency:'USD'};
  if(!state.settings.divCurrency)state.settings.divCurrency='USD';
  if(!Array.isArray(state.holdings))state.holdings=[];
  if(!Array.isArray(state.dividends))state.dividends=[];
  if(!Array.isArray(state.liquidations))state.liquidations=[];
  const byKey={},remap={};
  state.holdings.forEach(hh=>{
    hh.ticker=(hh.ticker||'').trim().toUpperCase();
    const key=(hh.market||'')+'|'+(hh.ticker?hh.ticker:('nama:'+normName(hh.name)));
    if(byKey[key]){const m=byKey[key];const tq=m.quantity+hh.quantity;if(tq>0)m.avgPrice=(m.quantity*m.avgPrice+hh.quantity*hh.avgPrice)/tq;m.quantity=tq;if(!m.currentPrice)m.currentPrice=hh.currentPrice;remap[hh.id]=m.id}
    else byKey[key]=hh;
  });
  if(Object.keys(remap).length){
    state.holdings=Object.values(byKey);
    state.dividends.forEach(d=>{if(remap[d.holdingId])d.holdingId=remap[d.holdingId]});
    state.liquidations.forEach(l=>{if(remap[l.holdingId])l.holdingId=remap[l.holdingId]});
  }
  if(!Array.isArray(state.investTx)){
    state.investTx=[];let seq=1;
    state.holdings.forEach(hh=>{
      const liqs=state.liquidations.filter(l=>l.holdingId===hh.id);
      const sold=liqs.reduce((s,l)=>s+l.quantity,0);
      const firstLiq=liqs.slice().sort((a,b)=>a.date.localeCompare(b.date))[0];
      state.investTx.push({id:uid(),seq:seq++,holdingId:hh.id,ticker:hh.ticker,name:hh.name,market:hh.market,currency:hh.currency,type:'buy',qty:Number((hh.quantity+sold).toFixed(8)),price:hh.avgPrice,fee:0,date:firstLiq?firstLiq.date:todayISO(),note:'Saldo awal (sebelum pencatatan transaksi)',txId:null,accountId:null,liquidationId:null});
    });
    state.liquidations.forEach(l=>{
      state.investTx.push({id:uid(),seq:seq++,holdingId:l.holdingId,ticker:l.ticker,name:l.name,market:l.market,currency:l.currency,type:'sell',qty:l.quantity,price:l.salePrice,fee:l.fee||0,date:l.date,note:l.note||'Pencairan',txId:l.txId||null,accountId:l.accountId||null,liquidationId:l.id});
    });
    state.investSeq=seq;
  }
  if(!state.investSeq)state.investSeq=state.investTx.length+1;
}
/* ================= CONSTANTS ================= */
const PROVIDERS=[
 {name:'BCA',type:'Bank',color:'#1D4ED8',desc:'Tahapan · Blue · TabunganKu'},
 {name:'Bank Mandiri',type:'Bank',color:'#075985',desc:'Livin · Tabungan'},
 {name:'BRI',type:'Bank',color:'#B45309',desc:'BritAma · Simpedes · BRImo'},
 {name:'BNI',type:'Bank',color:'#EA580C',desc:'BNI Taplus · wondr'},
 {name:'CIMB Niaga',type:'Bank',color:'#B91C1C',desc:'OCTO · Nyala'},
 {name:'Danamon',type:'Bank',color:'#D97706',desc:'Danamon Lebih'},
 {name:'PermataBank',type:'Bank',color:'#6D28D9',desc:'PermataMobile X'},
 {name:'BSI',type:'Bank',color:'#047857',desc:'BSI Mobile · Syariah'},
 {name:'OCBC',type:'Bank',color:'#DC2626',desc:'OCBC Mobile'},
 {name:'Jago',type:'Bank',color:'#111827',desc:'Bank Jago · Kantong'},
 {name:'Jenius',type:'Bank',color:'#0D9488',desc:'Jenius · Flexi Saver'},
 {name:'Blu BCA',type:'Bank',color:'#2563EB',desc:'Blu by BCA Digital'},
 {name:'SeaBank',type:'Bank',color:'#F59E0B',desc:'SeaBank Indonesia'},
 {name:'GoPay',type:'E-Wallet',color:'#0284C7',desc:'GoPay · GoTo Financial'},
 {name:'OVO',type:'E-Wallet',color:'#7C3AED',desc:'OVO Cash & Points'},
 {name:'DANA',type:'E-Wallet',color:'#0284C7',desc:'DANA Dompet Digital'},
 {name:'ShopeePay',type:'E-Wallet',color:'#EE4D2D',desc:'ShopeePay'},
 {name:'LinkAja',type:'E-Wallet',color:'#DC2626',desc:'LinkAja'},
 {name:'Mandiri e-Money',type:'E-Money',color:'#075985',desc:'e-Money Mandiri'},
 {name:'BRIZZI',type:'E-Money',color:'#B45309',desc:'BRIZZI BRI'},
 {name:'TapCash BNI',type:'E-Money',color:'#EA580C',desc:'TapCash BNI'},
 {name:'Tunai (Cash)',type:'Cash',color:'#059669',desc:'Uang tunai fisik'},
];
const TICKERS=[
 {t:'BBCA',n:'Bank Central Asia',m:'IDX',p:10250,c:'IDR'},{t:'BBRI',n:'Bank Rakyat Indonesia',m:'IDX',p:4890,c:'IDR'},
 {t:'BMRI',n:'Bank Mandiri',m:'IDX',p:5980,c:'IDR'},{t:'BBNI',n:'Bank Negara Indonesia',m:'IDX',p:4520,c:'IDR'},
 {t:'TLKM',n:'Telkom Indonesia',m:'IDX',p:2940,c:'IDR'},{t:'GOTO',n:'GoTo Gojek Tokopedia',m:'IDX',p:64,c:'IDR'},
 {t:'ANTM',n:'Aneka Tambang',m:'IDX',p:1820,c:'IDR'},{t:'ICBP',n:'Indofood CBP',m:'IDX',p:10475,c:'IDR'},
 {t:'INDF',n:'Indofood Sukses Makmur',m:'IDX',p:6850,c:'IDR'},{t:'UNVR',n:'Unilever Indonesia',m:'IDX',p:2110,c:'IDR'},
 {t:'KLBF',n:'Kalbe Farma',m:'IDX',p:1485,c:'IDR'},{t:'ITMG',n:'Indo Tambangraya Megah',m:'IDX',p:25400,c:'IDR'},
 {t:'PTBA',n:'Bukit Asam',m:'IDX',p:2680,c:'IDR'},{t:'MEDC',n:'Medco Energi',m:'IDX',p:1315,c:'IDR'},
 {t:'BRIS',n:'Bank Syariah Indonesia',m:'IDX',p:2310,c:'IDR'},{t:'ARTO',n:'Bank Jago',m:'IDX',p:1185,c:'IDR'},
 {t:'AAPL',n:'Apple Inc.',m:'US',p:242,c:'USD'},{t:'MSFT',n:'Microsoft Corp.',m:'US',p:432,c:'USD'},
 {t:'NVDA',n:'NVIDIA Corp.',m:'US',p:141,c:'USD'},{t:'AMZN',n:'Amazon.com Inc.',m:'US',p:205,c:'USD'},
 {t:'GOOGL',n:'Alphabet Inc. (Google)',m:'US',p:176,c:'USD'},{t:'META',n:'Meta Platforms',m:'US',p:585,c:'USD'},
 {t:'TSLA',n:'Tesla Inc.',m:'US',p:248,c:'USD'},{t:'VOO',n:'Vanguard S&P 500 ETF',m:'US',p:538,c:'USD'},
 {t:'QQQ',n:'Invesco QQQ Trust',m:'US',p:512,c:'USD'},{t:'SPY',n:'SPDR S&P 500 ETF',m:'US',p:592,c:'USD'},
 {t:'BTC',n:'Bitcoin',m:'Crypto',p:1570000000,c:'IDR'},{t:'ETH',n:'Ethereum',m:'Crypto',p:56500000,c:'IDR'},
 {t:'SOL',n:'Solana',m:'Crypto',p:3420000,c:'IDR'},
 {t:'EMAS',n:'Emas Antam (per gram)',m:'Gold',p:1560000,c:'IDR'},
];
const LIABILITY_TYPES=['Credit Card','Loan'];
const CAT_COLORS=['#0F766E','#2563EB','#D97706','#DC2626','#7C3AED','#059669','#DB2777','#EA580C','#0891B2','#65A30D'];

/* ================= FRESH STATE (empty accounts/tx/investments, default categories) ================= */
function freshState(){
  const now=monthKey();
  const cats=[
    ['Gaji & Upah','income','#059669'],['Freelance & Proyek','income','#0D9488'],['Bisnis & Online','income','#2563EB'],['Dividen & Bunga','income','#D97706'],['Pemasukan Lainnya','income','#64748B'],
    ['Makanan & Minuman','expense','#EA580C'],['Transport & Bahan Bakar','expense','#2563EB'],['Belanja & Fashion','expense','#DB2777'],['Tagihan & Utilitas','expense','#D97706'],['Hiburan','expense','#7C3AED'],['Kesehatan','expense','#DC2626'],['Pendidikan','expense','#0891B2'],['Keluarga & Titipan','expense','#059669'],['Lainnya','expense','#64748B'],
  ].map((c,i)=>({id:'cat'+i,name:c[0],type:c[1],color:c[2]}));
  return {accounts:[],transactions:[],categories:cats,holdings:[],budgets:[],dividends:[],liquidations:[],investTx:[],investSeq:1,goals:[],allocations:[],settings:{userName:'Pengguna',usdRate:16200,cycleStartDay:1,budgetMonth:now,priceUpdatedAt:null,fxUpdatedAt:null}};
}
/* ================= STATE ================= */
const KEY='arusku_finance_v3';
let state;
try{const _raw=localStorage.getItem(KEY);state=_raw?JSON.parse(_raw):freshState()}catch(e){state=freshState()}
if(!state||typeof state!=='object'||Array.isArray(state))state=freshState();
let _serverMode=false,_saveTimer=null;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){} if(_serverMode){clearTimeout(_saveTimer);_saveTimer=setTimeout(()=>{fetch('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(state)}).catch(()=>{})},150)}}
save();
Object.defineProperty(window,'state',{get:()=>state,set:v=>{state=v},configurable:true});
if(!Array.isArray(state.dividends))state.dividends=[];
if(!Array.isArray(state.liquidations))state.liquidations=[];
if(!Array.isArray(state.goals))state.goals=[];
if(!Array.isArray(state.allocations))state.allocations=[];
if(!Array.isArray(state.instrumentCategories))state.instrumentCategories=[];
normalizeMarkets();
if(!state.settings.divCurrency)state.settings.divCurrency='USD';
const catById=id=>state.categories.find(c=>c.id===id);
const accById=id=>state.accounts.find(a=>a.id===id);
const holdById=id=>state.holdings.find(h=>h.id===id);
const isLiab=a=>LIABILITY_TYPES.includes(a.type);
const rate=()=>Number(state.settings.usdRate)||16200;
const holdValueIDR=h=>h.quantity*h.currentPrice*(h.currency==='USD'?rate():1);
const holdCostIDR=h=>h.quantity*h.avgPrice*(h.currency==='USD'?rate():1);
migrateInvestments();save();
function totals(){
  let assets=0,liab=0,bank=0,ewallet=0,cash=0,other=0;
  state.accounts.forEach(a=>{if(isLiab(a)){liab+=a.balance}else{assets+=a.balance;
    if(a.type==='Bank')bank+=a.balance; else if(a.type==='E-Wallet'||a.type==='E-Money')ewallet+=a.balance; else if(a.type==='Cash')cash+=a.balance; else other+=a.balance;}});
  const inv=state.holdings.reduce((s,h)=>s+holdValueIDR(h),0);
  const cost=state.holdings.reduce((s,h)=>s+holdCostIDR(h),0);
  return {assets,liab,bank,ewallet,cash,other,inv,cost,netWorth:assets+inv-liab};
}
function applyTx(tx,dir){ // dir = +1 apply, -1 reverse
  const adj=(accId,incomeLike)=>{const a=accById(accId);if(!a)return;const amt=incomeLike*dir;a.balance=isLiab(a)?Math.max(0,a.balance-amt):a.balance+amt};
  if(tx.type==='income')adj(tx.accountId,tx.amount);
  else if(tx.type==='expense')adj(tx.accountId,-tx.amount);
  else if(tx.type==='transfer'){adj(tx.accountId,-tx.amount);if(tx.toAccountId)adj(tx.toAccountId,tx.amount)}
}
function monthTx(key){const r=cycleRange(key);return state.transactions.filter(t=>t.date>=r.from&&t.date<=r.to)}
function monthSums(key){const txs=monthTx(key);return{income:txs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0),expense:txs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0),txs}}
function catSpent(catId,key){return monthTx(key).filter(t=>t.type==='expense'&&t.categoryId===catId).reduce((s,t)=>s+t.amount,0)}
function makeCycleList(endKey,n){
  const p=String(endKey||monthKey()).split('-');const y=Number(p[0]),m=Number(p[1])||1;const out=[];
  for(let i=n-1;i>=0;i--){const x=new Date(y,m-1-i,1);const k=calMonthKey(x);
    out.push({key:k,label:cycleStartDay()===1?x.toLocaleDateString('id-ID',{month:'short'}):cycleStartDay()+' '+x.toLocaleDateString('id-ID',{month:'short'}),full:fmtCycle(k)})}
  return out;
}
function last6(){return makeCycleList(monthKey(),6)}
function last6Ending(endKey){return makeCycleList(endKey,6)}
function dashCashShift(d){const cur=dashCashMonth||monthKey();const p=cur.split('-');const nd=new Date(Number(p[0]),Number(p[1])-1+d,1);let nk=nd.getFullYear()+'-'+String(nd.getMonth()+1).padStart(2,'0');if(nk>monthKey())nk=monthKey();dashCashMonth=nk;renderDashboard()}
function dashCashSet(v){dashCashMonth=v||monthKey();if(dashCashMonth>monthKey())dashCashMonth=monthKey();renderDashboard()}
function dashCashSetToday(){dashCashMonth=monthKey();renderDashboard()}

/* ================= NAV ================= */
const NAV=[
 ['dashboard','Ringkasan','<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>','Net worth, arus kas bulan ini, goal & alokasi aset'],
 ['cashflow','Arus Kas','<path d="M7 4L3 8l4 4"/><path d="M3 8h13"/><path d="M17 20l4-4-4-4"/><path d="M21 16H8"/>','Transaksi, anggaran bulanan & kategori'],
 ['assets','Aset','<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>','Rekening, investasi, dividen & goal investasi'],
 ['report','Laporan PDF','<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>','Ringkasan Siap Cetak / Kirim ke financial planner'],
 ['settings','Pengaturan','<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12a7 7 0 0 0 .1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.06-.4.1-.8.1-1.2z"/>','Profil, kurs, backup & tema'],
];

let currentPage='dashboard';
function buildNav(){
  $('mainNav').innerHTML=NAV.map(n=>`<button class="nav-btn ${currentPage===n[0]?'active':''}" onclick="go('${n[0]}')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${n[2]}</svg><span>${n[1]}</span></button>`).join('');
}
/* ================= SUB NAVIGATION ================= */
const SUBTABS={
  cashflow:[['transactions','Transaksi'],['budgets','Anggaran'],['categories','Kategori']],
  assets:[['accounts','Rekening'],['investments','Investasi'],['dividends','Dividen'],['goals','Goal']],
};
let subTab={cashflow:'transactions',assets:'accounts'};
function setSubTab(page,tab){
  subTab[page]=tab;
  document.querySelectorAll('#page-'+page+' .subpane').forEach(p=>p.classList.toggle('hidden',p.dataset.sub!==tab));
  document.querySelectorAll('#subnav-'+page+' button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  if(tab==='investments'||tab==='goals'){renderInvestments();renderGoals()}
  else if(tab==='dividends')renderDividends();
  else if(tab==='budgets')renderBudgets();
  else if(tab==='accounts')renderAccounts();
  else if(tab==='transactions')renderTransactions();
  else if(tab==='categories')renderCategories();
}
function goTab(page,tab){subTab[page]=tab;go(page)}
function renderSubNav(page){
  const el=$('subnav-'+page);if(!el)return;
  el.innerHTML=SUBTABS[page].map(([k,label])=>`<button data-tab="${k}" onclick="setSubTab('${page}','${k}')" class="subtab ${subTab[page]===k?'active':''}">${label}</button>`).join('');
}
function go(page){
  currentPage=page;buildNav();
  document.querySelectorAll('.page').forEach(p=>p.classList.add('hidden'));
  $('page-'+page).classList.remove('hidden');
  const meta=NAV.find(n=>n[0]===page);
  $('pageTitle').textContent=meta[1];$('pageSub').textContent=meta[3];
  if(SUBTABS[page]){renderSubNav(page);setSubTab(page,subTab[page])}
  renderAll();window.scrollTo({top:0,behavior:'smooth'});
}

/* ================= CHARTS ================= */
let charts={};
function makeChart(id,cfg){const el=$(id);if(!el)return;if(charts[id])charts[id].destroy();charts[id]=new Chart(el,cfg)}
Chart.defaults.font.family='Inter';Chart.defaults.font.size=11;Chart.defaults.color='#94A3B8';

/* ================= RENDER: DASHBOARD ================= */
function health(){
  const t=totals(),m=monthSums(monthKey());
  const saveRate=m.income?Math.max(0,(m.income-m.expense)/m.income):0;
  const debtRatio=(t.assets+t.inv)?t.liab/(t.assets+t.inv):0;
  const budgets=state.budgets.filter(b=>b.month===monthKey());
  const under=budgets.length?budgets.filter(b=>catSpent(b.categoryId,b.month)<=b.amount).length/budgets.length:0.5;
  const invPL=t.cost?(t.inv-t.cost)/t.cost:0;
  let score=40+saveRate*30+(1-Math.min(1,debtRatio*3))*15+under*10+Math.min(5,Math.max(-5,invPL*20));
  score=Math.max(5,Math.min(98,Math.round(score)));
  const label=score>=80?'Sangat Sehat':score>=65?'Sehat':score>=45?'Cukup Baik':'Perlu Perhatian';
  return{score,label,saveRate,debtRatio};
}
function renderDashboard(){
  const t=totals(),mk=(dashCashMonth&&dashCashMonth<=monthKey()?dashCashMonth:monthKey()),m=monthSums(mk),h=health();
  const net=m.income-m.expense;
  $('heroNetWorth').textContent=fmtIDR(t.netWorth);
  $('heroNetWorth').style.color=t.netWorth<0?'#FDA4AF':'';
  $('heroAssets').textContent=fmtShort(t.assets+t.inv);
  $('heroLiab').textContent=fmtShort(t.liab);
  $('heroDebtRatio').textContent=pct(t.liab,t.assets+t.inv)+'%';
  const _empty=!state.accounts.length&&!state.transactions.length&&!state.holdings.length;
  $('healthScore').textContent=_empty?'—':h.score;$('healthLabel').textContent=_empty?'Belum ada data':h.label;
  $('onboardBanner').classList.toggle('hidden',state.accounts.length>0);
  $('sideNetWorth').textContent=fmtShort(t.netWorth);
  $('sideNetWorth').style.color=t.netWorth<0?'#FDA4AF':'';
  $('sideNetWorthSub').textContent='dari '+state.accounts.length+' rekening · '+state.holdings.length+' investasi';
  $('sideUserName').textContent=state.settings.userName;$('sideAvatar').textContent=(state.settings.userName||'P')[0].toUpperCase();
  $('fxRateLabel').textContent='USD/IDR '+rate().toLocaleString('id-ID');
  $('dashMonthLabel').textContent=fmtMonth(mk);$('dashMonthLabel').title=fmtCycle(mk);
  const _isCurMonth=mk===monthKey();
  if($('dashCashTitle'))$('dashCashTitle').textContent=_isCurMonth?('Arus Kas Cycle Ini · '+fmtMonth(mk)):('Arus Kas · '+fmtMonth(mk));
  if($('dashCashMonth'))$('dashCashMonth').value=mk;
  if($('dashCashNext')){$('dashCashNext').disabled=_isCurMonth;$('dashCashNext').classList.toggle('opacity-40',_isCurMonth);$('dashCashNext').classList.toggle('pointer-events-none',_isCurMonth)}
  if($('dashCashBackWrap'))$('dashCashBackWrap').classList.toggle('hidden',_isCurMonth);
  const months=last6Ending(mk);
  const nwMonths=last6();
  const prev=monthSums(months[4].key);
  const delta=(m.income-m.expense)-(prev.income-prev.expense);
  $('heroNetWorthDelta').innerHTML=(net>=0?'▲ ':'▼ ')+fmtShort(net)+(_isCurMonth?' arus bersih bulan ini':' arus bersih '+fmtMonth(mk))+(prev.income||prev.expense?` <span class="text-slate-400">(${delta>=0?'+':'−'}${fmtShort(Math.abs(delta))} vs bulan sebelumnya)</span>`:'');
  $('heroNetWorthDelta').style.color=net<0?'#FDA4AF':'';
  $('sumIncome').textContent=fmtIDR(m.income);
  $('sumExpense').textContent=fmtIDR(m.expense);
  $('sumNet').textContent=(net>=0?'+':'−')+fmtShort(Math.abs(net));
  $('sumNet').className='font-display font-extrabold text-lg '+(net>=0?'text-emerald-600':'text-rose-600');
  $('sumSaveRate').textContent=pct(Math.max(0,net),m.income)+'% dari pemasukan';
  $('saveRateBar').style.width=Math.min(100,pct(Math.max(0,net),m.income))+'%';
  if($('dashCashIncSub'))$('dashCashIncSub').textContent=m.txs.filter(x=>x.type==='income').length+' transaksi masuk';
  if($('dashCashExpSub'))$('dashCashExpSub').textContent=m.txs.filter(x=>x.type==='expense').length+' transaksi keluar';
  if($('dashCashTopCat')){
    const _expByCat={};m.txs.filter(x=>x.type==='expense').forEach(x=>{const c=catById(x.categoryId);const n=c?c.name:'Lainnya';_expByCat[n]=(_expByCat[n]||0)+x.amount});
    const _top=Object.entries(_expByCat).sort((a,b)=>b[1]-a[1])[0];
    $('dashCashTopCat').textContent=_top?('Pengeluaran terbesar: '+_top[0]+' '+fmtShort(_top[1])):'Belum ada pengeluaran pada periode ini';
  }

  // networth trend approx: current minus future cashflow after each month-end
  const series=nwMonths.map((mo,i)=>{const after=nwMonths.slice(i+1).reduce((s,x)=>{const s2=monthSums(x.key);return s+(s2.income-s2.expense)},0);return t.netWorth-after});
  $('heroSparkLabel').textContent=fmtShort(series[0])+' → '+fmtShort(series[5]);
  makeChart('sparkChart',{type:'line',data:{labels:nwMonths.map(x=>x.label),datasets:[{data:series,borderColor:'#2DD4BF',backgroundColor:'rgba(45,212,191,.18)',fill:true,tension:.4,pointRadius:3,pointBackgroundColor:'#2DD4BF',borderWidth:2.5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>fmtIDR(c.parsed.y)}}},scales:{x:{grid:{display:false},border:{display:false},ticks:{color:'#7DD3C8'}},y:{display:false}}}});

  // cashflow
  makeChart('cashflowChart',{data:{labels:months.map(x=>x.label),datasets:[
    {type:'bar',label:'Masuk',data:months.map(x=>monthSums(x.key).income),backgroundColor:'#10B981',borderRadius:7,barPercentage:.55,categoryPercentage:.75},
    {type:'bar',label:'Keluar',data:months.map(x=>monthSums(x.key).expense),backgroundColor:'#F43F5E',borderRadius:7,barPercentage:.55,categoryPercentage:.75},
    {type:'line',label:'Bersih',data:months.map(x=>{const s=monthSums(x.key);return s.income-s.expense}),borderColor:'#0F766E',backgroundColor:'#0F766E',tension:.35,pointRadius:4,borderWidth:2.5}
  ]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+c.dataset.label+': '+fmtIDR(c.parsed.y)}}},scales:{x:{grid:{display:false}},y:{ticks:{callback:v=>fmtShort(v)}}}}});

  // allocation donut
  const alloc=[['Bank',t.bank,'#1D4ED8'],['E-Wallet & E-Money',t.ewallet,'#0D9488'],['Tunai',t.cash,'#65A30D'],['Investasi',t.inv,'#7C3AED'],['Lainnya',t.other,'#94A3B8']].filter(a=>a[1]>0);
  makeChart('allocChart',{type:'doughnut',data:{labels:alloc.map(a=>a[0]),datasets:[{data:alloc.map(a=>a[1]),backgroundColor:alloc.map(a=>a[2]),borderWidth:2,borderColor:'#fff',hoverOffset:6}]},options:{responsive:true,maintainAspectRatio:false,cutout:'68%',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+fmtShort(c.parsed)}}}}});
  const totAlloc=alloc.reduce((s,a)=>s+a[1],0)||1;
  $('allocLegend').innerHTML=alloc.map(a=>{const p=pct(a[1],totAlloc);return `<div class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full flex-shrink-0" style="background:${a[2]}"></span><span class="text-slate-600 truncate flex-1">${a[0]}</span><b>${p===0&&a[1]>0?'&lt;1':p}%</b></div>`}).join('')||'<span class="text-slate-400">Belum ada aset</span>';

  // accounts snapshot
  const sorted=[...state.accounts].sort((a,b)=>b.balance-a.balance);
  $('dashAccounts').innerHTML=sorted.slice(0,6).map(a=>`
    <div class="flex items-center gap-3">
      <span class="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-[13px] flex-shrink-0" style="background:${a.color}">${esc(a.provider||a.name).slice(0,2).toUpperCase()}</span>
      <div class="flex-1 min-w-0"><div class="font-semibold text-[14px] truncate">${esc(a.name)}</div><div class="text-[11px] text-slate-400">${esc(a.provider)}${a.masked?' •••• '+esc(a.masked):''} · ${a.type}${isLiab(a)?' · Utang':''}</div></div>
      <div class="text-right"><div class="font-bold text-[14px] ${isLiab(a)?'text-rose-600':''}">${isLiab(a)?'−':''}${fmtShort(a.balance)}</div></div>
    </div>`).join('')||'<p class="text-slate-400 text-sm">Belum ada rekening. Tambahkan rekening manual pertama Anda.</p>';

  // top holdings
  const top=[...state.holdings].map(h=>({h,v:holdValueIDR(h)})).sort((a,b)=>b.v-a.v).slice(0,5);
  $('dashHoldings').innerHTML=top.map(({h,v})=>{const pl=holdValueIDR(h)-holdCostIDR(h);const plp=holdCostIDR(h)?pl/holdCostIDR(h)*100:0;return`
    <div class="flex items-center gap-3"><span class="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center font-extrabold text-[11px] flex-shrink-0">${esc(holdCode(h))}</span>
    <div class="flex-1 min-w-0"><div class="font-semibold text-[14px] truncate">${esc(h.name)}</div><div class="text-[11px] text-slate-400">${esc(holdCode(h))} · ${esc(h.market)} · ${fmtNum(h.quantity)}</div></div>
    <div class="text-right"><div class="font-bold text-[14px]">${fmtShort(v)}</div><div class="text-[11px] font-bold ${pl>=0?'text-emerald-600':'text-rose-600'}">${pl>=0?'+':''}${plp.toFixed(1)}%</div></div></div>`}).join('')||'<p class="text-slate-400 text-sm">Belum ada investasi.</p>';

  // budgets snapshot
  const buds=state.budgets.filter(b=>b.month===mk);
  $('dashBudgets').innerHTML=buds.slice(0,5).map(b=>{const c=catById(b.categoryId);if(!c)return'';const spent=catSpent(b.categoryId,b.month);const p=Math.min(100,pct(spent,b.amount));const col=p>=90?'#E11D48':p>=75?'#F59E0B':'#0F766E';return`
    <div><div class="flex justify-between text-[13px] mb-1.5"><span class="font-semibold flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full" style="background:${c.color}"></span>${esc(c.name)}</span><span class="text-slate-500">${fmtShort(spent)} <span class="text-slate-300">/ ${fmtShort(b.amount)}</span></span></div>
    <div class="prog"><div style="width:${p}%;background:${col}"></div></div></div>`}).join('')||'<p class="text-slate-400 text-sm">Belum ada anggaran bulan ini. <button class="text-teal-700 font-bold" onclick="openBudget()">Atur sekarang</button></p>';

  // recent
  const recent=[...state.transactions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
  $('dashRecent').innerHTML=recent.map(txRowHTML).join('')||'<p class="text-slate-400 text-sm py-4">Belum ada transaksi.</p>';
  renderDashDividends();
  renderDashGoals();
}
function txRowHTML(t){
  const c=catById(t.categoryId);const a=accById(t.accountId);
  const isIn=t.type==='income';
  return `<div class="flex items-center gap-3 py-3">
    <span class="w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm flex-shrink-0 ${t.type==='transfer'?'bg-blue-50 text-blue-600':isIn?'bg-emerald-50 text-emerald-600':'bg-rose-50 text-rose-600'}">${t.type==='transfer'?'⇄':isIn?'↓':'↑'}</span>
    <div class="flex-1 min-w-0"><div class="font-semibold text-[13px] truncate">${esc(t.note||(c?c.name:'Transaksi'))}</div><div class="text-[11px] text-slate-400 truncate">${fmtDate(t.date)} · ${esc(a?a.name:'—')}${t.type==='transfer'&&accById(t.toAccountId)?' → '+esc(accById(t.toAccountId).name):''}</div></div>
    <div class="font-bold text-[13px] ${t.type==='transfer'?'text-blue-600':isIn?'text-emerald-600':'text-rose-600'}">${isIn?'+':t.type==='transfer'?'':'−'}${fmtShort(t.amount)}</div>
  </div>`;
}

/* ================= RENDER: ACCOUNTS ================= */
function renderAccounts(){
  const t=totals();
  const card=(label,val,sub,color)=>`<div class="card p-5"><div class="text-[11px] font-bold tracking-wide" style="color:${color}">${label}</div><div class="font-display font-extrabold text-xl lg:text-2xl mt-1">${fmtShort(val)}</div><div class="text-[12px] text-slate-400 mt-0.5">${sub}</div></div>`;
  $('accSummary').innerHTML=
    card('TOTAL SALDO BANK',t.bank,state.accounts.filter(a=>a.type==='Bank').length+' rekening bank','#1D4ED8')+
    card('E-WALLET & E-MONEY',t.ewallet,state.accounts.filter(a=>['E-Wallet','E-Money'].includes(a.type)).length+' dompet digital','#0D9488')+
    card('TUNAI & LAINNYA',t.cash+t.other,'Uang tunai fisik & lainnya','#65A30D')+
    card('TOTAL UTANG',t.liab,state.accounts.filter(isLiab).length+' kewajiban (kartu kredit/pinjaman)','#E11D48');

  const groups=['Bank','E-Wallet','E-Money','Cash','Credit Card','Loan','Other'];
  const labels={'Bank':'🏦 Rekening Bank','E-Wallet':'👛 E-Wallet','E-Money':'🎫 E-Money / Uang Elektronik','Cash':'💵 Tunai','Credit Card':'💳 Kartu Kredit (Utang)','Loan':'🏠 Pinjaman & Cicilan (Utang)','Other':'Lainnya'};
  $('accountsGroups').innerHTML=groups.map(g=>{
    const list=state.accounts.filter(a=>a.type===g);if(!list.length)return'';
    const sum=list.reduce((s,a)=>s+a.balance,0);
    return `<div><div class="flex items-center justify-between mb-3"><h3 class="font-display font-bold text-[16px]">${labels[g]||g}</h3><span class="text-sm font-bold ${LIABILITY_TYPES.includes(g)?'text-rose-600':'text-slate-600'}">${LIABILITY_TYPES.includes(g)?'−':''}${fmtIDR(sum)}</span></div>
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">${list.map(a=>{
      const util=a.creditLimit&&a.type==='Credit Card'?pct(a.balance,a.creditLimit):0;
      return `<div class="bank-card rounded-3xl overflow-hidden border border-slate-200 bg-white">
        <div class="p-5 text-white" style="background:linear-gradient(125deg,${a.color},${a.color}CC 60%,#0A1120 135%)">
          <div class="flex justify-between items-start"><div><div class="font-display font-extrabold">${esc(a.name)}</div><div class="text-[12px] opacity-80">${esc(a.provider)} · ${a.type}</div></div>
          <span class="badge bg-white/20 text-white">MANUAL</span></div>
          <div class="mt-5 text-[13px] tracking-[.2em] opacity-90">•••• •••• •••• ${esc(a.masked||'----')}</div>
          <div class="font-display text-2xl font-extrabold mt-1">${isLiab(a)?'− ':''}${fmtIDR(a.balance)}</div>
          ${a.creditLimit&&a.type==='Credit Card'?`<div class="mt-3"><div class="prog !bg-white/25"><div style="width:${Math.min(100,util)}%;background:#fff"></div></div><div class="text-[11px] opacity-85 mt-1">Terpakai ${util}% dari limit ${fmtShort(a.creditLimit)}</div></div>`:''}
        </div>
        <div class="px-4 py-3 flex items-center gap-2">
          <span class="text-[11px] text-slate-400 mr-auto">Dikelola manual</span>
          
          <button onclick="openAccount('${a.id}')" class="text-[12px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg px-3 py-1.5">Edit</button>
          <button onclick="deleteAccount('${a.id}')" class="text-[12px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg px-3 py-1.5">Hapus</button>
        </div>
      </div>`}).join('')}</div></div>`}).join('')||'<div class="card p-10 text-center text-slate-400">Belum ada rekening. Klik “Tambah Rekening Manual” untuk memulai.</div>';
}

/* ================= RENDER: TRANSACTIONS ================= */
function renderTransactions(){
  const selC=$('txCat'),selA=$('txAcc');
  const curC=selC.value,curA=selA.value;
  selC.innerHTML='<option value="">Semua Kategori</option>'+state.categories.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
  selA.innerHTML='<option value="">Semua Rekening</option>'+state.accounts.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('');
  selC.value=curC;selA.value=curA;
  if(!$('txMonth').value)$('txMonth').value=monthKey();
  const q=($('txQ').value||'').toLowerCase(),type=$('txType').value,cat=$('txCat').value,acc=$('txAcc').value,mo=$('txMonth').value;
  let list=[...state.transactions].sort((a,b)=>b.date.localeCompare(a.date));
  if(mo){const r=cycleRange(mo);list=list.filter(t=>t.date>=r.from&&t.date<=r.to)}
  if(type)list=list.filter(t=>t.type===type);
  if(cat)list=list.filter(t=>t.categoryId===cat);
  if(acc)list=list.filter(t=>t.accountId===acc||t.toAccountId===acc);
  if(q)list=list.filter(t=>{const c=catById(t.categoryId);const a=accById(t.accountId);return (t.note||'').toLowerCase().includes(q)||(c&&c.name.toLowerCase().includes(q))||(a&&a.name.toLowerCase().includes(q))});
  const inc=list.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const exp=list.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const card=(l,v,c)=>`<div class="card p-5"><div class="text-[11px] font-bold" style="color:${c}">${l}</div><div class="font-display font-extrabold text-xl mt-1">${fmtShort(v)}</div></div>`;
  $('txSummary').innerHTML=card('PEMASUKAN ('+(mo?fmtMonth(mo):'SEMUA')+')',inc,'#059669')+card('PENGELUARAN',exp,'#E11D48')+card('SALDO BERSIH',inc-exp,'#0F766E');
  $('txTable').innerHTML=list.map(t=>{
    const c=catById(t.categoryId),a=accById(t.accountId),to=accById(t.toAccountId);
    const isIn=t.type==='income';
    return `<tr class="hover:bg-slate-50/70">
      <td class="whitespace-nowrap text-slate-500 text-[13px]">${fmtDate(t.date)}</td>
      <td><div class="font-semibold">${esc(t.note||(c?c.name:'Transaksi'))}</div><div class="text-[12px] text-slate-400">${t.type==='transfer'?'Transfer antar rekening':isIn?'Pemasukan':'Pengeluaran'}</div></td>
      <td>${t.type==='transfer'?'<span class="badge bg-blue-50 text-blue-700">TRANSFER</span>':c?`<span class="badge" style="background:${c.color}18;color:${c.color}">● ${esc(c.name)}</span>`:'—'}</td>
      <td class="text-slate-600 text-[13px]">${esc(a?a.name:'(dihapus)')}${to?' → '+esc(to.name):''}</td>
      <td class="!text-right font-bold whitespace-nowrap ${t.type==='transfer'?'text-blue-600':isIn?'text-emerald-600':'text-rose-600'}">${isIn?'+':t.type==='transfer'?'':'−'}${fmtIDR(t.amount)}</td>
      <td class="!text-right whitespace-nowrap"><button onclick="openTx('${t.id}')" class="text-[12px] font-bold text-teal-700 hover:underline mr-2">Edit</button><button onclick="deleteTx('${t.id}')" class="text-[12px] font-bold text-rose-600 hover:underline">Hapus</button></td>
    </tr>`}).join('');
  $('txEmpty').classList.toggle('hidden',list.length>0);
}

/* ================= RENDER: BUDGETS ================= */
function renderBudgets(){
  const mk=$('budgetMonth').value||monthKey();
  if(!$('budgetMonth').value)$('budgetMonth').value=mk;
  state.settings.budgetMonth=mk;
  const buds=state.budgets.filter(b=>b.month===mk);
  const totalAmt=buds.reduce((s,b)=>s+b.amount,0);
  const totalSpent=buds.reduce((s,b)=>s+catSpent(b.categoryId,b.month),0);
  $('budgetOverallLabel').textContent='Total terpakai — '+fmtMonth(mk);
  $('budgetOverallVal').textContent=fmtShort(totalSpent)+' / '+fmtShort(totalAmt)+' ('+pct(totalSpent,totalAmt)+'%)';
  $('budgetOverallBar').style.width=Math.min(100,pct(totalSpent,totalAmt))+'%';
  $('budgetGrid').innerHTML=buds.map(b=>{
    const c=catById(b.categoryId);if(!c)return'';
    const spent=catSpent(b.categoryId,b.month),p=pct(spent,b.amount),left=b.amount-spent;
    const col=p>=100?'#E11D48':p>=85?'#F43F5E':p>=70?'#F59E0B':'#0F766E';
    const status=p>=100?'Melebihi anggaran!':p>=85?'Hampir habis':p>=70?'Waspada':'Aman';
    return `<div class="card p-6">
      <div class="flex items-start justify-between"><div class="flex items-center gap-3"><span class="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-extrabold" style="background:${c.color}">${esc(c.name).slice(0,2).toUpperCase()}</span><div><div class="font-bold">${esc(c.name)}</div><div class="text-[12px] text-slate-400">${fmtMonth(b.month)}</div></div></div>
      <span class="badge" style="background:${col}18;color:${col}">${status}</span></div>
      <div class="flex items-end justify-between mt-5"><div><div class="font-display text-2xl font-extrabold">${fmtShort(spent)}</div><div class="text-[12px] text-slate-400">dari ${fmtIDR(b.amount)}</div></div><div class="text-right"><div class="font-bold ${left>=0?'text-emerald-600':'text-rose-600'}">${left>=0?fmtShort(left)+' tersisa':'−'+fmtShort(-left)+' lebih'}</div><div class="text-[12px] text-slate-400">${p}% terpakai</div></div></div>
      <div class="prog mt-3 !h-2.5"><div style="width:${Math.min(100,p)}%;background:${col}"></div></div>
      <div class="flex gap-2 mt-4"><button onclick="openBudget('${b.id}')" class="flex-1 text-[12px] font-bold bg-slate-100 hover:bg-slate-200 rounded-lg py-2">Ubah Limit</button><button onclick="deleteBudget('${b.id}')" class="text-[12px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg px-3 py-2">Hapus</button></div>
    </div>`}).join('')||'<div class="card p-8 text-center text-slate-400 md:col-span-2 xl:col-span-3">Belum ada anggaran untuk bulan ini.</div>';
  const noBudget=state.categories.filter(c=>c.type==='expense'&&!buds.some(b=>b.categoryId===c.id));
  $('budgetNoBudget').innerHTML=`<h3 class="font-bold mb-3">Kategori pengeluaran tanpa anggaran ${fmtMonth(mk)}</h3><div class="flex flex-wrap gap-2">${noBudget.map(c=>`<button onclick="openBudget(null,'${c.id}')" class="chip" style="border-color:${c.color}55">＋ ${esc(c.name)} <span class="text-slate-400">· ${fmtShort(catSpent(c.id,mk))} bulan ini</span></button>`).join('')||'<span class="text-slate-400 text-sm">Semua kategori sudah memiliki anggaran. 🎉</span>'}</div>`;
}

/* ================= RENDER: INVESTMENTS ================= */
window.invTab='All';
function customMarkets(s){const st=s||state;return Array.isArray(st.instrumentCategories)?st.instrumentCategories:[]}
function allMarkets(s){
  const custom=customMarkets(s).map(c=>c.name).filter(n=>!DEFAULT_MARKETS.includes(n));
  return DEFAULT_MARKETS.concat(custom);
}
function INV_TABS(s){const st=s||state;return ['All'].concat(allMarkets(st).concat((st.holdings||[]).map(h=>h.market)).filter((v,i,a)=>v&&a.indexOf(v)===i))}
function INV_LABELS(k,s){if(k==='All')return'Semua';const c=customMarkets(s).find(x=>x.name===k);return (c&&c.label)||DEFAULT_MARKET_LABELS[k]||k}
function INV_COLORS(k,s){const c=customMarkets(s).find(x=>x.name===k);return (c&&c.color)||DEFAULT_MARKET_COLORS[k]||'#64748B'}
function isNoTickerMarket(m,s){return NO_TICKER_MARKETS.includes(m)||!!(customMarkets(s).find(c=>c.name===m)||{}).noTicker}
function isManualPriceMarket(m,s){return ['RDPU','RDPT','SBN'].includes(m)||!!(customMarkets(s).find(c=>c.name===m)||{}).manualPrice}
function normalizeMarkets(target){
  const s=target||state;
  const map={'Money Market':'RDPU','Reksa Dana':'RDPT'};
  const fix=v=>map[v]||v;
  (s.holdings||[]).forEach(h=>{h.market=fix(h.market)});
  (s.investTx||[]).forEach(t=>{t.market=fix(t.market)});
  (s.liquidations||[]).forEach(l=>{l.market=fix(l.market)});
  s.instrumentCategories=(s.instrumentCategories||[]).filter(c=>c&&c.name&&!DEFAULT_MARKETS.includes(c.name));
  return s;
}
function renderInvestments(){
  const _lu=$('invUpdatedLabel'); if(_lu){const _last=state.settings.priceUpdatedAt||state.holdings.reduce((mx,hh)=>hh.priceUpdatedAt&&hh.priceUpdatedAt>mx?hh.priceUpdatedAt:mx,''); _lu.textContent=_last?('Harga terakhir diperbarui: '+new Date(_last).toLocaleString('id-ID')+' · Yahoo Finance & CoinGecko (online)'):'Klik “Ambil Harga Real-Time” untuk menarik harga IDX/AS & kripto dari internet.'}
  const t=totals();const pl=t.inv-t.cost;const plp=t.cost?pl/t.cost*100:0;
  const card=(l,v,sub,c)=>`<div class="card p-5"><div class="text-[11px] font-bold" style="color:${c}">${l}</div><div class="font-display font-extrabold text-xl lg:text-2xl mt-1">${v}</div><div class="text-[12px] text-slate-400 mt-0.5">${sub}</div></div>`;
  $('invSummary').innerHTML=
    card('NILAI PORTOFOLIO',fmtShort(t.inv),state.holdings.length+' aset investasi','#7C3AED')+
    card('TOTAL MODAL',fmtShort(t.cost),'Harga beli rata-rata terbayar','#334155')+
    card('PROFIT / LOSS',fmtShort(pl),plp.toFixed(2)+'% dari modal',pl>=0?'#059669':'#E11D48')+
    card('PANGSA DARI KEKAYAAN',pct(t.inv,t.assets+t.inv)+'%','aset diinvestasikan', '#0F766E');
  $('invTabs').innerHTML=INV_TABS().map(tab=>`<button onclick="window.invTab='${tab}';renderInvestments()" class="chip ${window.invTab===tab?'active':''}">${INV_LABELS(tab)}</button>`).join('');
  let list=[...state.holdings].sort((a,b)=>holdValueIDR(b)-holdValueIDR(a));
  const _validTabs=INV_TABS();if(!_validTabs.includes(window.invTab))window.invTab='All';
  if(window.invTab!=='All')list=list.filter(h=>h.market===window.invTab);
  $('invTable').innerHTML=list.map(h=>{
    const val=holdValueIDR(h),cost=holdCostIDR(h),p=val-cost,pp=cost?p/cost*100:0;
    return `<tr class="hover:bg-slate-50/70">
      <td><div class="flex items-center gap-3"><span class="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center font-extrabold text-[10px] flex-shrink-0 px-1 text-center">${esc(holdCode(h))}</span><div><div class="font-semibold">${esc(h.name)}</div><div class="text-[12px] text-slate-400">${esc(holdCode(h))} · ${h.currency}${h.priceUpdatedAt?' · Online '+esc(h.priceSource||'')+' '+new Date(h.priceUpdatedAt).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):' · Harga manual'}</div></div></div></td>
      <td><span class="badge" style="background:${INV_COLORS(h.market)}18;color:${INV_COLORS[h.market]||'#64748B'}">${esc(h.market)}</span></td>
      <td>${allocChipsHTML(h)}</td>
      <td class="!text-right whitespace-nowrap">${fmtNum(h.quantity)}</td>
      <td class="!text-right whitespace-nowrap text-slate-600">${h.currency==='USD'?fmtUSD(h.avgPrice):fmtIDR(h.avgPrice)}</td>
      <td class="!text-right whitespace-nowrap font-semibold">${h.currency==='USD'?fmtUSD(h.currentPrice):fmtIDR(h.currentPrice)}</td>
      <td class="!text-right whitespace-nowrap font-bold">${fmtIDR(val)}</td>
      <td class="!text-right whitespace-nowrap"><div class="font-bold ${p>=0?'text-emerald-600':'text-rose-600'}">${p>=0?'+':'−'}${fmtShort(Math.abs(p))}</div><div class="text-[11px] font-semibold ${p>=0?'text-emerald-500':'text-rose-500'}">${p>=0?'+':''}${pp.toFixed(1)}%</div></td>
      <td class="!text-right whitespace-nowrap"><button onclick="openAllocation('${h.id}')" class="text-[12px] font-bold text-teal-700 hover:underline mr-2">Goal</button><button onclick="openDividend(null,'${h.id}')" class="text-[12px] font-bold text-violet-700 hover:underline mr-2">＋Dividen</button><button onclick="openLiquidation(null,'${h.id}')" class="text-[12px] font-bold text-emerald-700 hover:underline mr-2">Cairkan</button><button onclick="openBuyMore('${h.id}')" class="text-[12px] font-bold text-teal-700 hover:underline mr-2">＋Beli</button><button onclick="openHoldingMeta('${h.id}')" class="text-[12px] font-bold text-slate-500 hover:underline mr-2">Ubah</button><button onclick="deleteHolding('${h.id}')" class="text-[12px] font-bold text-rose-600 hover:underline">Hapus</button></td>
    </tr>`}).join('');
  $('invEmpty').classList.toggle('hidden',list.length>0);
  // per-class allocation
  const byClass={};state.holdings.forEach(h=>{byClass[h.market]=(byClass[h.market]||0)+holdValueIDR(h)});
  const entries=Object.entries(byClass).sort((a,b)=>b[1]-a[1]);
  makeChart('invAllocChart',{type:'doughnut',data:{labels:entries.map(e=>e[0]),datasets:[{data:entries.map(e=>e[1]),backgroundColor:entries.map(e=>INV_COLORS(e[0])),borderWidth:2,borderColor:'#fff',hoverOffset:6}]},options:{responsive:true,maintainAspectRatio:false,cutout:'66%',plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+fmtShort(c.parsed)}}}}});
  $('invAllocLegend').innerHTML=entries.map(([k,v])=>`<div class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full" style="background:${INV_COLORS(k)}"></span><span class="flex-1 text-slate-600">${INV_LABELS(k)}</span><b>${fmtShort(v)}</b><span class="text-slate-400 w-10 text-right">${pct(v,t.inv)}%</span></div>`).join('')||'<span class="text-slate-400">Belum ada investasi</span>';
  // value vs cost per holding (top 8)
  const top8=[...state.holdings].sort((a,b)=>holdValueIDR(b)-holdValueIDR(a)).slice(0,8);
  const _gb=$('invChartGainBadge');
  if(_gb){
    const _col=pl>=0?'#059669':'#E11D48';
    _gb.innerHTML=`<span class="badge font-mono" style="background:${_col}18;color:${_col}">${pl>=0?'▲ +':'▼ −'}${plp.toFixed(2)}% (${pl>=0?'+':'−'}${fmtShort(Math.abs(pl))})</span>`
      +`<span class="text-[12px] font-normal text-slate-400">total gain/loss dari modal</span>`;
  }
  const _top8pl=top8.map(h=>{const v=holdValueIDR(h),c=holdCostIDR(h);return c?(v-c)/c*100:0});
  // Model candle: 1 bar per aset, garis putus-putus putih = modal, badan hijau/merah
  // tumbuh ke atas (gain) atau ke bawah (loss) dari garis modal menurut % gain/loss.
  const _costVals=top8.map(h=>holdCostIDR(h));
  const _curVals=top8.map(h=>holdValueIDR(h));
  const _maxCost=Math.max(..._costVals,1);
  const _band=_maxCost*0.42; // skala visual badan gain/loss
  const _barColors=_top8pl.map((p,i)=>p>0?'#10B981':p<0?'#F43F5E':'#94A3B8');
  const _candleState={};
  _candleState.top8=top8;_candleState.cost=_costVals;_candleState.pl=_top8pl;_candleState.colors=_barColors;_candleState.band=_band;_candleState.maxCost=_maxCost;
  const _candlePlugin={
    id:'candleBars',
    afterDraw(chart){
      if(chart.canvas.id!=='invChart')return;
      const st=window.__candleState||_candleState;
      const ctx=chart.ctx,xs=chart.scales.x,ys=chart.scales.y;
      if(!xs||!ys||!st.top8.length)return;
      ctx.save();
      for(let i=0;i<st.top8.length;i++){
        const x=xs.getPixelForValue(i);
        const yCost=ys.getPixelForValue(st.cost[i]);
        const p=st.pl[i]||0;
        const pxPerRupiah=(ys.getPixelForValue(0)-ys.getPixelForValue(st.maxCost))/Math.max(1,st.maxCost);
        const h=Math.min((ys.bottom-ys.top)*0.42,Math.abs(p/100)*st.band*pxPerRupiah);
        const bodyH=Math.max(5,h);
        const yTop=p>=0?yCost-bodyH:yCost;
        const w=Math.min(46,Math.abs(xs.getPixelForValue(1)-xs.getPixelForValue(0))*0.45||36);
        ctx.fillStyle=st.colors[i];
        ctx.beginPath();ctx.roundRect(x-w/2,yTop,w,bodyH,4);ctx.fill();
        ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=2;
        ctx.globalAlpha=1;ctx.strokeStyle='#FFFFFF';ctx.lineWidth=2.5;ctx.setLineDash([6,4]);
        const yDash=Math.round(yCost)+0.5;ctx.beginPath();ctx.moveTo(Math.round(x-w/2-10),yDash);ctx.lineTo(Math.round(x+w/2+10),yDash);ctx.stroke();
        ctx.restore();
        ctx.fillStyle=st.colors[i];
        ctx.font='700 10px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign='center';ctx.textBaseline=p>=0?'bottom':'top';
        ctx.fillText((p>0?'+':'')+p.toFixed(1)+'%',x,p>=0?yTop-4:yTop+bodyH+4);
      }
      ctx.restore();
    }
  };
  window.__candleState=_candleState;
  if(!window.__candleRegistered){Chart.register(_candlePlugin);window.__candleRegistered=true}
  const _allVals=_costVals.concat(_curVals);
  const _yMin=Math.max(0,Math.min(..._allVals)*0.7),_yMax=Math.max(..._allVals)*1.25||1;
  makeChart('invChart',{
    data:{labels:top8.map(h=>holdCode(h)),datasets:[
      {type:'bar',label:'Modal',data:_costVals,hidden:true},
      {type:'bar',label:'Nilai Kini',data:_curVals,hidden:true}
    ]},
    options:{responsive:true,maintainAspectRatio:false,layout:{padding:{top:20,bottom:8}},
      plugins:{legend:{display:false},order:['candleBars'],
        tooltip:{callbacks:{
          title:items=>{const i=items[0]?.dataIndex;return i!==undefined?top8[i].name:''},
          label:()=>null,
          afterBody:items=>{
            const i=items[0]?items[0].dataIndex:-1;if(i<0)return[];
            const v=_curVals[i]-_costVals[i];
            return ['Modal: '+fmtIDR(_costVals[i]),'Nilai Kini: '+fmtIDR(_curVals[i]),
              'Gain/Loss: '+(v>=0?'+':'−')+fmtShort(Math.abs(v))+' ('+(_top8pl[i]>=0?'+':'')+_top8pl[i].toFixed(2)+'%)'];
          }
        }}
      },
      scales:{x:{grid:{display:false},ticks:{font:{family:'JetBrains Mono, monospace'}}},
              y:{min:_yMin,max:_yMax,ticks:{callback:v=>fmtShort(v)}}}
    }
  });
  renderLiquidations();renderInvestTx();renderInstrumentCategories();
}

/* ================= RENDER: CATEGORIES & SETTINGS ================= */
function renderCategories(){
  const mk=monthKey();
  const row=c=>{const total=c.type==='income'?monthTx(mk).filter(t=>t.categoryId===c.id).reduce((s,t)=>s+t.amount,0):catSpent(c.id,mk);const n=state.transactions.filter(t=>t.categoryId===c.id).length;return `
    <div class="flex items-center gap-3 border border-slate-100 rounded-2xl px-4 py-3 hover:border-slate-200">
      <span class="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-[12px] flex-shrink-0" style="background:${c.color}">${esc(c.name).slice(0,2).toUpperCase()}</span>
      <div class="flex-1 min-w-0"><div class="font-semibold text-[14px] truncate">${esc(c.name)}</div><div class="text-[12px] text-slate-400">${n} transaksi · bulan ini ${fmtShort(total)}</div></div>
      <button onclick="editCategory('${c.id}')" class="text-[12px] font-bold text-teal-700 hover:underline">Ubah</button>
      <button onclick="deleteCategory('${c.id}')" class="text-[12px] font-bold text-rose-600 hover:underline">Hapus</button>
    </div>`};
  $('catIncome').innerHTML=state.categories.filter(c=>c.type==='income').map(row).join('')||'<p class="text-slate-400 text-sm">Belum ada kategori pemasukan.</p>';
  $('catExpense').innerHTML=state.categories.filter(c=>c.type==='expense').map(row).join('')||'<p class="text-slate-400 text-sm">Belum ada kategori pengeluaran.</p>';
}
function setCycleDayPreset(n){
  const el=$('setCycleDay');if(el)el.value=n;
  saveSettings();
}
function renderCycleSettings(){
  const day=cycleStartDay();
  if($('setCycleDay'))$('setCycleDay').value=day;
  if($('cyclePreview')){
    const r=cycleRange(monthKey());
    $('cyclePreview').textContent='Cycle aktif: '+fmtCycle(monthKey())+' · mulai tanggal '+day+' tiap bulan'+(day===1?' (kalender)':' (tanggal '+(day-1)+' berikutnya = akhir cycle)');
  }
  document.querySelectorAll('[data-cycle-preset]').forEach(b=>b.classList.toggle('active',Number(b.dataset.cyclePreset)===day));
}
function renderSettings(){
  renderCycleSettings();
  $('setUserName').value=state.settings.userName||'';
  $('setUsdRate').value=rate();
  $('fxRateLabel').textContent='USD/IDR '+rate().toLocaleString('id-ID');
  const _fx=$('fxUpdatedLabel'); if(_fx)_fx.textContent=state.settings.fxUpdatedAt?('Kurs diperbarui: '+new Date(state.settings.fxUpdatedAt).toLocaleString('id-ID')):'Kurs masih manual';
}
function renderAll(){
  if(currentPage==='dashboard')renderDashboard();
  else if(currentPage==='cashflow')setSubTabRender('cashflow');
  else if(currentPage==='assets')setSubTabRender('assets');
  else if(currentPage==='report')renderReport();
  else if(currentPage==='settings')renderSettings();
  const t=totals();$('sideNetWorth').textContent=fmtShort(t.netWorth);$('sideNetWorth').style.color=t.netWorth<0?'#FDA4AF':'';
  $('sideNetWorthSub').textContent='dari '+state.accounts.length+' rekening · '+state.holdings.length+' investasi';
}
function setSubTabRender(page){
  const k=subTab[page];
  if(k==='transactions')renderTransactions();
  else if(k==='budgets')renderBudgets();
  else if(k==='categories')renderCategories();
  else if(k==='accounts')renderAccounts();
  else if(k==='investments')renderInvestments();
  else if(k==='dividends')renderDividends();
  else if(k==='goals')renderGoals();
}


/* ================= DIVIDENDS ================= */
function setDivCurrency(c){state.settings.divCurrency=c;save();renderAll();toast('Dividen kini ditampilkan dalam <b>'+(c==='USD'?'US Dollar ($) — nominal asli saham AS':'Rupiah (Rp)')+'</b>'+(c==='IDR'?' · dikonversi dengan kurs saat ini '+fmtIDR(rate())+'/USD':'')+'.')}
function renderDashDividends(){
  const el=$('dashDividends');if(!el)return;
  const lbl=$('dashDivCurLabel');if(lbl)lbl.textContent=divCur()==='USD'?'USD ($)':'Rupiah (Rp)';
  if(!state.dividends.length){el.innerHTML='<div class="text-center py-4 text-slate-400 text-sm">Belum ada dividen tercatat. <button class="text-teal-700 font-bold hover:underline" onclick="openDividend()">Catat dividen pertama</button> — atau pakai tombol +Dividen di halaman Investasi.</div>';return}
  const today=todayISO(),yr=String(new Date().getFullYear());
  const paid=state.dividends.filter(d=>d.date<=today);
  const dispSum=list=>list.reduce((s,d)=>s+toDisplay(divNet(d),d.currency),0);
  const future=state.dividends.filter(d=>d.date>today).sort((a,b)=>a.date.localeCompare(b.date));
  const next=future[0];
  const stat=(l,v,sub)=>`<div class="rounded-2xl bg-slate-50 border border-slate-100 p-4"><div class="text-[11px] font-bold text-slate-400 tracking-wide">${l}</div><div class="font-display font-extrabold text-lg mt-1">${v}</div><div class="text-[12px] text-slate-400">${sub}</div></div>`;
  const recent=[...paid].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
  el.innerHTML=`<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
      ${stat('TOTAL DITERIMA',fmtShortDisp(dispSum(paid)),paid.length+' pembayaran dividen')}
      ${stat('TAHUN INI',fmtShortDisp(dispSum(paid.filter(d=>d.date.startsWith(yr)))),'Jan–Des '+yr)}
      ${stat('TERJADWAL BERIKUTNYA',next?fmtShortDisp(toDisplay(divNet(next),next.currency)):'—',next?(holdCode(next)+' · '+fmtDate(next.date)):'belum ada jadwal')}
    </div>
    <div class="mt-2 divide-y divide-slate-100">${recent.map(d=>`<div class="flex items-center gap-3 py-2.5">
      <span class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-[10px] flex-shrink-0 px-1 text-center">${esc(holdCode(d))}</span>
      <div class="flex-1 min-w-0"><div class="font-semibold text-[13px] truncate">${esc(d.name)}</div><div class="text-[11px] text-slate-400">${fmtDate(d.date)} · ${fmtNative(d.perShare,d.currency)}/lembar × ${fmtNum(d.shares)}</div></div>
      <div class="font-bold text-[13px] text-emerald-700">+${fmtDisp(divNet(d),d.currency)}</div></div>`).join('')}</div>`;
}
function renderDividends(){
  const u=$('divCurUSD'),i=$('divCurIDR');
  if(u){const onUSD=divCur()==='USD';u.style.background=onUSD?'#0F172A':'';u.style.color=onUSD?'#fff':'#475569';i.style.background=!onUSD?'#0F172A':'';i.style.color=!onUSD?'#fff':'#475569'}
  const ri=$('divRateInfo');if(ri)ri.textContent='Ditampilkan dalam '+(divCur()==='USD'?'US Dollar ($) — nominal asli saham AS':'Rupiah (Rp)')+' · Kurs saat ini '+fmtIDR(rate())+'/USD'+(state.settings.fxUpdatedAt?' · diperbarui '+new Date(state.settings.fxUpdatedAt).toLocaleString('id-ID'):' · perbarui di Pengaturan');
  const ri2=$('divRateInfo2');if(ri2)ri2.textContent=fmtIDR(rate())+'/USD';
  const today=todayISO(),yr=String(new Date().getFullYear());
  const paid=state.dividends.filter(d=>d.date<=today);
  const ttmStart=daysAgoISO(365);
  const ttm=paid.filter(d=>d.date>=ttmStart);
  const dispSum=list=>list.reduce((s,d)=>s+toDisplay(divNet(d),d.currency),0);
  const future=state.dividends.filter(d=>d.date>today).sort((a,b)=>a.date.localeCompare(b.date));
  const t=totals();const invDisp=divCur()==='IDR'?t.inv:t.inv/rate();
  const ttmYield=invDisp?dispSum(ttm)/invDisp*100:0;
  const card=(l,v,sub,c)=>`<div class="card p-5"><div class="text-[11px] font-bold" style="color:${c}">${l}</div><div class="font-display font-extrabold text-xl lg:text-2xl mt-1">${v}</div><div class="text-[12px] text-slate-400 mt-0.5">${sub}</div></div>`;
  $('divSummary').innerHTML=
    card('TOTAL DITERIMA (NET)',fmtShortDisp(dispSum(paid)),paid.length+' pembayaran · dalam '+divCur(),'#059669')+
    card('TAHUN INI '+yr,fmtShortDisp(dispSum(paid.filter(d=>d.date.startsWith(yr)))),'Jan–Des '+yr,'#0F766E')+
    card('12 BULAN TERAKHIR',fmtShortDisp(dispSum(ttm)),'yield '+ttmYield.toFixed(2)+'% thd nilai portofolio','#7C3AED')+
    card('TERJADWAL',fmtShortDisp(dispSum(future)),future.length?(holdCode(future[0])+' · '+fmtDate(future[0].date)):'belum ada jadwal','#D97706');
  // monthly chart (12 months, display currency)
  const months12=makeCycleList(monthKey(),12);
  makeChart('divChart',{type:'bar',data:{labels:months12.map(m=>m.label),datasets:[{label:'Dividen net diterima',data:months12.map(m=>{const r=cycleRange(m.key);return dispSum(state.dividends.filter(d=>d.date>=r.from&&d.date<=r.to))}),backgroundColor:'#0F766E',hoverBackgroundColor:'#14B8A6',borderRadius:6,barPercentage:.65}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>' '+(divCur()==='IDR'?fmtIDR(c.parsed.y):fmtUSD(c.parsed.y))}}},scales:{x:{grid:{display:false}},y:{ticks:{callback:v=>fmtShortDisp(v)}}}}});
  // per-asset summary
  const groups={};
  state.dividends.forEach(d=>{
    const k=d.holdingId||(d.ticker+'|'+d.currency);
    if(!groups[k])groups[k]={ticker:d.ticker,name:d.name,currency:d.currency,holdingId:d.holdingId,paidDisp:0,ttmNative:0,count:0,last:''};
    const g=groups[k];
    if(d.date<=today){g.paidDisp+=toDisplay(divNet(d),d.currency);g.count++;if(d.date>=ttmStart)g.ttmNative+=divNet(d);if(d.date>g.last)g.last=d.date}
  });
  const arr=Object.values(groups).sort((a,b)=>b.paidDisp-a.paidDisp);
  $('divPerAsset').innerHTML=arr.map(g=>{
    const hh=g.holdingId?holdById(g.holdingId):null;const costNative=hh?hh.quantity*hh.avgPrice:0;const yld=costNative?g.ttmNative/costNative*100:0;
    return `<div class="flex items-center gap-3 border border-slate-100 rounded-2xl px-3.5 py-3">
      <span class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-[10px] flex-shrink-0 px-1 text-center">${esc(holdCode(g))}</span>
      <div class="flex-1 min-w-0"><div class="font-semibold text-[13px] truncate">${esc(g.name)}</div><div class="text-[11px] text-slate-400">${g.count}× dibayar${g.last?' · terakhir '+fmtDate(g.last):''}</div></div>
      <div class="text-right flex-shrink-0"><div class="font-bold text-[13px]">${fmtShortDisp(g.paidDisp)}</div><div class="text-[11px] font-bold ${hh?'text-emerald-600':'text-slate-400'}">${hh?('yield TTM '+yld.toFixed(2)+'%'):'aset manual'}</div></div>
    </div>`}).join('')||'<p class="text-slate-400 text-sm">Belum ada data per aset.</p>';
  // records table
  const list=[...state.dividends].sort((a,b)=>b.date.localeCompare(a.date));
  $('divTable').innerHTML=list.map(d=>{
    const gross=divGross(d),tax=divTax(d),net=divNet(d),isFuture=d.date>today,acc=d.txId?accById(d.accountId):null;
    return `<tr class="hover:bg-slate-50/70">
      <td class="whitespace-nowrap"><div class="text-slate-600 text-[13px]">${fmtDate(d.date)}</div><span class="badge ${isFuture?'bg-amber-50 text-amber-700':'bg-emerald-50 text-emerald-700'}">${isFuture?'TERJADWAL':'DITERIMA'}</span></td>
      <td><div class="flex items-center gap-3"><span class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-extrabold text-[10px] flex-shrink-0 px-1 text-center">${esc(holdCode(d))}</span><div><div class="font-semibold">${esc(d.name)}</div><div class="text-[12px] text-slate-400">${esc(holdCode(d))} · ${d.currency}${acc?' · masuk ke '+esc(acc.name):''}</div></div></div></td>
      <td class="!text-right whitespace-nowrap text-slate-600">${fmtNative(d.perShare,d.currency)} × ${fmtNum(d.shares)}</td>
      <td class="!text-right whitespace-nowrap">${fmtDisp(gross,d.currency)}<div class="text-[11px] text-slate-400">${fmtNative(gross,d.currency)}</div></td>
      <td class="!text-right whitespace-nowrap text-slate-500">−${fmtDisp(tax,d.currency)}<div class="text-[11px] text-slate-400">${d.taxPct||0}% · ${fmtNative(tax,d.currency)}</div></td>
      <td class="!text-right whitespace-nowrap font-bold text-emerald-700">${fmtDisp(net,d.currency)}<div class="text-[11px] font-semibold text-slate-400">${fmtNative(net,d.currency)}</div></td>
      <td class="!text-right whitespace-nowrap"><button onclick="openDividend('${d.id}')" class="text-[12px] font-bold text-teal-700 hover:underline mr-2">Edit</button><button onclick="deleteDividend('${d.id}')" class="text-[12px] font-bold text-rose-600 hover:underline">Hapus</button></td>
    </tr>`}).join('');
  $('divEmpty').classList.toggle('hidden',list.length>0);
}
function onDivAssetChange(keep){
  const v=$('divHolding').value,manual=v==='manual';
  $('divManualRow').style.display=manual?'grid':'none';
  $('divAccountRow').style.display=$('divCreateTx').checked?'block':'none';
  let cur='IDR';
  if(!manual){const hh=holdById(v);if(hh){cur=hh.currency;if(!keep){$('divShares').value=hh.quantity;$('divTaxPct').value=hh.market==='IDX'?10:hh.market==='US'?30:0}}}
  else cur=$('divCurrencyManual').value;
  $('divPerShareLabel').textContent='Dividen per Lembar ('+(cur==='USD'?'US $':'Rp')+')';
  recalcDivPreview();
}
function recalcDivPreview(){
  const v=$('divHolding').value;let cur='IDR';
  if(v==='manual')cur=$('divCurrencyManual').value;else{const hh=holdById(v);if(hh)cur=hh.currency}
  const ps=parseMoneyStr($('divPerShare').value),sh=Number($('divShares').value)||0,txp=Math.max(0,Math.min(100,Number($('divTaxPct').value)||0));
  const gross=ps*sh,tax=gross*txp/100,net=gross-tax;
  $('divPreview').innerHTML='Kotor: <b>'+fmtNative(gross,cur)+'</b> · Pajak ('+txp+'%): <b>−'+fmtNative(tax,cur)+'</b> · Net: <b class="text-teal-700">'+fmtNative(net,cur)+'</b> <span class="text-slate-400">('+fmtDisp(net,cur)+' dalam '+divCur()+')</span>';
}
function openDividend(id,holdingId){
  editingDiv=id||null;
  $('divModalTitle').textContent=id?'Ubah Dividen':'Catat Dividen';
  $('divHolding').innerHTML=state.holdings.map(hh=>`<option value="${hh.id}">${esc(holdCode(hh))} — ${esc(hh.name)} (${hh.currency})</option>`).join('')+`<option value="manual">Aset manual (ticker sendiri)…</option>`;
  $('divAccount').innerHTML=state.accounts.filter(a=>!isLiab(a)).map(a=>`<option value="${a.id}">${esc(a.name)} — ${fmtShort(a.balance)}</option>`).join('');
  $('divDate').value=todayISO();$('divPerShare').value='';$('divShares').value='';$('divTaxPct').value=0;$('divNote').value='';$('divCreateTx').checked=false;$('divTickerManual').value='';$('divNameManual').value='';$('divCurrencyManual').value='IDR';
  if(id){
    const d=state.dividends.find(x=>x.id===id);if(!d)return;editingDiv=id;
    if(d.holdingId&&holdById(d.holdingId))$('divHolding').value=d.holdingId;
    else{$('divHolding').value='manual';$('divTickerManual').value=d.ticker;$('divNameManual').value=d.name;$('divCurrencyManual').value=d.currency}
    $('divDate').value=d.date;$('divPerShare').value=d.perShare;$('divShares').value=d.shares;$('divTaxPct').value=d.taxPct||0;$('divNote').value=d.note||'';
    if(d.txId){$('divCreateTx').checked=true;if(d.accountId)$('divAccount').value=d.accountId}
  }else if(holdingId&&holdById(holdingId)){$('divHolding').value=holdingId}
  else if(state.holdings.length){$('divHolding').value=state.holdings[0].id}
  else{$('divHolding').value='manual'}
  onDivAssetChange(!!id);
  showModal('formDividend');
}
function saveDividend(e){
  e.preventDefault();
  const hid=$('divHolding').value;let ticker,name,currency,holdingId=null;
  if(hid==='manual'){ticker=$('divTickerManual').value.trim().toUpperCase();name=$('divNameManual').value.trim()||ticker;currency=$('divCurrencyManual').value}
  else{const hh=holdById(hid);if(!hh){toast('Pilih aset pembagi dividen terlebih dahulu.',false);return false}holdingId=hh.id;ticker=hh.ticker;name=hh.name;currency=hh.currency}
  const rec={id:editingDiv||uid(),holdingId,ticker,name,currency,date:$('divDate').value||todayISO(),perShare:parseMoneyStr($('divPerShare').value),shares:Number($('divShares').value)||0,taxPct:Number($('divTaxPct').value)||0,note:$('divNote').value.trim(),txId:null,accountId:null};
  if(rec.perShare<=0||rec.shares<=0){toast('Dividen per lembar dan jumlah saham harus lebih dari 0.',false);return false}
  const old=editingDiv?state.dividends.find(d=>d.id===editingDiv):null;
  const wantTx=$('divCreateTx').checked&&$('divAccount').value;
  const net=divNet(rec);
  if(wantTx&&net>0){
    let cat=state.categories.find(c=>c.type==='income'&&/dividen/i.test(c.name));
    if(!cat){cat={id:uid(),name:'Dividen & Bunga',type:'income',color:'#D97706'};state.categories.push(cat)}
    const txId=(old&&old.txId)||uid();
    if(old&&old.txId){const otx=state.transactions.find(t=>t.id===old.txId);if(otx)applyTx(otx,-1)}
    const txAmt=Math.round(currency==='USD'?net*rate():net);
    const tx={id:txId,date:rec.date,type:'income',categoryId:cat.id,accountId:$('divAccount').value,toAccountId:null,amount:txAmt,note:'Dividen '+ticker+' — '+name};
    if(state.transactions.find(t=>t.id===txId))state.transactions=state.transactions.map(t=>t.id===txId?tx:t);else state.transactions.unshift(tx);
    applyTx(tx,1);rec.txId=txId;rec.accountId=tx.accountId;
  }else if(old&&old.txId){
    const otx=state.transactions.find(t=>t.id===old.txId);if(otx){applyTx(otx,-1);state.transactions=state.transactions.filter(t=>t.id!==otx.id)}
  }
  if(editingDiv)state.dividends=state.dividends.map(d=>d.id===editingDiv?rec:d);else state.dividends.unshift(rec);
  save();closeModals();renderAll();
  toast('Dividen '+holdCode(rec)+' tersimpan: net '+fmtNative(net,currency)+' ('+fmtDisp(net,currency)+' dalam '+divCur()+').');
  return false;
}
function deleteDividend(id){
  const d=state.dividends.find(x=>x.id===id);if(!d)return;
  if(!confirm('Hapus catatan dividen '+d.ticker+' sebesar '+fmtNative(divNet(d),d.currency)+'?'+(d.txId?'\nTransaksi pemasukan terkait juga dihapus dan saldo rekening dikembalikan.':'')))return;
  if(d.txId){const tx=state.transactions.find(t=>t.id===d.txId);if(tx){applyTx(tx,-1);state.transactions=state.transactions.filter(t=>t.id!==tx.id)}}
  state.dividends=state.dividends.filter(x=>x.id!==id);save();renderAll();toast('Catatan dividen '+d.ticker+' dihapus.');
}

/* ================= LIQUIDATIONS (PENCAIRAN INVESTASI) ================= */
const liqProceeds=l=>l.quantity*l.salePrice-(l.fee||0);
const liqPL=l=>l.quantity*(l.salePrice-l.avgPriceAtSale)-(l.fee||0);
const rQty=q=>Number(q.toFixed(8));
function adjHoldingLiq(rec,dir){
  const hh=rec.holdingId?holdById(rec.holdingId):null;
  if(dir>0){
    if(hh){hh.quantity=rQty(hh.quantity-rec.quantity);if(hh.quantity<=0)state.holdings=state.holdings.filter(x=>x.id!==hh.id)}
  }else{
    if(hh){hh.quantity=rQty(hh.quantity+rec.quantity)}
    else if(rec.holdingId){state.holdings.unshift({id:rec.holdingId,ticker:rec.ticker,name:rec.name,market:rec.market,quantity:rec.quantity,avgPrice:rec.avgPriceAtSale,currentPrice:rec.salePrice,currency:rec.currency,priceSource:'Hasil urung pencairan',priceUpdatedAt:rec.date+'T00:00:00.000Z'})}
  }
}
function renderLiquidations(){
  const elSum=$('liqSummary');if(!elSum)return;
  const list=[...state.liquidations].sort((a,b)=>b.date.localeCompare(a.date));
  const procIDR=l=>l.currency==='USD'?liqProceeds(l)*rate():liqProceeds(l);
  const plIDR=l=>l.currency==='USD'?liqPL(l)*rate():liqPL(l);
  const totalProc=list.reduce((s,l)=>s+procIDR(l),0);
  const totalPL=list.reduce((s,l)=>s+plIDR(l),0);
  const yr=String(new Date().getFullYear());
  const yrPL=list.filter(l=>l.date.startsWith(yr)).reduce((s,l)=>s+plIDR(l),0);
  const stat=(l,v,sub,cls)=>`<div class="rounded-2xl bg-slate-50 border border-slate-100 p-4"><div class="text-[11px] font-bold text-slate-400 tracking-wide">${l}</div><div class="font-display font-extrabold text-lg mt-1 ${cls||''}">${v}</div><div class="text-[12px] text-slate-400">${sub}</div></div>`;
  const signed=v=>(v>=0?'+':'−')+fmtShort(Math.abs(v));
  elSum.innerHTML=
    stat('TOTAL HASIL PENCAIRAN',fmtShort(totalProc),list.length+'× pencairan · dikonversi ke Rp (kurs kini '+fmtIDR(rate())+')')+
    stat('REALISASI LABA/RUGI',signed(totalPL),'dari seluruh pencairan',totalPL>=0?'text-emerald-600':'text-rose-600')+
    stat('REALISASI TAHUN '+yr,signed(yrPL),list.filter(l=>l.date.startsWith(yr)).length+'× pencairan tahun ini',yrPL>=0?'text-emerald-600':'text-rose-600');
  $('liqTable').innerHTML=list.map(l=>{
    const proc=liqProceeds(l),pl=liqPL(l),acc=l.txId?accById(l.accountId):null;
    return `<tr class="hover:bg-slate-50/70">
      <td class="whitespace-nowrap text-slate-500 text-[13px]">${fmtDate(l.date)}</td>
      <td><div class="flex items-center gap-3"><span class="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center font-extrabold text-[10px] flex-shrink-0 px-1 text-center">${esc(holdCode(l))}</span><div><div class="font-semibold">${esc(l.name)}</div><div class="text-[12px] text-slate-400">${esc(holdCode(l))} · ${esc(l.market||'')} · beli @ ${fmtNative(l.avgPriceAtSale,l.currency)}${acc?' · → '+esc(acc.name):''}</div>${l.note?`<div class="text-[11px] text-slate-400">${esc(l.note)}</div>`:''}</div></div></td>
      <td class="!text-right whitespace-nowrap">${fmtNum(l.quantity)}</td>
      <td class="!text-right whitespace-nowrap text-slate-600">${fmtNative(l.salePrice,l.currency)}${l.fee?`<div class="text-[11px] text-slate-400">fee ${fmtNative(l.fee,l.currency)}</div>`:''}</td>
      <td class="!text-right whitespace-nowrap font-bold">${fmtNative(proc,l.currency)}${l.currency==='USD'?`<div class="text-[11px] font-semibold text-slate-400">≈ ${fmtIDR(proc*rate())}</div>`:''}</td>
      <td class="!text-right whitespace-nowrap"><div class="font-bold ${pl>=0?'text-emerald-600':'text-rose-600'}">${pl>=0?'+':'−'}${fmtNative(Math.abs(pl),l.currency)}</div>${l.currency==='USD'?`<div class="text-[11px] font-semibold ${pl>=0?'text-emerald-500':'text-rose-500'}">≈ ${pl>=0?'+':'−'}${fmtShort(Math.abs(pl*rate()))}</div>`:''}</td>
      <td class="!text-right whitespace-nowrap"><button onclick="openLiquidation('${l.id}')" class="text-[12px] font-bold text-teal-700 hover:underline mr-2">Edit</button><button onclick="deleteLiquidation('${l.id}')" class="text-[12px] font-bold text-rose-600 hover:underline">Batalkan</button></td>
    </tr>`}).join('');
  $('liqEmpty').classList.toggle('hidden',list.length>0);
}
function onLiqHoldingChange(keep){
  const v=$('liqHolding').value,hh=holdById(v);
  $('liqAccountRow').style.display=$('liqCreateTx').checked?'block':'none';
  if(hh){
    $('liqInfo').innerHTML='Dimiliki: <b>'+fmtNum(hh.quantity)+'</b> '+esc(holdCode(hh))+' · Harga beli rata-rata: <b>'+fmtNative(hh.avgPrice,hh.currency)+'</b> · Harga kini: <b>'+fmtNative(hh.currentPrice,hh.currency)+'</b>';
    $('liqPriceLabel').textContent='Harga Jual per Unit ('+(hh.currency==='USD'?'US $':'Rp')+')';
    $('liqFeeLabel').textContent='Biaya / Fee Transaksi ('+(hh.currency==='USD'?'US $':'Rp')+')';
    $('liqQty').max=hh.quantity;
    if(!keep){$('liqPrice').value=hh.currentPrice;$('liqQty').value=''}
  }else{
    $('liqInfo').textContent='Aset ini sudah tidak ada di portofolio (pernah dicairkan penuh) — harga beli memakai data saat pencairan sebelumnya.';
    $('liqPriceLabel').textContent='Harga Jual per Unit';
    $('liqFeeLabel').textContent='Biaya / Fee Transaksi';
    $('liqQty').removeAttribute('max');
  }
  recalcLiqPreview();
}
function recalcLiqPreview(){
  const v=$('liqHolding').value,hh=holdById(v);
  let cur=hh?hh.currency:'IDR',avg=hh?hh.avgPrice:0;
  if(!hh&&editingLiq){const o=state.liquidations.find(x=>x.id===editingLiq);if(o){cur=o.currency;avg=o.avgPriceAtSale}}
  const q=Number($('liqQty').value)||0,pr=parseMoneyStr($('liqPrice').value),fee=parseMoneyStr($('liqFee').value);
  const gross=q*pr,basis=q*avg,proc=gross-fee,pl=proc-basis;
  $('liqPreview').innerHTML='Hasil penjualan (net fee): <b>'+fmtNative(proc,cur)+'</b>'+(cur==='USD'?' <span class="text-slate-400">(≈ '+fmtIDR(proc*rate())+')</span>':'')+' · Modal terjual: '+fmtNative(basis,cur)+' · Realisasi: <b class="'+(pl>=0?'text-emerald-700':'text-rose-600')+'">'+(pl>=0?'+':'−')+fmtNative(Math.abs(pl),cur)+'</b>'+(cur==='USD'?' <span class="text-slate-400">(≈ '+(pl>=0?'+':'−')+fmtIDR(Math.abs(pl)*rate())+')</span>':'');
}
function setLiqAllQty(){
  const hh=holdById($('liqHolding').value);if(!hh)return;
  let q=hh.quantity;
  if(editingLiq){const o=state.liquidations.find(x=>x.id===editingLiq);if(o&&o.holdingId===hh.id)q+=o.quantity}
  $('liqQty').value=rQty(q);recalcLiqPreview();
}
function openLiquidation(id,holdingId){
  editingLiq=id||null;
  const old=id?state.liquidations.find(x=>x.id===id):null;
  if(id&&!old)return;
  if(!state.holdings.length&&!old){toast('Belum ada investasi untuk dicairkan. Tambahkan investasi dulu di halaman Investasi.',false);return}
  $('liqModalTitle').textContent=id?'Ubah Pencairan':'Cairkan / Jual Investasi';
  $('liqSaveBtn').textContent=id?'Simpan Perubahan':'Cairkan Sekarang';
  let opts=state.holdings.map(hh=>`<option value="${hh.id}">${esc(holdCode(hh))} — ${esc(hh.name)} (${hh.currency}) · milik ${fmtNum(hh.quantity)}</option>`).join('');
  if(old&&!holdById(old.holdingId))opts+=`<option value="${old.holdingId}">${esc(old.ticker)} — ${esc(old.name)} (${old.currency}) · sudah cair penuh</option>`;
  $('liqHolding').innerHTML=opts;
  $('liqAccount').innerHTML=state.accounts.filter(a=>!isLiab(a)).map(a=>`<option value="${a.id}">${esc(a.name)} — ${fmtShort(a.balance)}</option>`).join('');
  $('liqDate').value=todayISO();$('liqQty').value='';$('liqPrice').value='';$('liqFee').value=0;$('liqNote').value='';
  $('liqCreateTx').checked=state.accounts.some(a=>!isLiab(a));
  if(old){
    $('liqHolding').value=old.holdingId;
    onLiqHoldingChange(true);
    $('liqQty').value=old.quantity;$('liqPrice').value=old.salePrice;$('liqFee').value=old.fee||0;$('liqDate').value=old.date;$('liqNote').value=old.note||'';
    if(old.txId){$('liqCreateTx').checked=true;if(old.accountId)$('liqAccount').value=old.accountId}
    onLiqHoldingChange(true);
  }else{
    if(holdingId&&holdById(holdingId))$('liqHolding').value=holdingId;else if(state.holdings.length)$('liqHolding').value=state.holdings[0].id;
    onLiqHoldingChange(false);
  }
  showModal('formLiquidation');
}
function saveLiquidation(e){
  e.preventDefault();
  const targetId=$('liqHolding').value,targetBefore=holdById(targetId);
  const old=editingLiq?state.liquidations.find(x=>x.id===editingLiq):null;
  let ticker,name,market,currency;
  if(targetBefore){ticker=targetBefore.ticker;name=targetBefore.name;market=targetBefore.market;currency=targetBefore.currency}
  else if(old&&old.holdingId===targetId){ticker=old.ticker;name=old.name;market=old.market;currency=old.currency}
  else{toast('Pilih investasi yang akan dicairkan.',false);return false}
  const qty=Number($('liqQty').value)||0,price=parseMoneyStr($('liqPrice').value),fee=parseMoneyStr($('liqFee').value);
  if(qty<=0){toast('Jumlah yang dijual harus lebih dari 0.',false);return false}
  if(price<0||fee<0){toast('Harga jual dan biaya tidak boleh negatif.',false);return false}
  if(fee>qty*price){toast('Biaya melebihi hasil penjualan.',false);return false}
  const ownedNow=targetBefore?targetBefore.quantity:0;
  const available=(old&&old.holdingId===targetId)?ownedNow+old.quantity:ownedNow;
  if(qty>available+1e-9){toast('Jumlah melebihi yang dimiliki. Tersedia: '+fmtNum(available)+' '+(ticker||name)+'.',false);return false}
  const avgPriceAtSale=targetBefore?targetBefore.avgPrice:(old?old.avgPriceAtSale:price);
  const rec={id:editingLiq||uid(),holdingId:targetId,ticker,name,market,currency,quantity:qty,salePrice:price,avgPriceAtSale,fee,date:$('liqDate').value||todayISO(),note:$('liqNote').value.trim(),txId:null,accountId:null};
  if(old){
    if(old.txId){const otx=state.transactions.find(t=>t.id===old.txId);if(otx){applyTx(otx,-1);state.transactions=state.transactions.filter(t=>t.id!==otx.id)}}
    state.investTx=state.investTx.filter(x=>x.liquidationId!==old.id);
    adjHoldingLiq(old,-1);
  }
  const wantTx=$('liqCreateTx').checked&&!!$('liqAccount').value;
  if(wantTx){
    const procNative=liqProceeds(rec);
    const amt=Math.round(currency==='USD'?procNative*rate():procNative);
    if(amt>0){
      let cat=state.categories.find(c=>c.type==='income'&&/pencairan/i.test(c.name));
      if(!cat){cat={id:uid(),name:'Pencairan Investasi',type:'income',color:'#7C3AED'};state.categories.push(cat)}
      const tx={id:uid(),date:rec.date,type:'income',categoryId:cat.id,accountId:$('liqAccount').value,toAccountId:null,amount:amt,note:'Pencairan '+ticker+' — '+name};
      state.transactions.unshift(tx);applyTx(tx,1);rec.txId=tx.id;rec.accountId=tx.accountId;
    }
  }
  adjHoldingLiq(rec,1);
  scaleAllocations(rec.holdingId,targetBefore?targetBefore.quantity:0,holdById(rec.holdingId)?holdById(rec.holdingId).quantity:0);
  state.investTx.push({id:uid(),seq:nextSeq(),holdingId:rec.holdingId,ticker:rec.ticker,name:rec.name,market:rec.market,currency:rec.currency,type:'sell',qty:rec.quantity,price:rec.salePrice,fee:rec.fee||0,date:rec.date,note:rec.note||'Pencairan',txId:rec.txId,accountId:rec.accountId,liquidationId:rec.id});
  if(editingLiq)state.liquidations=state.liquidations.map(x=>x.id===editingLiq?rec:x);else state.liquidations.unshift(rec);
  save();closeModals();renderAll();
  const pl=liqPL(rec);
  toast('Pencairan '+holdCode(rec)+' tersimpan: hasil '+fmtNative(liqProceeds(rec),currency)+' · realisasi '+(pl>=0?'+':'−')+fmtNative(Math.abs(pl),currency)+'.');
  return false;
}
function deleteLiquidation(id){
  const l=state.liquidations.find(x=>x.id===id);if(!l)return;
  if(!confirm('Batalkan pencairan '+holdCode(l)+' sebanyak '+fmtNum(l.quantity)+'?\nKepemilikan akan dikembalikan'+(l.txId?' dan transaksi uang masuk dihapus dari rekening.':'.')))return;
  if(l.txId){const tx=state.transactions.find(t=>t.id===l.txId);if(tx){applyTx(tx,-1);state.transactions=state.transactions.filter(t=>t.id!==tx.id)}}
  state.investTx=state.investTx.filter(x=>x.liquidationId!==id);
  adjHoldingLiq(l,-1);
  state.liquidations=state.liquidations.filter(x=>x.id!==id);save();renderAll();toast('Pencairan '+holdCode(l)+' dibatalkan — kepemilikan dikembalikan.');
}

/* ================= INVESTMENT TRANSACTION LEDGER (BUY/SELL HISTORY) ================= */
function nextSeq(){state.investSeq=state.investSeq||1;return state.investSeq++}
function convAmt(v,from,to){if(from===to)return v;if(from==='USD'&&to==='IDR')return v*rate();if(from==='IDR'&&to==='USD')return v/rate();return v}
function postBuyFunding(t,accountId){
  const amt=Math.round(convAmt(t.qty*t.price+(t.fee||0),t.currency,'IDR'));
  if(amt<=0||!accountId)return null;
  let cat=state.categories.find(c=>c.type==='expense'&&/investasi/i.test(c.name));
  if(!cat){cat={id:uid(),name:'Investasi',type:'expense',color:'#7C3AED'};state.categories.push(cat)}
  const tx={id:uid(),date:t.date,type:'expense',categoryId:cat.id,accountId,toAccountId:null,amount:amt,note:'Beli '+holdCode(t)+' — '+t.name};
  state.transactions.unshift(tx);applyTx(tx,1);return tx.id;
}
function makeBuyTx(hh,qty,price,fee,date,note,accountId){
  const t={id:uid(),seq:nextSeq(),holdingId:hh.id,ticker:hh.ticker,name:hh.name,market:hh.market,currency:hh.currency,type:'buy',qty,price,fee:fee||0,date,note:note||'',txId:null,accountId:null,liquidationId:null};
  if(accountId){const tid=postBuyFunding(t,accountId);if(tid){t.txId=tid;t.accountId=accountId}}
  state.investTx.push(t);return t;
}
function recomputeHolding(hid){
  const hh=holdById(hid);if(!hh)return null;
  const txs=state.investTx.filter(t=>t.holdingId===hid).sort((a,b)=>a.date.localeCompare(b.date)||((a.seq||0)-(b.seq||0)));
  let qty=0,cost=0;
  txs.forEach(t=>{
    if(t.type==='buy'){qty+=t.qty;cost+=t.qty*t.price+(t.fee||0)}
    else if(t.type==='sell'){const avg=qty>0?cost/qty:0;qty-=t.qty;cost-=avg*t.qty;if(qty<=1e-9){qty=0;cost=0}}
  });
  qty=rQty(Math.max(0,qty));
  if(qty<=0){state.allocations=state.allocations.filter(a=>a.holdingId!==hid);state.holdings=state.holdings.filter(x=>x.id!==hid);return null}
  hh.quantity=qty;hh.avgPrice=cost/qty;return hh;
}
function renderInvestTx(){
  const el=$('invTxTable');if(!el)return;
  const list=[...state.investTx].sort((a,b)=>b.date.localeCompare(a.date)||((b.seq||0)-(a.seq||0)));
  $('invTxTable').innerHTML=list.map(t=>{
    const isBuy=t.type==='buy';
    const total=isBuy?t.qty*t.price+(t.fee||0):t.qty*t.price-(t.fee||0);
    const acc=t.accountId?accById(t.accountId):null;
    const acts=isBuy
      ?`<button onclick="openInvestTxEdit('${t.id}')" class="text-[12px] font-bold text-teal-700 hover:underline mr-2">Edit</button><button onclick="deleteInvestTxBuy('${t.id}')" class="text-[12px] font-bold text-rose-600 hover:underline">Hapus</button>`
      :(t.liquidationId?`<button onclick="openLiquidation('${t.liquidationId}')" class="text-[12px] font-bold text-teal-700 hover:underline mr-2">Ubah</button><button onclick="deleteLiquidation('${t.liquidationId}')" class="text-[12px] font-bold text-rose-600 hover:underline">Batalkan</button>`:'');
    return `<tr class="hover:bg-slate-50/70">
      <td class="whitespace-nowrap text-slate-500 text-[13px]">${fmtDate(t.date)}</td>
      <td><span class="badge ${isBuy?'bg-emerald-50 text-emerald-700':'bg-rose-50 text-rose-700'}">${isBuy?'BELI':'JUAL'}</span></td>
      <td><div class="flex items-center gap-3"><span class="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center font-extrabold text-[10px] flex-shrink-0 px-1 text-center">${esc(holdCode(t))}</span><div><div class="font-semibold">${esc(t.name)}</div><div class="text-[12px] text-slate-400">${esc(holdCode(t))} · ${esc(t.market||'')}${t.note?' · '+esc(t.note):''}</div></div></div></td>
      <td class="!text-right whitespace-nowrap">${fmtNum(t.qty)}</td>
      <td class="!text-right whitespace-nowrap text-slate-600">${fmtNative(t.price,t.currency)}</td>
      <td class="!text-right whitespace-nowrap text-slate-400">${t.fee?fmtNative(t.fee,t.currency):'—'}</td>
      <td class="!text-right whitespace-nowrap font-bold ${isBuy?'':'text-rose-700'}">${fmtNative(total,t.currency)}${t.currency==='USD'?`<div class="text-[11px] font-semibold text-slate-400">≈ ${fmtShort(total*rate())}</div>`:''}</td>
      <td class="text-slate-500 text-[12px] whitespace-nowrap">${acc?esc(acc.name):'<span class="text-slate-300">tanpa rekening</span>'}</td>
      <td class="!text-right whitespace-nowrap">${acts}</td>
    </tr>`}).join('');
  $('invTxEmpty').classList.toggle('hidden',list.length>0);
}
function recalcInvTxPreview(){
  const t=state.investTx.find(x=>x.id===editingInvTx);if(!t)return;
  const q=Number($('invTxQty').value)||0,pr=Number($('invTxPrice').value)||0,fee=Number($('invTxFee').value)||0;
  const tot=q*pr+fee;
  $('invTxPreview').innerHTML='Total pembayaran: <b>'+fmtNative(tot,t.currency)+'</b>'+(t.currency==='USD'?' <span class="text-slate-400">(≈ '+fmtIDR(tot*rate())+')</span>':'')+' · Setelah disimpan, posisi & harga rata-rata dihitung ulang dari seluruh riwayat.';
}
function openInvestTxEdit(id){
  const t=state.investTx.find(x=>x.id===id);if(!t||t.type!=='buy')return;
  editingInvTx=id;
  $('invTxModalTitle').textContent='Ubah Transaksi Beli — '+t.ticker;
  $('invTxInfo').innerHTML='<b>'+esc(holdCode(t))+'</b> — '+esc(t.name)+' ('+esc(t.market||'')+', '+t.currency+'). Mengubah jumlah/harga di sini akan <b>menghitung ulang</b> jumlah & harga rata-rata posisi dari seluruh riwayat.';
  $('invTxDate').value=t.date;$('invTxQty').value=t.qty;$('invTxPrice').value=t.price;$('invTxFee').value=t.fee||0;$('invTxNote').value=t.note||'';
  $('invTxPriceLabel').textContent='Harga Beli per Unit ('+(t.currency==='USD'?'US $':'Rp')+')';
  $('invTxFeeLabel').textContent='Fee ('+(t.currency==='USD'?'US $':'Rp')+')';
  $('invTxAccount').innerHTML=state.accounts.filter(a=>!isLiab(a)).map(a=>`<option value="${a.id}">${esc(a.name)} — ${fmtShort(a.balance)}</option>`).join('');
  $('invTxCreateTx').checked=!!t.txId;
  $('invTxAccountRow').style.display=t.txId?'block':'none';
  if(t.accountId)$('invTxAccount').value=t.accountId;
  recalcInvTxPreview();
  showModal('formInvestTx');
}
function saveInvestTxEdit(e){
  e.preventDefault();
  const t=state.investTx.find(x=>x.id===editingInvTx);if(!t)return false;
  const qty=Number($('invTxQty').value)||0,price=Number($('invTxPrice').value)||0,fee=Number($('invTxFee').value)||0;
  if(qty<=0||price<0||fee<0){toast('Jumlah harus > 0 dan harga/fee tidak negatif.',false);return false}
  if(t.txId){const otx=state.transactions.find(x=>x.id===t.txId);if(otx){applyTx(otx,-1);state.transactions=state.transactions.filter(x=>x.id!==otx.id)}t.txId=null;t.accountId=null}
  t.qty=qty;t.price=price;t.fee=fee;t.date=$('invTxDate').value||t.date;t.note=$('invTxNote').value.trim();
  if($('invTxCreateTx').checked&&$('invTxAccount').value){
    const tid=postBuyFunding(t,$('invTxAccount').value);
    if(tid){t.txId=tid;t.accountId=$('invTxAccount').value}
  }
  const hh=recomputeHolding(t.holdingId);
  save();closeModals();renderAll();
  toast('Transaksi beli '+holdCode(t)+' diperbarui — posisi dihitung ulang'+(hh?(': '+fmtNum(hh.quantity)+' lembar @ rata-rata '+fmtNative(hh.avgPrice,hh.currency)):': posisi habis setelah dihitung ulang.'));
  return false;
}
function deleteInvestTxBuy(id){
  const t=state.investTx.find(x=>x.id===id);if(!t||t.type!=='buy')return;
  if(!confirm('Hapus transaksi beli '+holdCode(t)+' sebanyak '+fmtNum(t.qty)+' @ '+fmtNative(t.price,t.currency)+'?\nJumlah & harga rata-rata posisi akan dihitung ulang.'+(t.txId?'\nTransaksi pembayaran dari rekening juga dihapus dan saldo dikembalikan.':'')))return;
  if(t.txId){const tx=state.transactions.find(x=>x.id===t.txId);if(tx){applyTx(tx,-1);state.transactions=state.transactions.filter(x=>x.id!==tx.id)}}
  state.investTx=state.investTx.filter(x=>x.id!==id);
  const hh=recomputeHolding(t.holdingId);
  save();renderAll();
  toast('Transaksi beli '+holdCode(t)+' dihapus — posisi dihitung ulang'+(hh?(': '+fmtNum(hh.quantity)+' lembar @ rata-rata '+fmtNative(hh.avgPrice,hh.currency)):': posisi dihapus karena sudah kosong.'));
}

/* ================= PDF REPORT (NET WORTH SUMMARY) ================= */
function dstrAddDays(iso,days){const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+days);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function monthEndISO(key){const p=key.split('-');const d=new Date(Number(p[0]),Number(p[1]),0);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function monthsBetween(from,to){
  // kembalikan cycle key yang rentangnya beririsan dengan [from,to]
  const out=[];let k=cycleKey(from),guard=0;
  while(guard++<240){const r=cycleRange(k);if(r.from>to)break;if(r.to>=from)out.push(k);
    const p=k.split('-');k=calMonthKey(new Date(Number(p[0]),Number(p[1]),1))}
  return out;
}
function accBalAt(acc,dateStr){
  let bal=acc.balance;
  for(const tx of state.transactions){
    if(tx.date<=dateStr)continue;
    let delta=0;
    if(tx.type==='income'&&tx.accountId===acc.id)delta=isLiab(acc)?-tx.amount:tx.amount;
    else if(tx.type==='expense'&&tx.accountId===acc.id)delta=isLiab(acc)?tx.amount:-tx.amount;
    else if(tx.type==='transfer'){
      if(tx.accountId===acc.id)delta=isLiab(acc)?tx.amount:-tx.amount;
      if(tx.toAccountId===acc.id)delta=isLiab(acc)?-tx.amount:tx.amount;
    }
    bal-=delta;
  }
  return isLiab(acc)?Math.max(0,bal):bal;
}
function investAt(dateStr){
  const byH={};
  state.investTx.filter(t=>t.date<=dateStr).forEach(t=>{
    const g=byH[t.holdingId]||(byH[t.holdingId]={holdingId:t.holdingId,qty:0,cost:0,ticker:t.ticker,name:t.name,market:t.market,currency:t.currency,last:t});
    if(t.type==='buy'){g.qty+=t.qty;g.cost+=t.qty*t.price+(t.fee||0)}
    else{const avg=g.qty>0?g.cost/g.qty:0;g.qty-=t.qty;g.cost-=avg*t.qty;if(g.qty<=1e-9){g.qty=0;g.cost=0}}
    g.last=t;
  });
  const rows=[];let valueIDR=0,costIDR=0;
  Object.values(byH).forEach(g=>{
    if(g.qty<=1e-9)return;
    const live=holdById(g.holdingId);
    const price=live?live.currentPrice:(g.qty>0?g.cost/g.qty:g.last.price);
    const conv=g.currency==='USD'?rate():1;
    const val=g.qty*price*conv,cst=g.cost*conv;
    rows.push({ticker:g.ticker,name:g.name,market:g.market,currency:g.currency,qty:g.qty,price,avgNative:g.qty>0?g.cost/g.qty:0,valueIDR:val,costIDR:cst});
    valueIDR+=val;costIDR+=cst;
  });
  const withTx=new Set(state.investTx.map(t=>t.holdingId));
  state.holdings.filter(h=>!withTx.has(h.id)).forEach(h=>{
    const conv=h.currency==='USD'?rate():1;
    const val=h.quantity*h.currentPrice*conv,cst=h.quantity*h.avgPrice*conv;
    rows.push({ticker:h.ticker,name:h.name,market:h.market,currency:h.currency,qty:h.quantity,price:h.currentPrice,avgNative:h.avgPrice,valueIDR:val,costIDR:cst});
    valueIDR+=val;costIDR+=cst;
  });
  rows.sort((a,b)=>b.valueIDR-a.valueIDR);
  return {rows,valueIDR,costIDR};
}
function netWorthAt(dateStr){
  let nw=0;
  state.accounts.forEach(a=>{const b=accBalAt(a,dateStr);nw+=isLiab(a)?-b:b});
  return nw+investAt(dateStr).valueIDR;
}
function resolveReportPeriod(){
  const modeEl=document.querySelector('input[name="repMode"]:checked');
  const mode=modeEl?modeEl.value:'now';
  const today=todayISO();
  if(mode==='monthly'){
    const mk=($('repMonth')&&$('repMonth').value)||monthKey();
    const r=cycleRange(mk);let to=r.to;if(to>today)to=today;
    return {mode,from:r.from,to,label:'Bulanan ('+fmtCycle(mk)+')'};
  }
  if(mode==='yearly'){
    const cy=new Date().getFullYear();
    const y=parseInt(($('repYear')&&$('repYear').value)||cy,10)||cy;
    let to=y+'-12-31';if(y===cy)to=today;
    return {mode,from:y+'-01-01',to,label:(y===cy?'Tahunan (Januari - hari ini) - '+y:'Tahunan - '+y)};
  }
  if(mode==='custom'){
    let from=($('repFrom')&&$('repFrom').value)||today;
    let to=($('repTo')&&$('repTo').value)||today;
    if(from>to){const tmp=from;from=to;to=tmp}
    return {mode,from,to,label:'Kustom'};
  }
  return {mode:'now',from:dstrAddDays(today,-364),to:today,label:'Snapshot saat ini + 12 bulan terakhir'};
}
function repModeChange(){
  const modeEl=document.querySelector('input[name="repMode"]:checked');
  const mode=modeEl?modeEl.value:'now';
  if($('repMonthWrap'))$('repMonthWrap').classList.toggle('hidden',mode!=='monthly');
  if($('repYearWrap'))$('repYearWrap').classList.toggle('hidden',mode!=='yearly');
  if($('repCustomWrap'))$('repCustomWrap').classList.toggle('hidden',mode!=='custom');
  renderReport();
}
function renderReport(){
  try{
    if($('repMonth')&&!$('repMonth').value)$('repMonth').value=monthKey();
    if($('repYear')&&!$('repYear').value)$('repYear').value=new Date().getFullYear();
    if($('repTo')&&!$('repTo').value)$('repTo').value=todayISO();
    if($('repFrom')&&!$('repFrom').value)$('repFrom').value=dstrAddDays(todayISO(),-29);
    const P=resolveReportPeriod();
    const openNW=netWorthAt(dstrAddDays(P.from,-1));
    const closeNW=netWorthAt(P.to);
    const ch=closeNW-openNW;
    const inP=d=>d.date>=P.from&&d.date<=P.to;
    if($('repPLabel'))$('repPLabel').textContent=P.label+' ('+fmtDate(P.from)+' s.d. '+fmtDate(P.to)+')';
    if($('repPOpen'))$('repPOpen').textContent=fmtIDR(openNW);
    if($('repPClose')){$('repPClose').textContent=fmtIDR(closeNW);$('repPClose').style.color=closeNW<0?'#E11D48':''}
    if($('repPChange')){$('repPChange').textContent=(ch>=0?'+':'-')+fmtIDR(Math.abs(ch))+(openNW?' ('+(ch/Math.abs(openNW)*100).toFixed(1)+'%)':'');$('repPChange').className='font-display font-extrabold text-lg '+(ch>=0?'text-emerald-600':'text-rose-600')}
    if($('repPInfo'))$('repPInfo').textContent=state.transactions.filter(inP).length+' transaksi - '+state.investTx.filter(t=>inP(t)&&t.type==='buy').length+' beli - '+state.investTx.filter(t=>inP(t)&&t.type==='sell').length+' jual - '+state.dividends.filter(inP).length+' dividen';
  }catch(e){console.error('renderReport',e)}
}
async function generatePDF(){
  const statusEl=$('repStatus');
  const setStatus=t=>{if(statusEl)statusEl.textContent=t};
  try{
    setStatus('Menyiapkan PDF...');
    const P=resolveReportPeriod();
    const today=todayISO();
    const inP=d=>d.date>=P.from&&d.date<=P.to;
    const txs=state.transactions.filter(inP).slice().sort((a,b)=>a.date.localeCompare(b.date));
    const openNW=netWorthAt(dstrAddDays(P.from,-1));
    const closeNW=netWorthAt(P.to);
    const invEnd=investAt(P.to);
    const accRows=state.accounts.map(a=>{const b=accBalAt(a,P.to);return {a,b,contrib:isLiab(a)?-b:b}});
    const incByCat={},expByCat={};let totInc=0,totExp=0;
    txs.forEach(t=>{
      if(t.type==='transfer')return;
      const c=catById(t.categoryId);const name=c?c.name:'Tanpa kategori';
      if(t.type==='income'){incByCat[name]=(incByCat[name]||0)+t.amount;totInc+=t.amount}
      else{expByCat[name]=(expByCat[name]||0)+t.amount;totExp+=t.amount}
    });
    const buys=state.investTx.filter(t=>t.type==='buy'&&inP(t)).sort((a,b)=>a.date.localeCompare(b.date));
    const sells=state.investTx.filter(t=>t.type==='sell'&&inP(t)).sort((a,b)=>a.date.localeCompare(b.date));
    const liqById={};state.liquidations.forEach(l=>liqById[l.id]=l);
    const divs=state.dividends.filter(d=>inP(d)&&d.date<=today).sort((a,b)=>a.date.localeCompare(b.date));
    const divNetIDR=divs.reduce((s,d)=>s+convAmt(divNet(d),d.currency,'IDR'),0);
    const buyTotalIDR=buys.reduce((s,t)=>s+convAmt(t.qty*t.price+(t.fee||0),t.currency,'IDR'),0);
    const sellTotalIDR=sells.reduce((s,t)=>s+convAmt(t.qty*t.price-(t.fee||0),t.currency,'IDR'),0);
    const months=monthsBetween(P.from,P.to);
    const budMap={};
    months.forEach(mk=>{state.budgets.filter(b=>b.month===mk).forEach(b=>{const c=catById(b.categoryId);if(!c)return;const g=budMap[c.name]||(budMap[c.name]={budget:0,spent:0});g.budget+=b.amount;g.spent+=catSpent(b.categoryId,mk)})});
    const signed=v=>(v>=0?'+':'-')+fmtIDR(Math.abs(v));

    const [{jsPDF},atMod]=await Promise.all([import('jspdf'),import('jspdf-autotable')]);
    const autoTable=atMod.default||atMod.autoTable||atMod;
    const doc=new jsPDF({unit:'mm',format:'a4'});
    const M=14;let y=0;
    const sectionTitle=t=>{if(y>258){doc.addPage();y=18}doc.setFont('helvetica','bold');doc.setFontSize(12);doc.setTextColor(15,90,85);doc.text(t,M,y);y+=6;doc.setTextColor(0,0,0)};
    const addTable=(head,rows,opts)=>{if(y>248){doc.addPage();y=18}autoTable(doc,Object.assign({head:[head],body:rows,startY:y,margin:{top:15,bottom:15,left:M,right:M},styles:{font:'helvetica',fontSize:8.5,cellPadding:2},headStyles:{fillColor:[15,118,110],textColor:255},alternateRowStyles:{fillColor:[240,253,250]}},opts||{}));y=(doc.lastAutoTable?doc.lastAutoTable.finalY:y)+7};
    const note=t=>{doc.setFont('helvetica','italic');doc.setFontSize(8.5);doc.setTextColor(100,116,139);const lines=doc.splitTextToSize(t,182);if(y+lines.length*4.2>278){doc.addPage();y=18}doc.text(lines,M,y);y+=lines.length*4.2+3;doc.setTextColor(0,0,0);doc.setFont('helvetica','normal')};

    // Header band
    doc.setFillColor(11,58,54);doc.rect(0,0,210,30,'F');
    doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(16);
    doc.text('ArusKu - Ringkasan Net Worth',M,12);
    doc.setFont('helvetica','normal');doc.setFontSize(10);
    doc.text('Laporan untuk financial planner  |  Periode: '+P.label+' ('+fmtDate(P.from)+' s.d. '+fmtDate(P.to)+')',M,20);
    doc.text('Nama: '+(state.settings.userName||'-')+'  |  Dibuat: '+fmtDate(today)+'  |  Kurs USD/IDR dipakai: '+fmtIDR(rate())+(state.settings.fxUpdatedAt?' (diperbarui '+new Date(state.settings.fxUpdatedAt).toLocaleDateString('id-ID')+')':' (manual)'),M,25.5);
    doc.setTextColor(0,0,0);y=40;

    sectionTitle('1. Ringkasan Eksekutif');
    addTable(['Komponen','Nilai'],[
      ['Net worth awal periode ('+fmtDate(dstrAddDays(P.from,-1))+')',fmtIDR(openNW)],
      ['Net worth akhir periode ('+fmtDate(P.to)+')',fmtIDR(closeNW)],
      ['Perubahan net worth',signed(closeNW-openNW)+(openNW?' ('+(((closeNW-openNW)/Math.abs(openNW))*100).toFixed(1)+'%)':'')],
      ['Total pemasukan',fmtIDR(totInc)],
      ['Total pengeluaran',fmtIDR(totExp)],
      ['Arus kas bersih (pemasukan - pengeluaran)',signed(totInc-totExp)],
      ['Tingkat tabungan',totInc?(((totInc-totExp)/totInc)*100).toFixed(1)+'%':'-'],
      ['Dividen diterima, net (setara Rp)',fmtIDR(divNetIDR)],
      ['Pembelian investasi, total biaya (Rp)',fmtIDR(buyTotalIDR)],
      ['Hasil penjualan/pencairan investasi (Rp)',fmtIDR(sellTotalIDR)],
    ],{columnStyles:{0:{fontStyle:'bold',cellWidth:95}},didParseCell:function(data){if(data.section==='body'&&data.row.index===2&&data.column.index===1){const raw=String(data.cell.raw||'');data.cell.styles.textColor=raw.indexOf('+')===0?[5,150,105]:(raw.indexOf('-')===0?[225,29,72]:[0,0,0])}}});

    sectionTitle('2. Posisi Keuangan per '+fmtDate(P.to));
    const sumContrib=accRows.reduce((s,r)=>s+r.contrib,0);
    addTable(['Rekening','Jenis','Saldo (Rp)','Kontribusi ke Net Worth (Rp)'],
      accRows.map(r=>[r.a.name,r.a.type,fmtIDR(r.b),r.contrib<0?'-'+fmtIDR(Math.abs(r.contrib)):fmtIDR(r.contrib)])
        .concat([['TOTAL REKENING','', '', fmtIDR(sumContrib)]]));
    note('Saldo utang (kartu kredit/pinjaman) mengurangi net worth. Saldo historis direkonstruksi dari riwayat transaksi.');
    addTable(['Investasi','Kelas','Jumlah','Harga per Unit','Nilai (Rp)','Biaya (Rp)','Laba/Rugi Belum Realisasi (Rp)'],
      invEnd.rows.map(r=>[r.name+' ('+holdCode(r)+')',r.market||'-',fmtNum(r.qty),fmtNative(r.price,r.currency),fmtIDR(r.valueIDR),fmtIDR(r.costIDR),signed(r.valueIDR-r.costIDR)])
        .concat([['TOTAL INVESTASI','','','',fmtIDR(invEnd.valueIDR),fmtIDR(invEnd.costIDR),signed(invEnd.valueIDR-invEnd.costIDR)]]),
      {didParseCell:function(data){if(data.section==='body'&&data.column.index===6){const raw=String(data.cell.raw||'');data.cell.styles.textColor=raw.indexOf('+')===0?[5,150,105]:(raw.indexOf('-')===0?[225,29,72]:[0,0,0])}}});
    note('Nilai investasi memakai harga terkini saat laporan dibuat (Yahoo Finance/CoinGecko/manual). Jumlah unit per tanggal mengikuti ledger beli/jual aplikasi.');

    sectionTitle('3. Arus Kas per Kategori');
    const byCatRows=m=>Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([n,v])=>[n,fmtIDR(v)]);
    addTable(['Pemasukan per Kategori','Nominal (Rp)'],byCatRows(incByCat).concat([['TOTAL PEMASUKAN',fmtIDR(totInc)]]));
    addTable(['Pengeluaran per Kategori','Nominal (Rp)'],byCatRows(expByCat).concat([['TOTAL PENGELUARAN',fmtIDR(totExp)]]));
    note('Transfer antar rekening tidak dihitung sebagai pemasukan/pengeluaran. Pembelian investasi (kategori Investasi) dan pencairan (kategori Pencairan Investasi) termasuk dalam arus kas di atas.');

    sectionTitle('4. Aktivitas Investasi & Dividen');
    addTable(['Tanggal','Aset','Jumlah','Harga per Unit','Total Biaya (Rp)'],
      buys.map(t=>[fmtDate(t.date),t.name+' ('+holdCode(t)+')',fmtNum(t.qty),fmtNative(t.price,t.currency),fmtIDR(convAmt(t.qty*t.price+(t.fee||0),t.currency,'IDR'))])
        .concat([['TOTAL PEMBELIAN','','','',fmtIDR(buyTotalIDR)]]));
    addTable(['Tanggal','Aset','Jumlah','Harga Jual','Hasil Penjualan (Rp)','Realisasi Laba/Rugi'],
      sells.map(t=>{const l=liqById[t.liquidationId];const pl=l?liqPL(l)*convAmt(1,t.currency,'IDR'):0;return [fmtDate(t.date),t.name+' ('+holdCode(t)+')',fmtNum(t.qty),fmtNative(t.price,t.currency),fmtIDR(convAmt(t.qty*t.price-(t.fee||0),t.currency,'IDR')),l?signed(pl):'-']})
        .concat([['TOTAL PENJUALAN','','','','',fmtIDR(sellTotalIDR)]]));
    addTable(['Tanggal','Aset','Per Lembar','Saham','Kotor','Pajak','Net Diterima (Rp)'],
      divs.map(d=>[fmtDate(d.date),d.name+' ('+holdCode(d)+')',fmtNative(d.perShare,d.currency),fmtNum(d.shares),fmtNative(divGross(d),d.currency),fmtNative(divTax(d),d.currency)+' ('+(d.taxPct||0)+'%)',fmtIDR(convAmt(divNet(d),d.currency,'IDR'))])
        .concat([['TOTAL DIVIDEN DITERIMA','','','','','',fmtIDR(divNetIDR)]]));

    const budRows=Object.entries(budMap).sort((a,b)=>b[1].budget-a[1].budget).map(([n,g])=>[n,fmtIDR(g.budget),fmtIDR(g.spent),signed(g.budget-g.spent),g.budget?Math.round(g.spent/g.budget*100)+'%':'-']);
    if(budRows.length){
      sectionTitle('5. Anggaran vs Realisasi');
      addTable(['Kategori Anggaran','Anggaran (Rp)','Realisasi (Rp)','Sisa (Rp)','Terpakai'],budRows);
      note('Anggaran dijumlahkan dari anggaran bulanan pada bulan-bulan dalam periode laporan.');
    }

    if(months.length>1){
      sectionTitle('6. Tren Net Worth Bulanan');
      let prev=null;
      const trows=months.map(mk=>{const end=monthEndISO(mk)>today?today:monthEndISO(mk);const nw=netWorthAt(end);const chTxt=prev===null?'-':signed(nw-prev);prev=nw;return [fmtMonth(mk),fmtIDR(nw),chTxt]});
      addTable(['Bulan','Net Worth Akhir Bulan (Rp)','Perubahan (Rp)'],trows);
    }

    sectionTitle((months.length>1?'7':'6')+'. Lampiran - Riwayat Transaksi ('+txs.length+' transaksi)');
    const MAXROWS=400;
    const arows=txs.slice(0,MAXROWS).map(t=>{
      const c=catById(t.categoryId);const a1=accById(t.accountId);const a2=accById(t.toAccountId);
      const typeLbl=t.type==='income'?'Pemasukan':t.type==='expense'?'Pengeluaran':'Transfer';
      const amt=t.type==='income'?'+'+fmtIDR(t.amount):t.type==='expense'?'-'+fmtIDR(t.amount):fmtIDR(t.amount);
      return [fmtDate(t.date),typeLbl,c?c.name:(t.type==='transfer'?'Transfer':'-'),(a1?a1.name:'-')+(a2?' -> '+a2.name:''),amt,t.note||'-'];
    });
    addTable(['Tanggal','Tipe','Kategori','Rekening','Nominal (Rp)','Catatan'],arows);
    if(txs.length>MAXROWS)note('Lampiran dibatasi '+MAXROWS+' transaksi pertama dalam periode ini ('+txs.length+' total). Persempit periode (mis. Bulanan) untuk lampiran lengkap.');

    sectionTitle('Catatan Metodologi');
    [
      '1. Net worth = saldo rekening aset + nilai investasi - utang (kartu kredit/pinjaman) per tanggal laporan.',
      '2. Nilai investasi pada periode lampau adalah estimasi: jumlah unit dari ledger beli/jual aplikasi dikali harga terkini saat laporan dibuat. Aplikasi tidak menyimpan harga historis.',
      '3. Konversi USD ke Rp memakai kurs saat ini '+fmtIDR(rate())+'/USD'+(state.settings.fxUpdatedAt?' (diperbarui '+new Date(state.settings.fxUpdatedAt).toLocaleString('id-ID')+')':' (input manual)')+'.',
      '4. Dividen ditampilkan net setelah pajak yang tercatat per transaksi (bawaan IDX 10%, AS 30% withholding; dapat diubah per catatan).',
      '5. Dokumen ini adalah ringkasan data pribadi dari aplikasi ArusKu untuk keperluan analisis bersama financial planner, dan bukan rekomendasi investasi.',
    ].forEach(n=>note(n));

    const pages=doc.getNumberOfPages();
    for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(120,130,140);doc.text('ArusKu Net Worth Summary - halaman '+i+' dari '+pages+' - dibuat '+fmtDate(today),M,290);doc.setTextColor(0,0,0)}
    const fname='arusk-networth-'+P.mode+'-'+P.from+'-'+P.to+'.pdf';
    doc.save(fname);
    setStatus('PDF terunduh: '+fname+' ('+pages+' halaman)');
    toast('Laporan PDF <b>'+fname+'</b> berhasil dibuat ('+pages+' halaman).');
  }catch(e){
    console.error('generatePDF',e);
    setStatus('Gagal membuat PDF: '+(e&&e.message?e.message:e));
    toast('Gagal membuat PDF: '+esc(e&&e.message?e.message:e),false);
  }
}


/* ================= INVESTMENT GOALS (GOAL-BASED TRACKING) ================= */
function goalById(id){return state.goals.find(g=>g.id===id)}
function allocatedQty(hid){return state.allocations.filter(a=>a.holdingId===hid).reduce((s,a)=>s+a.qty,0)}
function goalValueIDR(goalId){
  let val=0,cost=0;
  state.allocations.filter(a=>a.goalId===goalId).forEach(a=>{
    const h=holdById(a.holdingId);if(!h)return;
    const conv=h.currency==='USD'?rate():1;
    val+=a.qty*h.currentPrice*conv;cost+=a.qty*h.avgPrice*conv;
  });
  return {valueIDR:val,costIDR:cost};
}
function scaleAllocations(hid,qtyBefore,qtyAfter){
  let allocs=state.allocations.filter(a=>a.holdingId===hid);
  if(!allocs.length)return;
  if(qtyAfter<=0){state.allocations=state.allocations.filter(a=>a.holdingId!==hid);return}
  const totalBefore=allocs.reduce((s,a)=>s+a.qty,0);
  if(totalBefore<=0)return;
  const targetTotal=Math.min(totalBefore,qtyAfter);
  const factor=targetTotal/totalBefore;
  allocs.forEach(a=>a.qty=rQty(a.qty*factor));
  const drift=rQty(targetTotal-allocs.reduce((s,a)=>s+a.qty,0));
  if(drift!==0){const big=allocs.reduce((m,a)=>a.qty>m.qty?a:m,allocs[0]);big.qty=rQty(Math.max(0,big.qty+drift))}
  state.allocations=state.allocations.filter(a=>a.holdingId!==hid||a.qty>1e-9);
}
function allocChipsHTML(h){
  const allocs=state.allocations.filter(a=>a.holdingId===h.id);
  const aq=allocs.reduce((s,a)=>s+a.qty,0);
  const chips=allocs.map(a=>{const g=goalById(a.goalId);if(!g)return'';return '<span class="badge mb-1 inline-block" style="background:'+g.color+'18;color:'+g.color+'">'+esc(g.name)+' · '+fmtNum(a.qty)+'</span>'}).join('<br>');
  const rem=rQty(h.quantity-aq);
  const remChip=rem>1e-9?'<span class="badge inline-block" style="background:#FEF3C7;color:#92400E">belum dialokasi '+fmtNum(rem)+'</span>':'';
  return (chips||'<span class="text-slate-300 text-xs">—</span>')+(chips&&remChip?'<br>':'')+remChip;
}
function renderDashGoals(){
  const el=$('dashGoals');if(!el)return;
  if(!state.goals.length){el.innerHTML='<div class="text-center py-3 text-slate-400 text-sm">Belum ada goal investasi. <button class="text-teal-700 font-bold hover:underline" onclick="openGoal()">Buat goal pertama</button> — mis. Dana Darurat dari gabungan saham + RDPU.</div>';return}
  const rows=state.goals.map(g=>{const v=goalValueIDR(g.id);return {g,...v,pct:g.targetIDR?v.valueIDR/g.targetIDR*100:0}}).sort((a,b)=>b.pct-a.pct);
  el.innerHTML='<div class="space-y-4">'+rows.slice(0,4).map(r=>`
    <div><div class="flex justify-between text-[13px] mb-1.5"><span class="font-semibold flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full" style="background:${r.g.color}"></span>${esc(r.g.name)}</span><span class="text-slate-500">${fmtShort(r.valueIDR)} <span class="text-slate-300">/ ${r.g.targetIDR?fmtShort(r.g.targetIDR):'target bebas'}</span> · <b>${r.g.targetIDR?r.pct.toFixed(1):'-'}%</b></span></div>
    <div class="prog"><div style="width:${Math.min(100,r.pct)}%;background:${r.g.color}"></div></div></div>`).join('')+'</div>';
}
function renderGoals(){
  const t=totals();
  let allocVal=0,unallocVal=0;
  state.holdings.forEach(h=>{
    const conv=h.currency==='USD'?rate():1;
    const aq=Math.min(allocatedQty(h.id),h.quantity);
    allocVal+=aq*h.currentPrice*conv;
    unallocVal+=Math.max(0,h.quantity-aq)*h.currentPrice*conv;
  });
  const totalTarget=state.goals.reduce((s,g)=>s+(g.targetIDR||0),0);
  const card=(l,v,sub,c)=>`<div class="card p-5"><div class="text-[11px] font-bold" style="color:${c}">${l}</div><div class="font-display font-extrabold text-xl lg:text-2xl mt-1">${v}</div><div class="text-[12px] text-slate-400 mt-0.5">${sub}</div></div>`;
  $('goalSummary').innerHTML=
    card('TOTAL TERALOKASI KE GOAL',fmtShort(allocVal),state.goals.length+' goal aktif','#0F766E')+
    card('BELUM DIALOKASIKAN',fmtShort(unallocVal),state.holdings.filter(h=>allocatedQty(h.id)<h.quantity-1e-9).length+' investasi belum penuh ter-tag','#D97706')+
    card('TOTAL TARGET SEMUA GOAL',fmtShort(totalTarget),'akumulasi target (Rp)','#334155')+
    card('PROGRESS TOTAL',totalTarget?Math.min(100,allocVal/totalTarget*100).toFixed(1)+'%':'-','dari total target goal','#7C3AED');
  $('goalGrid').innerHTML=state.goals.map(g=>{
    const v=goalValueIDR(g.id);
    const pct=g.targetIDR?v.valueIDR/g.targetIDR*100:0;
    const sisa=Math.max(0,(g.targetIDR||0)-v.valueIDR);
    const pl=v.valueIDR-v.costIDR;
    let dl='';
    if(g.deadline){
      const days=Math.round((new Date(g.deadline+'T00:00:00')-new Date(todayISO()+'T00:00:00'))/86400000);
      const months=Math.max(0,Math.round(days/30.44));
      dl=days<0?'<span class="badge bg-rose-50 text-rose-700">DEADLINE LEWAT</span>':'<span class="badge bg-slate-100 text-slate-600">'+fmtDate(g.deadline)+' · ±'+months+' bulan lagi</span>';
    }
    const items=state.allocations.filter(a=>a.goalId===g.id).map(a=>{
      const h=holdById(a.holdingId);if(!h)return'';
      const conv=h.currency==='USD'?rate():1;
      return `<div class="flex items-center gap-2.5 py-1.5">
        <span class="w-8 h-8 rounded-lg bg-violet-50 text-violet-700 flex items-center justify-center font-extrabold text-[9px] flex-shrink-0 px-1 text-center">${esc(holdCode(h))}</span>
        <div class="flex-1 min-w-0"><div class="font-semibold text-[12px] truncate">${esc(h.name)}</div><div class="text-[11px] text-slate-400">${fmtNum(a.qty)} ${esc(h.market||'')} · @ ${fmtNative(h.currentPrice,h.currency)}</div></div>
        <div class="font-bold text-[12px]">${fmtShort(a.qty*h.currentPrice*conv)}</div></div>`;
    }).join('');
    return `<div class="card overflow-hidden">
      <div class="h-1.5" style="background:${g.color}"></div>
      <div class="p-5">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0"><span class="w-3.5 h-3.5 rounded-full flex-shrink-0" style="background:${g.color}"></span><h3 class="font-display font-extrabold truncate">${esc(g.name)}</h3></div>
          <div class="flex gap-1 flex-shrink-0"><button onclick="openGoal('${g.id}')" class="text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg px-2.5 py-1">Ubah</button><button onclick="deleteGoal('${g.id}')" class="text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg px-2.5 py-1">Hapus</button></div>
        </div>
        ${g.note?'<p class="text-[12px] text-slate-400 mt-1">'+esc(g.note)+'</p>':''}
        <div class="flex items-end justify-between mt-4"><div><div class="font-display text-2xl font-extrabold">${fmtShort(v.valueIDR)}</div><div class="text-[12px] text-slate-400">dari target ${g.targetIDR?fmtIDR(g.targetIDR):'bebas (tanpa target)'}</div></div>
        <div class="text-right"><div class="font-display font-extrabold text-lg" style="color:${g.color}">${g.targetIDR?pct.toFixed(1)+'%':'-'}</div><div class="text-[11px] text-slate-400">${g.targetIDR?('kurang '+fmtShort(sisa)):'progres bebas'}</div></div></div>
        <div class="prog mt-2 !h-2.5"><div style="width:${Math.min(100,pct)}%;background:${g.color}"></div></div>
        <div class="flex flex-wrap items-center gap-2 mt-3 text-[12px]">
          <span class="${pl>=0?'text-emerald-600':'text-rose-600'} font-bold">${pl>=0?'+':'-'}${fmtShort(Math.abs(pl))} <span class="text-slate-400 font-semibold">dari biaya ${fmtShort(v.costIDR)}</span></span>
          ${dl}
        </div>
        <div class="border-t border-slate-100 mt-3 pt-2">${items||'<p class="text-[12px] text-slate-400 py-2">Belum ada investasi teralokasi ke goal ini.</p>'}</div>
        <button onclick="openAllocation(null,'${g.id}')" class="w-full mt-3 text-[12px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-xl py-2.5">＋ Alokasikan Investasi ke Goal Ini</button>
      </div>
    </div>`;
  }).join('')||`<div class="card p-10 text-center text-slate-400 md:col-span-2 xl:col-span-3">
      <div class="font-semibold text-slate-600 mb-1">Belum ada goal investasi</div>
      <p class="text-sm mb-4">Mulai dari preset atau buat goal sendiri — satu investasi bisa dibagi ke beberapa goal.</p>
      <div class="flex flex-wrap justify-center gap-2">
        <button class="chip" onclick="quickAddGoal('Dana Darurat')">＋ Dana Darurat (target awal ±6× pengeluaran bulanan)</button>
        <button class="chip" onclick="quickAddGoal('Pensiun')">＋ Pensiun</button>
        <button class="chip" onclick="quickAddGoal('Pendidikan')">＋ Pendidikan</button>
      </div></div>`;
  const unallocRows=state.holdings.filter(h=>allocatedQty(h.id)<h.quantity-1e-9).map(h=>{
    const rem=rQty(h.quantity-allocatedQty(h.id));
    const conv=h.currency==='USD'?rate():1;
    return `<div class="flex items-center gap-3 border border-slate-100 rounded-2xl px-4 py-3">
      <span class="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center font-extrabold text-[10px] flex-shrink-0 px-1 text-center">${esc(holdCode(h))}</span>
      <div class="flex-1 min-w-0"><div class="font-semibold text-[14px] truncate">${esc(h.name)}</div><div class="text-[12px] text-slate-400">${esc(h.ticker||h.market)} · dimiliki ${fmtNum(h.quantity)} · teralokasi ${fmtNum(allocatedQty(h.id))} · sisa ${fmtNum(rem)} (${fmtShort(rem*h.currentPrice*conv)})</div></div>
      <button onclick="openAllocation('${h.id}')" class="text-[12px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg px-3 py-1.5 flex-shrink-0">Atur Goal</button>
    </div>`;
  }).join('');
  $('goalUnallocated').innerHTML=unallocRows?('<div class="space-y-2">'+unallocRows+'</div>'):'<p class="text-slate-400 text-sm">Semua investasi sudah teralokasi penuh ke goal. Kerja bagus.</p>';
}
function openGoal(id){
  editingGoal=id||null;
  $('goalModalTitle').textContent=id?'Ubah Goal':'Tambah Goal Investasi';
  $('goalName').value='';$('goalTarget').value='';$('goalDeadline').value='';$('goalColor').value='#0F766E';$('goalNote').value='';
  if(id){const g=goalById(id);if(!g)return;$('goalName').value=g.name;$('goalTarget').value=g.targetIDR||'';$('goalDeadline').value=g.deadline||'';$('goalColor').value=g.color||'#0F766E';$('goalNote').value=g.note||''}
  showModal('formGoal');
}
function saveGoal(e){
  e.preventDefault();
  const name=$('goalName').value.trim();
  if(!name){toast('Nama goal wajib diisi.',false);return false}
  const data={name,targetIDR:Number($('goalTarget').value)||0,deadline:$('goalDeadline').value||null,color:$('goalColor').value||'#0F766E',note:$('goalNote').value.trim()};
  if(editingGoal){state.goals=state.goals.map(g=>g.id===editingGoal?{...g,...data}:g)}
  else state.goals.unshift({id:uid(),...data});
  save();closeModals();renderAll();toast('Goal <b>'+esc(name)+'</b> tersimpan.');return false;
}
function deleteGoal(id){
  const g=goalById(id);if(!g)return;
  const n=state.allocations.filter(a=>a.goalId===id).length;
  if(!confirm('Hapus goal "'+g.name+'"?\n'+(n?n+' alokasi investasi akan menjadi belum teralokasi (investasinya tidak ikut terhapus).':'Goal ini belum punya alokasi.')))return;
  state.goals=state.goals.filter(x=>x.id!==id);
  state.allocations=state.allocations.filter(a=>a.goalId!==id);
  save();renderAll();toast('Goal '+esc(g.name)+' dihapus. Alokasinya menjadi belum teralokasi.');
}
function quickAddGoal(name){
  if(state.goals.some(g=>normName(g.name)===normName(name))){toast('Goal '+esc(name)+' sudah ada.',false);return}
  let target=0;
  if(name==='Dana Darurat'){
    let tot=0;
    makeCycleList(monthKey(),3).forEach(x=>{tot+=monthSums(x.key).expense});
    target=Math.round(tot/3*6);
  }
  const colors={'Dana Darurat':'#0F766E','Pensiun':'#7C3AED','Pendidikan':'#2563EB'};
  state.goals.unshift({id:uid(),name,targetIDR:target,deadline:null,color:colors[name]||'#0F766E',note:''});
  save();renderAll();
  toast('Goal <b>'+esc(name)+'</b> dibuat'+(target?' dengan target awal '+fmtIDR(target)+' (±6× pengeluaran bulanan) — ubah target/deadline lewat Ubah.':'. Atur targetnya lewat Ubah.'));
}
function loadAllocRows(){
  const hid=$('allocHolding').value;const h=holdById(hid);
  const wrap=$('allocGoalRows');if(!wrap)return;
  if(!h){if($('allocInfo'))$('allocInfo').textContent='';wrap.innerHTML='<p class="text-slate-400 text-sm">Belum ada investasi.</p>';return}
  if($('allocInfo'))$('allocInfo').innerHTML='<b>'+esc(holdCode(h))+'</b> — '+esc(h.name)+' · Dimiliki: <b>'+fmtNum(h.quantity)+'</b> · Rata-rata: '+fmtNative(h.avgPrice,h.currency)+' · Harga kini: '+fmtNative(h.currentPrice,h.currency);
  wrap.innerHTML=state.goals.length?state.goals.map(g=>{
    const cur=(state.allocations.find(a=>a.holdingId===hid&&a.goalId===g.id)||{}).qty||0;
    return '<div class="flex items-center gap-3 border border-slate-100 rounded-2xl px-4 py-3">'
      +'<span class="w-3 h-3 rounded-full flex-shrink-0" style="background:'+g.color+'"></span>'
      +'<div class="flex-1 min-w-0"><div class="font-semibold text-[13px] truncate">'+esc(g.name)+'</div><div class="text-[11px] text-slate-400">target '+(g.targetIDR?fmtIDR(g.targetIDR):'bebas')+'</div></div>'
      +'<input type="number" step="any" min="0" data-alloc-goal="'+g.id+'" value="'+(cur||'')+'" placeholder="0" class="input !w-[120px]" oninput="recalcAllocPreview()">'
      +'<button type="button" title="Alokasikan semua sisa ke goal ini" onclick="allocMaxToGoal(\''+g.id+'\')" class="text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg px-2.5 py-2 flex-shrink-0">Max</button>'
      +'<span class="text-[11px] text-slate-400 flex-shrink-0">lembar/unit</span></div>';
  }).join(''):'<p class="text-slate-400 text-sm">Belum ada goal. Buat dulu lewat menu Goal Investasi.</p>';
  recalcAllocPreview();
}
function recalcAllocPreview(){
  const h=holdById($('allocHolding')?$('allocHolding').value:'');if(!h)return;
  let sum=0;document.querySelectorAll('[data-alloc-goal]').forEach(inp=>{sum+=Number(inp.value)||0});
  const rem=rQty(h.quantity-sum);
  const el=$('allocPreview');if(!el)return;
  el.innerHTML='Total dialokasikan: <b>'+fmtNum(rQty(sum))+'</b> dari '+fmtNum(h.quantity)+' dimiliki · '
    +(rem<-1e-9?'<span class="text-rose-600"><b>Melebihi kepemilikan sebesar '+fmtNum(rQty(-rem))+'</b></span>':'Belum dialokasikan: <b>'+fmtNum(Math.max(0,rem))+'</b>');
}
function allocRemaining(excludeGoalId){
  const h=holdById($('allocHolding').value);if(!h)return 0;
  let others=0;
  document.querySelectorAll('[data-alloc-goal]').forEach(inp=>{if(inp.dataset.allocGoal!==excludeGoalId)others+=Number(inp.value)||0});
  return Math.max(0,rQty(h.quantity-others));
}
function allocMaxToGoal(goalId){
  const inp=document.querySelector('[data-alloc-goal="'+goalId+'"]');if(!inp)return;
  inp.value=allocRemaining(goalId);
  recalcAllocPreview();
}
function allocAllToGoal(){
  const gid=$('allocAllGoal').value;
  if(!gid){toast('Pilih goal tujuan dulu.',false);return}
  allocMaxToGoal(gid);
  const g=goalById(gid);
  toast('Semua sisa dialokasikan ke <b>'+esc(g?g.name:'goal ini')+'</b> — klik Simpan untuk menerapkan.');
}
function openAllocation(holdingId,goalId){
  if(!state.holdings.length){toast('Belum ada investasi. Tambahkan investasi dulu di halaman Investasi.',false);return}
  if(!state.goals.length){toast('Buat goal dulu sebelum mengalokasikan investasi.',false);(subTab.assets='goals',go('assets'));openGoal();return}
  $('allocModalTitle').textContent='Atur Alokasi Goal';
  $('allocHolding').innerHTML=state.holdings.map(h=>`<option value="${h.id}">${esc(holdCode(h))} — ${esc(h.name)} (${h.currency}) · milik ${fmtNum(h.quantity)}</option>`).join('');
  $('allocAllGoal').innerHTML=state.goals.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('');
  if(goalId&&goalById(goalId))$('allocAllGoal').value=goalId;
  if(holdingId&&holdById(holdingId))$('allocHolding').value=holdingId;
  loadAllocRows();
  showModal('formAllocation');
}
function saveAllocation(e){
  e.preventDefault();
  const h=holdById($('allocHolding').value);if(!h)return false;
  const entries=[];let sum=0;
  document.querySelectorAll('[data-alloc-goal]').forEach(inp=>{
    const q=Number(inp.value)||0;
    if(q<0)return;
    sum+=q;entries.push({goalId:inp.dataset.allocGoal,qty:q});
  });
  if(sum>h.quantity+1e-9){toast('Total alokasi ('+fmtNum(rQty(sum))+') melebihi jumlah dimiliki ('+fmtNum(h.quantity)+' '+holdCode(h)+'). Kurangi dulu.',false);return false}
  entries.forEach(en=>{
    const ex=state.allocations.find(a=>a.holdingId===h.id&&a.goalId===en.goalId);
    if(en.qty>1e-9){if(ex)ex.qty=en.qty;else state.allocations.push({id:uid(),holdingId:h.id,goalId:en.goalId,qty:en.qty})}
    else if(ex)state.allocations=state.allocations.filter(a=>a.id!==ex.id);
  });
  save();closeModals();renderAll();
  toast('Alokasi goal '+esc(holdCode(h))+' tersimpan: '+fmtNum(rQty(sum))+' dari '+fmtNum(h.quantity)+' teralokasi.');
  return false;
}


/* ================= AUTHENTICATION ================= */
let _currentUser=null,_forcePwChange=false;
function authShowError(msg){const el=$('authError');if(el){el.textContent=msg;el.classList.remove('hidden')}}
function switchAuthTab(tab){
  const isLogin=tab==='login';
  $('loginForm').classList.toggle('hidden',!isLogin);
  $('registerForm').classList.toggle('hidden',isLogin);
  const bL=$('authTabLogin'),bR=$('authTabRegister');
  if(bL)bL.className='py-2 rounded-full text-[13px] font-bold '+(isLogin?'bg-[#0F172A] text-white':'text-slate-500');
  if(bR)bR.className='py-2 rounded-full text-[13px] font-bold '+(!isLogin?'bg-[#0F172A] text-white':'text-slate-500');
  const e=$('authError');if(e)e.classList.add('hidden');
}
function updateAuthUI(me){
  _currentUser=me?me.username:null;
  const el=$('authUserLabel');if(el)el.textContent=me?('Masuk sebagai '+me.username):'';
}
async function doLogin(e){
  e.preventDefault();
  const username=$('loginUser').value.trim(),password=$('loginPass').value;
  try{
    const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({username,password})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||'Gagal masuk');
    try{Object.keys(localStorage).filter(k=>k.startsWith('arusku_finance_')).forEach(k=>localStorage.removeItem(k))}catch(_e){}
    location.reload();
  }catch(err){authShowError(err.message||'Gagal masuk')}
  return false;
}
async function doRegister(e){
  e.preventDefault();
  const username=$('regUser').value.trim(),password=$('regPass').value,p2=$('regPass2').value;
  if(password!==p2){authShowError('Password dan konfirmasi tidak sama.');return false}
  try{
    const r=await fetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({username,password})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||'Gagal mendaftar');
    try{Object.keys(localStorage).filter(k=>k.startsWith('arusku_finance_')).forEach(k=>localStorage.removeItem(k))}catch(_e){}
    location.reload();
  }catch(err){authShowError(err.message||'Gagal mendaftar')}
  return false;
}
async function doLogout(){
  try{await fetch('/api/auth/logout',{method:'POST',credentials:'include'})}catch(_e){}
  try{Object.keys(localStorage).filter(k=>k.startsWith('arusku_finance_')).forEach(k=>localStorage.removeItem(k))}catch(_e){}
  location.reload();
}
function togglePwVisibility(btn){
  const inp=btn.parentElement.querySelector('input');if(!inp)return;
  const show=inp.type==='password';
  inp.type=show?'text':'password';
  const on=btn.querySelector('.eye-on'),off=btn.querySelector('.eye-off');
  if(on)on.classList.toggle('hidden',show);
  if(off)off.classList.toggle('hidden',!show);
  btn.setAttribute('aria-label',show?'Sembunyikan password':'Tampilkan password');
  inp.focus();
}
function openChangePassword(){
  if($('pwCurrent'))$('pwCurrent').value='';
  if($('pwNew'))$('pwNew').value='';
  if($('pwNew2'))$('pwNew2').value='';
  const pe=$('pwError');if(pe)pe.classList.add('hidden');
  const note=$('pwForceNote');if(note)note.classList.toggle('hidden',!_forcePwChange);
  const cancel=$('pwCancelBtn');if(cancel)cancel.style.display=_forcePwChange?'none':'';
  showModal('formChangePass');
}
async function saveChangePassword(e){
  e.preventDefault();
  const cur=$('pwCurrent').value,np=$('pwNew').value,np2=$('pwNew2').value;
  const showErr=m=>{const el=$('pwError');if(el){el.textContent=m;el.classList.remove('hidden')}};
  if(np!==np2){showErr('Password baru dan konfirmasi tidak sama.');return false}
  if(np.length<8){showErr('Password baru minimal 8 karakter.');return false}
  try{
    const r=await fetch('/api/auth/change-password',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({currentPassword:cur,newPassword:np})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||'Gagal mengganti password');
    _forcePwChange=false;
    closeModals();
    updateAuthUI({username:_currentUser,mustChangePassword:false});
    toast('Password berhasil diubah.');
  }catch(err){showErr(err.message||'Gagal mengganti password')}
  return false;
}


/* ================= INSTRUMENT CATEGORIES ================= */
function renderInstrumentCategories(){
  const el=$('instrumentCategories');if(!el)return;
  const sel=$('holdMarket');const cur=sel?sel.value:'';
  if(sel){
    sel.innerHTML=allMarkets().map(m=>`<option value="${esc(m)}">${esc(INV_LABELS(m))}</option>`).join('');
    if([...sel.options].some(o=>o.value===cur))sel.value=cur;
  }
  const used={};state.holdings.forEach(h=>{used[h.market]=(used[h.market]||0)+1});
  el.innerHTML=allMarkets().map(m=>{
    const c=customMarkets().find(x=>x.name===m);
    const col=INV_COLORS(m);
    return `<span class="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold">
      <span class="w-2.5 h-2.5 rounded-full" style="background:${col}"></span>
      <span>${esc(INV_LABELS(m))}</span>
      ${used[m]?`<span class="text-slate-400 font-normal">${used[m]} aset</span>`:''}
      ${c?`<button onclick="openInstrumentCategory('${esc(c.id)}')" class="text-teal-700 font-bold hover:underline ml-1">Ubah</button><button onclick="deleteInstrumentCategory('${esc(c.id)}')" class="text-rose-600 font-bold hover:underline">Hapus</button>`:''}
    </span>`}).join('');
}
let editingInstrumentCat=null;
function openInstrumentCategory(id){
  editingInstrumentCat=id||null;
  const c=id?customMarkets().find(x=>x.id===id):null;
  $('instCatModalTitle').textContent=c?'Ubah Kategori Instrumen':'Tambah Kategori Instrumen';
  $('instCatName').value=c?c.name:'';$('instCatLabel').value=c?(c.label||''):'';
  $('instCatColor').value=c?(c.color||'#0F766E'):'#0F766E';
  $('instCatNoTicker').checked=c?!!c.noTicker:false;
  $('instCatManualPrice').checked=c?!!c.manualPrice:true;
  $('instCatName').disabled=!!c;
  showModal('formInstrumentCat');
}
function saveInstrumentCategory(e){
  e.preventDefault();
  let name=$('instCatName').value.trim();
  if(!name){toast('Nama kategori wajib.',false);return false}
  name=name.replace(/\\s+/g,' ');
  if(DEFAULT_MARKETS.includes(name)){toast('Nama itu adalah kategori bawaan — tidak bisa ditambahkan/diubah.',false);return false}
  const dup=customMarkets().find(c=>c.name.toLowerCase()===name.toLowerCase()&&c.id!==editingInstrumentCat);
  if(dup){toast('Kategori dengan nama itu sudah ada.',false);return false}
  const data={name,label:$('instCatLabel').value.trim()||name,color:$('instCatColor').value||'#0F766E',noTicker:$('instCatNoTicker').checked,manualPrice:$('instCatManualPrice').checked};
  if(editingInstrumentCat){
    const old=customMarkets().find(c=>c.id===editingInstrumentCat);
    if(!old)return false;
    const oldName=old.name;Object.assign(old,data);
    if(oldName!==name){state.holdings.forEach(h=>{if(h.market===oldName)h.market=name});state.investTx.forEach(t=>{if(t.market===oldName)t.market=name});state.liquidations.forEach(l=>{if(l.market===oldName)l.market=name});if(window.invTab===oldName)window.invTab=name}
  }else{
    state.instrumentCategories.push({id:uid(),...data});
  }
  save();closeModals();renderAll();toast('Kategori instrumen <b>'+esc(name)+'</b> tersimpan.');return false;
}
function deleteInstrumentCategory(id){
  const c=customMarkets().find(x=>x.id===id);if(!c)return;
  const used=state.holdings.filter(h=>h.market===c.name).length;
  if(used){toast('Kategori "'+c.name+'" masih dipakai '+used+' investasi — pindahkan dulu investasinya atau hapus investasinya.',false);return}
  if(!confirm('Hapus kategori instrumen "'+c.name+'"?'))return;
  state.instrumentCategories=state.instrumentCategories.filter(x=>x.id!==id);
  if(window.invTab===c.name)window.invTab='All';
  save();renderAll();toast('Kategori '+esc(c.name)+' dihapus.');
}
/* ================= MONEY INPUT & THEME ================= */
const moneyCache={};
function parseMoneyStr(s){
  let t=String(s??'').trim();
  const neg=t.startsWith('-');t=t.replace(/[^0-9.,]/g,'');
  if(!t)return 0;
  const lastComma=t.lastIndexOf(','),lastDot=t.lastIndexOf('.');
  if(lastComma>=0&&lastDot>=0){ // dua pemisah: yang terakhir = desimal, lebih awal = ribuan
    const dec=lastComma>lastDot?',':'.';
    const thou=dec===','?'.':',';
    t=t.split(thou).join('').replace(dec,'.');
  }else if(lastComma>=0){ // hanya koma: desimal (1,5) atau ribuan (1,250 / 1.250,5)
    const after=t.length-lastComma-1;
    t=(after===3&&t.split(',').length>2)?t.split(',').join(''):t.replace(',','.');
  }else if(lastDot>=0){ // hanya titik: desimal bila 1-2 digit di belakang, else pemisah ribuan
    const after=t.length-lastDot-1;
    if(after>2)t=t.split('.').join('');
  }
  const n=Number(t);
  return Number.isFinite(n)?Math.abs(n)*(neg?-1:1):0;
}
function fmtMoneyRaw(n){ // titik sebagai pemisah ribuan, koma untuk desimal
  const s=String(n);
  const neg=s.startsWith('-');const body=neg?s.slice(1):s;
  const [intPart,decPart]=body.split('.');
  const grouped=intPart.replace(/\B(?=(\d{3})+(?!\d))/g,'.');
  return (neg?'-':'')+grouped+(decPart!==undefined?','+decPart.slice(0,2):'');
}
function renderMoneyQuick(id,currency){
  const wrap=$(id+'Unit');if(!wrap)return;
  if(moneyCache[id+'_cur']===currency&&wrap.dataset.ready==='1')return;
  moneyCache[id+'_cur']=currency;wrap.dataset.ready='1';
  wrap.innerHTML='<span class="text-[11px] text-slate-400 self-center mr-1">Isi angka lalu pilih:</span>'
    +[['rb',1000],['jt',1000000],['M',1000000000]].map(([u,mult])=>`<button type="button" class="money-quick" title="Kalikan angka yang diketik dengan ${u}" onclick="applyMoneyQuick('${id}','${u}')">${u}</button>`).join('')
    +' <button type="button" class="money-quick" onclick="clearMoneyInput(\''+id+'\')">Kosongkan</button>';
}
function onMoneyInput(id,currency,unitId){
  const el=$(id);if(!el)return;
  const cur=el.selectionStart;
  const before=el.value.slice(0,cur),after=el.value.slice(cur);
  const digitsBefore=before.replace(/\D/g,'').length;
  const val=parseMoneyStr(el.value);
  const formatted=val?fmtMoneyRaw(val):'';
  el.value=formatted;
  renderMoneyQuick(id,currency);
  let pos=0,seen=0;
  for(let i=0;i<formatted.length&&seen<digitsBefore;i++){if(/\d/.test(formatted[i]))seen++;pos=i+1}
  try{el.setSelectionRange(pos,pos)}catch(e){}
}
function applyMoneyQuick(id,unit){
  const el=$(id);if(!el)return;
  const mult=unit==='rb'?1000:unit==='jt'?1000000:1000000000;
  const n=parseMoneyStr(el.value);
  el.value=fmtMoneyRaw((n||1)*mult); // preset absolut: 5 + jt => 5.000.000 (bukan mengalikan nilai yang sudah berformat)
  renderMoneyQuick(id,'IDR');el.focus();
}
function clearMoneyInput(id){const el=$(id);if(el){el.value='';el.focus()}}
function normalizeMoneyInputs(){
  ['txAmount','accBalance','accLimit'].forEach(id=>{
    const el=$(id);if(el&&el.value)el.value=fmtMoneyRaw(parseMoneyStr(el.value));
    renderMoneyQuick(id,'IDR');
  });
}
function themeInit(){
  let t='light';try{t=localStorage.getItem('arusk_theme')||'light'}catch(e){}
  if(t==='dark')document.documentElement.classList.add('dark');
  updateThemeIcon();
  applyChartTheme();
}
function updateThemeIcon(){
  const dark=document.documentElement.classList.contains('dark');
  const svg=dark
    ? '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
    : '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  ['themeToggle','authThemeToggle'].forEach(id=>{const b=$(id);if(b)b.innerHTML=svg});
}
function chartGridColor(){return document.documentElement.classList.contains('dark')?'rgba(148,163,184,.14)':'rgba(148,163,184,.22)'}
function applyChartTheme(){
  if(typeof Chart==='undefined'||!Chart.defaults)return;
  Chart.defaults.color=document.documentElement.classList.contains('dark')?'#9AA9BE':'#94A3B8';
  Chart.defaults.borderColor=chartGridColor();
  if(typeof charts!=='undefined'&&charts){
    Object.values(charts).forEach(c=>{if(!c||!c.options||!c.options.scales)return;
      Object.values(c.options.scales).forEach(sc=>{if(sc.grid)sc.grid.color=chartGridColor()});
      c.update('none');
    });
  }
}
function toggleTheme(){
  const dark=document.documentElement.classList.toggle('dark');
  try{localStorage.setItem('arusk_theme',dark?'dark':'light')}catch(e){}
  updateThemeIcon();
  applyChartTheme();
}

/* ================= MODALS ================= */
let dashCashMonth='',editingTx=null,editingAcc=null,editingHold=null,editingCat=null,editingDiv=null,editingLiq=null,holdingMode='new',editingInvTx=null,editingGoal=null,txFormType='expense',selectedProvider=0;
function showModal(paneId){document.querySelectorAll('.modal-pane').forEach(p=>p.classList.add('hidden'));$(paneId).classList.remove('hidden');$('modalWrap').classList.remove('hidden');$('modalWrap').classList.add('flex')}
function closeModals(){if(_forcePwChange)return;$('modalWrap').classList.add('hidden');$('modalWrap').classList.remove('flex');editingTx=null;editingAcc=null;editingHold=null;editingDiv=null;editingLiq=null;editingInvTx=null;editingGoal=null}
function setTxType(type){
  txFormType=type;
  document.querySelectorAll('.tx-type-btn').forEach(b=>{
    const on=b.dataset.t===type;
    b.style.background=on?(type==='income'?'#ECFDF5':type==='expense'?'#FFF1F2':'#EFF6FF'):'#fff';
    b.style.borderColor=on?(type==='income'?'#059669':type==='expense'?'#E11D48':'#2563EB'):'#E2E8F0';
    b.style.color=on?(type==='income'?'#059669':type==='expense'?'#E11D48':'#2563EB'):'#64748B';
  });
  $('txCatRow').classList.toggle('hidden',type==='transfer');
  $('txToRow').classList.toggle('hidden',type!=='transfer');
  $('txNoteWrap').classList.toggle('hidden',type==='transfer');
  $('txAccLabel').textContent=type==='transfer'?'Dari Rekening':'Rekening';
  $('txSaveBtn').textContent=type==='income'?'Tambah Pemasukan':type==='expense'?'Tambah Pengeluaran':'Pindahkan Dana';
  refreshTxCat();
}
function refreshTxCat(){
  const prevCat=$('txCategory').value,prevAcc=$('txAccount').value,prevTo=$('txToAccount').value;
  const cats=state.categories.filter(c=>c.type===txFormType);
  $('txCategory').innerHTML=cats.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
  const accs=state.accounts;
  $('txAccount').innerHTML=accs.map(a=>`<option value="${a.id}">${esc(a.name)} — ${fmtShort(a.balance)}</option>`).join('');
  $('txToAccount').innerHTML=accs.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('');
  const keep=(el,v)=>{if(v&&[...el.options].some(o=>o.value===v))el.value=v};
  keep($('txCategory'),prevCat);keep($('txAccount'),prevAcc);keep($('txToAccount'),prevTo);
}
function openTx(id){
  if(!state.accounts.length){toast('Tambah rekening manual dulu — isi formulir berikut, lalu catat transaksi Anda.',false);openAccount();return}
  editingTx=id||null;
  $('txModalTitle').textContent=id?'Ubah Transaksi':'Transaksi Baru';
  setTxType('expense');
  $('txDate').value=todayISO();$('txAmount').value='';$('txNote').value='';
  if(id){
    const t=state.transactions.find(x=>x.id===id);if(!t)return;
    setTxType(t.type);
    $('txAmount').value=t.amount;$('txDate').value=t.date;$('txNote').value=t.note||'';
    if(t.categoryId)$('txCategory').value=t.categoryId;
    $('txAccount').value=t.accountId;
    if(t.toAccountId)$('txToAccount').value=t.toAccountId;
  }
  normalizeMoneyInputs();showModal('formTx');
}
function saveTx(e){
  e.preventDefault();
  const amt=parseMoneyStr($('txAmount').value);
  if(!amt||amt<=0){toast('Nominal harus lebih dari 0',false);return false}
  const tx={id:editingTx||uid(),date:$('txDate').value||todayISO(),type:txFormType,amount:amt,
    categoryId:txFormType==='transfer'?null:$('txCategory').value,accountId:$('txAccount').value,
    toAccountId:txFormType==='transfer'?$('txToAccount').value:null,note:$('txNote').value.trim()};
  if(txFormType==='transfer'&&tx.accountId===tx.toAccountId){toast('Rekening asal dan tujuan tidak boleh sama',false);return false}
  if(editingTx){const old=state.transactions.find(x=>x.id===editingTx);if(old)applyTx(old,-1);state.transactions=state.transactions.map(x=>x.id===editingTx?tx:x)}
  else state.transactions.unshift(tx);
  applyTx(tx,1);save();closeModals();renderAll();
  toast(txFormType==='transfer'?'Transfer berhasil dipindahkan antar rekening.':'Transaksi tersimpan & saldo diperbarui.');
  return false;
}
function deleteTx(id){
  const t=state.transactions.find(x=>x.id===id);if(!t)return;
  if(!confirm('Hapus transaksi "'+(t.note||'')+'" sebesar '+fmtIDR(t.amount)+'?\nSaldo rekening akan dikembalikan.'))return;
  applyTx(t,-1);state.transactions=state.transactions.filter(x=>x.id!==id);save();renderAll();toast('Transaksi dihapus, saldo diperbarui.');
}
function openAccount(id){
  editingAcc=id||null;
  $('accModalTitle').textContent=id?'Ubah Rekening':'Tambah Rekening Manual';
  $('accName').value='';$('accProvider').value='';$('accType').value='Bank';$('accMasked').value='';$('accBalance').value='';$('accColor').value='#0F766E';$('accLimit').value='';
  if(id){const a=accById(id);if(!a)return;$('accName').value=a.name;$('accProvider').value=a.provider;$('accType').value=a.type;$('accMasked').value=a.masked||'';$('accBalance').value=a.balance;$('accColor').value=a.color||'#0F766E';$('accLimit').value=a.creditLimit||'';editingAcc=id}
  $('accType').onchange=()=>{$('accLimitRow').classList.toggle('hidden',$('accType').value!=='Credit Card');$('accBalLabel').textContent=$('accType').value==='Credit Card'||$('accType').value==='Loan'?'Jumlah Utang Saat Ini (Rp)':'Saldo (Rp)'};
  $('accType').onchange();
  normalizeMoneyInputs();showModal('formAccount');
}
function saveAccount(e){
  e.preventDefault();
  const data={name:$('accName').value.trim(),provider:$('accProvider').value.trim()||'Lainnya',type:$('accType').value,masked:$('accMasked').value.trim(),balance:parseMoneyStr($('accBalance').value),color:$('accColor').value,creditLimit:parseMoneyStr($('accLimit').value)};
  if(editingAcc){state.accounts=state.accounts.map(a=>a.id===editingAcc?{...a,...data}:a)}
  else state.accounts.unshift({id:uid(),...data});
  save();closeModals();renderAll();toast('Rekening tersimpan.');return false;
}
function deleteAccount(id){
  const a=accById(id);if(!a)return;
  if(!confirm('Hapus rekening "'+a.name+'"?\nTransaksinya tetap tersimpan di riwayat, tapi rekening tidak bisa dipilih lagi.'))return;
  state.accounts=state.accounts.filter(x=>x.id!==id);save();renderAll();toast('Rekening dihapus.');
}

function fillHoldAccounts(){$('holdAccount').innerHTML=state.accounts.filter(a=>!isLiab(a)).map(a=>`<option value="${a.id}">${esc(a.name)} — ${fmtShort(a.balance)}</option>`).join('')}
function applyHoldingMode(){
  const isNew=holdingMode==='new',isMore=holdingMode==='more',isMeta=holdingMode==='meta';
  $('holdTicker').disabled=false;$('holdMarket').disabled=false;$('holdName').disabled=false;$('holdCurrency').disabled=true;
  $('holdQty').disabled=isMeta;$('holdAvg').disabled=isMeta;
  $('holdQty').readOnly=isMeta;$('holdAvg').readOnly=isMeta;$('holdCurrency').readOnly=true;
  $('holdDateRow').style.display=isMeta?'none':'grid';
  $('holdFeeRow').style.display=isMeta?'none':'block';
  $('holdFeeLabel').textContent='Biaya / Fee Beli ('+($('holdCurrency').value==='USD'?'US $':'Rp')+')';
  $('holdCreateTxRow').style.display=isMeta?'none':'flex';
  $('holdAccountRow').style.display=(!isMeta&&$('holdCreateTx').checked)?'block':'none';
  $('holdCurrentRow').style.display=isMore?'none':'block';
  $('holdCurrentLabel').textContent=isMeta?'Harga Manual per Unit (NAB / harga kini)':'Harga Terkini per Unit';
  $('holdQtyLabel').textContent=isMeta?'Jumlah Dimiliki (terkunci, dari riwayat transaksi)':'Jumlah Beli (lembar/unit/gram/koin)';
  $('holdSaveBtn').textContent=isNew?'Simpan Pembelian':isMore?'Catat Pembelian':'Simpan Perubahan';
  const _noTick=isNoTickerMarket($('holdMarket').value);
  $('holdTicker').required=!_noTick;
  $('holdTickerLabel').textContent=(_noTick?'Ticker (tidak ada — opsional)':'Kode / Ticker')+(isMeta?' · bisa diedit':'');
  $('holdTicker').placeholder=_noTick?'Tanpa ticker — reksa dana / pasar uang':'BBCA / AAPL / BTC';
  $('holdExistHint').classList.toggle('hidden',!isNew||$('holdExistHint').classList.contains('hidden')===false&&!isNew);
  if(!isNew)$('holdExistHint').classList.add('hidden');
  $('holdModeInfo').classList.toggle('hidden',isNew);
}
function fillTickerList(){$('tickerList').innerHTML=TICKERS.map(t=>`<option value="${t.t}">${t.n} — ${t.m} (${t.p})</option>`).join('')}
function openHoldingNew(){
  editingHold=null;holdingMode='new';
  $('holdModalTitle').textContent='Tambah Investasi (Beli)';
  fillTickerList();
  ['holdTicker','holdName','holdQty','holdAvg','holdCurrent','holdNote'].forEach(f=>$(f).value='');
  $('holdFee').value=0;$('holdDate').value=todayISO();$('holdMarket').value='IDX';$('holdCurrency').value='IDR';
  fillHoldAccounts();
  $('holdCreateTx').checked=state.accounts.some(a=>!isLiab(a));
  applyHoldingMode();suggestHolding();showModal('formHolding');
}
function openBuyMore(id){
  const hh=holdById(id);if(!hh)return;
  editingHold=id;holdingMode='more';
  $('holdModalTitle').textContent='Beli Tambahan — '+holdCode(hh);
  fillTickerList();
  $('holdTicker').value=hh.ticker;$('holdName').value=hh.name;$('holdMarket').value=hh.market;$('holdCurrency').value=hh.currency;
  $('holdQty').value='';$('holdAvg').value='';$('holdCurrent').value=hh.currentPrice;$('holdFee').value=0;$('holdDate').value=todayISO();$('holdNote').value='';
  fillHoldAccounts();
  $('holdCreateTx').checked=state.accounts.some(a=>!isLiab(a));
  applyHoldingMode();
  $('holdModeInfo').innerHTML='Posisi saat ini: <b>'+fmtNum(hh.quantity)+'</b> lembar @ rata-rata <b>'+fmtNative(hh.avgPrice,hh.currency)+'</b>. Pembelian ini menggabung ke posisi yang sama dan rata-rata dihitung ulang dari riwayat.';
  $('holdPriceLabel').textContent='Harga Beli per Unit ('+(hh.currency==='USD'?'US $':'Rp')+')';
  showModal('formHolding');
}
function openHoldingMeta(id){
  const hh=holdById(id);if(!hh)return;
  editingHold=id;holdingMode='meta';
  $('holdModalTitle').textContent='Ubah Info & Harga Manual — '+holdCode(hh);
  fillTickerList();
  $('holdTicker').value=hh.ticker;$('holdName').value=hh.name;$('holdMarket').value=hh.market;$('holdCurrency').value=hh.currency;
  $('holdQty').value=hh.quantity;$('holdAvg').value=hh.avgPrice;$('holdCurrent').value=hh.currentPrice;$('holdFee').value=0;$('holdDate').value=todayISO();$('holdNote').value='';
  fillHoldAccounts();
  applyHoldingMode();
  $('holdModeInfo').innerHTML='<b>Kode/Ticker, Kelas Aset &amp; Nama Aset</b> adalah metadata dan bisa diedit di sini. <b>Mata uang</b> dan <b>jumlah posisi</b> terkunci karena berasal dari <b>riwayat transaksi</b> — gunakan <b>＋Beli</b> untuk menambah dan <b>Cairkan</b> untuk menjual. Harga manual (mis. NAB RDPU/RDPT) juga bisa diubah.';
  $('holdPriceLabel').textContent='Harga Rata-rata Beli ('+(hh.currency==='USD'?'US $':'Rp')+')';
  showModal('formHolding');
}
function openHolding(id){openHoldingMeta(id)}
function suggestHolding(){
  const code=($('holdTicker').value||'').trim().toUpperCase();$('holdTicker').value=code;
  const found=TICKERS.find(t=>t.t===code);
  if(found&&holdingMode==='new'){
    if(!$('holdName').value||TICKERS.some(t=>t.n===$('holdName').value))$('holdName').value=found.n;
    $('holdMarket').value=found.m;$('holdCurrency').value=found.c;
    if(!$('holdCurrent').value)$('holdCurrent').value=found.p;
  }
  const exEl=$('holdExistHint');
  if(exEl){
    const mkt=$('holdMarket').value;
    const ex=code?state.holdings.find(x=>x.market===mkt&&x.ticker===code):(isNoTickerMarket(mkt)&&normName($('holdName').value)?state.holdings.find(x=>x.market===mkt&&!x.ticker&&normName(x.name)===normName($('holdName').value)):null);
    const lbl=code||$('holdName').value.trim();
    if(ex&&holdingMode==='new'){exEl.classList.remove('hidden');exEl.innerHTML='Aset <b>'+esc(lbl)+'</b> sudah dimiliki: <b>'+fmtNum(ex.quantity)+'</b> unit/lembar @ rata-rata '+fmtNative(ex.avgPrice,ex.currency)+'. Menyimpan akan <b>menggabung sebagai pembelian tambahan</b> dan menghitung harga rata-rata baru — bukan membuat baris baru.'}
    else exEl.classList.add('hidden');
  }
  $('holdPriceLabel').textContent='Harga Beli per Unit ('+($('holdCurrency').value==='USD'?'US $':'Rp')+')';
}
function saveHolding(e){
  e.preventDefault();
  if(holdingMode==='meta'){
    const hh=holdById(editingHold);if(!hh)return false;
    let newTicker=$('holdTicker').value.trim().toUpperCase();
    if(!newTicker&&!isNoTickerMarket(hh.market)){toast('Ticker wajib untuk kategori '+hh.market+'.',false);return false}
    if(newTicker&&state.holdings.some(x=>x.id!==hh.id&&x.market===hh.market&&x.ticker===newTicker)){toast('Ticker '+newTicker+' sudah dipakai posisi lain pada kategori '+hh.market+'.',false);return false}
    const oldTicker=hh.ticker,oldMarket=hh.market,oldName=hh.name;
    const newMarket=$('holdMarket').value;
    const newName=$('holdName').value.trim()||oldName;
    if(newTicker||newName){
      const clash=state.holdings.some(x=>x.id!==hh.id&&x.market===newMarket&&((newTicker&&x.ticker===newTicker)||(!newTicker&&!x.ticker&&normName(x.name)===normName(newName))));
      if(clash){toast('Sudah ada posisi lain dengan identitas yang sama pada kategori '+newMarket+'.',false);return false}
    }
    hh.ticker=newTicker;hh.market=newMarket;hh.name=newName;
    if(newTicker!==oldTicker||newMarket!==oldMarket||newName!==oldName){
      state.investTx.filter(t=>t.holdingId===hh.id).forEach(t=>{t.ticker=newTicker;t.market=newMarket;t.name=newName});
      state.liquidations.filter(l=>l.holdingId===hh.id).forEach(l=>{l.ticker=newTicker;l.market=newMarket;l.name=newName});
      state.dividends.filter(d=>d.holdingId===hh.id).forEach(d=>{d.ticker=newTicker;d.name=newName});
      if(window.invTab&&window.invTab!=='All'&&window.invTab===oldMarket&&newMarket!==oldMarket)window.invTab=newMarket;
    }
    const cp=Number($('holdCurrent').value);
    if(cp>0){hh.currentPrice=cp;hh.priceSource='Manual';hh.priceUpdatedAt=new Date().toISOString()}
    save();closeModals();renderAll();
    toast('Metadata '+holdCode(hh)+' diperbarui'+(newTicker!==oldTicker||newMarket!==oldMarket?' (ticker/kelas & riwayat tersinkron)':'')+'. Mata uang & jumlah tetap dari riwayat transaksi.');
    return false;
  }
  const qty=Number($('holdQty').value)||0,price=parseMoneyStr($('holdAvg').value),fee=parseMoneyStr($('holdFee').value);
  if(qty<=0||price<0){toast('Jumlah beli harus lebih dari 0 dan harga beli tidak negatif.',false);return false}
  if(fee<0){toast('Biaya tidak boleh negatif.',false);return false}
  const date=$('holdDate').value||todayISO(),note=$('holdNote').value.trim();
  const wantAcct=$('holdCreateTx').checked?$('holdAccount').value:null;
  let target=null,merged=false;
  if(holdingMode==='more'){
    target=holdById(editingHold);if(!target)return false;
    makeBuyTx(target,qty,price,fee,date,note,wantAcct);
  }else{
    const ticker=$('holdTicker').value.trim().toUpperCase(),market=$('holdMarket').value,formCur=$('holdCurrency').value;
    const newName=$('holdName').value.trim();
    if(!ticker&&!isNoTickerMarket(market)){toast('Ticker wajib untuk '+market+'. Kategori tanpa ticker: RDPU/RDPT atau kategori kustom ber-opsi Tanpa Ticker.',false);return false}
    target=ticker?state.holdings.find(x=>x.market===market&&x.ticker===ticker)||null:state.holdings.find(x=>x.market===market&&!x.ticker&&normName(x.name)===normName(newName))||null;
    if(target){
      merged=true;
      makeBuyTx(target,qty,convAmt(price,formCur,target.currency),convAmt(fee,formCur,target.currency),date,note||'Pembelian tambahan (digabung)',wantAcct);
      const cp=Number($('holdCurrent').value);if(cp>0){target.currentPrice=convAmt(cp,formCur,target.currency);target.priceSource='Manual';target.priceUpdatedAt=new Date().toISOString()}
    }else{
      target={id:uid(),ticker,name:newName||ticker||'Investasi',market,quantity:0,avgPrice:price,currentPrice:Number($('holdCurrent').value)||price,currency:formCur,priceSource:'Manual',priceUpdatedAt:new Date().toISOString()};
      state.holdings.unshift(target);
      makeBuyTx(target,qty,price,fee,date,note,wantAcct);
    }
  }
  recomputeHolding(target.id);
  save();closeModals();(subTab.assets='investments',go('assets'));
  if(merged)toast('<b>'+holdCode(target)+'</b> digabung ke posisi yang sudah ada — kini '+fmtNum(target.quantity)+' lembar @ rata-rata '+fmtNative(target.avgPrice,target.currency)+'. Pembelian tercatat di Riwayat Transaksi Investasi.');
  else if(holdingMode==='more')toast('Pembelian '+holdCode(target)+' tercatat — posisi kini '+fmtNum(target.quantity)+' lembar @ rata-rata '+fmtNative(target.avgPrice,target.currency)+'.');
  else toast('Investasi '+holdCode(target)+' ditambahkan dan pembeliannya tercatat di Riwayat Transaksi Investasi.');
  return false;
}

function deleteHolding(id){
  const hh=holdById(id);if(!hh)return;
  if(!confirm('Hapus posisi '+holdCode(hh)+' ('+fmtNum(hh.quantity)+' lembar) beserta seluruh riwayat transaksinya?\nTransaksi bank terkait (beli/pencairan) juga dihapus dan saldo dikembalikan. Tindakan ini tidak bisa dibatalkan.'))return;
  const txIds=new Set();
  state.investTx.filter(t=>t.holdingId===id).forEach(t=>{if(t.txId)txIds.add(t.txId)});
  state.liquidations.filter(l=>l.holdingId===id).forEach(l=>{if(l.txId)txIds.add(l.txId)});
  txIds.forEach(tid=>{const tx=state.transactions.find(t=>t.id===tid);if(tx){applyTx(tx,-1);state.transactions=state.transactions.filter(t=>t.id!==tid)}});
  state.investTx=state.investTx.filter(t=>t.holdingId!==id);
  state.liquidations=state.liquidations.filter(l=>l.holdingId!==id);
  state.allocations=state.allocations.filter(a=>a.holdingId!==id);
  state.holdings=state.holdings.filter(x=>x.id!==id);
  save();renderAll();toast('Posisi '+holdCode(hh)+' dan riwayat transaksinya dihapus.');
}
/* ================= REAL-TIME PRICES (online, no API key) ================= */
async function fetchTimeout(url,ms=15000){const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);try{return await fetch(url,{signal:c.signal})}finally{clearTimeout(t)}}
function parseYahoo(j){try{const m=j.chart.result[0].meta;const pr=Number(m.regularMarketPrice);if(!pr)throw new Error('no price');return{price:pr,currency:m.currency||'',changePct:(typeof m.regularMarketChangePercent==='number'?m.regularMarketChangePercent:null)}}catch(e){throw new Error('parse yahoo')}}
async function yahooPrice(symbol){
  const u='https://query2.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(symbol)+'?interval=1d&range=1d';
  try{const r=await fetchTimeout(u,10000);if(r.ok)return parseYahoo(await r.json())}catch(e){}
  const r=await fetchTimeout('https://r.jina.ai/'+u,30000);
  const txt=await r.text();const s=txt.indexOf('{'),en=txt.lastIndexOf('}');
  if(s<0||en<0)throw new Error('bad response');
  return parseYahoo(JSON.parse(txt.slice(s,en+1)));
}
async function fetchGoogleFX(){
  // Google Finance USD/IDR: dibaca lewat CORS proxy reader (gratis, tanpa API key).
  // Contoh baris: "18,480.0000" tepat di bawah "United States Dollar / Indonesian Rupiah".
  const r=await fetchTimeout('https://r.jina.ai/https://www.google.com/finance/quote/USD-IDR',25000);
  if(!r.ok)throw new Error('google finance http '+r.status);
  const txt=await r.text();
  const i=txt.indexOf('United States Dollar / Indonesian Rupiah');
  if(i<0)throw new Error('pair USD/IDR tidak ditemukan');
  const seg=txt.slice(i,i+400);
  const m=seg.match(/\b([0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]+)?|[0-9]{4,6}(?:\.[0-9]+)?)\b/);
  if(!m)throw new Error('harga USD/IDR tidak ditemukan');
  const idr=Number(m[1].replace(/,/g,''));
  if(!(idr>1000&&idr<100000))throw new Error('nilai USD/IDR tidak wajar');
  return {idr,source:'Google Finance'};
}
async function fetchErApiFX(){
  const r=await fetchTimeout('https://open.er-api.com/v6/latest/USD',12000);
  const j=await r.json();const idr=Number(j&&j.rates&&j.rates.IDR);
  if(!(idr>0&&isFinite(idr)))throw new Error('kurs tidak tersedia');
  return {idr,source:'open.er-api.com'};
}
async function refreshFX(){
  for(const fn of [fetchGoogleFX,fetchErApiFX]){
    try{
      const {idr,source}=await fn();
      const oldRate=rate();const next=Math.round(idr);
      state.settings.usdRate=next;state.settings.fxUpdatedAt=new Date().toISOString();
      state.settings.fxSource=source;
      applyFXChange(oldRate,next);
      save();return next;
    }catch(e){/* coba sumber berikutnya */}
  }
  return null;
}
function applyFXChange(oldRate,newRate){
  // Semua turunan kurs: nilai investasi USD, P/L, total aset, net worth, dividen, goals, laporan, header
  if($('setUsdRate'))$('setUsdRate').value=newRate;
  if($('fxRateLabel'))$('fxRateLabel').textContent='USD/IDR '+newRate.toLocaleString('id-ID');
  if($('fxUpdatedLabel'))$('fxUpdatedLabel').textContent=state.settings.fxUpdatedAt?('Kurs '+(state.settings.fxSource||'online')+': '+new Date(state.settings.fxUpdatedAt).toLocaleString('id-ID')):'Kurs masih manual';
  const t=totals();
  if($('sideNetWorth')){$('sideNetWorth').textContent=fmtShort(t.netWorth);$('sideNetWorth').style.color=t.netWorth<0?'#FDA4AF':''}
  if($('sideNetWorthSub'))$('sideNetWorthSub').textContent='dari '+state.accounts.length+' rekening · '+state.holdings.length+' investasi';
  renderAll();
  // Kurs memengaruhi semua panel — render ulang semuanya, bukan hanya halaman aktif,
  // agar saat pindah halaman (atau saat di-export) angkanya sudah sinkron.
  renderDashboard();
  renderInvestments();
  renderDividends();
  renderGoals();
  renderReport();
  renderSettings();
  return t;
}
async function refreshFXBtn(){
  const b=$('btnFx');if(b){b.disabled=true;b.textContent='Mengambil kurs…'}
  const before=rate();
  const r=await refreshFX();
  if(b){b.disabled=false;b.textContent='⟳ Perbarui Kurs USD/IDR (Online)'}
  renderSettings();
  applyFXChange(before,rate());
  toast(r?('Kurs USD/IDR dari <b>'+(state.settings.fxSource||'Google Finance')+'</b>: <b>'+rate().toLocaleString('id-ID')+'</b>'+(r!==before?' (dari '+before.toLocaleString('id-ID')+')':'')+' — seluruh nilai USD, portofolio, dividen & net worth dihitung ulang.'):'Gagal mengambil kurs dari Google Finance & fallback; kurs lama '+rate().toLocaleString('id-ID')+' tetap dipakai.',!!r);
}
const COINGECKO_IDS={BTC:'bitcoin',ETH:'ethereum',SOL:'solana',USDT:'tether',XRP:'ripple',DOGE:'dogecoin',ADA:'cardano',BNB:'binancecoin'};
const MANUAL_MARKETS=['RDPU','RDPT','SBN'];
async function updatePrices(){
  if(!state.holdings.length){toast('Belum ada investasi. Tambahkan dulu (mis. BBCA, AAPL, BTC), baru ambil harga online.',false);return}
  const btn=$('btnUpdatePrices');const orig=btn?btn.innerHTML:'';
  if(btn){btn.disabled=true;btn.style.opacity='.6'}
  const setProgress=t=>{if(btn)btn.textContent=t};
  let okYahoo=0,okCrypto=0,okGold=0,manual=0;const failed=[];
  setProgress('Memperbarui kurs USD/IDR…');
  await refreshFX();
  const fetchable=state.holdings.filter(hh=>!isManualPriceMarket(hh.market));
  let done=0;
  for(const h of state.holdings){
    if(isManualPriceMarket(h.market)){manual++;continue}
    done++;setProgress('Mengambil harga… '+done+'/'+fetchable.length+' ('+h.ticker+')');
    try{
      if(h.market==='Crypto'){
        const id=COINGECKO_IDS[(h.ticker||'').toUpperCase()];
        if(!id)throw new Error('unknown crypto');
        const cur=(h.currency||'IDR').toLowerCase();
        const r=await fetchTimeout('https://api.coingecko.com/api/v3/simple/price?ids='+id+'&vs_currencies='+cur,15000);
        const j=await r.json();const pr=Number(j&&j[id]&&j[id][cur]);
        if(!pr)throw new Error('no price');
        h.currentPrice=pr;h.priceSource='CoinGecko';okCrypto++;
      }else if(h.market==='Gold'){
        const q=await yahooPrice('GC=F');const perGramUSD=q.price/31.1034768;
        h.currentPrice=h.currency==='USD'?perGramUSD:perGramUSD*rate();
        h.priceSource='Yahoo GC=F/gram';okGold++;
      }else{
        const sym=(h.market==='IDX')?(h.ticker.toUpperCase().replace(/\.JK$/i,'')+'.JK'):h.ticker.toUpperCase();
        const q=await yahooPrice(sym);
        let pr=q.price;const want=(h.currency||'IDR').toUpperCase(),got=(q.currency||want).toUpperCase();
        if(got!==want){if(got==='USD'&&want==='IDR')pr=pr*rate();else if(got==='IDR'&&want==='USD')pr=pr/rate()}
        h.currentPrice=pr;h.priceSource='Yahoo Finance';h.priceChangePct=q.changePct;okYahoo++;
      }
      h.priceUpdatedAt=new Date().toISOString();
    }catch(e){failed.push(h.ticker)}
    await new Promise(rr=>setTimeout(rr,350));
  }
  if(okYahoo||okCrypto||okGold)state.settings.priceUpdatedAt=new Date().toISOString();
  save();
  if(btn){btn.disabled=false;btn.style.opacity='';btn.innerHTML=orig}
  renderInvestments();const t=totals();$('sideNetWorth').textContent=fmtShort(t.netWorth);
  const parts=[];
  if(okYahoo)parts.push(okYahoo+' saham IDX/AS (Yahoo)');
  if(okCrypto)parts.push(okCrypto+' kripto (CoinGecko)');
  if(okGold)parts.push(okGold+' emas (GC=F)');
  toast('Harga online diperbarui: '+(parts.join(' · ')||'nihil')+' · Kurs USD/IDR '+rate().toLocaleString('id-ID')+(manual?(' · '+manual+' tetap manual (NAB RDPU/RDPT/SBN)'):'')+(failed.length?(' · Gagal: '+failed.join(', ')+' — cek ticker/koneksi'):'')+'. Nilai portofolio kini <b>'+fmtShort(t.inv)+'</b>.',parts.length>0);
}

function openBudget(id,presetCat){
  const budsCats=state.categories.filter(c=>c.type==='expense');
  $('budCategory').innerHTML=budsCats.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
  $('budMonth').value=state.settings.budgetMonth||monthKey();
  $('budAmount').value='';
  if(id){const b=state.budgets.find(x=>x.id===id);if(!b)return;$('budCategory').value=b.categoryId;$('budAmount').value=b.amount;$('budMonth').value=b.month;$('budCategory').dataset.editId=id}
  else{$('budCategory').dataset.editId='';if(presetCat)$('budCategory').value=presetCat}
  showModal('formBudget');
}
function saveBudget(e){
  e.preventDefault();
  const catId=$('budCategory').value,mo=$('budMonth').value,amt=parseMoneyStr($('budAmount').value);
  const exist=state.budgets.find(b=>b.categoryId===catId&&b.month===mo&&b.id!==$('budCategory').dataset.editId);
  if(exist&&!$('budCategory').dataset.editId){/* overwrite same month/category */}
  if(exist)state.budgets=state.budgets.filter(b=>b.id!==exist.id);
  const editId=$('budCategory').dataset.editId;
  if(editId){state.budgets=state.budgets.map(b=>b.id===editId?{...b,categoryId:catId,month:mo,amount:amt}:b)}
  else state.budgets.push({id:uid(),categoryId:catId,month:mo,amount:amt});
  state.settings.budgetMonth=mo;save();closeModals();(subTab.cashflow='budgets',go('cashflow'));toast('Anggaran tersimpan untuk '+fmtMonth(mo)+'.');return false;
}
function deleteBudget(id){if(!confirm('Hapus anggaran ini?'))return;state.budgets=state.budgets.filter(b=>b.id!==id);save();renderAll();toast('Anggaran dihapus.')}

/* ================= CATEGORIES ================= */
function addCategory(){
  const name=$('newCatName').value.trim();if(!name){toast('Isi nama kategori dulu.',false);return}
  state.categories.push({id:uid(),name,type:$('newCatType').value,color:$('newCatColor').value});
  $('newCatName').value='';save();renderCategories();toast('Kategori "'+esc(name)+'" ditambahkan.');
}
function editCategory(id){
  const c=catById(id);if(!c)return;
  const name=prompt('Nama kategori:',c.name);if(name===null)return;
  const color=prompt('Kode warna (hex, mis. #0F766E):',c.color);if(color===null)return;
  if(name.trim())c.name=name.trim();
  if(/^#[0-9A-Fa-f]{6}$/.test(color.trim()))c.color=color.trim();
  save();renderAll();toast('Kategori diperbarui.');
}
function deleteCategory(id){
  const c=catById(id);if(!c)return;
  const used=state.transactions.some(t=>t.categoryId===id);
  if(used){toast('Kategori ini masih dipakai transaksi. Ubah dulu kategorinya di transaksi terkait.',false);return}
  if(!confirm('Hapus kategori "'+c.name+'"?'))return;
  state.categories=state.categories.filter(x=>x.id!==id);
  state.budgets=state.budgets.filter(b=>b.categoryId!==id);
  save();renderAll();toast('Kategori dihapus.');
}

/* ================= SETTINGS / IMPORT EXPORT ================= */
function saveSettings(){
  state.settings.userName=$('setUserName').value.trim()||'Pengguna';
  const oldCycle=cycleStartDay();
  const cd=Math.max(1,Math.min(28,Number($('setCycleDay')&&$('setCycleDay').value)||1));
  state.settings.cycleStartDay=cd;
  if(cd!==oldCycle){
    dashCashMonth='';
    ['txMonth','budgetMonth','repMonth'].forEach(id=>{if($(id))$(id).value=monthKey()});
  }
  const before=rate();
  state.settings.usdRate=Number($('setUsdRate').value)||16200;
  state.settings.fxUpdatedAt=new Date().toISOString();
  save();renderSettings();applyFXChange(before,rate());
  toast('Pengaturan tersimpan · Cycle: <b>'+fmtCycle(monthKey())+'</b> · Kurs USD/IDR <b>'+rate().toLocaleString('id-ID')+'</b>.');
}
function download(name,content,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function exportJSON(){
  const uname=_currentUser||(state.settings&&state.settings.userName)||'lokal';
  const payload={app:'arusk',type:'arusk-backup',version:1,username:uname,exportedAt:new Date().toISOString(),state:state};
  const fname='arusk-backup-'+uname+'-'+todayISO()+'-'+new Date().toTimeString().slice(0,5).replace(':','')+'.json';
  download(fname,JSON.stringify(payload,null,2),'application/json');
  toast('Backup data <b>'+esc(uname)+'</b> terunduh: '+state.accounts.length+' rekening, '+state.transactions.length+' transaksi, '+state.holdings.length+' investasi. Simpan file ini di tempat aman.');
}
function importJSON(ev){
  const f=ev.target.files[0];if(!f)return;
  f.text().then(txt=>{
    try{
      const data=JSON.parse(txt);
      const isBackup=!!(data&&data.type==='arusk-backup'&&data.state);
      const src=isBackup?data.state:data;
      if(!src||!Array.isArray(src.accounts)||!Array.isArray(src.transactions))throw new Error('format');
      const srcUser=isBackup?(data.username||'?'):'(file lama tanpa metadata)';
      const detail=isBackup?('Sumber: '+srcUser+' - diekspor '+new Date(data.exportedAt).toLocaleString('id-ID')):'Format lama (tanpa metadata akun)';
      const mismatch=isBackup&&_currentUser&&data.username&&data.username!==_currentUser?('\nCATATAN: backup ini milik user "'+data.username+'" — isinya akan menjadi data akun '+_currentUser+' yang sedang login.'):'';
      if(!confirm('Pulihkan backup ini ke akun '+(_currentUser||'ini')+'?\n\n'+detail+'\nIsi: '+src.accounts.length+' rekening, '+src.transactions.length+' transaksi, '+(src.holdings||[]).length+' investasi'+mismatch+'\n\nPERINGATAN: Seluruh data akun ini saat ini akan DITIMPA. Lanjutkan?'))return;
      state=src;
      if(!Array.isArray(state.dividends))state.dividends=[];
      if(!Array.isArray(state.liquidations))state.liquidations=[];
      if(!Array.isArray(state.goals))state.goals=[];
      if(!Array.isArray(state.allocations))state.allocations=[];
      if(!Array.isArray(state.instrumentCategories))state.instrumentCategories=[];
      normalizeMarkets();
      if(!Array.isArray(state.holdings))state.holdings=[];
      if(!Array.isArray(state.budgets))state.budgets=[];
      if(!Array.isArray(state.categories)||!state.categories.length)state.categories=freshState().categories;
      if(!state.settings)state.settings={userName:'Pengguna',usdRate:16200,budgetMonth:monthKey(),divCurrency:'USD'};
      if(!state.settings.divCurrency)state.settings.divCurrency='USD';
      migrateInvestments();
      window.invTab='All';save();go('dashboard');
      toast('Backup berhasil dipulihkan ke akun <b>'+esc(_currentUser||'ini')+'</b>.');
    }catch(e){toast('File backup tidak valid.',false)}
  });
  ev.target.value='';
}
function exportCSV(){
  const head='tanggal,nominal,tipe,kategori,catatan,rekening_tujuan\n';
  const rows=[...state.transactions].sort((a,b)=>a.date.localeCompare(b.date)).map(t=>{
    const c=catById(t.categoryId),to=accById(t.toAccountId);
    const escCsv=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
    return [t.date,t.amount,t.type,c?c.name:'',t.note||'',to?to.name:''].map(escCsv).join(',')
  }).join('\n');
  download('arusk-transaksi-'+todayISO()+'.csv','\ufeff'+head+rows,'text/csv');
  toast('Transaksi diekspor ke CSV (bisa dibuka di Excel).');
}
function importCSV(ev){
  const f=ev.target.files[0];if(!f)return;
  f.text().then(txt=>{
    const lines=txt.replace(/^\ufeff/,'').split(/\r?\n/).filter(l=>l.trim());
    if(lines.length<2){toast('File CSV kosong / tidak terbaca.',false);return}
    const parseLine=l=>{const out=[];let cur='',q=false;for(let i=0;i<l.length;i++){const ch=l[i];if(q){if(ch==='"'&&l[i+1]==='"'){cur+='"';i++}else if(ch==='"')q=false;else cur+=ch}else if(ch==='"')q=true;else if(ch===','||ch===';') {out.push(cur.trim());cur=''}else cur+=ch}out.push(cur.trim());return out};
    const head=parseLine(lines[0]).map(h=>h.toLowerCase());
    const idx=k=>head.findIndex(h=>h.includes(k));
    const iDate=idx('tanggal')>=0?idx('tanggal'):idx('date');
    const iAmt=idx('nominal')>=0?idx('nominal'):(idx('amount')>=0?idx('amount'):idx('jumlah'));
    const iType=idx('tipe')>=0?idx('tipe'):idx('type');
    const iCat=idx('kategori')>=0?idx('kategori'):idx('category');
    const iNote=idx('catatan')>=0?idx('catatan'):idx('keterangan')>=0?idx('keterangan'):idx('note');
    let added=0,skipped=0;
    const isHeaderRow=iDate>=0&&iAmt>=0;
    lines.slice(isHeaderRow?1:0).forEach(l=>{
      const c=parseLine(l);
      const rawAmt=isHeaderRow?c[iAmt]:c.find(x=>/[0-9]/.test(x));
      let amt=Number(String(rawAmt||'').replace(/[^0-9.-]/g,''));
      if(!amt||isNaN(amt))amt=Math.abs(amt);
      if(!amt){skipped++;return}
      const neg=amt<0;amt=Math.abs(amt);
      const rawDate=isHeaderRow?c[iDate]:c.find(x=>/\d{4}-\d{2}-\d{2}/.test(x));
      let date=(rawDate||todayISO()).slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date))date=todayISO();
      const rawType=isHeaderRow?String(c[iType]||'').toLowerCase():'';const rawCat=isHeaderRow?String(c[iCat]||''):'';const rawNote=isHeaderRow?(c[iNote]||''):l;
      let type=neg?'expense':(rawType.includes('in')||rawType.includes('masuk')?'income':rawType.includes('transfer')?'transfer':'expense');
      if(isHeaderRow&&type==='income'&&neg)type='expense';
      let cat=state.categories.find(x=>x.name.toLowerCase()===rawCat.toLowerCase()&&x.type===type);
      if(!cat)cat=state.categories.find(x=>x.type===type);
      if(!cat){cat={id:uid(),name:rawCat||(type==='income'?'Pemasukan Lainnya':'Lainnya'),type,color:CAT_COLORS[state.categories.length%CAT_COLORS.length]};state.categories.push(cat)}
      const acc=state.accounts.find(a=>!isLiab(a))||state.accounts[0];
      if(!acc){skipped++;return}
      const tx={id:uid(),date,type:txTypeFix(type),categoryId:type==='transfer'?null:cat.id,accountId:acc.id,toAccountId:null,amount:amt,note:rawNote||'Import CSV'};
      function txTypeFix(t){return t}
      state.transactions.push(tx);applyTx(tx,1);added++;
    });
    save();(subTab.cashflow='transactions',go('cashflow'));toast(`Import selesai: ${added} transaksi ditambahkan${skipped?', '+skipped+' baris dilewati':''}. Periksa rekeningnya — import masuk ke rekening aset pertama, ubah lewat Edit bila perlu.`);
  });
  ev.target.value='';
}
function resetData(){if(!confirm('Kosongkan SEMUA data (rekening, transaksi, anggaran, investasi) dan mulai fresh? Kategori bawaan tetap ada.'))return;state=freshState();save();window.invTab='All';go('dashboard');toast('Semua data dikosongkan. Mulai fresh dari menu Rekening & Bank.')}
function wipeData(){if(!confirm('Hapus SEMUA data dan mulai dari nol? Tindakan ini tidak bisa dibatalkan.'))return;state=freshState();save();window.invTab='All';go('dashboard');toast('Mulai kosong. Tambahkan rekening manual pertama Anda dari menu Rekening & Bank.')}

/* ================= INIT ================= */
themeInit();
$('providerList').innerHTML=PROVIDERS.map(pp=>'<option value="'+esc(pp.name)+'">').join('');buildNav();renderAll();
/* MVP server sync: bila dibuka lewat http server lokal, data dimuat dari server (source of truth) lalu disimpan balik ke server setiap perubahan. Dibuka sebagai file -> tetap localStorage. */
if(location.protocol.startsWith('http')){
  fetch('/api/auth/me',{credentials:'include'}).then(r=>{if(!r.ok)throw new Error('unauth');return r.json()}).then(me=>{
    _serverMode=true;
    const _lay=$('layout');if(_lay)_lay.style.display='';
    const _as=$('authScreen');if(_as)_as.classList.add('hidden');
    _currentUser=me.username;updateAuthUI(me);
    const lbl=$('storageModeLabel');if(lbl)lbl.textContent='Tersimpan di SQLite server lokal MVP';
    return fetch('/api/state',{credentials:'include'}).then(r=>r.ok?r.json():Promise.reject(new Error('no api'))).then(srv=>{
      // SUMBER KEBENARAN MUTLAK = server, sesuai user yang sedang login.
      // Jangan pernah memakai localStorage antar-akun: user baru HARUS mulai kosong,
      // dan tidak boleh mengunggah sisa state akun lain ke akunnya sendiri.
      const _srvSt=(srv&&srv.exists&&srv.state)?srv.state:freshState();
      state=_srvSt;
      if(!Array.isArray(state.dividends))state.dividends=[];
      if(!Array.isArray(state.liquidations))state.liquidations=[];
      if(!Array.isArray(state.goals))state.goals=[];
      if(!Array.isArray(state.allocations))state.allocations=[];
      if(!Array.isArray(state.holdings))state.holdings=[];
      if(!Array.isArray(state.budgets))state.budgets=[];
      if(!Array.isArray(state.investTx))state.investTx=[];
      if(!Array.isArray(state.categories)||!state.categories.length)state.categories=freshState().categories;
      if(!state.settings)state.settings={userName:me.username,usdRate:16200,budgetMonth:monthKey(),divCurrency:'USD'};
      if(!state.settings.divCurrency)state.settings.divCurrency='USD';
      migrateInvestments();
      try{localStorage.setItem(KEY,JSON.stringify(state))}catch(_e){}
      if(!srv||!srv.exists){fetch('/api/state',{method:'PUT',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify(state)}).catch(()=>{})}
      buildNav();renderAll();
      if(me.mustChangePassword){_forcePwChange=true;openChangePassword();}
    });
  }).catch(()=>{/* belum login: layar auth tetap tampil, layout tetap tersembunyi */});
} else {
  const _lay=$('layout');if(_lay)_lay.style.display='';
  const _as=$('authScreen');if(_as)_as.classList.add('hidden');
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModals()});
Object.assign(window,{addCategory,applyHoldingMode,closeModals,deleteAccount,deleteBudget,deleteCategory,deleteDividend,deleteHolding,deleteInvestTxBuy,deleteLiquidation,deleteTx,editCategory,exportCSV,exportJSON,go,importCSV,importJSON,onDivAssetChange,onLiqHoldingChange,openAccount,openBudget,openBuyMore,openDividend,openHoldingMeta,openHoldingNew,openInvestTxEdit,openLiquidation,openTx,recalcDivPreview,recalcInvTxPreview,recalcLiqPreview,refreshFXBtn,renderTransactions,resetData,saveSettings,setDivCurrency,setLiqAllQty,setTxType,suggestHolding,updatePrices,wipeData});
Object.assign(window,{saveAccount,saveBudget,saveDividend,saveHolding,saveInvestTxEdit,saveLiquidation,saveTx,repModeChange,renderReport,generatePDF,openGoal,saveGoal,deleteGoal,quickAddGoal,openAllocation,loadAllocRows,saveAllocation,recalcAllocPreview,renderGoals});

Object.assign(window,{save,renderBudgets,renderInvestments,allocMaxToGoal,allocAllToGoal,dashCashShift,dashCashSet,dashCashSetToday});
Object.assign(window,{doLogin,doRegister,doLogout,switchAuthTab,openChangePassword,saveChangePassword,updateAuthUI,togglePwVisibility,getAuth:()=>({user:_currentUser,mustChange:_forcePwChange}),openInstrumentCategory,saveInstrumentCategory,deleteInstrumentCategory,goTab,setCycleDayPreset,renderCycleSettings,cycleInfo:(d)=>{const k=monthKey(d);return {k,range:cycleRange(k),label:fmtCycle(k),short:fmtMonth(k),tx:monthTx(k).map(t=>t.note)}},setSubTab,renderSubNav,renderInstrumentCategories,normalizeMarkets,onMoneyInput,applyMoneyQuick,clearMoneyInput,toggleTheme,applyChartTheme,getChart:(id)=>charts[id]});
