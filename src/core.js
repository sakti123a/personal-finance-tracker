/* Saldo — inti domain (murni, tanpa DOM). Dipakai di browser & Node (test). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SaldoCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const POOL = '__pool__';
  const SCHEMA = 1;

  const TX_TYPES = [
    'income', 'expense', 'transfer', 'audit', 'lend', 'receivable_payment',
    'borrow', 'debt_payment', 'paylater_purchase', 'paylater_payment',
    'pot_allocate', 'pot_withdraw', 'pool_alloc', 'refund', 'writeoff', 'reopen',
  ];

  const TX_LABEL = {
    income: 'Pemasukan',
    expense: 'Pengeluaran',
    transfer: 'Transfer',
    audit: 'Audit saldo',
    lend: 'Piutang (pinjamkan uang)',
    receivable_payment: 'Pembayaran piutang',
    borrow: 'Utang (terima pinjaman)',
    debt_payment: 'Pembayaran utang',
    paylater_purchase: 'Pembelian PayLater',
    paylater_payment: 'Pembayaran PayLater',
    pot_allocate: 'Alokasi ke pot',
    pot_withdraw: 'Tarik dari pot',
    pool_alloc: 'Alokasi saldo gabungan',
    refund: 'Refund',
    writeoff: 'Penghapusan utang/piutang',
    reopen: 'Buka kembali utang/piutang',
  };

  const ACCOUNT_TYPES = { cash: 'Tunai', bank: 'Bank', ewallet: 'E-wallet', other: 'Lainnya' };

  const VOID_REASONS = [
    'Nominal salah', 'Akun salah', 'Transaksi duplikat', 'Transaksi tidak pernah terjadi',
    'Kategori/tanggal salah', 'Kesalahan pencatatan lain',
  ];
  const RESTORE_REASONS = [
    'Tidak sengaja melakukan Void', 'Pembatalan Void keliru', 'Transaksi seharusnya tetap aktif', 'Lainnya',
  ];
  const WRITEOFF_REASONS = ['Dihapuskan pemberi/penerima', 'Kesepakatan bersama', 'Kedaluwarsa', 'Lainnya'];

  // ---------- util ----------
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateStr(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayStr(now) { return dateStr(now || new Date()); }
  function parseDate(s) {
    const p = String(s || '').split('-').map(Number);
    return new Date(p[0] || 1970, (p[1] || 1) - 1, p[2] || 1);
  }
  function addDays(ds, n) {
    const d = parseDate(ds);
    d.setDate(d.getDate() + n);
    return dateStr(d);
  }
  function monthOf(ds) { return String(ds).slice(0, 7); }
  function monthRange(ym) {
    const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7));
    const last = new Date(y, m, 0).getDate();
    return [ym + '-01', ym + '-' + pad2(last)];
  }
  function shiftMonth(ym, delta) {
    const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)) - 1 + delta;
    const d = new Date(y, m, 1);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }
  function weekRange(ds) {
    const d = parseDate(ds);
    const dow = (d.getDay() + 6) % 7; // Mon=0
    const mon = addDays(ds, -dow);
    return [mon, addDays(mon, 6)];
  }
  const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function monthLabel(ym) {
    const y = ym.slice(0, 4), m = Number(ym.slice(5, 7));
    return MONTHS_ID[m - 1] + ' ' + y;
  }
  function dateLabel(ds) {
    const d = parseDate(ds);
    return d.getDate() + ' ' + MONTHS_ID[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear();
  }
  function parseAmount(v) {
    if (typeof v === 'number') return Math.round(v);
    const s = String(v == null ? '' : v).replace(/[^\d-]/g, '');
    if (s === '' || s === '-') return 0;
    const n = parseInt(s, 10);
    return isNaN(n) ? 0 : n;
  }
  function fmtRp(n) {
    const v = Math.round(Number(n) || 0);
    const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '-Rp' : 'Rp') + s;
  }
  function fmtShort(n) {
    const v = Number(n) || 0, a = Math.abs(v);
    if (a >= 1e9) return (v / 1e9).toFixed(a % 1e9 === 0 ? 0 : 1).replace('.', ',') + ' M';
    if (a >= 1e6) return (v / 1e6).toFixed(a % 1e6 === 0 ? 0 : 1).replace('.', ',') + ' jt';
    if (a >= 1e3) return (v / 1e3).toFixed(0) + ' rb';
    return String(v);
  }

  // ---------- state ----------
  function emptyState(deviceId) {
    const now = new Date().toISOString();
    return {
      meta: { app: 'saldo', schema: SCHEMA, deviceId: deviceId || 'dev_' + Math.random().toString(36).slice(2, 10), createdAt: now, updatedAt: now },
      settings: {
        poolOpening: 0,
        warn: {
          daily: { on: false, limit: 0 },
          weekly: { on: false, limit: 0 },
          monthly: { on: false, limit: 0 },
        },
      },
      accounts: [],
      categories: [],
      pots: [{
        id: 'pot_emergency', name: 'Dana Darurat', goal: 0, targetDate: '', isEmergency: true,
        archived: false, createdAt: now,
      }],
      debts: [],
      transactions: [],
      activity: [],
    };
  }

  function normalizeState(st) {
    const s = st || {};
    s.meta = s.meta || {};
    s.meta.app = 'saldo';
    s.meta.schema = SCHEMA;
    s.meta.deviceId = s.meta.deviceId || 'dev_' + Math.random().toString(36).slice(2, 10);
    s.meta.updatedAt = s.meta.updatedAt || new Date().toISOString();
    s.settings = s.settings || {};
    s.settings.poolOpening = Number(s.settings.poolOpening) || 0;
    const w = s.settings.warn || {};
    s.settings.warn = {
      daily: { on: !!(w.daily && w.daily.on), limit: Number(w.daily && w.daily.limit) || 0 },
      weekly: { on: !!(w.weekly && w.weekly.on), limit: Number(w.weekly && w.weekly.limit) || 0 },
      monthly: { on: !!(w.monthly && w.monthly.on), limit: Number(w.monthly && w.monthly.limit) || 0 },
    };
    s.accounts = s.accounts || [];
    s.categories = s.categories || [];
    s.debts = s.debts || [];
    s.transactions = s.transactions || [];
    s.activity = s.activity || [];
    s.pots = s.pots || [];
    if (!s.pots.some(p => p.isEmergency)) {
      s.pots.unshift({
        id: 'pot_emergency', name: 'Dana Darurat', goal: 0, targetDate: '', isEmergency: true,
        archived: false, createdAt: new Date().toISOString(),
      });
    }
    for (const d of s.debts) { d.parties = d.parties || []; }
    return s;
  }

  // ---------- cash effects ----------
  const isActive = t => t && t.status !== 'voided';
  const keyOf = acctId => acctId || POOL;

  function txCash(t) {
    const out = {};
    const add = (k, v) => { out[k] = (out[k] || 0) + v; };
    const a = keyOf(t.accountId);
    switch (t.type) {
      case 'income': add(a, t.amount); break;
      case 'expense': add(a, -t.amount); break;
      case 'refund': add(a, t.amount); break;
      case 'transfer': add(a, -t.amount); add(keyOf(t.toAccountId), t.amount); break;
      case 'pool_alloc': add(POOL, -t.amount); add(keyOf(t.toAccountId), t.amount); break;
      case 'audit': add(a, t.amount); break;
      case 'lend': add(a, -t.amount); break;
      case 'receivable_payment': add(a, t.amount); break;
      case 'borrow': add(a, t.amount); break;
      case 'debt_payment': add(a, -t.amount); break;
      case 'paylater_payment': add(a, -t.amount); break;
      default: break; // paylater_purchase, pot_*, writeoff, reopen: tanpa dampak kas
    }
    return out;
  }

  function computeBalances(state, excludeTxId) {
    const accounts = {};
    for (const a of state.accounts) accounts[a.id] = Number(a.opening) || 0;
    let pool = Number(state.settings.poolOpening) || 0;
    for (const t of state.transactions) {
      if (!isActive(t) || (excludeTxId && t.id === excludeTxId)) continue;
      const eff = txCash(t);
      for (const k in eff) {
        if (k === POOL) pool += eff[k];
        else if (k in accounts) accounts[k] += eff[k];
        else if (!state.accounts.some(a => a.id === k)) {
          // akun sudah dihapus (tidak terjadi di alur normal) — hitung ke pool agar uang tidak hilang
          pool += eff[k];
        }
      }
    }
    return { pool, accounts };
  }

  function debtInfo(state, debt, excludeTxId) {
    let principal = Number(debt.amount) || 0;
    let paid = 0, forgiven = 0;
    const payType = debt.kind === 'receivable' ? 'receivable_payment' : (debt.subtype === 'paylater' ? 'paylater_payment' : 'debt_payment');
    for (const t of state.transactions) {
      if (!isActive(t) || t.debtId !== debt.id) continue;
      if (excludeTxId && t.id === excludeTxId) continue;
      if (t.type === 'reopen') principal += t.amount;
      else if (t.type === payType) paid += t.amount;
      else if (t.type === 'writeoff') forgiven += t.amount;
    }
    return { principal, paid, forgiven, remaining: principal - paid - forgiven, payType };
  }

  function debtsWithInfo(state) {
    return state.debts.map(d => Object.assign({}, d, debtInfo(state, d)));
  }

  function totals(state) {
    const bal = computeBalances(state);
    let cash = bal.pool;
    for (const a of state.accounts) cash += (bal.accounts[a.id] || 0);
    let receivable = 0, debt = 0, paylater = 0;
    for (const d of state.debts) {
      const info = debtInfo(state, d);
      if (d.kind === 'receivable') receivable += Math.max(0, info.remaining);
      else {
        debt += Math.max(0, info.remaining);
        if (d.subtype === 'paylater') paylater += Math.max(0, info.remaining);
      }
    }
    const assets = cash + receivable;
    return {
      cash, pool: bal.pool, accounts: bal.accounts,
      receivable, debt, paylater,
      assets, liabilities: debt, netWorth: assets - debt,
    };
  }

  function potBalance(state, potId, excludeTxId) {
    let b = 0;
    for (const t of state.transactions) {
      if (!isActive(t) || t.potId !== potId) continue;
      if (excludeTxId && t.id === excludeTxId) continue;
      if (t.type === 'pot_allocate') b += t.amount;
      else if (t.type === 'pot_withdraw') b -= t.amount;
    }
    return b;
  }

  function potState(state) {
    const pots = state.pots.map(p => {
      const bal = potBalance(state, p.id);
      return Object.assign({}, p, {
        balance: bal,
        progress: p.goal > 0 ? Math.max(0, Math.min(1, bal / p.goal)) : null,
        remaining: p.goal > 0 ? Math.max(0, p.goal - bal) : null,
      });
    });
    const allocated = pots.filter(p => !p.archived).reduce((s, p) => s + Math.max(0, p.balance), 0);
    const T = totals(state);
    const liquid = Math.max(0, T.cash);
    return { pots, allocated, liquid, unallocated: liquid - allocated, shortfall: Math.max(0, allocated - liquid) };
  }

  // ---------- income / expense ----------
  function incomeOf(t) { return t.type === 'income' ? t.amount : 0; }
  function expenseOf(t) {
    if (t.type === 'expense' || t.type === 'paylater_purchase') return t.amount;
    if (t.type === 'refund') return -t.amount;
    return 0;
  }

  function spendBetween(state, from, to) {
    let total = 0;
    for (const t of state.transactions) {
      if (!isActive(t) || t.date < from || t.date > to) continue;
      total += expenseOf(t);
    }
    return total;
  }

  function warningState(state, today) {
    const day = today || todayStr();
    const ranges = {
      daily: [day, day],
      weekly: weekRange(day),
      monthly: monthRange(monthOf(day)),
    };
    const out = [];
    for (const period of ['daily', 'weekly', 'monthly']) {
      const cfg = state.settings.warn[period];
      const [from, to] = ranges[period];
      const total = spendBetween(state, from, to);
      const active = !!(cfg && cfg.on && cfg.limit > 0);
      out.push({
        period, from, to, enabled: active, limit: cfg ? cfg.limit : 0, total,
        exceeded: active && total > cfg.limit,
        ratio: active ? total / cfg.limit : 0,
      });
    }
    return out;
  }

  // ---------- debts due ----------
  function dueState(state, today) {
    const day = today || todayStr();
    const items = [];
    for (const d of debtsWithInfo(state)) {
      if (d.remaining <= 0 || !d.dueDate) continue;
      const diff = Math.round((parseDate(d.dueDate) - parseDate(day)) / 86400000);
      if (diff <= 7) items.push({ debt: d, days: diff, overdue: diff < 0 });
    }
    items.sort((a, b) => a.days - b.days);
    return items;
  }

  // ---------- monthly report ----------
  function monthAgg(state, ym) {
    const [from, to] = monthRange(ym);
    let income = 0, expense = 0;
    const cats = {};
    const facts = { potAlloc: 0, potWithdraw: 0, borrowed: 0, repaid: 0, lent: 0, received: 0, paylaterBought: 0, paylaterPaid: 0, refunds: 0, audits: 0, poolAlloc: 0 };
    let count = 0, biggest = null;
    for (const t of state.transactions) {
      if (!isActive(t) || t.date < from || t.date > to) continue;
      count++;
      income += incomeOf(t);
      expense += expenseOf(t);
      const e = expenseOf(t);
      if (e !== 0) {
        const cid = t.categoryId || '__none__';
        cats[cid] = (cats[cid] || 0) + e;
      }
      if (t.type === 'expense' && (!biggest || t.amount > biggest.amount)) biggest = t;
      switch (t.type) {
        case 'pot_allocate': facts.potAlloc += t.amount; break;
        case 'pot_withdraw': facts.potWithdraw += t.amount; break;
        case 'borrow': facts.borrowed += t.amount; break;
        case 'debt_payment': facts.repaid += t.amount; break;
        case 'lend': facts.lent += t.amount; break;
        case 'receivable_payment': facts.received += t.amount; break;
        case 'paylater_purchase': facts.paylaterBought += t.amount; break;
        case 'paylater_payment': facts.paylaterPaid += t.amount; break;
        case 'refund': facts.refunds += t.amount; break;
        case 'audit': facts.audits += t.amount; break;
        case 'pool_alloc': facts.poolAlloc += t.amount; break;
        default: break;
      }
    }
    return { ym, from, to, income, expense, net: income - expense, cats, facts, count, biggest };
  }

  function pctChange(cur, prev) {
    if (prev === 0) return cur === 0 ? 0 : null; // null = tak terhingga
    return Math.round(((cur - prev) / Math.abs(prev)) * 100);
  }

  function monthlyReport(state, ym) {
    const cur = monthAgg(state, ym);
    const prev = monthAgg(state, shiftMonth(ym, -1));
    const catList = Object.keys(cur.cats).map(cid => {
      const c = state.categories.find(x => x.id === cid);
      return { id: cid, name: c ? c.name : 'Tanpa kategori', amount: cur.cats[cid] };
    }).filter(c => c.amount !== 0).sort((a, b) => b.amount - a.amount);
    const catPrev = Object.keys(prev.cats).map(cid => {
      const c = state.categories.find(x => x.id === cid);
      return { id: cid, name: c ? c.name : 'Tanpa kategori', amount: prev.cats[cid] };
    }).sort((a, b) => b.amount - a.amount);
    const top = catList[0] || null;
    const totalExp = catList.reduce((s, c) => s + Math.max(0, c.amount), 0);
    const withShare = catList.map(c => Object.assign({}, c, { share: totalExp > 0 ? c.amount / totalExp : 0 }));
    const insights = [];
    const expDelta = pctChange(cur.expense, prev.expense);
    if (prev.expense > 0) {
      if (expDelta === null || expDelta > 0) insights.push({ kind: 'warn', text: 'Pengeluaran naik ' + (expDelta === null ? 'dari nol' : Math.abs(expDelta) + '%') + ' dibanding bulan lalu (' + fmtRp(cur.expense) + ' vs ' + fmtRp(prev.expense) + ').' });
      else if (expDelta < 0) insights.push({ kind: 'good', text: 'Pengeluaran turun ' + Math.abs(expDelta) + '% dibanding bulan lalu (' + fmtRp(cur.expense) + ' vs ' + fmtRp(prev.expense) + ').' });
      else insights.push({ kind: 'info', text: 'Pengeluaran sama dengan bulan lalu (' + fmtRp(cur.expense) + ').' });
    } else if (cur.expense > 0) {
      insights.push({ kind: 'info', text: 'Pengeluaran bulan ini ' + fmtRp(cur.expense) + '; bulan lalu belum ada pengeluaran tercatat.' });
    }
    if (top) insights.push({ kind: 'info', text: 'Kategori terbesar: ' + top.name + ' (' + fmtRp(top.amount) + ', ' + Math.round((top.amount / (totalExp || 1)) * 100) + '% dari pengeluaran).' });
    if (cur.income > 0) {
      const rate = Math.round((cur.net / cur.income) * 100);
      insights.push({ kind: rate >= 0 ? 'good' : 'warn', text: rate >= 0 ? 'Sisa ' + rate + '% pemasukan setelah pengeluaran (' + fmtRp(cur.net) + ').' : 'Pengeluaran melebihi pemasukan sebesar ' + fmtRp(-cur.net) + '.' });
    } else if (cur.expense > 0) {
      insights.push({ kind: 'warn', text: 'Belum ada pemasukan tercatat bulan ini.' });
    }
    if (cur.biggest) insights.push({ kind: 'info', text: 'Pengeluaran terbesar: ' + fmtRp(cur.biggest.amount) + (cur.biggest.note ? ' — ' + cur.biggest.note : '') + ' (' + dateLabel(cur.biggest.date) + ').' });
    if (cur.facts.potAlloc > 0 || cur.facts.potWithdraw > 0) {
      insights.push({ kind: 'info', text: 'Alokasi ke pot bulan ini ' + fmtRp(cur.facts.potAlloc) + (cur.facts.potWithdraw > 0 ? ', ditarik ' + fmtRp(cur.facts.potWithdraw) : '') + '.' });
    }
    if (cur.facts.borrowed > 0 || cur.facts.repaid > 0) {
      insights.push({ kind: 'info', text: 'Utang: pinjaman baru ' + fmtRp(cur.facts.borrowed) + ', pembayaran ' + fmtRp(cur.facts.repaid) + '.' });
    }
    if (cur.facts.lent > 0 || cur.facts.received > 0) {
      insights.push({ kind: 'info', text: 'Piutang: dipinjamkan ' + fmtRp(cur.facts.lent) + ', diterima kembali ' + fmtRp(cur.facts.received) + '.' });
    }
    const ps = potState(state);
    if (ps.shortfall > 0) insights.push({ kind: 'warn', text: 'Alokasi pot melebihi dana tersedia sebesar ' + fmtRp(ps.shortfall) + '.' });
    return {
      ym, from: cur.from, to: cur.to,
      income: cur.income, expense: cur.expense, net: cur.net,
      prev: { ym: prev.ym, income: prev.income, expense: prev.expense, net: prev.net },
      delta: { income: pctChange(cur.income, prev.income), expense: pctChange(cur.expense, prev.expense) },
      categories: withShare, prevCategories: catPrev,
      facts: cur.facts, txCount: cur.count, insights,
    };
  }

  function dashboardInsights(state, today) {
    const day = today || todayStr();
    const ym = monthOf(day);
    const rep = monthlyReport(state, ym);
    const out = [];
    const T = totals(state);
    if (T.cash === 0 && state.transactions.length === 0) {
      return [{ kind: 'info', text: 'Mulai dengan mencatat saldo awal atau transaksi pertama.' }];
    }
    if (rep.income > 0) {
      const rate = Math.round((rep.net / rep.income) * 100);
      out.push({ kind: rate >= 0 ? 'good' : 'warn', text: 'Bulan ini sisa ' + rate + '% pemasukan (' + fmtRp(rep.net) + ').' });
    }
    const ws = warningState(state, day);
    for (const w of ws) {
      if (!w.enabled) continue;
      const name = w.period === 'daily' ? 'hari ini' : w.period === 'weekly' ? 'minggu ini' : 'bulan ini';
      if (w.exceeded) out.push({ kind: 'warn', text: 'Pengeluaran ' + name + ' melewati batas: ' + fmtRp(w.total) + ' / ' + fmtRp(w.limit) + '.' });
    }
    const ps = potState(state);
    if (ps.shortfall > 0) out.push({ kind: 'warn', text: 'Dana pot belum didukung saldo penuh (kurang ' + fmtRp(ps.shortfall) + ').' });
    if (ps.unallocated > 0 && ps.allocated > 0) out.push({ kind: 'info', text: fmtRp(ps.unallocated) + ' dana belum dialokasikan ke pot.' });
    const due = dueState(state, day);
    for (const d of due.slice(0, 2)) {
      const what = d.debt.kind === 'receivable' ? 'Piutang' : (d.debt.subtype === 'paylater' ? 'PayLater' : 'Utang');
      out.push({ kind: d.overdue ? 'warn' : 'info', text: what + (d.debt.party ? ' ' + d.debt.party : '') + (d.overdue ? ' lewat jatuh tempo ' + Math.abs(d.days) + ' hari' : d.days === 0 ? ' jatuh tempo hari ini' : ' jatuh tempo ' + d.days + ' hari lagi') + ' (' + fmtRp(d.debt.remaining) + ').' });
    }
    if (out.length < 3 && rep.categories[0]) out.push({ kind: 'info', text: 'Kategori pengeluaran terbesar bulan ini: ' + rep.categories[0].name + ' (' + fmtRp(rep.categories[0].amount) + ').' });
    return out.slice(0, 4);
  }

  // ---------- validation ----------
  function validateTx(state, tx, opts) {
    const o = opts || {};
    const today = o.today || todayStr();
    const errs = [];
    const isEdit = !!o.isEdit;
    const excluded = isEdit && tx.id ? tx.id : null;
    if (!TX_TYPES.includes(tx.type)) errs.push('Jenis transaksi tidak dikenal.');
    if (!tx.date || !/^\d{4}-\d{2}-\d{2}$/.test(tx.date)) errs.push('Tanggal transaksi wajib diisi.');
    else if (tx.date > today) errs.push('Tanggal transaksi tidak boleh di masa depan.');
    if (tx.time && !/^\d{2}:\d{2}$/.test(tx.time)) errs.push('Format waktu tidak valid.');
    if (!Number.isFinite(tx.amount) || !Number.isInteger(tx.amount)) errs.push('Nominal tidak valid.');
    if (tx.type === 'audit') {
      if (tx.amount === 0) errs.push('Saldo sudah sesuai; tidak ada selisih untuk diaudit.');
    } else if (!(tx.amount > 0)) errs.push('Nominal harus lebih dari nol.');

    const needAcc = ['income', 'expense', 'lend', 'receivable_payment', 'borrow', 'debt_payment', 'paylater_payment', 'refund', 'transfer', 'audit', 'pot_allocate'];
    if (needAcc.includes(tx.type) && tx.accountId) {
      const a = state.accounts.find(x => x.id === tx.accountId);
      if (!a) errs.push('Akun tidak ditemukan.');
      else if (a.archived) errs.push('Akun sudah diarsipkan.');
    }
    const reqAcc = ['receivable_payment', 'debt_payment', 'paylater_payment'];
    if (reqAcc.includes(tx.type) && !tx.accountId) errs.push('Akun wajib dipilih.');
    if (tx.type === 'transfer') {
      // Sumber/tujuan boleh akun mana pun ATAU "Tanpa akun" (pool). D-064
      const src = keyOf(tx.accountId), dst = keyOf(tx.toAccountId);
      if (src === dst) errs.push('Akun sumber dan tujuan harus berbeda.');
      if (tx.accountId) {
        const a = state.accounts.find(x => x.id === tx.accountId);
        if (!a) errs.push('Akun sumber tidak ditemukan.');
        else if (a.archived) errs.push('Akun sumber sudah diarsipkan.');
      }
      if (tx.toAccountId) {
        const b = state.accounts.find(x => x.id === tx.toAccountId);
        if (!b) errs.push('Akun tujuan tidak ditemukan.');
        else if (b.archived) errs.push('Akun tujuan sudah diarsipkan.');
      }
      if (tx.amount > 0 && src !== dst) {
        const bal = computeBalances(state, excluded || undefined);
        const avail = src === POOL ? bal.pool : (bal.accounts[tx.accountId] || 0);
        if (tx.amount > avail) errs.push('Saldo sumber tidak cukup (tersedia ' + fmtRp(avail) + ').');
      }
    }
    if (tx.type === 'pool_alloc') {
      if (!tx.toAccountId) errs.push('Akun tujuan wajib dipilih.');
      else {
        const b = state.accounts.find(x => x.id === tx.toAccountId);
        if (!b) errs.push('Akun tujuan tidak ditemukan.');
        else if (b.archived) errs.push('Akun tujuan sudah diarsipkan.');
      }
      if (tx.amount > 0) {
        const poolBal = computeBalances(state, excluded || undefined).pool;
        if (tx.amount > poolBal) errs.push('Saldo Tidak akun tidak cukup (tersedia ' + fmtRp(poolBal) + ').');
      }
    }
    const needCat = ['income', 'expense', 'paylater_purchase'];
    if (needCat.includes(tx.type)) {
      if (!tx.categoryId) errs.push('Kategori wajib dipilih.');
      else {
        const c = state.categories.find(x => x.id === tx.categoryId);
        if (!c) errs.push('Kategori tidak ditemukan.');
        else if (c.archived) errs.push('Kategori sudah diarsipkan.');
        else if (tx.type === 'income' && c.type !== 'income') errs.push('Kategori pemasukan tidak sesuai untuk transaksi ini.');
        else if (tx.type !== 'income' && c.type !== 'expense') errs.push('Kategori pengeluaran tidak sesuai untuk transaksi ini.');
      }
    }
    // relation checks
    const debtTypes = { lend: ['receivable'], receivable_payment: ['receivable'], borrow: ['debt'], debt_payment: ['debt'], paylater_purchase: ['debt'], paylater_payment: ['debt'], writeoff: ['debt', 'receivable'], reopen: ['debt', 'receivable'] };
    if (debtTypes[tx.type]) {
      if (!tx.debtId) {
        errs.push(tx.type === 'lend' || tx.type === 'borrow' || tx.type === 'paylater_purchase' ? 'Data utang/piutang terkait wajib ada.' : 'Catatan utang/piutang wajib dipilih.');
      } else {
        const d = state.debts.find(x => x.id === tx.debtId);
        if (!d) errs.push('Catatan utang/piutang tidak ditemukan.');
        else {
          if (!debtTypes[tx.type].includes(d.kind)) errs.push('Jenis catatan tidak sesuai.');
          if (tx.type === 'paylater_payment' && d.subtype !== 'paylater') errs.push('Catatan bukan PayLater.');
          const info = debtInfo(state, d, excluded);
          if ((tx.type === 'receivable_payment' || tx.type === 'debt_payment' || tx.type === 'paylater_payment' || tx.type === 'writeoff') && tx.amount > info.remaining) {
            errs.push('Nominal melebihi sisa ' + (d.kind === 'receivable' ? 'piutang' : 'utang') + ' (' + fmtRp(info.remaining) + ').');
          }
          if ((tx.type === 'lend' || tx.type === 'borrow' || tx.type === 'paylater_purchase') && isEdit) errs.push('Relasi tidak dapat diubah untuk transaksi ini.');
          if (tx.type === 'receivable_payment' && d.parties && d.parties.length > 1) {
            if (tx.partyId && !d.parties.some(p => p.id === tx.partyId)) errs.push('Pihak pembayar tidak ditemukan pada catatan piutang.');
          }
        }
      }
    }
    if (tx.type === 'refund') {
      if (!tx.refundOf) errs.push('Pengeluaran asal wajib dipilih.');
      else {
        const orig = state.transactions.find(x => x.id === tx.refundOf);
        if (!orig || orig.type !== 'expense' || !isActive(orig)) errs.push('Pengeluaran asal tidak valid.');
        else if (orig.date > tx.date) errs.push('Tanggal refund tidak boleh sebelum tanggal pengeluaran asal.');
        else {
          let used = 0;
          for (const r of state.transactions) {
            if (!isActive(r) || r.type !== 'refund' || r.refundOf !== orig.id) continue;
            if (excluded && r.id === excluded) continue;
            used += r.amount;
          }
          if (used + tx.amount > orig.amount) errs.push('Total refund (' + fmtRp(used + tx.amount) + ') melebihi pengeluaran asal (' + fmtRp(orig.amount) + ').');
        }
      }
    }
    if (tx.type === 'pot_allocate' || tx.type === 'pot_withdraw') {
      if (!tx.potId) errs.push('Pot wajib dipilih.');
      else {
        const p = state.pots.find(x => x.id === tx.potId);
        if (!p) errs.push('Pot tidak ditemukan.');
        else if (p.archived) errs.push('Pot sudah diarsipkan.');
        if (tx.type === 'pot_withdraw') {
          const bal = potBalance(state, tx.potId, excluded);
          if (tx.amount > bal) errs.push('Nominal melebihi saldo pot (' + fmtRp(bal) + ').');
        }
      }
    }
    if (tx.type === 'writeoff' || tx.type === 'reopen') {
      if (!tx.reason) errs.push('Alasan wajib dipilih.');
    }
    if (tx.type === 'reopen' && tx.amount <= 0) errs.push('Nominal tambahan harus lebih dari nol.');
    return errs;
  }

  // ---------- export / import ----------
  function accName(state, id) {
    if (!id) return 'Tanpa akun';
    const a = state.accounts.find(x => x.id === id);
    return a ? a.name : '(akun terhapus)';
  }
  function catName(state, id) {
    const c = state.categories.find(x => x.id === id);
    return c ? c.name : '';
  }
  function txSummary(tx, state) {
    const label = TX_LABEL[tx.type] || tx.type;
    const amt = fmtRp(tx.amount);
    switch (tx.type) {
      case 'transfer': return label + ' ' + amt + ': ' + accName(state, tx.accountId) + ' → ' + accName(state, tx.toAccountId);
      case 'pool_alloc': return label + ' ' + amt + ' → ' + accName(state, tx.toAccountId);
      case 'pot_allocate': case 'pot_withdraw': {
        const p = state.pots.find(x => x.id === tx.potId);
        return label + ' ' + amt + (p ? ' (' + p.name + ')' : '');
      }
      case 'lend': case 'borrow': case 'paylater_purchase': case 'receivable_payment': case 'debt_payment': case 'paylater_payment': case 'writeoff': case 'reopen': {
        const d = state.debts.find(x => x.id === tx.debtId);
        return label + ' ' + amt + (d && d.party ? ' — ' + d.party : '');
      }
      case 'refund': return label + ' ' + amt;
      default: return label + ' ' + amt + ' · ' + accName(state, tx.accountId);
    }
  }

  function csvEscape(v) {
    const s = v == null ? '' : String(v);
    return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function parseCsvLine(line) {
    const out = []; let cur = ''; let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ';') { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out;
  }

  function exportTransactionsCSV(state, range) {
    const r = range || {};
    const rows = state.transactions
      .filter(t => (!r.from || t.date >= r.from) && (!r.to || t.date <= r.to))
      .slice()
      .sort((a, b) => (a.date === b.date ? String(a.createdAt).localeCompare(String(b.createdAt)) : a.date.localeCompare(b.date)));
    const head = ['id', 'tanggal', 'waktu', 'jenis', 'status', 'nominal', 'akun', 'akun_tujuan', 'kategori', 'pot', 'pihak', 'catatan', 'deskripsi', 'void_alasan', 'dibuat', 'entitas_terkait', 'alasan'];
    const lines = [head.join(';')];
    for (const t of rows) {
      const d = state.debts.find(x => x.id === t.debtId);
      const p = state.pots.find(x => x.id === t.potId);
      const party = d && d.parties && t.partyId ? ((d.parties.find(x => x.id === t.partyId) || {}).name || '') : (d ? d.party || '' : '');
      lines.push([
        t.id, t.date, t.time || '', t.type, t.status || 'posted', t.amount,
        accName(state, t.accountId), t.toAccountId ? accName(state, t.toAccountId) : '',
        catName(state, t.categoryId), p ? p.name : '', party,
        t.note || '', t.desc || '', t.voidReason || '', t.createdAt || '', t.debtId || t.refundOf || '', t.reason || '',
      ].map(csvEscape).join(';'));
    }
    return lines.join('\r\n');
  }

  function buildBackup(state) {
    return {
      format: 'saldo-backup',
      schema: SCHEMA,
      exportedAt: new Date().toISOString(),
      exportedBy: state.meta.deviceId,
      data: state,
    };
  }

  function validateBackup(obj) {
    const errs = [];
    if (!obj || typeof obj !== 'object') return { ok: false, errors: ['File bukan JSON yang valid.'] };
    if (obj.format !== 'saldo-backup') errs.push('Format file bukan backup Saldo.');
    if (typeof obj.schema !== 'number' || obj.schema > SCHEMA) errs.push('Versi backup tidak didukung (' + obj.schema + ').');
    const d = obj.data;
    if (!d || typeof d !== 'object') { errs.push('Isi backup kosong.'); return { ok: false, errors: errs }; }
    for (const k of ['accounts', 'categories', 'transactions', 'debts', 'pots', 'activity']) {
      if (!Array.isArray(d[k])) errs.push('Bagian "' + k + '" tidak ditemukan.');
    }
    if (errs.length) return { ok: false, errors: errs };
    for (const t of d.transactions) {
      if (!t || typeof t.id !== 'string' || !TX_TYPES.includes(t.type) || typeof t.date !== 'string' || typeof t.amount !== 'number') {
        errs.push('Ada transaksi dengan struktur tidak valid: ' + JSON.stringify(t).slice(0, 80));
        if (errs.length > 8) break;
      }
    }
    return { ok: errs.length === 0, errors: errs };
  }

  function mergeState(state, incoming) {
    const out = JSON.parse(JSON.stringify(state));
    const inc = normalizeState(JSON.parse(JSON.stringify(incoming)));
    const report = { added: {}, skipped: {}, potentialDuplicates: [] };
    const mergeList = (key, prefix) => {
      out[key] = out[key] || [];
      const seen = new Set(out[key].map(x => x.id));
      let added = 0, skipped = 0;
      for (const item of inc[key] || []) {
        if (!item || !item.id) continue;
        if (seen.has(item.id)) { skipped++; continue; }
        out[key].push(item); seen.add(item.id); added++;
      }
      report.added[key] = added; report.skipped[key] = skipped;
    };
    for (const k of ['accounts', 'categories', 'pots', 'debts']) mergeList(k);
    // transaksi + deteksi duplikat potensial
    const existingSig = new Map();
    for (const t of out.transactions) existingSig.set(t.date + '|' + t.type + '|' + t.amount, t);
    const seenTx = new Set(out.transactions.map(t => t.id));
    let addedTx = 0, skippedTx = 0;
    for (const t of inc.transactions) {
      if (seenTx.has(t.id)) { skippedTx++; continue; }
      const sig = t.date + '|' + t.type + '|' + t.amount;
      if (existingSig.has(sig)) {
        report.potentialDuplicates.push({ incoming: t, existing: existingSig.get(sig) });
      }
      out.transactions.push(t); seenTx.add(t.id); addedTx++;
    }
    report.added.transactions = addedTx; report.skipped.transactions = skippedTx;
    mergeList('activity');
    const addLog = (action, entityType, entityId, summary) => {
      out.activity.push({
        id: uid('act'), ts: new Date().toISOString(), action, entityType, entityId, summary,
        deviceId: out.meta.deviceId,
      });
    };
    addLog('import', 'data', '', 'Import dari perangkat ' + (inc.meta.deviceId || '?') + ': +' + addedTx + ' transaksi, +' + report.added.accounts + ' akun, +' + report.added.categories + ' kategori, +' + report.added.debts + ' utang/piutang, +' + report.added.pots + ' pot');
    if (report.added.pots > 0 || inc.pots.some(p => p.isEmergency)) {
      // pastikan emergency fund tetap ada
      normalizeState(out);
    }
    out.meta.updatedAt = new Date().toISOString();
    return { state: out, report };
  }

  function validateDebtAmount(state, debt, newAmount) {
    const errs = [];
    if (!(newAmount > 0)) errs.push('Nominal harus lebih dari nol.');
    const info = debtInfo(state, debt);
    const used = info.paid + info.forgiven;
    if (newAmount < used) errs.push('Nominal baru lebih kecil dari total pembayaran/penghapusan yang sudah tercatat (' + fmtRp(used) + '). Selesaikan kelebihan terlebih dahulu.');
    return errs;
  }

  return {
    POOL, SCHEMA, TX_TYPES, TX_LABEL, ACCOUNT_TYPES, VOID_REASONS, RESTORE_REASONS, WRITEOFF_REASONS,
    uid, pad2, dateStr, todayStr, parseDate, addDays, monthOf, monthRange, shiftMonth, weekRange, monthLabel, dateLabel,
    parseAmount, fmtRp, fmtShort,
    emptyState, normalizeState,
    isActive, keyOf, txCash, computeBalances, debtInfo, debtsWithInfo, totals,
    potBalance, potState, incomeOf, expenseOf, spendBetween, warningState, dueState,
    monthAgg, monthlyReport, dashboardInsights,
    validateTx, validateDebtAmount, accName, catName, txSummary,
    csvEscape, parseCsvLine, exportTransactionsCSV, buildBackup, validateBackup, mergeState,
  };
});
