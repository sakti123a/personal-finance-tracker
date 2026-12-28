import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../src/core.js');

const TODAY = '2026-12-28';

function base() {
  const s = C.emptyState('dev_test');
  s.accounts.push(
    { id: 'acc_cash', name: 'Tunai', type: 'cash', opening: 0, archived: false, createdAt: '' },
    { id: 'acc_bank', name: 'Bank', type: 'bank', opening: 0, archived: false, createdAt: '' },
  );
  s.categories.push(
    { id: 'cat_food', name: 'Makan', type: 'expense', archived: false },
    { id: 'cat_salary', name: 'Gaji', type: 'income', archived: false },
    { id: 'cat_bill', name: 'Tagihan', type: 'expense', archived: false },
  );
  return s;
}
let seq = 0;
function tx(o) {
  return Object.assign({ id: 'tx_' + (++seq), type: 'expense', date: TODAY, amount: 1000, status: 'posted', createdAt: '2026-12-28T01:00:00Z' }, o);
}
function push(s, o) { const t = tx(o); const errs = C.validateTx(s, t, { today: TODAY }); assert.deepEqual(errs, [], 'validasi gagal: ' + errs.join('; ')); s.transactions.push(t); return t; }

test('income & expense mengubah saldo akun', () => {
  const s = base();
  push(s, { type: 'income', categoryId: 'cat_salary', accountId: 'acc_bank', amount: 500000 });
  push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_bank', amount: 20000 });
  const bal = C.computeBalances(s);
  assert.equal(bal.accounts.acc_bank, 480000);
  const T = C.totals(s);
  assert.equal(T.cash, 480000);
  assert.equal(T.netWorth, 480000);
});

test('transaksi tanpa akun masuk saldo gabungan', () => {
  const s = base();
  push(s, { type: 'income', categoryId: 'cat_salary', accountId: null, amount: 100000 });
  push(s, { type: 'expense', categoryId: 'cat_food', accountId: null, amount: 25000 });
  const T = C.totals(s);
  assert.equal(T.pool, 75000);
  assert.equal(T.cash, 75000);
});

test('saldo awal bukan income', () => {
  const s = base();
  s.settings.poolOpening = 50000;
  s.accounts[0].opening = 300000;
  const T = C.totals(s);
  assert.equal(T.cash, 350000);
  const agg = C.monthAgg(s, '2026-12');
  assert.equal(agg.income, 0);
});

test('pool_alloc memindahkan saldo gabungan ke akun tanpa mengubah total', () => {
  const s = base();
  push(s, { type: 'income', categoryId: 'cat_salary', accountId: null, amount: 5000000 });
  push(s, { type: 'pool_alloc', toAccountId: 'acc_bank', amount: 3000000 });
  push(s, { type: 'pool_alloc', toAccountId: 'acc_cash', amount: 2000000 });
  const bal = C.computeBalances(s);
  assert.equal(bal.pool, 0);
  assert.equal(bal.accounts.acc_bank, 3000000);
  assert.equal(bal.accounts.acc_cash, 2000000);
  assert.equal(C.totals(s).cash, 5000000);
  assert.equal(C.monthAgg(s, '2026-12').income, 5000000);
});

test('transfer tidak mengubah total kas dan tidak dihitung income/expense', () => {
  const s = base();
  push(s, { type: 'income', categoryId: 'cat_salary', accountId: 'acc_bank', amount: 100000 });
  push(s, { type: 'transfer', accountId: 'acc_bank', toAccountId: 'acc_cash', amount: 40000 });
  assert.equal(C.computeBalances(s).accounts.acc_bank, 60000);
  assert.equal(C.computeBalances(s).accounts.acc_cash, 40000);
  const agg = C.monthAgg(s, '2026-12');
  assert.equal(agg.income, 100000);
  assert.equal(agg.expense, 0);
});

test('paylater: beli mencatat expense + utang tanpa mengurangi kas; bayar mengurangi kas & utang tanpa expense baru', () => {
  const s = base();
  s.accounts[0].opening = 1000000;
  s.debts.push({ id: 'd_pl', kind: 'debt', subtype: 'paylater', party: 'SPayLater', amount: 500000, parties: [] });
  push(s, { type: 'paylater_purchase', categoryId: 'cat_food', debtId: 'd_pl', amount: 500000 });
  let T = C.totals(s);
  assert.equal(T.cash, 1000000);
  assert.equal(T.debt, 500000);
  assert.equal(T.netWorth, 500000);
  assert.equal(C.monthAgg(s, '2026-12').expense, 500000);
  push(s, { type: 'paylater_payment', accountId: 'acc_cash', debtId: 'd_pl', amount: 500000 });
  T = C.totals(s);
  assert.equal(T.cash, 500000);
  assert.equal(T.debt, 0);
  assert.equal(C.monthAgg(s, '2026-12').expense, 500000, 'pembayaran pokok bukan expense');
  assert.equal(C.debtInfo(s, s.debts[0]).remaining, 0);
});

test('utang pinjaman: terima menambah kas+utang, bayar mengurangi keduanya, bukan income/expense', () => {
  const s = base();
  s.debts.push({ id: 'd_loan', kind: 'debt', subtype: 'loan', party: 'Budi', amount: 200000, parties: [] });
  push(s, { type: 'borrow', accountId: 'acc_cash', debtId: 'd_loan', amount: 200000 });
  assert.equal(C.totals(s).cash, 200000);
  assert.equal(C.totals(s).debt, 200000);
  assert.equal(C.monthAgg(s, '2026-12').income, 0);
  push(s, { type: 'debt_payment', accountId: 'acc_cash', debtId: 'd_loan', amount: 50000 });
  assert.equal(C.totals(s).cash, 150000);
  assert.equal(C.debtInfo(s, s.debts[0]).remaining, 150000);
  assert.equal(C.monthAgg(s, '2026-12').expense, 0);
});

test('piutang: pinjamkan mengurangi kas menambah piutang, cicilan sebaliknya', () => {
  const s = base();
  s.accounts[0].opening = 300000;
  s.debts.push({ id: 'r_1', kind: 'receivable', subtype: 'lend', party: 'Ani', amount: 100000, parties: [{ id: 'p1', name: 'Ani' }, { id: 'p2', name: 'Cici' }] });
  push(s, { type: 'lend', accountId: 'acc_cash', debtId: 'r_1', amount: 100000 });
  let T = C.totals(s);
  assert.equal(T.cash, 200000);
  assert.equal(T.receivable, 100000);
  assert.equal(T.netWorth, 300000);
  push(s, { type: 'receivable_payment', accountId: 'acc_cash', debtId: 'r_1', partyId: 'p2', amount: 40000 });
  T = C.totals(s);
  assert.equal(T.cash, 240000);
  assert.equal(T.receivable, 60000);
  assert.equal(C.monthAgg(s, '2026-12').income, 0);
  assert.equal(C.monthAgg(s, '2026-12').expense, 0);
});

test('pembayaran melebihi sisa ditolak', () => {
  const s = base();
  s.debts.push({ id: 'd1', kind: 'debt', subtype: 'loan', amount: 100000, parties: [] });
  const bad = tx({ type: 'debt_payment', accountId: 'acc_cash', debtId: 'd1', amount: 150000 });
  const errs = C.validateTx(s, bad, { today: TODAY });
  assert.ok(errs.some(e => e.includes('melebihi sisa')));
});

test('refund mengurangi expense bersih dan dibatasi nominal asal', () => {
  const s = base();
  const orig = push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 500000 });
  push(s, { type: 'refund', accountId: 'acc_cash', refundOf: orig.id, categoryId: 'cat_food', amount: 200000 });
  push(s, { type: 'refund', accountId: 'acc_cash', refundOf: orig.id, categoryId: 'cat_food', amount: 100000 });
  assert.equal(C.monthAgg(s, '2026-12').expense, 200000);
  assert.equal(C.computeBalances(s).accounts.acc_cash, -200000);
  const tooMuch = tx({ type: 'refund', accountId: 'acc_cash', refundOf: orig.id, categoryId: 'cat_food', amount: 250000 });
  assert.ok(C.validateTx(s, tooMuch, { today: TODAY }).some(e => e.includes('melebihi pengeluaran asal')));
});

test('audit mengoreksi saldo ke target dan tidak masuk income/expense', () => {
  const s = base();
  s.accounts[0].opening = 3000000;
  push(s, { type: 'audit', accountId: 'acc_cash', target: 2950000, amount: -50000 });
  assert.equal(C.computeBalances(s).accounts.acc_cash, 2950000);
  assert.equal(C.monthAgg(s, '2026-12').income, 0);
  assert.equal(C.monthAgg(s, '2026-12').expense, 0);
});

test('audit tanpa selisih ditolak', () => {
  const s = base();
  s.accounts[0].opening = 100000;
  const errs = C.validateTx(s, tx({ type: 'audit', accountId: 'acc_cash', target: 100000, amount: 0 }), { today: TODAY });
  assert.ok(errs.some(e => e.includes('selisih')));
});

test('savings pot virtual: tidak mengubah kas, soft allocation shortfall', () => {
  const s = base();
  s.accounts[0].opening = 100000;
  push(s, { type: 'pot_allocate', accountId: 'acc_cash', potId: 'pot_emergency', amount: 60000 });
  let T = C.totals(s);
  assert.equal(T.cash, 100000);
  let ps = C.potState(s);
  assert.equal(ps.allocated, 60000);
  assert.equal(ps.unallocated, 40000);
  assert.equal(ps.shortfall, 0);
  // expense tetap diizinkan; shortfall muncul; pot tidak otomatis berkurang
  push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 70000 });
  ps = C.potState(s);
  assert.equal(ps.allocated, 60000);
  assert.equal(ps.shortfall, 30000);
  assert.equal(C.potBalance(s, 'pot_emergency'), 60000);
});

test('tarik pot melebihi saldo ditolak', () => {
  const s = base();
  const bad = tx({ type: 'pot_withdraw', potId: 'pot_emergency', amount: 1000 });
  assert.ok(C.validateTx(s, bad, { today: TODAY }).some(e => e.includes('melebihi saldo pot')));
});

test('expense warning harian/mingguan/bulanan, minggu mulai Senin', () => {
  const s = base();
  s.settings.warn.daily = { on: true, limit: 50000 };
  s.settings.warn.weekly = { on: true, limit: 100000 };
  s.settings.warn.monthly = { on: true, limit: 1000000 };
  const week = C.weekRange('2026-12-28'); // Senin 28 Des 2026
  assert.equal(week[0], '2026-12-28');
  assert.equal(week[1], '2027-01-03');
  push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 30000, date: '2026-12-28' });
  push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 30000, date: '2026-12-28' });
  const w = C.warningState(s, '2026-12-28');
  assert.equal(w.find(x => x.period === 'daily').exceeded, true);
  assert.equal(w.find(x => x.period === 'daily').total, 60000);
  assert.equal(w.find(x => x.period === 'weekly').exceeded, false);
  // minggu sebelumnya tidak dihitung di minggu ini
  s.settings.warn.weekly.limit = 50000;
  const w2 = C.warningState(s, '2027-01-04');
  assert.equal(w2.find(x => x.period === 'weekly').total, 0);
  assert.equal(w2.find(x => x.period === 'weekly').exceeded, false);
});

test('warning dihitung ulang saat transaksi dihapus (void)', () => {
  const s = base();
  s.settings.warn.daily = { on: true, limit: 50000 };
  const t = push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 60000, date: TODAY });
  assert.equal(C.warningState(s, TODAY)[0].exceeded, true);
  t.status = 'voided';
  assert.equal(C.warningState(s, TODAY)[0].exceeded, false);
  assert.equal(C.computeBalances(s).accounts.acc_cash, 0);
});

test('void mengeluarkan transaksi dari saldo & laporan', () => {
  const s = base();
  const t = push(s, { type: 'income', categoryId: 'cat_salary', accountId: 'acc_bank', amount: 100000 });
  t.status = 'voided';
  assert.equal(C.totals(s).cash, 0);
  assert.equal(C.monthAgg(s, '2026-12').income, 0);
});

test('laporan bulanan dinamis mengikuti edit transaksi bulan lalu', () => {
  const s = base();
  const t = push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 100000, date: '2026-11-10' });
  let rep = C.monthlyReport(s, '2026-12');
  assert.equal(rep.prev.expense, 100000);
  assert.equal(rep.expense, 0);
  push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 150000, date: '2026-12-05' });
  rep = C.monthlyReport(s, '2026-12');
  assert.equal(rep.expense, 150000);
  assert.equal(rep.delta.expense, 50);
  t.amount = 50000; // edit transaksi bulan lalu
  rep = C.monthlyReport(s, '2026-12');
  assert.equal(rep.prev.expense, 50000);
  assert.equal(rep.delta.expense, 200);
});

test('paylater purchase masuk expense warning', () => {
  const s = base();
  s.settings.warn.daily = { on: true, limit: 400000 };
  s.debts.push({ id: 'd_pl', kind: 'debt', subtype: 'paylater', amount: 500000, parties: [] });
  push(s, { type: 'paylater_purchase', categoryId: 'cat_food', debtId: 'd_pl', amount: 500000 });
  assert.equal(C.warningState(s, TODAY)[0].exceeded, true);
});

test('tanggal masa depan ditolak, kategori wajib, transfer akun sama ditolak', () => {
  const s = base();
  assert.ok(C.validateTx(s, tx({ date: '2027-01-01', categoryId: 'cat_food', accountId: 'acc_cash' }), { today: TODAY }).some(e => e.includes('masa depan')));
  assert.ok(C.validateTx(s, tx({ categoryId: null, accountId: 'acc_cash' }), { today: TODAY }).some(e => e.includes('Kategori')));
  assert.ok(C.validateTx(s, tx({ type: 'transfer', accountId: 'acc_cash', toAccountId: 'acc_cash' }), { today: TODAY }).some(e => e.includes('berbeda')));
});

test('kategori income vs expense harus sesuai jenis', () => {
  const s = base();
  assert.ok(C.validateTx(s, tx({ type: 'expense', categoryId: 'cat_salary', accountId: 'acc_cash' }), { today: TODAY }).some(e => e.includes('tidak sesuai')));
  assert.ok(C.validateTx(s, tx({ type: 'income', categoryId: 'cat_food', accountId: 'acc_cash' }), { today: TODAY }).some(e => e.includes('tidak sesuai')));
});

test('writeoff mengurangi sisa tanpa arus kas; revert menambah kembali', () => {
  const s = base();
  s.accounts[0].opening = 500000;
  s.debts.push({ id: 'r1', kind: 'receivable', subtype: 'lend', party: 'Ani', amount: 100000, parties: [] });
  push(s, { type: 'lend', accountId: 'acc_cash', debtId: 'r1', amount: 100000 });
  const w = push(s, { type: 'writeoff', debtId: 'r1', amount: 40000, reason: 'Kesepakatan bersama' });
  assert.equal(C.totals(s).receivable, 60000);
  assert.equal(C.computeBalances(s).accounts.acc_cash, 400000);
  w.status = 'voided';
  assert.equal(C.totals(s).receivable, 100000);
});

test('koreksi nominal utang ditolak bila lebih kecil dari pembayaran', () => {
  const s = base();
  s.debts.push({ id: 'd1', kind: 'debt', subtype: 'loan', amount: 100000, parties: [] });
  push(s, { type: 'debt_payment', accountId: 'acc_cash', debtId: 'd1', amount: 60000 });
  assert.ok(C.validateDebtAmount(s, s.debts[0], 50000).length > 0);
  assert.equal(C.validateDebtAmount(s, s.debts[0], 80000).length, 0);
});

test('validasi edit memperhitungkan transaksi itu sendiri (tidak dianggap duplikat)', () => {
  const s = base();
  s.debts.push({ id: 'd1', kind: 'debt', subtype: 'loan', amount: 100000, parties: [] });
  const pay = push(s, { type: 'debt_payment', accountId: 'acc_cash', debtId: 'd1', amount: 60000 });
  const edited = Object.assign({}, pay, { amount: 100000 });
  assert.deepEqual(C.validateTx(s, edited, { today: TODAY, isEdit: true }), []);
  const bad = Object.assign({}, pay, { amount: 120000 });
  assert.ok(C.validateTx(s, bad, { today: TODAY, isEdit: true }).length > 0);
});

test('refund edit nominal tetap tervalidasi terhadap asal', () => {
  const s = base();
  const orig = push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 100000 });
  const r = push(s, { type: 'refund', accountId: 'acc_cash', refundOf: orig.id, categoryId: 'cat_food', amount: 40000 });
  assert.deepEqual(C.validateTx(s, Object.assign({}, r, { amount: 100000 }), { today: TODAY, isEdit: true }), []);
  assert.ok(C.validateTx(s, Object.assign({}, r, { amount: 100001 }), { today: TODAY, isEdit: true }).length > 0);
});

test('export CSV menghormati rentang tanggal dan bisa di-parse balik', () => {
  const s = base();
  push(s, { type: 'income', categoryId: 'cat_salary', accountId: 'acc_bank', amount: 100000, date: '2026-11-02', note: 'gaji; november' });
  push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 20000, date: '2026-12-02' });
  const csv = C.exportTransactionsCSV(s, { from: '2026-12-01', to: '2026-12-31' });
  const lines = csv.split('\r\n');
  assert.equal(lines.length, 2);
  assert.equal(C.parseCsvLine(lines[1])[0], s.transactions[1].id);
  const all = C.exportTransactionsCSV(s, {});
  const row = C.parseCsvLine(all.split('\r\n')[1]);
  assert.equal(row[11], 'gaji; november');
});

test('backup: validasi, merge, skip ID duplikat, peringatan duplikat potensial', () => {
  const s = base();
  push(s, { type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 20000, date: '2026-12-10' });
  const backup = C.buildBackup(s);
  assert.equal(C.validateBackup(backup).ok, true);
  assert.equal(C.validateBackup({ format: 'x' }).ok, false);

  // perangkat kedua: satu transaksi sama (ID beda) + satu transaksi baru
  const other = C.emptyState('dev_other');
  other.accounts.push({ id: 'acc_cash', name: 'Tunai', type: 'cash', opening: 0, archived: false });
  other.categories.push({ id: 'cat_food', name: 'Makan', type: 'expense', archived: false });
  other.transactions.push(tx({ id: 'tx_other_1', type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 20000, date: '2026-12-10' }));
  other.transactions.push(tx({ id: 'tx_other_2', type: 'expense', categoryId: 'cat_food', accountId: 'acc_cash', amount: 5000, date: '2026-12-11' }));
  const res = C.mergeState(s, other);
  assert.equal(res.report.added.transactions, 2);
  assert.equal(res.report.potentialDuplicates.length, 1);
  assert.equal(res.report.potentialDuplicates[0].incoming.id, 'tx_other_1');
  assert.equal(res.state.accounts.length, 2, 'akun dengan ID sama tidak digandakan');
  // import ulang: semua duplikat ID
  const again = C.mergeState(res.state, other);
  assert.equal(again.report.added.transactions, 0);
  assert.equal(again.report.skipped.transactions, 2);
  assert.ok(again.state.activity.some(a => a.action === 'import'));
});

test('dueState: H-7 sampai lewat jatuh tempo', () => {
  const s = base();
  s.debts.push({ id: 'd1', kind: 'debt', subtype: 'loan', party: 'Budi', amount: 100000, parties: [], dueDate: '2027-01-04' }); // 7 hari dari 28 Des
  s.debts.push({ id: 'd2', kind: 'debt', subtype: 'loan', party: 'Cici', amount: 50000, parties: [], dueDate: '2027-02-01' });
  const due = C.dueState(s, TODAY);
  assert.equal(due.length, 1);
  assert.equal(due[0].days, 7);
});

test('pot dana darurat selalu ada & normalizeState idempoten', () => {
  const s = C.emptyState('d');
  assert.ok(s.pots.some(p => p.isEmergency));
  const n = C.normalizeState(JSON.parse(JSON.stringify(s)));
  assert.equal(C.normalizeState(n).pots.length, 1);
});

test('transfer boleh dari/ke Tanpa akun dan dibatasi saldo sumber (D-064)', () => {
  const s = base();
  s.settings.poolOpening = 100000;
  push(s, { type: 'transfer', accountId: null, toAccountId: 'acc_bank', amount: 60000 });
  assert.equal(C.computeBalances(s).pool, 40000);
  assert.equal(C.computeBalances(s).accounts.acc_bank, 60000);
  assert.equal(C.totals(s).cash, 100000);
  // akun bank -> tanpa akun
  push(s, { type: 'transfer', accountId: 'acc_bank', toAccountId: null, amount: 10000 });
  assert.equal(C.computeBalances(s).accounts.acc_bank, 50000);
  assert.equal(C.computeBalances(s).pool, 50000);
  assert.equal(C.monthAgg(s, '2026-12').income, 0);
  assert.equal(C.monthAgg(s, '2026-12').expense, 0);
  // melebihi saldo sumber ditolak
  const over = tx({ type: 'transfer', accountId: null, toAccountId: 'acc_bank', amount: 50001 });
  assert.ok(C.validateTx(s, over, { today: TODAY }).some(e => e.includes('tidak cukup')));
  // tanpa akun -> tanpa akun ditolak
  const same = tx({ type: 'transfer', accountId: null, toAccountId: null, amount: 1000 });
  assert.ok(C.validateTx(s, same, { today: TODAY }).some(e => e.includes('berbeda')));
});

test('transfer edit tidak menghitung dirinya sendiri sebagai saldo terpakai', () => {
  const s = base();
  s.accounts[0].opening = 100000;
  const t = push(s, { type: 'transfer', accountId: 'acc_cash', toAccountId: 'acc_bank', amount: 80000 });
  const edited = Object.assign({}, t, { amount: 100000 });
  assert.deepEqual(C.validateTx(s, edited, { today: TODAY, isEdit: true }), []);
});

test('pool_alloc tetap validasi saldo Tanpa akun (data lama)', () => {
  const s = base();
  s.settings.poolOpening = 50000;
  const over = tx({ type: 'pool_alloc', toAccountId: 'acc_bank', amount: 60000 });
  assert.ok(C.validateTx(s, over, { today: TODAY }).some(e => e.includes('tidak cukup')));
  const ok = tx({ type: 'pool_alloc', toAccountId: 'acc_bank', amount: 50000 });
  assert.deepEqual(C.validateTx(s, ok, { today: TODAY }), []);
});
