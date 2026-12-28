/* Saldo — UI (vanilla JS, tanpa dependency) */
(function () {
  'use strict';
  var C = window.SaldoCore;
  var LS_KEY = 'saldo.state.v1';

  // ---------- util ----------
  function $(s) { return document.querySelector(s); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function today() { return C.todayStr(); }
  function num(n) { return esc(C.fmtRp(n)); }
  function fmtInput(v) {
    if (v == null || v === '') return '';
    var s = String(v).replace(/[^\d-]/g, '');
    if (s === '' || s === '-') return s;
    var neg = s[0] === '-';
    var digits = (neg ? s.slice(1) : s).replace(/^0+(?=\d)/, '');
    return (neg ? '-' : '') + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  var I = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1.1" fill="currentColor"/><circle cx="3.5" cy="12" r="1.1" fill="currentColor"/><circle cx="3.5" cy="18" r="1.1" fill="currentColor"/></svg>',
    pot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10"/><path d="M6.5 7.2C6.5 5 8.5 3.2 12 3.2s5.5 1.8 5.5 4V18a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3z"/><path d="M9.5 12h5"/></svg>',
    debt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h15"/><path d="M15.5 3.5 19 7l-3.5 3.5"/><path d="M20 17H5"/><path d="M8.5 13.5 5 17l3.5 3.5"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3 21h18"/><path d="M6.5 17v-5M11.5 17V8M16.5 17v-8M21 17V5"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.01a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.01a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M20 20l-4.8-4.8"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.5h18"/><circle cx="16.5" cy="14.5" r="1.1" fill="currentColor"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12V3h9l9 9-9 9z"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z"/><path d="M10 19.5a2 2 0 0 0 4 0"/></svg>',
    db: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><ellipse cx="12" cy="5.5" rx="7.5" ry="2.6"/><path d="M4.5 5.5v6.3c0 1.4 3.4 2.6 7.5 2.6s7.5-1.2 7.5-2.6V5.5"/><path d="M4.5 11.8v6.3c0 1.4 3.4 2.6 7.5 2.6s7.5-1.2 7.5-2.6v-6.3"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/></svg>',
  };

  // ---------- store ----------
  var S;
  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) return C.normalizeState(JSON.parse(raw));
    } catch (e) { console.warn('gagal memuat state', e); }
    var s = C.emptyState();
    try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function save() {
    S.meta.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(S));
      return true;
    } catch (e) {
      toast('Gagal menyimpan: penyimpanan penuh', 'warn');
      return false;
    }
  }
  function logAct(action, entityType, entityId, summary, extra) {
    var rec = { id: C.uid('act'), ts: new Date().toISOString(), action: action, entityType: entityType, entityId: entityId || '', summary: summary, deviceId: S.meta.deviceId };
    if (extra) for (var k in extra) rec[k] = extra[k];
    S.activity.push(rec);
  }
  function diffKeys(before, after) {
    var keys = [];
    var skip = { updatedAt: 1, id: 1, createdAt: 1, deviceId: 1 };
    Object.keys(after).forEach(function (k) {
      if (skip[k]) return;
      var a = before ? before[k] : undefined, b = after[k];
      if (JSON.stringify(a === undefined ? null : a) !== JSON.stringify(b === undefined ? null : b)) keys.push(k);
    });
    if (before) Object.keys(before).forEach(function (k) {
      if (skip[k] || k in after) return;
      keys.push(k);
    });
    return keys;
  }

  function toast(msg, kind) {
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2800);
  }

  // ---------- ui state ----------
  var ui = {
    modal: null,
    debtTab: 'debt',
    debtArch: false,
    reportYm: C.monthOf(today()),
    filters: { ym: C.monthOf(today()), type: 'all', q: '' },
    logFilter: { q: '', action: 'all' },
    importPreview: null,
  };

  function curRoute() {
    var h = (location.hash || '#/home').replace(/^#\/?/, '');
    var p = h.split('/');
    return { name: p[0] || 'home', id: decodeURIComponent(p[1] || '') };
  }
  function go(name, id) {
    closeModal();
    location.hash = '#/' + name + (id ? '/' + encodeURIComponent(id) : '');
  }

  // ---------- modal helpers ----------
  function closeModal() {
    if (!ui.modal) return;
    ui.modal = null;
    renderModal();
  }
  function openModal(m) {
    ui.modal = m;
    renderModal();
  }
  function renderModal() {
    var host = $('#modal');
    if (!host) return;
    if (!ui.modal) { host.innerHTML = ''; document.body.style.overflow = ''; return; }
    document.body.style.overflow = 'hidden';
    host.innerHTML = modalHTML(ui.modal);
    var f = host.querySelector('input, select, textarea');
    if (f && ui.modal.kind === 'tx') { try { f.focus(); } catch (e) {} }
  }

  // ---------- draft utilities ----------
  function activeAccounts() { return S.accounts.filter(function (a) { return !a.archived; }); }
  function defaultAccountId() {
    var a = activeAccounts();
    return a.length ? a[0].id : '';
  }
  // Tujuan transfer default: akun aktif lain yang berbeda dari sumber; bila tidak ada, "Tanpa akun"
  function defaultToAccount(fromId) {
    if (fromId === null || fromId === undefined) return '';
    var other = activeAccounts().find(function (a) { return a.id !== fromId; });
    return other ? other.id : '';
  }

  function accOptions(selected, opts) {
    opts = opts || {};
    var list = activeAccounts();
    var html = '';
    if (!opts.required) html += '<option value="">' + esc(opts.poolLabel || 'Tanpa akun') + '</option>';
    list.forEach(function (a) {
      html += '<option value="' + esc(a.id) + '"' + (a.id === selected ? ' selected' : '') + '>' + esc(a.name) + '</option>';
    });
    if (selected && !list.some(function (a) { return a.id === selected; })) {
      var old = S.accounts.find(function (a) { return a.id === selected; });
      if (old) html += '<option value="' + esc(old.id) + '" selected>' + esc(old.name) + ' (diarsipkan)</option>';
    }
    return html;
  }
  function catOptions(type, selected) {
    var list = S.categories.filter(function (c) { return !c.archived && c.type === type; });
    var html = '<option value="">' + (list.length ? 'Pilih kategori…' : 'Belum ada kategori') + '</option>';
    list.forEach(function (c) {
      html += '<option value="' + esc(c.id) + '"' + (c.id === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    });
    if (selected && !list.some(function (c) { return c.id === selected; })) {
      var old = S.categories.find(function (c) { return c.id === selected; });
      if (old) html += '<option value="' + esc(old.id) + '" selected>' + esc(old.name) + ' (arsip)</option>';
    }
    return html;
  }
  function potOptions(selected, filterFn) {
    var list = S.pots.filter(function (p) { return !p.archived && (!filterFn || filterFn(p)); });
    var html = '<option value="">Pilih pot…</option>';
    list.forEach(function (p) {
      html += '<option value="' + esc(p.id) + '"' + (p.id === selected ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    });
    return html;
  }
  function debtOptions(filterFn, selected, labelFn) {
    var html = '<option value="">Pilih catatan…</option>';
    S.debts.filter(filterFn).forEach(function (d) {
      var info = C.debtInfo(S, d);
      var label = labelFn ? labelFn(d) : ((d.party || C.TX_LABEL[d.kind === 'receivable' ? 'lend' : 'borrow']) + ' · sisa ' + C.fmtRp(info.remaining));
      html += '<option value="' + esc(d.id) + '"' + (d.id === selected ? ' selected' : '') + '>' + esc(label) + '</option>';
    });
    return html;
  }

  // ---------- tx helpers ----------
  function txTitle(t) {
    if (t.type === 'income' || t.type === 'expense' || t.type === 'paylater_purchase') {
      var c = S.categories.find(function (x) { return x.id === t.categoryId; });
      if (t.type === 'paylater_purchase' && t.note) return t.note;
      return (c && c.name) || C.TX_LABEL[t.type];
    }
    if (t.type === 'refund') return 'Refund' + (t.note ? ' · ' + t.note : '');
    if (t.type === 'writeoff') return 'Penghapusan ' + (t.reason ? '· ' + t.reason : '');
    if (t.type === 'reopen') return 'Buka kembali catatan';
    return C.TX_LABEL[t.type] || t.type;
  }
  function txParty(t) {
    var d = S.debts.find(function (x) { return x.id === t.debtId; });
    if (!d) return '';
    if (t.partyId) {
      var p = (d.parties || []).find(function (x) { return x.id === t.partyId; });
      if (p) return p.name;
    }
    return d.party || '';
  }
  function txSub(t) {
    var bits = [];
    if (t.type === 'transfer' || t.type === 'pool_alloc') bits.push(C.accName(S, t.accountId) + ' → ' + C.accName(S, t.toAccountId));
    else if (t.type === 'lend' || t.type === 'borrow' || t.type === 'paylater_purchase' || t.type === 'receivable_payment' || t.type === 'debt_payment' || t.type === 'paylater_payment' || t.type === 'writeoff' || t.type === 'reopen') {
      var p = txParty(t); if (p) bits.push(p);
      if (t.type === 'paylater_purchase' && t.categoryId) bits.push(C.catName(S, t.categoryId));
    } else if (t.type === 'pot_allocate' || t.type === 'pot_withdraw') {
      var pt = S.pots.find(function (x) { return x.id === t.potId; });
      if (pt) bits.push(pt.name);
      if (t.type === 'pot_allocate' && t.accountId) bits.push('dari ' + C.accName(S, t.accountId));
    } else if (t.type === 'audit') {
      bits.push(C.accName(S, t.accountId));
    } else {
      bits.push(C.accName(S, t.accountId));
      if (t.note) bits.push(t.note);
    }
    if (t.type !== 'expense' && t.type !== 'income' && t.note && ['lend', 'borrow', 'receivable_payment', 'debt_payment', 'paylater_payment', 'paylater_purchase', 'refund', 'transfer', 'audit', 'writeoff', 'reopen', 'pot_allocate', 'pot_withdraw', 'pool_alloc'].indexOf(t.type) >= 0 && bits.indexOf(t.note) < 0) bits.push(t.note);
    if (t.time) bits.push(t.time);
    if (t.status === 'voided') bits.push('VOID');
    return bits.filter(Boolean).join(' · ');
  }
  function amtInfo(t) {
    var v = t.amount;
    if (t.status === 'voided') return { txt: C.fmtRp(t.type === 'audit' ? v : v), cls: 'muted' };
    switch (t.type) {
      case 'income': case 'borrow': case 'receivable_payment': case 'refund': return { txt: '+' + C.fmtRp(v), cls: 'pos' };
      case 'expense': case 'lend': case 'debt_payment': case 'paylater_payment': case 'paylater_purchase': return { txt: '-' + C.fmtRp(v), cls: 'neg' };
      case 'audit': return { txt: (v >= 0 ? '+' : '-') + C.fmtRp(Math.abs(v)), cls: v >= 0 ? 'pos' : 'neg' };
      default: return { txt: C.fmtRp(v), cls: '' };
    }
  }
  var TX_GLYPH = { income: '+', expense: '-', transfer: '⇄', audit: '✓', lend: '→', receivable_payment: '←', borrow: '←', debt_payment: '→', paylater_purchase: '▤', paylater_payment: '✓', pot_allocate: '◎', pot_withdraw: '◎', pool_alloc: '⇥', refund: '↩', writeoff: '×', reopen: '↺' };
  function txIcon(t) {
    var cls = 'gray';
    if (t.type === 'income' || t.type === 'receivable_payment' || t.type === 'refund') cls = 'green';
    else if (t.type === 'expense' || t.type === 'paylater_purchase') cls = 'red';
    else if (t.type === 'transfer' || t.type === 'borrow' || t.type === 'debt_payment') cls = 'amber';
    else if (t.type === 'pot_allocate' || t.type === 'pot_withdraw') cls = '';
    return '<span class="ico ' + cls + '">' + (TX_GLYPH[t.type] || '•') + '</span>';
  }

  function txRowHTML(t) {
    var a = amtInfo(t);
    return '<button class="txrow' + (t.status === 'voided' ? ' voided' : '') + '" data-act="open-tx" data-id="' + esc(t.id) + '">' +
      txIcon(t) +
      '<span class="grow"><span class="txmain trunc" style="display:block">' + esc(txTitle(t)) + '</span>' +
      '<span class="txsub trunc" style="display:block">' + esc(txSub(t)) + '</span></span>' +
      '<span class="amt ' + a.cls + '">' + esc(a.txt) + '</span></button>';
  }

  function filteredTx() {
    var f = ui.filters;
    var q = (f.q || '').toLowerCase();
    return S.transactions.filter(function (t) {
      if (f.ym && C.monthOf(t.date) !== f.ym) return false;
      if (f.type !== 'all' && t.type !== f.type) return false;
      if (q) {
        var hay = [txTitle(t), txSub(t), t.note, t.desc, C.accName(S, t.accountId), C.catName(S, t.categoryId), String(t.amount), C.TX_LABEL[t.type]].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
  }
  function txListHTML() {
    var list = filteredTx();
    if (!list.length) {
      return '<div class="card mt12"><div class="empty">' + (S.transactions.length ? 'Tidak ada transaksi yang cocok dengan filter.' : 'Belum ada transaksi.<br>Tekan tombol + untuk mencatat.') + '</div></div>';
    }
    var out = '';
    var cur = null;
    list.forEach(function (t) {
      if (t.date !== cur) {
        cur = t.date;
        out += '<div class="dayhead"><span>' + esc(C.dateLabel(t.date)) + (t.date === today() ? ' · Hari ini' : '') + '</span></div><div class="card">';
      }
      out += txRowHTML(t);
      // tutup card jika tanggal berikutnya beda atau elemen terakhir
      var idx = list.indexOf(t);
      var next = list[idx + 1];
      if (!next || next.date !== t.date) out += '</div>';
    });
    return out;
  }

  // ---------- file save / load ----------
  function blobDownload(name, content, mime) {
    try {
      var blob = new Blob([content], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1500);
      return true;
    } catch (e) { return false; }
  }
  function saveFile(name, content, mime) {
    var cap = window.Capacitor;
    if (cap && cap.Plugins && cap.Plugins.Filesystem) {
      var FS = cap.Plugins.Filesystem;
      var SH = cap.Plugins.Share;
      FS.writeFile({ path: name, data: content, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true })
        .then(function (res) {
          if (SH && SH.share) {
            return SH.share({ title: name, url: res.uri, dialogTitle: 'Bagikan ' + name }).catch(function () {});
          }
          toast('Tersimpan di Dokumen/' + name, 'good');
        })
        .catch(function (err) {
          console.warn(err);
          blobDownload(name, content, mime);
          toast('Gagal tulis ke Dokumen; dicoba unduh biasa', 'warn');
        });
      return;
    }
    if (blobDownload(name, content, mime)) toast('File diekspor: ' + name, 'good');
    else toast('Browser menolak unduhan', 'warn');
  }

  // ---------- mutations ----------
  function balanceOf(acctId, excludeId) {
    var b = C.computeBalances(S, excludeId);
    return acctId ? (b.accounts[acctId] || 0) : b.pool;
  }

  function draftToTx(d, existing) {
    var t = {
      id: existing ? existing.id : C.uid('tx'),
      type: d.type,
      date: d.date,
      time: d.time || '',
      amount: C.parseAmount(d.amount),
      accountId: d.accountId || null,
      toAccountId: d.toAccountId || null,
      categoryId: d.categoryId || null,
      potId: d.potId || null,
      debtId: d.debtId || null,
      partyId: d.partyId || null,
      refundOf: d.refundOf || null,
      note: (d.note || '').trim(),
      desc: (d.desc || '').trim(),
      status: existing ? existing.status : 'posted',
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      deviceId: existing ? existing.deviceId : S.meta.deviceId,
    };
    if (existing) {
      if (existing.voidReason) { t.voidReason = existing.voidReason; t.voidNote = existing.voidNote; t.voidedAt = existing.voidedAt; }
    }
    if (d.type === 'paylater_purchase' || d.type === 'writeoff' || d.type === 'reopen' || d.type === 'pot_withdraw') t.accountId = null;
    if (d.type === 'audit') {
      var cur = balanceOf(d.accountId || null, existing ? existing.id : null);
      t.target = t.amount;
      t.prev = cur;
      t.amount = t.target - cur;
    }
    if (d.type === 'refund' && t.refundOf) {
      var orig = S.transactions.find(function (x) { return x.id === t.refundOf; });
      if (orig) t.categoryId = orig.categoryId;
    }
    if (d.type === 'receivable_payment' && t.partyId) {
      // ok
    } else if (d.type === 'receivable_payment') {
      t.partyId = null;
    }
    return t;
  }

  function parseParties(text) {
    var names = String(text || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    return names.map(function (n) { return { id: C.uid('p'), name: n }; });
  }

  function submitTx() {
    var m = ui.modal, d = m.draft;
    var old = m.txId ? S.transactions.find(function (x) { return x.id === m.txId; }) : null;
    var t = draftToTx(d, old);
    var errs = [];
    var newDebt = null;
    var creationTypes = ['lend', 'borrow', 'paylater_purchase'];
    if (!old && creationTypes.indexOf(t.type) >= 0) {
      var parties = t.type === 'lend' ? parseParties(d.partiesText || d.partyName || '') : [];
      var partyName = (d.partyName || '').trim() || (parties[0] ? parties[0].name : '');
      newDebt = {
        id: C.uid(t.type === 'lend' ? 'rcv' : (t.type === 'borrow' ? 'dbt' : 'pl')),
        kind: t.type === 'lend' ? 'receivable' : 'debt',
        subtype: t.type === 'lend' ? 'lend' : (t.type === 'borrow' ? 'loan' : 'paylater'),
        party: partyName, amount: t.amount, dueDate: d.dueDate || '', note: '',
        mode: 'mine', parties: parties, archived: false,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      };
      t.debtId = newDebt.id;
      S.debts.push(newDebt);
    }
    errs = C.validateTx(S, t, { today: today(), isEdit: !!old });
    // koreksi nominal catatan utang/piutang saat mengedit transaksi pembentuknya
    if (old && creationTypes.indexOf(t.type) >= 0 && old.amount !== t.amount) {
      var dbt = S.debts.find(function (x) { return x.id === t.debtId; });
      if (dbt) errs = errs.concat(C.validateDebtAmount(S, dbt, dbt.amount + (t.amount - old.amount)));
    }
    if (errs.length) {
      if (newDebt) S.debts.pop();
      m.errs = errs; renderModal(); return;
    }
    if (newDebt) {
      logAct('create', 'debt', newDebt.id, 'Catat ' + (newDebt.kind === 'receivable' ? 'piutang' : (newDebt.subtype === 'paylater' ? 'PayLater' : 'utang')) + ' ' + C.fmtRp(newDebt.amount) + (newDebt.party ? ' — ' + newDebt.party : ''), { after: newDebt });
    }
    if (old) {
      var beforeTx = JSON.parse(JSON.stringify(old));
      if (creationTypes.indexOf(t.type) >= 0 && old.amount !== t.amount) {
        var db = S.debts.find(function (x) { return x.id === old.debtId; });
        if (db) {
          var bDb = JSON.parse(JSON.stringify(db));
          db.amount += (t.amount - old.amount);
          db.updatedAt = new Date().toISOString();
          logAct('update', 'debt', db.id, 'Koreksi nominal catatan: ' + C.fmtRp(bDb.amount) + ' → ' + C.fmtRp(db.amount), { before: bDb, after: JSON.parse(JSON.stringify(db)), changed: ['amount'] });
        }
      }
      Object.keys(t).forEach(function (k) { old[k] = t[k]; });
      logAct('update', 'transaction', old.id, 'Edit transaksi: ' + C.txSummary(old, S), { before: beforeTx, after: JSON.parse(JSON.stringify(old)), changed: diffKeys(beforeTx, old) });
    } else {
      S.transactions.push(t);
      logAct('create', 'transaction', t.id, 'Catat ' + C.txSummary(t, S), { after: JSON.parse(JSON.stringify(t)) });
    }
    save();
    closeModal();
    render();
    if (!old) checkWarnToast(t);
    toast(old ? 'Perubahan tersimpan' : 'Transaksi tersimpan', 'good');
  }

  function checkWarnToast(t) {
    if (!t || t.status === 'voided') return;
    if (['expense', 'paylater_purchase', 'refund'].indexOf(t.type) < 0) return;
    var ws = C.warningState(S, today());
    var ex = ws.filter(function (w) { return w.exceeded; });
    if (ex.length) {
      var w = ex[0];
      toast('Peringatan: pengeluaran ' + (w.period === 'daily' ? 'hari ini' : w.period === 'weekly' ? 'minggu ini' : 'bulan ini') + ' melewati batas (' + C.fmtRp(w.total) + ' / ' + C.fmtRp(w.limit) + ')', 'warn');
    }
  }

  function submitSpecial() {
    var m = ui.modal, d = m.draft;
    var t = {
      id: C.uid('tx'), type: m.stype, date: today(), amount: C.parseAmount(d.amount),
      debtId: m.debtId, reason: d.reason || '', note: (d.note || '').trim(),
      status: 'posted', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), deviceId: S.meta.deviceId,
    };
    var errs = C.validateTx(S, t, { today: today() });
    if (errs.length) { m.errs = errs; renderModal(); return; }
    S.transactions.push(t);
    logAct('create', 'transaction', t.id, (m.stype === 'writeoff' ? 'Hapuskan' : 'Buka kembali') + ' ' + C.txSummary(t, S) + (t.reason ? ' — ' + t.reason : ''), { after: t, reason: t.reason, note: t.note });
    save(); closeModal(); render();
    toast(m.stype === 'writeoff' ? 'Penghapusan tercatat' : 'Catatan dibuka kembali', 'good');
  }

  function submitVoid() {
    var m = ui.modal, d = m.draft;
    var t = S.transactions.find(function (x) { return x.id === m.txId; });
    if (!t) return closeModal();
    if (!d.reason) { m.errs = ['Alasan wajib dipilih.']; renderModal(); return; }
    var before = JSON.parse(JSON.stringify(t));
    if (m.mode === 'void') {
      if (t.status === 'voided') return closeModal();
      t.status = 'voided'; t.voidReason = d.reason; t.voidNote = (d.note || '').trim(); t.voidedAt = new Date().toISOString();
      t.updatedAt = new Date().toISOString();
      logAct('void', 'transaction', t.id, 'Void transaksi: ' + C.txSummary(t, S) + ' — alasan: ' + d.reason, { before: before, after: JSON.parse(JSON.stringify(t)), reason: d.reason, note: t.voidNote });
    } else {
      if (t.status !== 'voided') return closeModal();
      delete t.voidReason; delete t.voidNote; delete t.voidedAt;
      t.status = 'posted'; t.updatedAt = new Date().toISOString();
      logAct('restore', 'transaction', t.id, 'Restore transaksi: ' + C.txSummary(t, S) + ' — alasan: ' + d.reason, { before: before, after: JSON.parse(JSON.stringify(t)), reason: d.reason, note: (d.note || '').trim() });
    }
    save(); closeModal(); render();
    toast(m.mode === 'void' ? 'Transaksi di-void' : 'Transaksi dipulihkan', 'good');
  }

  function saveAccount(d, id) {
    var name = (d.name || '').trim();
    if (!name) return { errs: ['Nama akun wajib diisi.'] };
    var opening = C.parseAmount(d.opening);
    if (id) {
      var a = S.accounts.find(function (x) { return x.id === id; });
      if (!a) return { errs: ['Akun tidak ditemukan.'] };
      var before = JSON.parse(JSON.stringify(a));
      a.name = name; a.type = d.type || 'other'; a.opening = opening; a.updatedAt = new Date().toISOString();
      logAct('update', 'account', a.id, 'Edit akun ' + name + (before.opening !== opening ? ' (saldo awal ' + C.fmtRp(before.opening) + ' → ' + C.fmtRp(opening) + ')' : ''), { before: before, after: JSON.parse(JSON.stringify(a)) });
    } else {
      var acc = { id: C.uid('acc'), name: name, type: d.type || 'cash', opening: opening, archived: false, createdAt: new Date().toISOString() };
      S.accounts.push(acc);
      logAct('create', 'account', acc.id, 'Buat akun ' + name + (opening ? ' (saldo awal ' + C.fmtRp(opening) + ')' : ''), { after: acc });
    }
    save();
    return { ok: true };
  }

  function saveCategory(d, id) {
    var name = (d.name || '').trim();
    if (!name) return { errs: ['Nama kategori wajib diisi.'] };
    if (id) {
      var c = S.categories.find(function (x) { return x.id === id; });
      if (!c) return { errs: ['Kategori tidak ditemukan.'] };
      var before = JSON.parse(JSON.stringify(c));
      c.name = name; c.archived = !!d.archived;
      logAct('update', 'category', c.id, 'Edit kategori ' + before.name + (c.name !== before.name ? ' → ' + c.name : '') + (c.archived !== before.archived ? (c.archived ? ' (diarsipkan)' : ' (diaktifkan)') : ''), { before: before, after: JSON.parse(JSON.stringify(c)) });
    } else {
      var cat = { id: C.uid('cat'), name: name, type: d.type || 'expense', archived: false, createdAt: new Date().toISOString() };
      S.categories.push(cat);
      logAct('create', 'category', cat.id, 'Buat kategori ' + name + ' (' + (cat.type === 'income' ? 'pemasukan' : 'pengeluaran') + ')', { after: cat });
    }
    save();
    return { ok: true };
  }

  function savePot(d, id) {
    var name = (d.name || '').trim();
    if (!name) return { errs: ['Nama pot wajib diisi.'] };
    var goal = C.parseAmount(d.goal);
    var targetDate = d.targetDate || '';
    if (id) {
      var p = S.pots.find(function (x) { return x.id === id; });
      if (!p) return { errs: ['Pot tidak ditemukan.'] };
      var before = JSON.parse(JSON.stringify(p));
      p.name = name; p.goal = goal; p.targetDate = targetDate; p.archived = !!d.archived;
      logAct('update', 'pot', p.id, 'Edit pot ' + before.name + (before.goal !== goal ? ' (target ' + C.fmtRp(before.goal) + ' → ' + C.fmtRp(goal) + ')' : '') + (p.archived !== before.archived ? (p.archived ? ' (diarsipkan)' : ' (diaktifkan)') : ''), { before: before, after: JSON.parse(JSON.stringify(p)) });
    } else {
      var pot = { id: C.uid('pot'), name: name, goal: goal, targetDate: targetDate, isEmergency: false, archived: false, createdAt: new Date().toISOString() };
      S.pots.push(pot);
      logAct('create', 'pot', pot.id, 'Buat pot ' + name + (goal ? ' (target ' + C.fmtRp(goal) + ')' : ''), { after: pot });
    }
    save();
    return { ok: true };
  }

  function saveDebt(d, id) {
    var debt = S.debts.find(function (x) { return x.id === id; });
    if (!debt) return { errs: ['Catatan tidak ditemukan.'] };
    var before = JSON.parse(JSON.stringify(debt));
    var newAmount = C.parseAmount(d.amount);
    var errs = [];
    if (newAmount !== debt.amount) {
      errs = C.validateDebtAmount(S, debt, newAmount);
      if (errs.length) return { errs: errs };
    }
    debt.party = (d.party || '').trim();
    debt.dueDate = d.dueDate || '';
    debt.amount = newAmount;
    debt.note = (d.note || '').trim();
    debt.mode = d.mode || 'mine';
    if (debt.kind === 'receivable') {
      var names = String(d.partiesText || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      if (names.length) {
        var prev = {};
        (debt.parties || []).forEach(function (p) { prev[p.name] = p.id; });
        debt.parties = names.map(function (n) { return { id: prev[n] || C.uid('p'), name: n }; });
      } else {
        debt.parties = [];
      }
    }
    debt.updatedAt = new Date().toISOString();
    logAct('update', 'debt', debt.id, 'Edit catatan ' + (debt.party || debt.id) + ': ' + (diffKeys(before, debt).join(', ') || 'tanpa perubahan'), { before: before, after: JSON.parse(JSON.stringify(debt)) });
    save();
    return { ok: true };
  }

  // ---------- views ----------
  function topbar(title, sub, opts) {
    opts = opts || {};
    var left = opts.back
      ? '<button class="back" data-act="back">' + '<span class="iconbtn">' + I.back + '</span><span><span class="h1" style="display:block">' + esc(title) + '</span>' + (sub ? '<span class="hsub">' + esc(sub) + '</span>' : '') + '</span></button>'
      : '<div class="brand"><span class="mark">' + I.wallet + '</span><div><div class="h1">' + esc(title) + '</div>' + (sub ? '<div class="hsub">' + esc(sub) + '</div>' : '') + '</div></div>';
    var right = opts.right || '<button class="iconbtn" data-act="go" data-to="settings" aria-label="Pengaturan">' + I.gear + '</button>';
    if (opts.back && !opts.right) right = '';
    return '<header class="topbar"><div class="wrap">' + left + right + '</div></header>';
  }

  function nav(active) {
    var items = [
      ['home', 'Beranda', I.home], ['txs', 'Transaksi', I.list], ['pots', 'Pot', I.pot], ['debts', 'Utang', I.debt], ['report', 'Laporan', I.chart],
    ];
    return '<nav class="nav"><div class="in">' + items.map(function (it) {
      return '<a href="#/' + it[0] + '" class="' + (active === it[0] ? 'on' : '') + '">' + it[2] + '<span>' + it[1] + '</span></a>';
    }).join('') + '</div></nav>';
  }

  function insightsHTML(list) {
    if (!list.length) return '';
    return '<div class="card">' + list.map(function (i) {
      return '<div class="ins ' + esc(i.kind || '') + '"><span class="dot"></span><span>' + esc(i.text) + '</span></div>';
    }).join('') + '</div>';
  }

  function potBar(p) {
    var pct = p.progress == null ? 0 : Math.round(p.progress * 100);
    return '<div class="bar thick"><i style="width:' + Math.max(2, pct) + '%"></i></div>';
  }

  function viewHome() {
    var T = C.totals(S), ps = C.potState(S), ins = C.dashboardInsights(S, today());
    var ws = C.warningState(S, today()).filter(function (w) { return w.exceeded; });
    var due = C.dueState(S, today());
    var html = topbar('Saldo', 'Keuangan pribadi · ' + C.dateLabel(today()));

    html += '<main class="wrap">';
    html += '<section class="hero">' +
      '<div class="lbl">Total kas & setara</div>' +
      '<div class="big">' + esc(C.fmtRp(T.cash)) + '</div>' +
      '<div class="stats">' +
      '<div class="stat"><div class="k">Utang</div><div class="v r">' + esc(C.fmtRp(T.debt)) + '</div></div>' +
      '<div class="stat"><div class="k">Piutang</div><div class="v g">' + esc(C.fmtRp(T.receivable)) + '</div></div>' +
      '<div class="stat"><div class="k">Kekayaan bersih</div><div class="v">' + esc(C.fmtRp(T.netWorth)) + '</div></div>' +
      '</div></section>';

    if (ws.length) {
      html += ws.map(function (w) {
        var nm = w.period === 'daily' ? 'hari ini' : w.period === 'weekly' ? 'minggu ini' : 'bulan ini';
        return '<div class="banner red">Pengeluaran ' + nm + ' melewati batas: ' + esc(C.fmtRp(w.total)) + ' dari batas ' + esc(C.fmtRp(w.limit)) + '.</div>';
      }).join('');
    }
    if (ps.shortfall > 0) html += '<div class="banner">Alokasi pot ' + esc(C.fmtRp(ps.allocated)) + ' belum didukung penuh oleh dana tersedia (kurang ' + esc(C.fmtRp(ps.shortfall)) + '). Alokasi tidak diubah otomatis.</div>';
    due.slice(0, 3).forEach(function (x) {
      var what = x.debt.kind === 'receivable' ? 'Piutang' : (x.debt.subtype === 'paylater' ? 'PayLater' : 'Utang');
      html += '<div class="banner' + (x.overdue ? ' red' : '') + '">' + what + (x.debt.party ? ' ' + esc(x.debt.party) : '') + (x.overdue ? ' lewat jatuh tempo ' + Math.abs(x.days) + ' hari' : x.days === 0 ? ' jatuh tempo hari ini' : ' jatuh tempo ' + x.days + ' hari lagi') + ' — sisa ' + esc(C.fmtRp(x.debt.remaining)) + '.</div>';
    });

    if (!S.transactions.length && !S.accounts.length && !S.settings.poolOpening) {
      html += '<section class="card pad mt16">' +
        '<div class="semib" style="font-size:15px">Mulai dari mana?</div>' +
        '<p class="small muted mt8">Catat transaksi pertama, atau isi saldo awal (uang yang sudah ada sekarang) supaya angka kas langsung cocok. Kategori & akun bisa dibuat sambil jalan.</p>' +
        '<div class="row mt12"><button class="btn primary grow" data-act="new-tx">Catat transaksi</button><button class="btn ghost grow" data-act="go" data-to="accounts">Atur saldo awal</button></div></section>';
    }

    // akun
    html += '<section class="sec"><div class="sechead"><h2>Kas & akun</h2><button class="link" data-act="go" data-to="accounts">Kelola</button></div><div class="card">';
    var shown = 0;
    html += '<div class="accrow"><span class="ico gray">◎</span><div class="grow"><div class="txmain">Tanpa akun</div><div class="txsub">' + (S.accounts.length ? 'Belum terikat akun' : 'Belum ada akun') + '</div></div><div class="amt' + (T.pool < 0 ? ' neg' : '') + '">' + esc(C.fmtRp(T.pool)) + '</div></div>';
    shown++;
    S.accounts.filter(function (a) { return !a.archived; }).forEach(function (a) {
      var bal = T.accounts[a.id] || 0;
      html += '<div class="accrow"><span class="ico">' + esc((a.name || '?').slice(0, 2).toUpperCase()) + '</span><div class="grow"><div class="txmain trunc">' + esc(a.name) + '</div><div class="txsub">' + esc(C.ACCOUNT_TYPES[a.type] || 'Akun') + '</div></div><div class="amt' + (bal < 0 ? ' neg' : '') + '">' + esc(C.fmtRp(bal)) + '</div></div>';
      shown++;
    });
    if (!shown) html += '<div class="empty">Belum ada saldo tercatat.</div>';
    html += '</div></section>';

    // pot
    var activePots = ps.pots.filter(function (p) { return !p.archived; });
    html += '<section class="sec"><div class="sechead"><h2>Pot tabungan</h2><button class="link" data-act="go" data-to="pots">Kelola</button></div><div class="card">';
    if (!activePots.length) html += '<div class="empty">Belum ada pot.</div>';
    activePots.slice(0, 4).forEach(function (p) {
      html += '<button class="txrow" data-act="open-pot" data-id="' + esc(p.id) + '" style="display:flex">' +
        '<span class="ico">◎</span><span class="grow"><span class="txmain trunc" style="display:block">' + esc(p.name) + '</span>' +
        '<span class="txsub" style="display:block">' + esc(C.fmtRp(p.balance)) + (p.goal > 0 ? ' / ' + esc(C.fmtRp(p.goal)) + ' (' + Math.round(p.progress * 100) + '%)' : '') + '</span>' +
        (p.goal > 0 ? '<span style="display:block;margin-top:6px">' + potBar(p) + '</span>' : '') +
        '</span></button>';
    });
    html += '</div></section>';

    html += '<section class="sec"><div class="sechead"><h2>Insight</h2></div>' + insightsHTML(ins) + '</section>';
    html += '<div style="height:8px"></div></main>';
    html += '<button class="fab" data-act="new-tx" aria-label="Tambah transaksi">' + I.plus + '</button>';
    return html;
  }

  function viewTxs() {
    var months = {};
    S.transactions.forEach(function (t) { months[t.date.slice(0, 7)] = 1; });
    months[C.monthOf(today())] = 1;
    var ml = Object.keys(months).sort().reverse();
    var typeOpts = '<option value="all">Semua jenis</option>' + C.TX_TYPES.map(function (tp) {
      return '<option value="' + tp + '"' + (ui.filters.type === tp ? ' selected' : '') + '>' + esc(C.TX_LABEL[tp]) + '</option>';
    }).join('');
    var html = topbar('Transaksi', S.transactions.length + ' transaksi');
    html += '<main class="wrap">';
    html += '<div class="filters">' +
      '<select class="select" id="fmonth" style="flex:1.2"><option value="">Semua waktu</option>' + ml.map(function (m) {
        return '<option value="' + m + '"' + (ui.filters.ym === m ? ' selected' : '') + '>' + esc(C.monthLabel(m)) + '</option>';
      }).join('') + '</select>' +
      '<select class="select" id="ftype">' + typeOpts + '</select></div>';
    html += '<div class="searchrow mt8">' + I.search + '<input id="fq" placeholder="Cari catatan, akun, kategori, nominal…" value="' + esc(ui.filters.q) + '"></div>';
    html += '<div id="txlist">' + txListHTML() + '</div>';
    html += '<div style="height:12px"></div></main>';
    html += '<button class="fab" data-act="new-tx" aria-label="Tambah transaksi">' + I.plus + '</button>';
    return html;
  }

  function viewPots() {
    var ps = C.potState(S);
    var html = topbar('Pot Tabungan', 'Alokasi virtual · tidak mengurangi kas');
    html += '<main class="wrap">';
    html += '<section class="card pad">' +
      '<div class="between"><div><div class="tiny muted">Dana teralokasi</div><div class="h1" style="font-size:22px">' + esc(C.fmtRp(ps.allocated)) + '</div></div>' +
      '<div class="right"><div class="tiny muted">Dana tersedia</div><div class="semib">' + esc(C.fmtRp(ps.liquid)) + '</div></div></div>' +
      '<div class="hr"></div>' +
      '<div class="between small"><span class="muted">Belum dialokasikan</span><span class="semib">' + esc(C.fmtRp(ps.unallocated)) + '</span></div>' +
      (ps.shortfall > 0 ? '<div class="note warn mt12">Alokasi melebihi dana tersedia sebesar ' + esc(C.fmtRp(ps.shortfall)) + '. Kurangi alokasi atau tambah dana; sistem tidak memotong pot otomatis.</div>' : '') +
      '</section>';
    html += '<div class="row mt12"><button class="btn primary grow" data-act="new-tx" data-type="pot_allocate">Alokasikan dana</button><button class="btn ghost grow" data-act="pot-new">+ Pot baru</button></div>';
    html += '<section class="sec">';
    var list = ps.pots.filter(function (p) { return !p.archived; });
    if (!list.length) html += '<div class="card"><div class="empty">Belum ada pot aktif.</div></div>';
    list.forEach(function (p) {
      var pct = p.progress == null ? null : Math.round(p.progress * 100);
      html += '<div class="card pad mt12">' +
        '<div class="between"><div class="grow"><div class="row"><span class="semib" style="font-size:15px">' + esc(p.name) + '</span>' + (p.isEmergency ? '<span class="badge teal">Bawaan</span>' : '') + '</div>' +
        '<div class="small muted mt8">' + esc(C.fmtRp(p.balance)) + (p.goal > 0 ? ' dari target ' + esc(C.fmtRp(p.goal)) + ' · ' + pct + '%' : '') + (p.targetDate ? ' · target ' + esc(C.dateLabel(p.targetDate)) : '') + '</div></div></div>' +
        (p.goal > 0 ? '<div class="mt8">' + potBar(p) + '</div>' : '') +
        '<div class="row mt12"><button class="btn sm soft grow" data-act="new-tx" data-type="pot_allocate" data-pot="' + esc(p.id) + '">Alokasikan</button>' +
        '<button class="btn sm ghost grow" data-act="new-tx" data-type="pot_withdraw" data-pot="' + esc(p.id) + '">Tarik</button>' +
        '<button class="btn sm ghost" data-act="open-pot" data-id="' + esc(p.id) + '">Detail</button></div></div>';
    });
    html += '</section><div style="height:12px"></div></main>';
    return html;
  }

  function debtLabel(d) {
    if (d.party) return d.party;
    return d.kind === 'receivable' ? 'Piutang tanpa nama' : (d.subtype === 'paylater' ? 'PayLater tanpa nama' : 'Utang tanpa nama');
  }
  function debtBadge(d) {
    if (d.kind === 'receivable') return '<span class="badge green">Piutang</span>';
    if (d.subtype === 'paylater') return '<span class="badge amber">PayLater</span>';
    return '<span class="badge teal">Utang</span>';
  }
  function viewDebts() {
    var T = C.totals(S);
    var all = C.debtsWithInfo(S).filter(function (d) { return (ui.debtTab === 'receivable') === (d.kind === 'receivable'); });
    var active = all.filter(function (d) { return d.remaining > 0 && !d.archived; });
    var done = all.filter(function (d) { return d.remaining <= 0 || d.archived; });
    var html = topbar('Utang & Piutang', 'Sisa utang ' + C.fmtRp(T.debt) + ' · piutang ' + C.fmtRp(T.receivable));
    html += '<main class="wrap">';
    html += '<div class="tabs mt8"><button class="' + (ui.debtTab === 'debt' ? 'on' : '') + '" data-act="debt-tab" data-tab="debt">Utang (' + C.debtsWithInfo(S).filter(function (d) { return d.kind === 'debt' && d.remaining > 0; }).length + ')</button>' +
      '<button class="' + (ui.debtTab === 'receivable' ? 'on' : '') + '" data-act="debt-tab" data-tab="receivable">Piutang (' + C.debtsWithInfo(S).filter(function (d) { return d.kind === 'receivable' && d.remaining > 0; }).length + ')</button></div>';
    html += '<div class="row mt12">' +
      (ui.debtTab === 'debt'
        ? '<button class="btn primary grow" data-act="new-tx" data-type="borrow">+ Utang</button><button class="btn ghost grow" data-act="new-tx" data-type="paylater_purchase">+ PayLater</button>'
        : '<button class="btn primary grow" data-act="new-tx" data-type="lend">+ Piutang</button>') +
      '</div>';

    function card(d) {
      var paid = d.paid;
      var pct = d.principal > 0 ? Math.min(100, Math.round(((paid + d.forgiven) / d.principal) * 100)) : 0;
      var dueTxt = '';
      if (d.remaining > 0 && d.dueDate) {
        var diff = Math.round((C.parseDate(d.dueDate) - C.parseDate(today())) / 86400000);
        dueTxt = diff < 0 ? '<span class="badge red">Lewat ' + Math.abs(diff) + ' hari</span>' : diff === 0 ? '<span class="badge red">Jatuh tempo hari ini</span>' : diff <= 7 ? '<span class="badge amber">' + diff + ' hari lagi</span>' : '<span class="badge">' + esc(C.dateLabel(d.dueDate)) + '</span>';
      }
      return '<button class="card pad mt12" style="display:block;width:100%;text-align:left" data-act="open-debt" data-id="' + esc(d.id) + '">' +
        '<div class="between"><div class="row"><span class="semib">' + esc(debtLabel(d)) + '</span>' + debtBadge(d) + '</div>' + (d.remaining > 0 ? dueTxt : '<span class="badge green">Lunas</span>') + '</div>' +
        '<div class="between mt8"><div><div class="tiny muted">Sisa</div><div class="semib">' + esc(C.fmtRp(Math.max(0, d.remaining))) + '</div></div>' +
        '<div class="right"><div class="tiny muted">Pokok</div><div class="small semib">' + esc(C.fmtRp(d.principal)) + '</div></div></div>' +
        (d.principal > 0 ? '<div class="mt8"><div class="bar' + (d.remaining > 0 ? '' : '') + '"><i style="width:' + pct + '%"></i></div><div class="tiny muted mt4">Dibayar ' + esc(C.fmtRp(paid)) + (d.forgiven > 0 ? ' · dihapuskan ' + esc(C.fmtRp(d.forgiven)) : '') + ' · ' + pct + '%</div></div>' : '') +
        (d.archived ? '<span class="badge mt8" style="display:inline-block">Diarsipkan</span>' : '') +
        '</button>';
    }

    html += '<section class="sec">';
    if (!active.length) html += '<div class="card"><div class="empty">' + (ui.debtTab === 'debt' ? 'Tidak ada utang aktif.' : 'Tidak ada piutang aktif.') + '</div></div>';
    else active.forEach(function (d) { html += card(d); });
    html += '</section>';

    if (done.length) {
      html += '<section class="sec"><div class="sechead"><h2>Selesai / arsip (' + done.length + ')</h2><button class="link" data-act="toggle-debt-arch">' + (ui.debtArch ? 'Sembunyikan' : 'Tampilkan') + '</button></div>';
      if (ui.debtArch) done.forEach(function (d) { html += card(d); });
      html += '</section>';
    }
    html += '<div style="height:12px"></div></main>';
    return html;
  }

  function deltaBadge(v, invert) {
    if (v === null || v === undefined) return '';
    if (v === 0) return '<span class="badge">0%</span>';
    var up = v > 0;
    var good = invert ? !up : up;
    return '<span class="badge ' + (good ? 'green' : 'red') + '">' + (up ? '▲' : '▼') + ' ' + Math.abs(v) + '%</span>';
  }
  function viewReport() {
    var ym = ui.reportYm || C.monthOf(today());
    var r = C.monthlyReport(S, ym);
    var maxCat = r.categories.reduce(function (m, c) { return Math.max(m, Math.abs(c.amount)); }, 1);
    var html = topbar('Laporan Bulanan', 'Dihitung ulang dari transaksi terkini');
    html += '<main class="wrap">';
    html += '<div class="row mt8"><button class="iconbtn" data-act="rep-move" data-d="-1">' + I.back + '</button>' +
      '<div class="grow" style="text-align:center"><div class="semib" style="font-size:16px">' + esc(C.monthLabel(ym)) + '</div><div class="tiny muted">' + esc(C.dateLabel(r.from) + ' – ' + C.dateLabel(r.to)) + '</div></div>' +
      '<button class="iconbtn" data-act="rep-move" data-d="1" ' + (ym >= C.monthOf(today()) ? 'disabled style="opacity:.35"' : '') + '>' + '<span style="transform:rotate(180deg);display:block">' + I.back + '</span></button></div>';

    html += '<div class="grid3 mt12">' +
      '<div class="tile"><div class="k">Pemasukan</div><div class="v pos">' + esc(C.fmtRp(r.income)) + '</div><div class="d">' + deltaBadge(r.delta.income, false) + '</div></div>' +
      '<div class="tile"><div class="k">Pengeluaran</div><div class="v neg">' + esc(C.fmtRp(r.expense)) + '</div><div class="d">' + deltaBadge(r.delta.expense, true) + '</div></div>' +
      '<div class="tile"><div class="k">Sisa</div><div class="v">' + esc(C.fmtRp(r.net)) + '</div><div class="d"><span class="badge">' + r.txCount + ' tx</span></div></div>' +
      '</div>';

    html += '<section class="card pad mt12"><div class="sechead" style="margin:0 0 8px"><h2>Bulan lalu</h2></div>' +
      '<div class="kv"><span class="k">Pemasukan</span><span class="v">' + esc(C.fmtRp(r.prev.income)) + '</span></div>' +
      '<div class="kv"><span class="k">Pengeluaran</span><span class="v">' + esc(C.fmtRp(r.prev.expense)) + '</span></div>' +
      '<div class="kv"><span class="k">Sisa</span><span class="v">' + esc(C.fmtRp(r.prev.net)) + '</span></div></section>';

    html += '<section class="sec"><div class="sechead"><h2>Pengeluaran per kategori</h2></div><div class="card pad">';
    if (!r.categories.length) html += '<div class="empty" style="padding:12px">Belum ada pengeluaran bulan ini.</div>';
    r.categories.forEach(function (c) {
      var w = Math.max(2, Math.round((Math.abs(c.amount) / maxCat) * 100));
      html += '<div class="mt12"' + (c === r.categories[0] ? ' style="margin-top:0"' : '') + '><div class="between small"><span class="semib">' + esc(c.name) + '</span><span>' + esc(C.fmtRp(c.amount)) + ' · ' + Math.round(c.share * 100) + '%</span></div><div class="bar mt4' + (c.amount < 0 ? ' warn' : '') + '"><i style="width:' + w + '%"></i></div></div>';
    });
    html += '</div></section>';

    html += '<section class="sec"><div class="sechead"><h2>Insight</h2></div>' + insightsHTML(r.insights) + '</section>';

    html += '<section class="sec"><div class="sechead"><h2>Aktivitas keuangan lain</h2></div><div class="card pad">' +
      '<div class="kv"><span class="k">Alokasi pot / tarik</span><span class="v">' + esc(C.fmtRp(r.facts.potAlloc)) + ' / ' + esc(C.fmtRp(r.facts.potWithdraw)) + '</span></div>' +
      '<div class="kv"><span class="k">Utang baru / dibayar</span><span class="v">' + esc(C.fmtRp(r.facts.borrowed)) + ' / ' + esc(C.fmtRp(r.facts.repaid)) + '</span></div>' +
      '<div class="kv"><span class="k">Piutang keluar / masuk</span><span class="v">' + esc(C.fmtRp(r.facts.lent)) + ' / ' + esc(C.fmtRp(r.facts.received)) + '</span></div>' +
      '<div class="kv"><span class="k">PayLater belanja / bayar</span><span class="v">' + esc(C.fmtRp(r.facts.paylaterBought)) + ' / ' + esc(C.fmtRp(r.facts.paylaterPaid)) + '</span></div>' +
      '<div class="kv"><span class="k">Refund</span><span class="v">' + esc(C.fmtRp(r.facts.refunds)) + '</span></div>' +
      '<div class="kv"><span class="k">Penyesuaian audit</span><span class="v">' + esc(C.fmtRp(r.facts.audits)) + '</span></div>' +
      '</div></section>';

    html += '<div class="row mt16"><button class="btn ghost full" data-act="export-month" data-ym="' + ym + '">Export CSV bulan ini</button></div>';
    html += '<div style="height:12px"></div></main>';
    return html;
  }

  function settingsRow(icon, title, sub, act, to) {
    return '<button class="srow" data-act="' + act + '" data-to="' + (to || '') + '"><span class="ico gray">' + icon + '</span><span class="grow"><span class="semib" style="display:block">' + esc(title) + '</span>' + (sub ? '<span class="small muted" style="display:block">' + esc(sub) + '</span>' : '') + '</span><span class="chev">' + I.chev + '</span></button>';
  }
  function viewSettings() {
    var html = topbar('Pengaturan', '', { back: true });
    html += '<main class="wrap mt8">';
    html += '<div class="card slist">' +
      settingsRow(I.wallet, 'Akun & saldo awal', S.accounts.length + ' akun · saldo gabungan ' + C.fmtRp(S.settings.poolOpening), 'go', 'accounts') +
      settingsRow(I.tag, 'Kategori', S.categories.length + ' kategori', 'go', 'categories') +
      settingsRow(I.bell, 'Peringatan pengeluaran', 'Harian, mingguan, bulanan', 'go', 'warn') +
      settingsRow(I.db, 'Data & backup', 'Export CSV/JSON · import & konsolidasi', 'go', 'data') +
      settingsRow(I.clock, 'Log aktivitas', S.activity.length + ' catatan', 'go', 'log') +
      settingsRow(I.info, 'Tentang', 'Saldo v1.0 · lokal-first', 'go', 'about') +
      '</div>';
    html += '</main>';
    return html;
  }

  function viewAccounts() {
    var T = C.totals(S);
    var activeCount = S.accounts.filter(function (a) { return !a.archived; }).length;
    var html = topbar('Akun & Saldo Awal', 'Saldo awal bukan pemasukan', { back: true });
    html += '<main class="wrap mt8">';
    html += '<div class="card pad"><div class="tiny muted">Total semua akun</div>' +
      '<div class="h1" style="font-size:25px;margin-top:2px;letter-spacing:-.4px">' + esc(C.fmtRp(T.cash)) + '</div>' +
      '<div class="small muted mt4">Tanpa akun ' + esc(C.fmtRp(T.pool)) + ' + ' + activeCount + ' akun</div></div>';
    html += '<div class="row mt12"><button class="btn primary grow" data-act="account-new">+ Akun baru</button>' +
      '<button class="btn ghost grow" data-act="new-tx" data-type="transfer">Transfer</button></div>';
    html += '<section class="sec"><div class="sechead"><h2>Rincian saldo</h2></div><div class="card">';
    // saldo gabungan tanpa akun — sejajar dengan akun lain, bisa diketuk untuk ubah saldo awal
    html += '<button class="accrow" style="width:100%;background:none;text-align:left" data-act="pool-edit">' +
      '<span class="ico gray">◎</span><span class="grow"><span class="txmain" style="display:block">Tanpa akun</span>' +
      '<span class="txsub" style="display:block">Saldo awal ' + esc(C.fmtRp(S.settings.poolOpening)) + ' · ketuk untuk ubah</span></span>' +
      '<span class="amt' + (T.pool < 0 ? ' neg' : '') + '">' + esc(C.fmtRp(T.pool)) + '</span></button>';
    var list = S.accounts.slice().sort(function (a, b) { return (a.archived ? 1 : 0) - (b.archived ? 1 : 0); });
    list.forEach(function (a) {
      html += '<button class="accrow" style="width:100%;background:none;text-align:left" data-act="open-account" data-id="' + esc(a.id) + '">' +
        '<span class="ico">' + esc(a.name.slice(0, 2).toUpperCase()) + '</span>' +
        '<span class="grow"><span class="txmain trunc" style="display:block">' + esc(a.name) + (a.archived ? ' <span class="badge">arsip</span>' : '') + '</span>' +
        '<span class="txsub" style="display:block">' + esc(C.ACCOUNT_TYPES[a.type] || 'Akun') + ' · saldo awal ' + esc(C.fmtRp(a.opening)) + '</span></span>' +
        '<span class="amt' + ((T.accounts[a.id] || 0) < 0 ? ' neg' : '') + '">' + esc(C.fmtRp(T.accounts[a.id] || 0)) + '</span></button>';
    });
    if (!list.length) html += '<div class="empty">Belum ada akun lain. Contoh: Tunai, SeaBank, GoPay.</div>';
    html += '</div></section>';
    html += '<div class="hint mt8">Total semua akun = saldo Tanpa akun + seluruh saldo akun. “Tanpa akun” adalah tempat uang yang belum terikat akun; pindahkan uang ke/dari akun dengan fitur Transfer.</div>';
    html += '<div style="height:12px"></div></main>';
    return html;
  }

  function viewCategories() {
    var html = topbar('Kategori', 'Dibuat sendiri · dimulai kosong', { back: true });
    html += '<main class="wrap mt8">';
    html += '<div class="row"><button class="btn primary grow" data-act="cat-new" data-type="expense">+ Kategori pengeluaran</button><button class="btn ghost grow" data-act="cat-new" data-type="income">+ Kategori pemasukan</button></div>';
    ['expense', 'income'].forEach(function (type) {
      var list = S.categories.filter(function (c) { return c.type === type; });
      html += '<section class="sec"><div class="sechead"><h2>' + (type === 'expense' ? 'Pengeluaran' : 'Pemasukan') + ' · ' + list.length + '</h2></div><div class="card">';
      if (!list.length) html += '<div class="empty">Belum ada kategori ' + (type === 'expense' ? 'pengeluaran' : 'pemasukan') + '.</div>';
      list.forEach(function (c) {
        html += '<button class="accrow" style="width:100%;background:none;text-align:left" data-act="open-cat" data-id="' + esc(c.id) + '"><span class="ico gray">#</span><span class="grow"><span class="txmain" style="display:block">' + esc(c.name) + (c.archived ? ' <span class="badge">arsip</span>' : '') + '</span></span><span class="chev">' + I.chev + '</span></button>';
      });
      html += '</div></section>';
    });
    html += '</main>';
    return html;
  }

  function viewWarn() {
    var w = S.settings.warn;
    function row(key, label, desc) {
      var c = w[key];
      return '<div class="card pad mt12"><div class="between"><div><div class="semib">' + label + '</div><div class="small muted">' + desc + '</div></div>' +
        '<label class="row" style="gap:6px"><input type="checkbox" name="' + key + '_on" ' + (c.on ? 'checked' : '') + ' style="width:20px;height:20px;accent-color:var(--accent)"></label></div>' +
        '<div class="field"><label class="label">Batas nominal</label><div class="amountbox"><span>Rp</span><input name="' + key + '_limit" inputmode="numeric" value="' + esc(fmtInput(c.limit || '')) + '" placeholder="0"></div></div></div>';
    }
    var html = topbar('Peringatan Pengeluaran', 'Ditampilkan di dalam aplikasi', { back: true });
    html += '<main class="wrap mt8"><form data-form="warn">';
    html += '<div class="note">Batas dihitung dari total gabungan seluruh kategori pengeluaran. Mingguan mulai Senin. Peringatan muncul langsung saat transaksi melewati batas dan dihitung ulang saat transaksi diedit atau di-void.</div>';
    html += row('daily', 'Harian', 'Total pengeluaran hari ini');
    html += row('weekly', 'Mingguan', 'Senin – Minggu');
    html += row('monthly', 'Bulanan', 'Tanggal 1 sampai akhir bulan');
    html += '<button class="btn primary full mt16" type="submit">Simpan pengaturan</button></form>';
    html += '<div style="height:12px"></div></main>';
    return html;
  }

  function viewData() {
    var ym = C.monthOf(today());
    var from = ym + '-01', to = C.monthRange(ym)[1];
    var sizeKb = Math.round(JSON.stringify(S).length / 1024);
    var html = topbar('Data & Backup', 'File-based · tanpa server', { back: true });
    html += '<main class="wrap mt8">';
    html += '<div class="card pad"><div class="semib">Export CSV transaksi</div><div class="small muted mt4">Bisa dibuka di Excel/Google Sheets. Pilih rentang tanggal.</div>' +
      '<div class="grid2 mt12"><div><label class="label">Dari</label><input class="input" type="date" id="expFrom" value="' + from + '" max="' + today() + '"></div>' +
      '<div><label class="label">Sampai</label><input class="input" type="date" id="expTo" value="' + to + '" max="' + today() + '"></div></div>' +
      '<button class="btn primary full mt12" data-act="export-csv">Export CSV</button></div>';
    html += '<div class="card pad mt12"><div class="semib">Backup JSON lengkap</div><div class="small muted mt4">Memuat akun, kategori, pot, utang/piutang, semua transaksi, log aktivitas, dan ID perangkat. Pakai ini untuk pindah HP atau konsolidasi.</div>' +
      '<button class="btn ghost full mt12" data-act="export-json">Backup JSON</button></div>';
    html += '<div class="card pad mt12"><div class="semib">Import / konsolidasi</div><div class="small muted mt4">Impor backup dari perangkat lain. Data dengan ID sama dilewati; transaksi dengan tanggal & nominal sama tapi ID berbeda ditandai sebagai potensi duplikat untuk ditinjau sebelum konfirmasi.</div>' +
      '<input type="file" id="importFile" accept=".json,application/json" class="mt12" style="width:100%"></div>';
    html += '<div class="card pad mt12"><div class="kv"><span class="k">ID perangkat</span><span class="v">' + esc(S.meta.deviceId) + '</span></div>' +
      '<div class="kv"><span class="k">Jumlah transaksi</span><span class="v">' + S.transactions.length + '</span></div>' +
      '<div class="kv"><span class="k">Ukuran data</span><span class="v">± ' + sizeKb + ' KB</span></div>' +
      '<div class="kv"><span class="k">Terakhir diubah</span><span class="v">' + esc(new Date(S.meta.updatedAt).toLocaleString('id-ID')) + '</span></div></div>';
    html += '<button class="btn danger full mt16" data-act="reset-data">Kosongkan semua data…</button>';
    html += '<div style="height:12px"></div></main>';
    return html;
  }

  function logItems() {
    var f = ui.logFilter;
    var q = (f.q || '').toLowerCase();
    var list = S.activity.slice().reverse().filter(function (a) {
      if (f.action !== 'all' && a.action !== f.action) return false;
      if (q) {
        var hay = [a.summary, a.entityType, a.entityId, a.reason, a.note, a.action].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).slice(0, 250);
    if (!list.length) return '<div class="card"><div class="empty">Belum ada aktivitas tercatat.</div></div>';
    var badge = { create: 'green', update: 'teal', void: 'red', restore: 'amber', import: 'amber', export: 'gray' };
    return '<div class="card">' + list.map(function (a) {
      var ts = new Date(a.ts);
      var detail = '';
      if (a.before || a.after) {
        detail = '<details><summary>Lihat detail perubahan</summary>' +
          (a.changed && a.changed.length ? '<div class="tiny muted mt8">Field berubah: ' + esc(a.changed.join(', ')) + '</div>' : '') +
          (a.before ? '<pre>' + esc(JSON.stringify(a.before, null, 1)) + '</pre>' : '') +
          (a.after ? '<div class="tiny muted mt8">Sesudah</div><pre>' + esc(JSON.stringify(a.after, null, 1)) + '</pre>' : '') +
          '</details>';
      }
      return '<div class="logitem"><div class="between" style="align-items:flex-start"><div class="grow">' +
        '<span class="badge ' + (badge[a.action] || '') + '">' + esc(a.action) + '</span> <span class="tiny muted">' + esc(a.entityType) + (a.entityId ? ' · ' + esc(a.entityId) : '') + '</span>' +
        '<div class="small mt4">' + esc(a.summary) + '</div>' +
        '<div class="tiny muted mt4">' + esc(ts.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })) + ' · ' + esc(a.deviceId || '') + '</div>' +
        (a.reason ? '<div class="tiny mt4">Alasan: ' + esc(a.reason) + (a.note ? ' — ' + esc(a.note) : '') + '</div>' : '') +
        detail + '</div></div></div>';
    }).join('') + '</div>';
  }
  function viewLog() {
    var acts = ['all', 'create', 'update', 'void', 'restore', 'import', 'export'];
    var html = topbar('Log Aktivitas', S.activity.length + ' catatan · tidak dapat diubah', { back: true });
    html += '<main class="wrap mt8">';
    html += '<div class="searchrow">' + I.search + '<input id="lq" placeholder="Cari aktivitas…" value="' + esc(ui.logFilter.q) + '"></div>';
    html += '<div class="filters"><select class="select" id="lact" style="flex:1">' + acts.map(function (a) {
      return '<option value="' + a + '"' + (ui.logFilter.action === a ? ' selected' : '') + '>' + (a === 'all' ? 'Semua tindakan' : a) + '</option>';
    }).join('') + '</select></div>';
    html += '<div id="loglist">' + logItems() + '</div><div class="row mt12"><button class="btn ghost full" data-act="export-log">Export log (CSV)</button></div><div style="height:12px"></div></main>';
    return html;
  }

  function viewAbout() {
    var html = topbar('Tentang', '', { back: true });
    html += '<main class="wrap mt8"><div class="card pad">' +
      '<div class="row"><span class="mark">' + I.wallet + '</span><div><div class="h1">Saldo</div><div class="small muted">Pencatat keuangan pribadi · v1.0</div></div></div>' +
      '<p class="small mt12">Semua data tersimpan lokal di perangkat ini (tanpa server, tanpa akun, tanpa internet). Untuk pindah HP atau menggabungkan dua perangkat, gunakan Backup JSON dan Import di menu Data & Backup.</p>' +
      '<div class="hr"></div>' +
      '<div class="kv"><span class="k">Penyimpanan</span><span class="v">Lokal perangkat</span></div>' +
      '<div class="kv"><span class="k">Mata uang</span><span class="v">IDR</span></div>' +
      '<div class="kv"><span class="k">ID perangkat</span><span class="v">' + esc(S.meta.deviceId) + '</span></div>' +
      '<div class="kv"><span class="k">Skema data</span><span class="v">v' + S.meta.schema + '</span></div>' +
      '</div></main>';
    return html;
  }

  function viewTxDetail(id) {
    var t = S.transactions.find(function (x) { return x.id === id; });
    var html = topbar('Detail Transaksi', '', { back: true });
    if (!t) return html + '<main class="wrap"><div class="card empty mt12">Transaksi tidak ditemukan.</div></main>';
    var a = amtInfo(t);
    html += '<main class="wrap mt8">';
    html += '<div class="card pad"><div class="between"><div class="row"><span class="ico">' + (TX_GLYPH[t.type] || '•') + '</span><div><div class="semib" style="font-size:16px">' + esc(txTitle(t)) + '</div><div class="small muted">' + esc(C.TX_LABEL[t.type]) + '</div></div></div>' +
      '<div class="right"><div class="h1 ' + a.cls + '" style="font-size:20px">' + esc(a.txt) + '</div>' + (t.status === 'voided' ? '<span class="badge red">VOID</span>' : '<span class="badge green">POSTED</span>') + '</div></div></div>';

    html += '<div class="card pad mt12">';
    function kv(k, v) { return '<div class="kv"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'; }
    html += kv('Tanggal', esc(C.dateLabel(t.date)));
    if (t.time) html += kv('Waktu', esc(t.time));
    if (t.type === 'audit') {
      html += kv('Saldo aktual (target)', esc(C.fmtRp(t.target)));
      html += kv('Saldo aplikasi sebelum audit', esc(C.fmtRp(t.prev)));
      html += kv('Selisih disesuaikan', esc(C.fmtRp(t.amount)));
      html += kv('Akun', esc(C.accName(S, t.accountId)));
    } else {
      html += kv('Nominal', esc(C.fmtRp(t.amount)));
      if (t.categoryId) html += kv('Kategori', esc(C.catName(S, t.categoryId)));
      if (t.type !== 'paylater_purchase' && t.type !== 'pot_allocate' && t.type !== 'pot_withdraw' && t.type !== 'writeoff' && t.type !== 'reopen') html += kv(t.type === 'transfer' ? 'Dari akun' : 'Akun', esc(C.accName(S, t.accountId)));
      if (t.toAccountId) html += kv('Ke akun', esc(C.accName(S, t.toAccountId)));
      if (t.type === 'paylater_purchase') html += kv('Akun', 'Tidak mengurangi kas (PayLater)');
    }
    if (t.potId) { var p = S.pots.find(function (x) { return x.id === t.potId; }); html += kv('Pot', esc(p ? p.name : '-')); }
    if (t.debtId) {
      var d = S.debts.find(function (x) { return x.id === t.debtId; });
      if (d) html += kv('Catatan', '<button class="link" data-act="open-debt" data-id="' + esc(d.id) + '">' + esc(debtLabel(d)) + '</button>');
      var party = txParty(t); if (party) html += kv('Pihak', esc(party));
    }
    if (t.refundOf) {
      var orig = S.transactions.find(function (x) { return x.id === t.refundOf; });
      if (orig) html += kv('Pengeluaran asal', '<button class="link" data-act="open-tx" data-id="' + esc(orig.id) + '">' + esc(txTitle(orig)) + ' · ' + esc(C.fmtRp(orig.amount)) + '</button>');
    }
    if (t.reason) html += kv('Alasan', esc(t.reason));
    if (t.note) html += kv('Catatan', esc(t.note));
    if (t.desc) html += kv('Deskripsi', esc(t.desc));
    if (t.voidReason) html += kv('Alasan void', esc(t.voidReason) + (t.voidNote ? ' — ' + esc(t.voidNote) : ''));
    html += kv('Dibuat', esc(new Date(t.createdAt).toLocaleString('id-ID')));
    html += kv('Diperbarui', esc(new Date(t.updatedAt || t.createdAt).toLocaleString('id-ID')));
    html += kv('ID', '<span class="tiny">' + esc(t.id) + '</span>');
    html += '</div>';

    html += '<div class="row mt12">';
    if (t.status !== 'voided') {
      html += '<button class="btn primary grow" data-act="edit-tx" data-id="' + esc(t.id) + '">Edit</button>';
      html += '<button class="btn danger" data-act="void-tx" data-id="' + esc(t.id) + '">Void</button>';
    } else {
      html += '<button class="btn warnb grow" data-act="restore-tx" data-id="' + esc(t.id) + '">Restore</button>';
    }
    html += '</div>';
    if (t.status !== 'voided') html += '<div class="hint mt8">Transaksi posted tidak bisa dihapus permanen. Gunakan Edit untuk koreksi, Void untuk membatalkan pencatatan yang keliru.</div>';

    var acts = S.activity.filter(function (x) { return x.entityId === t.id; }).slice().reverse();
    if (acts.length) {
      html += '<section class="sec"><div class="sechead"><h2>Riwayat transaksi ini</h2></div><div class="card">' + acts.map(function (x) {
        return '<div class="logitem"><div class="tiny muted"><span class="badge">' + esc(x.action) + '</span> ' + esc(new Date(x.ts).toLocaleString('id-ID')) + '</div><div class="small mt4">' + esc(x.summary) + '</div>' + (x.reason ? '<div class="tiny mt4">Alasan: ' + esc(x.reason) + '</div>' : '') + '</div>';
      }).join('') + '</div></section>';
    }
    html += '<div style="height:12px"></div></main>';
    return html;
  }

  function viewDebtDetail(id) {
    var d = S.debts.find(function (x) { return x.id === id; });
    var html = topbar('Detail Catatan', '', { back: true });
    if (!d) return html + '<main class="wrap"><div class="card empty mt12">Catatan tidak ditemukan.</div></main>';
    var info = C.debtInfo(S, d);
    var pct = info.principal > 0 ? Math.min(100, Math.round(((info.paid + info.forgiven) / info.principal) * 100)) : 0;
    var payType = info.payType;
    html += '<main class="wrap mt8">';
    html += '<div class="card pad"><div class="between"><div class="row"><span class="semib" style="font-size:17px">' + esc(debtLabel(d)) + '</span>' + debtBadge(d) + '</div>' + (info.remaining <= 0 ? '<span class="badge green">Lunas</span>' : '') + '</div>' +
      '<div class="grid2 mt12"><div class="tile"><div class="k">Sisa</div><div class="v">' + esc(C.fmtRp(Math.max(0, info.remaining))) + '</div></div><div class="tile"><div class="k">Pokok awal</div><div class="v">' + esc(C.fmtRp(info.principal)) + '</div></div></div>' +
      '<div class="mt12"><div class="bar thick"><i style="width:' + pct + '%"></i></div><div class="tiny muted mt4">Dibayar ' + esc(C.fmtRp(info.paid)) + (info.forgiven > 0 ? ' · dihapuskan ' + esc(C.fmtRp(info.forgiven)) : '') + ' · ' + pct + '%</div></div>' +
      (d.dueDate ? '<div class="kv mt8"><span class="k">Jatuh tempo</span><span class="v">' + esc(C.dateLabel(d.dueDate)) + '</span></div>' : '') +
      (d.note ? '<div class="kv"><span class="k">Catatan</span><span class="v">' + esc(d.note) + '</span></div>' : '') +
      '<div class="kv"><span class="k">Mode pencatatan</span><span class="v">' + (d.mode === 'group' ? 'Seluruh tagihan' : 'Bagian saya') + '</span></div>' +
      (d.kind === 'receivable' && d.parties && d.parties.length ? '<div class="kv"><span class="k">Pihak pembayar</span><span class="v">' + esc(d.parties.map(function (p) { return p.name; }).join(', ')) + '</span></div>' : '') +
      (d.subtype === 'paylater' ? '<div class="kv"><span class="k">Jenis</span><span class="v">PayLater</span></div>' : '') +
      '</div>';

    html += '<div class="row mt12">';
    if (info.remaining > 0) html += '<button class="btn primary grow" data-act="add-payment" data-id="' + esc(d.id) + '" data-type="' + payType + '">Catat pembayaran</button>';
    html += '<button class="btn ghost" data-act="edit-debt" data-id="' + esc(d.id) + '">Edit</button></div>';
    html += '<div class="row mt8">';
    if (info.remaining > 0) html += '<button class="btn warnb sm grow" data-act="add-writeoff" data-id="' + esc(d.id) + '">Hapuskan sebagian</button>';
    html += '<button class="btn ghost sm grow" data-act="add-reopen" data-id="' + esc(d.id) + '">Buka kembali / tambah</button></div>';
    html += '<div class="row mt8"><button class="btn ghost sm grow" data-act="debt-archive" data-id="' + esc(d.id) + '">' + (d.archived ? 'Keluarkan dari arsip' : 'Arsipkan') + '</button></div>';

    var hist = S.transactions.filter(function (t) { return t.debtId === d.id && t.type !== 'reopen' || (t.debtId === d.id && t.type === 'reopen'); })
      .filter(function (t) { return ['lend', 'borrow', 'paylater_purchase', 'receivable_payment', 'debt_payment', 'paylater_payment', 'writeoff', 'reopen'].indexOf(t.type) >= 0; })
      .sort(function (a, b) { return (a.date + a.createdAt).localeCompare(b.date + b.createdAt); });
    html += '<section class="sec"><div class="sechead"><h2>Riwayat (' + hist.length + ')</h2></div><div class="card">';
    if (!hist.length) html += '<div class="empty">Belum ada riwayat.</div>';
    hist.forEach(function (t) {
      var ai = amtInfo(t);
      html += '<button class="txrow' + (t.status === 'voided' ? ' voided' : '') + '" data-act="open-tx" data-id="' + esc(t.id) + '">' + txIcon(t) +
        '<span class="grow"><span class="txmain" style="display:block">' + esc(C.TX_LABEL[t.type]) + (t.type === 'reopen' ? ' — ' + esc(t.reason || '') : '') + '</span>' +
        '<span class="txsub" style="display:block">' + esc(C.dateLabel(t.date)) + ' · ' + esc(C.accName(S, t.accountId)) + (t.status === 'voided' ? ' · VOID' : '') + (t.type === 'writeoff' ? ' · ' + esc(t.reason || '') : '') + '</span></span>' +
        '<span class="amt ' + ai.cls + '">' + esc(ai.txt) + '</span></button>';
    });
    html += '</div></section>';
    html += '<div class="hint mt8">Pembayaran pokok bukan pengeluaran/pemasukan. Bunga, admin, atau denda dicatat sebagai transaksi Pengeluaran terpisah.</div>';
    html += '<div style="height:12px"></div></main>';
    return html;
  }

  // ---------- modals ----------
  function modalShell(title, bodyHTML, footHTML) {
    return '<div class="sheet-bg" data-act="bg-close"><div class="sheet">' +
      '<div class="sh"><h2>' + esc(title) + '</h2><button type="button" class="iconbtn" data-act="close-modal">' + I.x + '</button></div>' +
      '<div class="sb">' + bodyHTML + '</div>' + (footHTML || '') + '</div></div>';
  }
  function formModal(title, formKind, bodyHTML, footHTML) {
    return '<div class="sheet-bg" data-act="bg-close"><div class="sheet">' +
      '<div class="sh"><h2>' + esc(title) + '</h2><button type="button" class="iconbtn" data-act="close-modal">' + I.x + '</button></div>' +
      '<form data-form="' + formKind + '" onsubmit="return false" style="display:flex;flex-direction:column;min-height:0;flex:1;overflow:hidden">' +
      '<div class="sb">' + bodyHTML + '</div>' + footHTML + '</form></div></div>';
  }

  var TX_FORMS = [
    ['income', 'Pemasukan', '↓'],
    ['expense', 'Pengeluaran', '↑'],
    ['transfer', 'Transfer', '⇄'],
    ['audit', 'Audit', '✓'],
    ['lend', 'Piutang', '→'],
    ['borrow', 'Utang', '←'],
    ['paylater_purchase', 'PayLater', '▤'],
    ['debt_payment', 'Bayar utang', '✓'],
    ['receivable_payment', 'Terima piutang', '✓'],
    ['paylater_payment', 'Bayar PayLater', '✓'],
    ['pot_allocate', 'Alokasi pot', '◎'],
    ['pot_withdraw', 'Tarik pot', '◎'],
    ['refund', 'Refund', '↩'],
  ];

  function field(label, inner, hint) {
    return '<div class="field"><label class="label">' + label + '</label>' + inner + (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
  }
  function amountField(label, val, hint, fname) {
    var fn = fname || 'amount';
    return '<div class="field"><label class="label">' + label + '</label><div class="amountbox"><span>Rp</span><input id="txamount" name="' + fn + '" data-f="' + fn + '" inputmode="numeric" autocomplete="off" placeholder="0" value="' + esc(fmtInput(val)) + '"></div>' + (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';
  }
  function selectField(label, name, optionsHtml, hint) {
    return field(label, '<select class="select" data-f="' + name + '" name="' + name + '">' + optionsHtml + '</select>', hint);
  }
  function textField(label, name, val, ph, type) {
    return field(label, '<input class="input" type="' + (type || 'text') + '" data-f="' + name + '" name="' + name + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"' + (type === 'date' && name === 'date' ? ' max="' + today() + '"' : '') + '>');
  }

  function txModalHTML(m) {
    var d = m.draft, t = d.type, isEdit = !!m.txId;
    var old = isEdit ? S.transactions.find(function (x) { return x.id === m.txId; }) : null;
    var errHtml = (m.errs && m.errs.length) ? '<div class="err">' + m.errs.map(esc).join('<br>') + '</div>' : '';
    var b = [];
    b.push(errHtml);
    if (!isEdit) {
      b.push('<div class="field"><label class="label">Jenis transaksi</label><div class="typegrid">' + TX_FORMS.map(function (f) {
        return '<button type="button" class="tchip' + (t === f[0] ? ' on' : '') + '" data-act="set-type" data-type="' + f[0] + '"><span style="font-size:15px;display:block">' + f[2] + '</span>' + f[1] + '</button>';
      }).join('') + '</div></div>');
    } else {
      b.push('<div class="note mt8">Jenis transaksi <b>' + esc(C.TX_LABEL[t]) + '</b> tidak dapat diubah. Salah jenis? Void lalu buat baru.</div>');
    }

    if (t === 'audit') {
      b.push(amountField('Saldo aktual menurut sumber uang', d.amount, 'Saldo menurut aplikasi saat ini: <b>' + esc(C.fmtRp(balanceOf(d.accountId || null, m.txId))) + '</b>. Selisih dihitung otomatis.'));
    } else if (t === 'writeoff' || t === 'reopen') {
      b.push(amountField('Nominal', d.amount));
    } else {
      b.push(amountField('Nominal', d.amount));
    }

    // kategori (income/expense/paylater_purchase)
    if (t === 'income' || t === 'expense' || t === 'paylater_purchase') {
      var ctype = t === 'income' ? 'income' : 'expense';
      var catBlock = '<select class="select" data-f="categoryId" name="categoryId">' + catOptions(ctype, d.categoryId) + '</select>';
      if (m.showNewCat) {
        catBlock += '<div class="row mt8"><input class="input" data-f="newCatName" placeholder="Nama kategori baru" value="' + esc(d.newCatName || '') + '"><button type="button" class="btn sm primary" data-act="add-cat-inline">Tambah</button></div>';
      }
      b.push('<div class="field"><div class="between"><label class="label">Kategori</label><button type="button" class="link" data-act="toggle-newcat">+ Kategori baru</button></div>' + catBlock + '</div>');
    }

    // akun
    if (t === 'income') b.push(selectField('Akun tujuan', 'accountId', accOptions(d.accountId, {}), S.accounts.length ? '' : 'Belum ada akun — dana masuk ke Tanpa akun.'));
    if (t === 'expense' || t === 'lend' || t === 'borrow' || t === 'refund' || t === 'audit' || t === 'pot_allocate') {
      b.push(selectField(t === 'income' ? 'Akun tujuan' : (t === 'borrow' || t === 'refund' ? 'Akun tujuan' : 'Akun sumber'), 'accountId', accOptions(d.accountId, {}), t === 'pot_allocate' ? 'Hanya catatan informatif; alokasi pot tidak memindahkan uang.' : ''));
    }
    if (t === 'transfer') {
      b.push(selectField('Dari', 'accountId', accOptions(d.accountId, { poolLabel: 'Tanpa akun' })));
      b.push(selectField('Ke', 'toAccountId', accOptions(d.toAccountId, { poolLabel: 'Tanpa akun' }), 'Tersedia di bagian sumber: ' + esc(C.fmtRp(balanceOf(d.accountId || null, m.txId)))));
    }
    if (t === 'pool_alloc') {
      b.push(selectField('Ke akun', 'toAccountId', accOptions(d.toAccountId, { required: true, poolLabel: 'Pilih akun…' }), 'Memindahkan saldo gabungan ke akun; bukan pemasukan. Tersedia: ' + C.fmtRp(C.computeBalances(S, m.txId).pool)));
    }
    if (t === 'receivable_payment' || t === 'debt_payment' || t === 'paylater_payment') {
      var filt;
      if (t === 'receivable_payment') filt = function (x) { return x.kind === 'receivable' && (x.remaining > 0 || x.id === d.debtId); };
      else if (t === 'paylater_payment') filt = function (x) { return x.kind === 'debt' && x.subtype === 'paylater' && (x.remaining > 0 || x.id === d.debtId); };
      else filt = function (x) { return x.kind === 'debt' && x.subtype === 'loan' && (x.remaining > 0 || x.id === d.debtId); };
      b.push(selectField('Catatan terkait', 'debtId', debtOptions(filt, d.debtId, function (x) {
        var inf = C.debtInfo(S, x, m.txId);
        return debtLabel(x) + ' · sisa ' + C.fmtRp(inf.remaining);
      })));
      var selDebt = S.debts.find(function (x) { return x.id === d.debtId; });
      if (t === 'receivable_payment' && selDebt && selDebt.parties && selDebt.parties.length > 1) {
        b.push(selectField('Dibayar oleh', 'partyId', '<option value="">— pilih pihak —</option>' + selDebt.parties.map(function (p) {
          return '<option value="' + esc(p.id) + '"' + (d.partyId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>';
        }).join('')));
      }
      b.push(selectField(t === 'receivable_payment' ? 'Masuk ke akun' : 'Dibayar dari akun', 'accountId', accOptions(d.accountId, { required: true, poolLabel: 'Pilih akun…' })));
    }
    if (t === 'refund') {
      var exps = S.transactions.filter(function (x) {
        if (x.type !== 'expense' || x.status === 'voided') return false;
        if (x.id === d.refundOf) return true;
        var used = 0;
        S.transactions.forEach(function (r) { if (r.status !== 'voided' && r.type === 'refund' && r.refundOf === x.id && r.id !== m.txId) used += r.amount; });
        return used < x.amount;
      }).sort(function (a, b2) { return b2.date.localeCompare(a.date); });
      var opts = '<option value="">Pilih pengeluaran asal…</option>' + exps.map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (x.id === d.refundOf ? ' selected' : '') + '>' + esc(C.dateLabel(x.date) + ' · ' + (C.catName(S, x.categoryId) || 'Pengeluaran') + ' · ' + C.fmtRp(x.amount) + (x.note ? ' · ' + x.note : '')) + '</option>';
      }).join('');
      b.push(selectField('Pengeluaran asal', 'refundOf', opts, 'Refund mengurangi pengeluaran bersih, bukan pemasukan.'));
    }
    if (t === 'pot_allocate' || t === 'pot_withdraw') {
      var pf = t === 'pot_withdraw' ? function (p) { return C.potBalance(S, p.id, m.txId) > 0 || p.id === d.potId; } : null;
      b.push(selectField('Pot', 'potId', potOptions(d.potId, pf), t === 'pot_withdraw' ? 'Saldo pot: ' + (d.potId ? C.fmtRp(C.potBalance(S, d.potId, m.txId)) : '-') : ''));
    }
    if (t === 'lend') {
      b.push(textField('Nama peminjam (opsional)', 'partyName', d.partyName, 'mis. Ani'));
      b.push(textField('Pihak pembayar lain — pisahkan koma (opsional)', 'partiesText', d.partiesText, 'mis. Budi, Cici'));
      b.push(textField('Jatuh tempo (opsional)', 'dueDate', d.dueDate, '', 'date'));
    }
    if (t === 'borrow') {
      b.push(textField('Nama pemberi pinjaman (opsional)', 'partyName', d.partyName, 'mis. Budi'));
      b.push(textField('Jatuh tempo (opsional)', 'dueDate', d.dueDate, '', 'date'));
    }
    if (t === 'paylater_purchase') {
      b.push(textField('Nama barang / toko (opsional)', 'partyName', d.partyName, 'mis. Tokopedia'));
      b.push(textField('Jatuh tempo tagihan (opsional)', 'dueDate', d.dueDate, '', 'date'));
    }

    b.push('<div class="grid2">' + textField('Tanggal', 'date', d.date, '', 'date') + textField('Waktu (opsional)', 'time', d.time, '', 'time') + '</div>');
    if (t === 'expense' || t === 'income' || t === 'paylater_purchase' || t === 'refund' || t === 'transfer' || t === 'pot_allocate' || t === 'pot_withdraw' || t === 'lend' || t === 'borrow') {
      b.push(textField('Catatan (opsional)', 'note', d.note, 'mis. makan siang'));
      b.push(textField('Deskripsi (opsional)', 'desc', d.desc, ''));
    }

    if (isEdit && old) {
      b.push('<div class="hint mt12">ID: ' + esc(old.id) + ' · dibuat ' + esc(new Date(old.createdAt).toLocaleString('id-ID')) + '</div>');
    }

    var foot = '<div class="sf"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button type="submit" class="btn primary">' + (isEdit ? 'Simpan perubahan' : 'Simpan') + '</button></div>';
    var title = isEdit ? 'Edit ' + C.TX_LABEL[t] : 'Catat ' + C.TX_LABEL[t];
    return formModal(title, 'tx', b.join(''), foot);
  }

  function modalHTML(m) {
    if (m.kind === 'tx') return txModalHTML(m);
    if (m.kind === 'special') {
      var d = m.draft, isW = m.stype === 'writeoff';
      var debt = S.debts.find(function (x) { return x.id === m.debtId; });
      var info = debt ? C.debtInfo(S, debt) : { remaining: 0 };
      var body = (m.errs && m.errs.length ? '<div class="err">' + m.errs.map(esc).join('<br>') + '</div>' : '') +
        '<div class="note ' + (isW ? 'warn' : '') + '">' + (isW ? 'Penghapusan mengurangi sisa ' + (debt && debt.kind === 'receivable' ? 'piutang' : 'utang') + ' tanpa arus kas dan tanpa mengubah laporan pemasukan/pengeluaran.' : 'Menambah kembali kewajiban/piutang yang sudah selesai atau menambah nominal pokok.') + (debt ? ' Sisa sekarang: <b>' + esc(C.fmtRp(info.remaining)) + '</b>.' : '') + '</div>' +
        amountField('Nominal', d.amount) +
        selectField('Alasan', 'reason', '<option value="">Pilih alasan…</option>' + C.WRITEOFF_REASONS.concat(isW ? [] : ['Buka kembali catatan']).map(function (r) {
          return '<option value="' + esc(r) + '"' + (d.reason === r ? ' selected' : '') + '>' + esc(r) + '</option>';
        }).join('')) +
        textField('Catatan tambahan (opsional)', 'note', d.note, '');
      return formModal(isW ? 'Hapuskan Sebagian' : 'Buka Kembali / Tambah Nominal', 'special', body,
        '<div class="sf"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button type="submit" class="btn ' + (isW ? 'warnb' : 'primary') + '">' + (isW ? 'Hapuskan' : 'Simpan') + '</button></div>');
    }
    if (m.kind === 'void') {
      var isVoid = m.mode === 'void';
      var reasons = isVoid ? C.VOID_REASONS : C.RESTORE_REASONS;
      var txv = S.transactions.find(function (x) { return x.id === m.txId; });
      var body2 = (m.errs && m.errs.length ? '<div class="err">' + m.errs.map(esc).join('<br>') + '</div>' : '') +
        '<div class="note ' + (isVoid ? 'danger' : '') + '">' + (isVoid ? 'Void membatalkan pengaruh transaksi ke saldo, laporan, dan peringatan. Catatan & riwayatnya tetap tersimpan dan bisa di-restore kapan saja.' : 'Restore mengaktifkan kembali transaksi yang sebelumnya di-void.') + '</div>' +
        (txv ? '<div class="card pad mt12"><div class="small semib">' + esc(C.TX_LABEL[txv.type]) + ' · ' + esc(C.fmtRp(Math.abs(txv.amount))) + '</div><div class="tiny muted">' + esc(C.dateLabel(txv.date)) + ' · ' + esc(C.txSummary(txv, S)) + '</div></div>' : '') +
        selectField('Alasan', 'reason', '<option value="">Pilih alasan…</option>' + reasons.map(function (r) {
          return '<option value="' + esc(r) + '"' + (m.draft.reason === r ? ' selected' : '') + '>' + esc(r) + '</option>';
        }).join('')) +
        textField('Catatan tambahan (opsional)', 'note', m.draft.note, '');
      return formModal(isVoid ? 'Void Transaksi' : 'Restore Transaksi', 'void', body2,
        '<div class="sf"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button type="submit" class="btn ' + (isVoid ? 'danger' : 'warnb') + '">' + (isVoid ? 'Void transaksi' : 'Restore') + '</button></div>');
    }
    if (m.kind === 'account') {
      var da = m.draft;
      var body3 = (m.errs && m.errs.length ? '<div class="err">' + m.errs.map(esc).join('<br>') + '</div>' : '') +
        textField('Nama akun', 'name', da.name, 'mis. SeaBank') +
        selectField('Jenis', 'type', Object.keys(C.ACCOUNT_TYPES).map(function (k) {
          return '<option value="' + k + '"' + (da.type === k ? ' selected' : '') + '>' + C.ACCOUNT_TYPES[k] + '</option>';
        }).join('')) +
        amountField('Saldo awal', da.opening, 'Saldo pembuka saat ini — bukan pemasukan. Boleh 0.', 'opening') +
        '<div class="hint mt8">Saldo awal bukan transaksi pemasukan; laporan tidak menghitungnya.</div>';
      return formModal(m.id ? 'Edit Akun' : 'Akun Baru', 'account', body3,
        '<div class="sf">' +
        (m.id ? '<button type="button" class="btn ghost" data-act="archive-account" data-id="' + esc(m.id) + '">' + (da.archived ? 'Aktifkan' : 'Arsipkan') + '</button>' : '') +
        '<button type="submit" class="btn primary">Simpan</button></div>');
    }
    if (m.kind === 'cat') {
      var dc = m.draft;
      var body4 = (m.errs && m.errs.length ? '<div class="err">' + m.errs.map(esc).join('<br>') + '</div>' : '') +
        textField('Nama kategori', 'name', dc.name, 'mis. Makan') +
        (m.id ? '' : selectField('Jenis', 'type', '<option value="expense"' + (dc.type === 'expense' ? ' selected' : '') + '>Pengeluaran</option><option value="income"' + (dc.type === 'income' ? ' selected' : '') + '>Pemasukan</option>'));
      return formModal(m.id ? 'Edit Kategori' : 'Kategori Baru', 'cat', body4,
        '<div class="sf">' +
        (m.id ? '<button type="button" class="btn ghost" data-act="archive-cat" data-id="' + esc(m.id) + '">' + (dc.archived ? 'Aktifkan' : 'Arsipkan') + '</button>' : '') +
        '<button type="submit" class="btn primary">Simpan</button></div>');
    }
    if (m.kind === 'pot') {
      var dp = m.draft;
      var body5 = (m.errs && m.errs.length ? '<div class="err">' + m.errs.map(esc).join('<br>') + '</div>' : '') +
        textField('Nama pot', 'name', dp.name, 'mis. Dana KKN') +
        amountField('Target nominal (opsional)', dp.goal, 'Kosongkan bila tanpa target.', 'goal') +
        textField('Tanggal target (opsional)', 'targetDate', dp.targetDate, '', 'date');
      return formModal(m.id ? 'Edit Pot' : 'Pot Baru', 'pot', body5,
        '<div class="sf">' +
        (m.id && !m.emergency ? '<button type="button" class="btn ghost" data-act="archive-pot" data-id="' + esc(m.id) + '">' + (dp.archived ? 'Aktifkan' : 'Arsipkan') + '</button>' : '') +
        '<button type="submit" class="btn primary">Simpan</button></div>');
    }
    if (m.kind === 'potdetail') {
      var p = S.pots.find(function (x) { return x.id === m.id; });
      if (!p) return '';
      var bal = C.potBalance(S, p.id);
      var hist = S.transactions.filter(function (t) { return t.potId === p.id && (t.type === 'pot_allocate' || t.type === 'pot_withdraw'); }).slice().reverse();
      var body6 = '<div class="card pad"><div class="between"><div><div class="tiny muted">Saldo pot</div><div class="h1" style="font-size:22px">' + esc(C.fmtRp(bal)) + '</div></div>' +
        (p.goal > 0 ? '<div class="right"><div class="tiny muted">Target</div><div class="semib">' + esc(C.fmtRp(p.goal)) + ' (' + Math.round(Math.min(1, bal / p.goal) * 100) + '%)</div></div>' : '') + '</div>' +
        (p.goal > 0 ? '<div class="mt12"><div class="bar thick"><i style="width:' + Math.max(2, Math.round(Math.min(1, bal / p.goal) * 100)) + '%"></i></div></div>' : '') +
        (p.targetDate ? '<div class="kv mt8"><span class="k">Tanggal target</span><span class="v">' + esc(C.dateLabel(p.targetDate)) + '</span></div>' : '') +
        '<div class="hint mt8">Alokasi bersifat virtual: tidak memindahkan uang antar akun dan tidak mengubah total kas.</div></div>' +
        '<div class="row mt12"><button type="button" class="btn primary grow" data-act="pot-tx" data-id="' + esc(p.id) + '" data-type="pot_allocate">Alokasikan</button>' +
        '<button type="button" class="btn ghost grow" data-act="pot-tx" data-id="' + esc(p.id) + '" data-type="pot_withdraw">Tarik</button></div>' +
        '<div class="row mt8"><button type="button" class="btn ghost grow" data-act="edit-pot" data-id="' + esc(p.id) + '">Edit pot</button>' +
        (p.isEmergency ? '' : '<button type="button" class="btn ghost grow" data-act="archive-pot" data-id="' + esc(p.id) + '">' + (p.archived ? 'Aktifkan' : 'Arsipkan') + '</button>') + '</div>' +
        '<div class="sechead mt16"><h2>Riwayat alokasi</h2></div><div class="card">' +
        (hist.length ? hist.map(function (t) { return txRowHTML(t); }).join('') : '<div class="empty">Belum ada alokasi.</div>') + '</div>';
      return modalShell(p.name, body6, '');
    }
    if (m.kind === 'debt') {
      var dbt = S.debts.find(function (x) { return x.id === m.id; });
      if (!dbt) return '';
      var dd = m.draft;
      var info2 = C.debtInfo(S, dbt);
      var body7 = (m.errs && m.errs.length ? '<div class="err">' + m.errs.map(esc).join('<br>') + '</div>' : '') +
        textField(dbt.kind === 'receivable' ? 'Nama peminjam / pihak (opsional)' : 'Nama pemberi pinjaman (opsional)', 'party', dd.party, '') +
        amountField('Nominal pokok', dd.amount, (info2.paid + info2.forgiven) > 0 ? 'Sudah dibayar/dihapuskan ' + C.fmtRp(info2.paid + info2.forgiven) + '; nominal baru tidak boleh lebih kecil.' : '') +
        textField('Jatuh tempo (opsional)', 'dueDate', dd.dueDate, '', 'date') +
        selectField('Mode pencatatan', 'mode', '<option value="mine"' + (dd.mode !== 'group' ? ' selected' : '') + '>Bagian saya (default)</option><option value="group"' + (dd.mode === 'group' ? ' selected' : '') + '>Seluruh tagihan (patungan)</option>');
      if (dbt.kind === 'receivable') body7 += textField('Beberapa pihak pembayar — pisahkan koma (opsional)', 'partiesText', dd.partiesText, 'mis. Ani, Budi');
      body7 += textField('Catatan (opsional)', 'note', dd.note, '');
      body7 += '<div class="hint mt8">Mengubah mode tidak mengubah transaksi yang sudah ada; sesuaikan pembayaran bila perlu.</div>';
      return formModal('Edit ' + (dbt.kind === 'receivable' ? 'Piutang' : (dbt.subtype === 'paylater' ? 'PayLater' : 'Utang')), 'debt', body7,
        '<div class="sf"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button type="submit" class="btn primary">Simpan</button></div>');
    }
    if (m.kind === 'pool') {
      var body8 = (m.errs && m.errs.length ? '<div class="err">' + m.errs.map(esc).join('<br>') + '</div>' : '') +
        amountField('Saldo awal gabungan (tanpa akun)', m.draft.opening, 'Saldo uang yang sudah ada sebelum transaksi tercatat. Bukan pemasukan.', 'opening') +
        '<div class="hint mt8">Saldo gabungan saat ini: ' + esc(C.fmtRp(C.computeBalances(S).pool)) + ' (termasuk dampak transaksi).</div>';
      return formModal('Saldo Awal Gabungan', 'pool', body8,
        '<div class="sf"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button type="submit" class="btn primary">Simpan</button></div>');
    }
    if (m.kind === 'confirm') {
      return modalShell(m.title,
        '<div class="note ' + (m.danger ? 'danger' : '') + '">' + m.body + '</div>',
        '<div class="sf"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button type="button" class="btn ' + (m.danger ? 'danger' : 'primary') + '" data-act="confirm-yes">' + esc(m.confirmLabel || 'Lanjutkan') + '</button></div>');
    }
    if (m.kind === 'import') {
      var pv = m.preview, rep = pv.report;
      var body9 = '<div class="note">File: <b>' + esc(m.fileName) + '</b> dari perangkat ' + esc(pv.incomingDevice) + ', diekspor ' + esc(m.exportedAt || '-') + '.</div>' +
        '<div class="card pad mt12">' +
        '<div class="kv"><span class="k">Transaksi baru</span><span class="v pos">+' + rep.added.transactions + '</span></div>' +
        '<div class="kv"><span class="k">Transaksi dilewati (ID sama)</span><span class="v">' + rep.skipped.transactions + '</span></div>' +
        '<div class="kv"><span class="k">Akun baru / dilewati</span><span class="v">+' + rep.added.accounts + ' / ' + rep.skipped.accounts + '</span></div>' +
        '<div class="kv"><span class="k">Kategori baru / dilewati</span><span class="v">+' + rep.added.categories + ' / ' + rep.skipped.categories + '</span></div>' +
        '<div class="kv"><span class="k">Utang/piutang baru / dilewati</span><span class="v">+' + rep.added.debts + ' / ' + rep.skipped.debts + '</span></div>' +
        '<div class="kv"><span class="k">Pot baru / dilewati</span><span class="v">+' + rep.added.pots + ' / ' + rep.skipped.pots + '</span></div>' +
        '<div class="kv"><span class="k">Log aktivitas baru</span><span class="v">+' + rep.added.activity + '</span></div>' +
        '</div>';
      if (rep.potentialDuplicates.length) {
        body9 += '<div class="note warn mt12"><b>' + rep.potentialDuplicates.length + ' potensi duplikat</b> (tanggal, jenis, nominal sama; ID berbeda). Data tetap diimpor — tinjau dan void bila memang dobel.</div>' +
          '<div class="card mt8">' + rep.potentialDuplicates.slice(0, 20).map(function (pd) {
            var tt = pd.incoming;
            return '<div class="txrow" style="cursor:default">' + txIcon(tt) + '<span class="grow"><span class="txmain" style="display:block">' + esc(C.TX_LABEL[tt.type]) + ' · ' + esc(C.fmtRp(tt.amount)) + '</span><span class="txsub" style="display:block">' + esc(C.dateLabel(tt.date)) + (tt.note ? ' · ' + esc(tt.note) : '') + '</span></span><span class="badge amber">mirip</span></div>';
          }).join('') + (rep.potentialDuplicates.length > 20 ? '<div class="empty">…dan ' + (rep.potentialDuplicates.length - 20) + ' lainnya</div>' : '') + '</div>';
      }
      body9 += '<div class="hint mt12">Data lokal yang sudah ada tidak ditimpa. Import ini menambah data baru dan mencatat aktivitas import.</div>';
      return modalShell('Tinjau Import', body9,
        '<div class="sf"><button type="button" class="btn ghost" data-act="close-modal">Batal</button><button type="button" class="btn primary" data-act="confirm-import">Import ' + rep.added.transactions + ' transaksi</button></div>');
    }
    return '';
  }

  // ---------- render ----------
  function render() {
    var r = curRoute();
    var html = '';
    switch (r.name) {
      case 'txs': html = viewTxs(); break;
      case 'pots': html = viewPots(); break;
      case 'debts': html = viewDebts(); break;
      case 'report': html = viewReport(); break;
      case 'settings': html = viewSettings(); break;
      case 'accounts': html = viewAccounts(); break;
      case 'categories': html = viewCategories(); break;
      case 'warn': html = viewWarn(); break;
      case 'data': html = viewData(); break;
      case 'log': html = viewLog(); break;
      case 'about': html = viewAbout(); break;
      case 'tx': html = viewTxDetail(r.id); break;
      case 'debt': html = viewDebtDetail(r.id); break;
      default: html = viewHome(); r.name = 'home';
    }
    var navName = r.name;
    if (['settings', 'accounts', 'categories', 'warn', 'data', 'log', 'about'].indexOf(navName) >= 0) navName = '';
    $('#app').innerHTML = html + nav(navName);
    renderModal();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  // ---------- modal openers ----------
  function openTxModal(opts) {
    opts = opts || {};
    var tx = opts.tx || null;
    var d;
    if (tx) {
      d = {
        type: tx.type, date: tx.date, time: tx.time || '',
        amount: tx.type === 'audit' ? String(tx.target) : String(tx.amount),
        categoryId: tx.categoryId || '', accountId: tx.accountId || '', toAccountId: tx.toAccountId || '',
        potId: tx.potId || '', debtId: tx.debtId || '', partyId: tx.partyId || '', refundOf: tx.refundOf || '',
        note: tx.note || '', desc: tx.desc || '', partyName: '', partiesText: '', dueDate: '', newCatName: '',
      };
    } else {
      d = {
        type: opts.type || 'expense', date: today(), time: '',
        amount: opts.amount != null ? String(opts.amount) : '',
        categoryId: '', accountId: opts.accountId != null ? opts.accountId : defaultAccountId(),
        toAccountId: defaultToAccount(opts.type === 'transfer' ? (opts.accountId != null ? opts.accountId : defaultAccountId()) : null), potId: opts.potId || ((opts.type === 'pot_allocate' || opts.type === 'pot_withdraw') ? ((S.pots.find(function (p) { return p.isEmergency; }) || {}).id || '') : ''), debtId: opts.debtId || '', partyId: '', refundOf: '',
        note: '', desc: '', partyName: '', partiesText: '', dueDate: '', newCatName: '',
      };
    }
    openModal({ kind: 'tx', txId: tx ? tx.id : null, draft: d, errs: [] });
  }

  function openDebtModal(id) {
    var dbt = S.debts.find(function (x) { return x.id === id; });
    if (!dbt) return;
    openModal({
      kind: 'debt', id: id, errs: [],
      draft: {
        party: dbt.party || '', dueDate: dbt.dueDate || '', amount: String(dbt.amount),
        note: dbt.note || '', mode: dbt.mode || 'mine',
        partiesText: (dbt.parties || []).map(function (p) { return p.name; }).join(', '),
      },
    });
  }
  function openAccountModal(id) {
    var a = id ? S.accounts.find(function (x) { return x.id === id; }) : null;
    openModal({ kind: 'account', id: id || null, errs: [], draft: a ? { name: a.name, type: a.type, opening: String(a.opening || 0), archived: !!a.archived } : { name: '', type: 'cash', opening: '', archived: false } });
  }
  function openCatModal(id, type) {
    var c = id ? S.categories.find(function (x) { return x.id === id; }) : null;
    openModal({ kind: 'cat', id: id || null, errs: [], draft: c ? { name: c.name, type: c.type, archived: !!c.archived } : { name: '', type: type || 'expense', archived: false } });
  }
  function openPotModal(id) {
    var p = id ? S.pots.find(function (x) { return x.id === id; }) : null;
    openModal({ kind: 'pot', id: id || null, emergency: p ? !!p.isEmergency : false, errs: [], draft: p ? { name: p.name, goal: p.goal ? String(p.goal) : '', targetDate: p.targetDate || '', archived: !!p.archived } : { name: '', goal: '', targetDate: '', archived: false } });
  }
  function openVoidModal(txId, mode) {
    openModal({ kind: 'void', txId: txId, mode: mode, errs: [], draft: { reason: '', note: '' } });
  }
  function openSpecialModal(stype, debtId) {
    var info = debtId ? C.debtInfo(S, S.debts.find(function (x) { return x.id === debtId; })) : { remaining: 0 };
    openModal({ kind: 'special', stype: stype, debtId: debtId, errs: [], draft: { amount: String(Math.max(0, info.remaining)), reason: '', note: '' } });
  }

  // ---------- events ----------
  // Format pemisah ribuan saat mengetik, dengan caret tetap di posisi digit yang benar.
  function formatAmountLive(f) {
    var raw = f.value;
    var caret = (typeof f.selectionStart === 'number') ? f.selectionStart : raw.length;
    var rawBefore = raw.slice(0, caret);
    var digitsBefore = (rawBefore.match(/\d/g) || []).length;
    var neg = raw.trim().charAt(0) === '-';
    var formatted = fmtInput(raw);
    if (formatted === raw) return;
    f.value = formatted;
    if (document.activeElement !== f) return;
    var pos;
    if (digitsBefore === 0) {
      pos = neg ? 1 : 0;
    } else {
      pos = formatted.length;
      var passed = 0;
      for (var i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted.charAt(i))) {
          passed++;
          if (passed >= digitsBefore) { pos = i + 1; break; }
        }
      }
    }
    try { f.setSelectionRange(pos, pos); } catch (err) {}
  }
  var AMOUNT_FIELDS = { amount: 1, opening: 1, goal: 1 };
  function syncDraftFromEvent(e) {
    var f = e.target.closest ? e.target.closest('[data-f]') : null;
    if (!f || !ui.modal || !ui.modal.draft) return false;
    var k = f.getAttribute('data-f');
    if (AMOUNT_FIELDS[k]) {
      if (e.type === 'input') {
        formatAmountLive(f);
        ui.modal.draft[k] = f.value;
      } else {
        // change/blur: rapikan sisa ketikan (mis. leading zero / karakter non-digit)
        f.value = fmtInput(f.value);
        ui.modal.draft[k] = f.value;
      }
    } else {
      ui.modal.draft[k] = f.value;
    }
    return true;
  }

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'fq') {
      ui.filters.q = e.target.value;
      var host = $('#txlist');
      if (host) host.innerHTML = txListHTML();
      return;
    }
    if (e.target && e.target.id === 'lq') {
      ui.logFilter.q = e.target.value;
      var h2 = $('#loglist');
      if (h2) h2.innerHTML = logItems();
      return;
    }
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-f')) syncDraftFromEvent(e);
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el) return;
    if (el.id === 'fmonth') { ui.filters.ym = el.value; render(); return; }
    if (el.id === 'ftype') { ui.filters.type = el.value; var h = $('#txlist'); if (h) h.innerHTML = txListHTML(); return; }
    if (el.id === 'lact') { ui.logFilter.action = el.value; var h2 = $('#loglist'); if (h2) h2.innerHTML = logItems(); return; }
    if (el.id === 'importFile') { handleImportFile(el.files && el.files[0]); return; }
    if (el.getAttribute && el.getAttribute('data-f')) {
      syncDraftFromEvent(e);
      // perubahan select yang memengaruhi tampilan field lain
      if (ui.modal && ui.modal.kind === 'tx') {
        var f = el.getAttribute('data-f');
        if (f === 'debtId' || f === 'refundOf' || f === 'potId') { renderModal(); return; }
      }
      if (ui.modal && ui.modal.kind === 'setup') { /* noop */ }
    }
  });
  document.addEventListener('blur', function (e) {
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-f')) syncDraftFromEvent(e);
  }, true);

  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    var id = el.getAttribute('data-id');

    if (act === 'bg-close') {
      if (e.target === el) closeModal();
      return;
    }
    if (act === 'close-modal') { closeModal(); return; }
    if (act === 'back') { if (history.length > 1) history.back(); else go('home'); return; }
    if (act === 'go') { go(el.getAttribute('data-to') || 'home'); return; }
    if (act === 'new-tx') { openTxModal({ type: el.getAttribute('data-type') || 'expense', potId: el.getAttribute('data-pot') || '', debtId: el.getAttribute('data-debt') || '' }); return; }
    if (act === 'set-type') {
      if (!ui.modal || ui.modal.kind !== 'tx' || ui.modal.txId) return;
      var nt = el.getAttribute('data-type');
      if (ui.modal.draft.type === nt) return;
      var keep = ui.modal.draft;
      ui.modal.draft = {
        type: nt, date: keep.date, time: keep.time, amount: keep.amount,
        categoryId: '', accountId: keep.accountId || defaultAccountId(), toAccountId: '', potId: keep.potId || '',
        debtId: keep.debtId || '', partyId: '', refundOf: keep.refundOf || '', note: keep.note, desc: keep.desc,
        partyName: '', partiesText: '', dueDate: '', newCatName: '',
      };
      ui.modal.errs = [];
      renderModal();
      return;
    }
    if (act === 'toggle-newcat') { ui.modal.showNewCat = !ui.modal.showNewCat; renderModal(); return; }
    if (act === 'add-cat-inline') {
      var nm = (ui.modal.draft.newCatName || '').trim();
      if (!nm) { toast('Nama kategori belum diisi', 'warn'); return; }
      var ctype = ui.modal.draft.type === 'income' ? 'income' : 'expense';
      var exist = S.categories.find(function (c) { return c.name.toLowerCase() === nm.toLowerCase() && c.type === ctype; });
      var cat = exist || { id: C.uid('cat'), name: nm, type: ctype, archived: false, createdAt: new Date().toISOString() };
      if (!exist) {
        S.categories.push(cat);
        logAct('create', 'category', cat.id, 'Buat kategori ' + nm + ' (' + (ctype === 'income' ? 'pemasukan' : 'pengeluaran') + ')', { after: cat });
        save();
      }
      ui.modal.draft.categoryId = cat.id;
      ui.modal.draft.newCatName = '';
      ui.modal.showNewCat = false;
      renderModal();
      return;
    }
    if (act === 'open-tx') { var t = S.transactions.find(function (x) { return x.id === id; }); if (t) go('tx', id); return; }
    if (act === 'edit-tx') { var te = S.transactions.find(function (x) { return x.id === id; }); if (te) openTxModal({ tx: te }); return; }
    if (act === 'void-tx') { openVoidModal(id, 'void'); return; }
    if (act === 'restore-tx') { openVoidModal(id, 'restore'); return; }
    if (act === 'open-debt') { go('debt', id); return; }
    if (act === 'debt-tab') { ui.debtTab = el.getAttribute('data-tab'); render(); return; }
    if (act === 'toggle-debt-arch') { ui.debtArch = !ui.debtArch; render(); return; }
    if (act === 'edit-debt') { openDebtModal(id); return; }
    if (act === 'add-payment') { openTxModal({ type: el.getAttribute('data-type'), debtId: id, accountId: '' }); return; }
    if (act === 'add-writeoff') { openSpecialModal('writeoff', id); return; }
    if (act === 'add-reopen') { openSpecialModal('reopen', id); return; }
    if (act === 'debt-archive') {
      var dbt = S.debts.find(function (x) { return x.id === id; });
      if (!dbt) return;
      var b = JSON.parse(JSON.stringify(dbt));
      dbt.archived = !dbt.archived; dbt.updatedAt = new Date().toISOString();
      logAct('update', 'debt', dbt.id, (dbt.archived ? 'Arsipkan' : 'Aktifkan kembali') + ' catatan ' + debtLabel(dbt), { before: b, after: JSON.parse(JSON.stringify(dbt)), changed: ['archived'] });
      save(); render(); toast(dbt.archived ? 'Diarsipkan' : 'Dikeluarkan dari arsip', 'good');
      return;
    }
    if (act === 'pot-new') { openPotModal(null); return; }
    if (act === 'open-pot') { openModal({ kind: 'potdetail', id: id }); return; }
    if (act === 'pot-tx') { closeModal(); openTxModal({ type: el.getAttribute('data-type'), potId: id }); return; }
    if (act === 'edit-pot') { openPotModal(id); return; }
    if (act === 'archive-pot') {
      var pt = S.pots.find(function (x) { return x.id === id; });
      if (!pt || pt.isEmergency) return;
      var bp = JSON.parse(JSON.stringify(pt));
      pt.archived = !pt.archived;
      logAct('update', 'pot', pt.id, (pt.archived ? 'Arsipkan' : 'Aktifkan') + ' pot ' + pt.name, { before: bp, after: JSON.parse(JSON.stringify(pt)), changed: ['archived'] });
      save(); closeModal(); render(); toast(pt.archived ? 'Pot diarsipkan' : 'Pot aktif kembali', 'good');
      return;
    }
    if (act === 'account-new') { openAccountModal(null); return; }
    if (act === 'open-account') { openAccountModal(id); return; }
    if (act === 'archive-account') {
      var acc = S.accounts.find(function (x) { return x.id === id; });
      if (!acc) return;
      var ba = JSON.parse(JSON.stringify(acc));
      acc.archived = !acc.archived;
      logAct('update', 'account', acc.id, (acc.archived ? 'Arsipkan' : 'Aktifkan') + ' akun ' + acc.name, { before: ba, after: JSON.parse(JSON.stringify(acc)), changed: ['archived'] });
      save(); closeModal(); render(); toast(acc.archived ? 'Akun diarsipkan' : 'Akun aktif kembali', 'good');
      return;
    }
    if (act === 'pool-edit') { openModal({ kind: 'pool', draft: { opening: String(S.settings.poolOpening || 0) }, errs: [] }); return; }
    if (act === 'cat-new') { openCatModal(null, el.getAttribute('data-type')); return; }
    if (act === 'open-cat') { openCatModal(id); return; }
    if (act === 'archive-cat') {
      var c = S.categories.find(function (x) { return x.id === id; });
      if (!c) return;
      var bc = JSON.parse(JSON.stringify(c));
      c.archived = !c.archived;
      logAct('update', 'category', c.id, (c.archived ? 'Arsipkan' : 'Aktifkan') + ' kategori ' + c.name, { before: bc, after: JSON.parse(JSON.stringify(c)), changed: ['archived'] });
      save(); closeModal(); render(); toast(c.archived ? 'Kategori diarsipkan' : 'Kategori aktif kembali', 'good');
      return;
    }
    if (act === 'rep-move') {
      var d2 = Number(el.getAttribute('data-d'));
      var nxt = C.shiftMonth(ui.reportYm, d2);
      if (nxt > C.monthOf(today())) return;
      ui.reportYm = nxt; render(); return;
    }
    if (act === 'export-csv') {
      var from = ($('#expFrom') || {}).value || '';
      var to = ($('#expTo') || {}).value || '';
      if (from && to && from > to) { toast('Rentang tanggal terbalik', 'warn'); return; }
      var csv = '\ufeff' + C.exportTransactionsCSV(S, { from: from, to: to });
      var nmf = 'saldo-transaksi-' + (from || 'awal') + '_' + (to || 'akhir') + '.csv';
      logAct('export', 'data', '', 'Export CSV transaksi ' + (from || 'awal') + ' s/d ' + (to || 'akhir') + ' (' + S.transactions.filter(function (t) { return (!from || t.date >= from) && (!to || t.date <= to); }).length + ' baris)');
      save();
      saveFile(nmf, csv, 'text/csv');
      return;
    }
    if (act === 'export-month') {
      var ym2 = el.getAttribute('data-ym');
      var rg = C.monthRange(ym2);
      var csv2 = '\ufeff' + C.exportTransactionsCSV(S, { from: rg[0], to: rg[1] });
      logAct('export', 'data', '', 'Export CSV transaksi ' + C.monthLabel(ym2));
      save();
      saveFile('saldo-transaksi-' + ym2 + '.csv', csv2, 'text/csv');
      return;
    }
    if (act === 'export-json') {
      var bk = C.buildBackup(S);
      logAct('export', 'data', '', 'Backup JSON lengkap (' + S.transactions.length + ' transaksi)');
      save();
      saveFile('saldo-backup-' + today() + '.json', JSON.stringify(bk, null, 2), 'application/json');
      return;
    }
    if (act === 'export-log') {
      var heads = ['id', 'waktu', 'tindakan', 'entitas', 'id_entitas', 'ringkasan', 'alasan', 'catatan', 'perangkat'];
      var lines2 = [heads.join(';')];
      S.activity.forEach(function (a) {
        lines2.push([a.id, a.ts, a.action, a.entityType, a.entityId || '', a.summary || '', a.reason || '', a.note || '', a.deviceId || ''].map(C.csvEscape).join(';'));
      });
      saveFile('saldo-log-aktivitas-' + today() + '.csv', '\ufeff' + lines2.join('\r\n'), 'text/csv');
      return;
    }
    if (act === 'reset-data') {
      openModal({
        kind: 'confirm', title: 'Kosongkan Semua Data', danger: true, confirmLabel: 'Hapus semua data',
        body: 'Semua akun, kategori, pot, utang/piutang, transaksi, dan log aktivitas di perangkat ini akan dihapus permanen. Ini tidak bisa dibatalkan. Pastikan sudah backup JSON terlebih dahulu.',
      });
      return;
    }
    if (act === 'confirm-yes') {
      var fresh = C.emptyState();
      var oldDev = S.meta.deviceId;
      fresh.meta.deviceId = oldDev;
      S = fresh;
      logAct('create', 'data', '', 'Semua data dikosongkan (reset)');
      save();
      closeModal(); go('home'); render();
      toast('Semua data dikosongkan', 'good');
      return;
    }
    if (act === 'confirm-import') {
      var pv = ui.modal.preview;
      var file = ui.modal.fileName;
      var res = C.mergeState(S, pv.incoming);
      S = res.state;
      save();
      closeModal(); go('home'); render();
      toast('Import selesai: +' + res.report.added.transactions + ' transaksi', 'good');
      return;
    }
  });

  document.addEventListener('submit', function (e) {
    var f = e.target.closest ? e.target.closest('form[data-form]') : null;
    if (!f) return;
    e.preventDefault();
    var kind = f.getAttribute('data-form');
    var m = ui.modal;
    if (kind === 'tx') { submitTx(); return; }
    if (kind === 'special') { submitSpecial(); return; }
    if (kind === 'void') { submitVoid(); return; }
    if (kind === 'warn') {
      var fd = new FormData(f);
      var before = JSON.parse(JSON.stringify(S.settings.warn));
      ['daily', 'weekly', 'monthly'].forEach(function (k) {
        S.settings.warn[k] = { on: !!fd.get(k + '_on'), limit: C.parseAmount(fd.get(k + '_limit')) };
      });
      logAct('update', 'settings', 'warn', 'Ubah peringatan pengeluaran', { before: before, after: JSON.parse(JSON.stringify(S.settings.warn)) });
      save(); render(); toast('Pengaturan peringatan tersimpan', 'good');
      return;
    }
    if (!m) return;
    if (kind === 'account') {
      var r = saveAccount(m.draft, m.id);
      if (r.errs) { m.errs = r.errs; renderModal(); return; }
      closeModal(); render(); toast('Akun tersimpan', 'good'); return;
    }
    if (kind === 'cat') {
      var rc = saveCategory(m.draft, m.id);
      if (rc.errs) { m.errs = rc.errs; renderModal(); return; }
      closeModal(); render(); toast('Kategori tersimpan', 'good'); return;
    }
    if (kind === 'pot') {
      var rp = savePot(m.draft, m.id);
      if (rp.errs) { m.errs = rp.errs; renderModal(); return; }
      closeModal(); render(); toast('Pot tersimpan', 'good'); return;
    }
    if (kind === 'debt') {
      var rd = saveDebt(m.draft, m.id);
      if (rd.errs) { m.errs = rd.errs; renderModal(); return; }
      closeModal(); render(); toast('Catatan tersimpan', 'good'); return;
    }
    if (kind === 'pool') {
      var val = C.parseAmount(m.draft.opening);
      var before2 = S.settings.poolOpening;
      S.settings.poolOpening = val;
      logAct('update', 'settings', 'poolOpening', 'Ubah saldo awal gabungan: ' + C.fmtRp(before2) + ' → ' + C.fmtRp(val), { before: { poolOpening: before2 }, after: { poolOpening: val } });
      save(); closeModal(); render(); toast('Saldo awal tersimpan', 'good'); return;
    }
  });

  // ---------- import ----------
  function handleImportFile(file) {
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) { toast('File terlalu besar', 'warn'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var obj;
      try { obj = JSON.parse(String(reader.result || '')); }
      catch (err) { toast('File bukan JSON yang valid', 'warn'); var inp = $('#importFile'); if (inp) inp.value = ''; return; }
      var v = C.validateBackup(obj);
      if (!v.ok) { toast('Backup tidak valid: ' + (v.errors[0] || ''), 'warn'); var inp2 = $('#importFile'); if (inp2) inp2.value = ''; return; }
      var incoming = C.normalizeState(JSON.parse(JSON.stringify(obj.data)));
      var res = C.mergeState(S, incoming);
      openModal({
        kind: 'import', fileName: file.name, exportedAt: obj.exportedAt, preview: { report: res.report, incoming: incoming, incomingDevice: incoming.meta.deviceId, merged: res.state },
      });
      var inp3 = $('#importFile'); if (inp3) inp3.value = '';
    };
    reader.onerror = function () { toast('Gagal membaca file', 'warn'); };
    reader.readAsText(file);
  }

  // ---------- keyboard / viewport ----------
  var kbState = { native: false, height: 0, baseH: window.innerHeight || 0 };
  function viewportShrunk() {
    // true bila WebView sudah mengecil sendiri karena keyboard (adjustResize)
    return (kbState.baseH - window.innerHeight) > 80;
  }
  function setKb(px) {
    var h = Math.max(0, Math.round(px || 0));
    kbState.height = h;
    document.documentElement.style.setProperty('--kb', h + 'px');
    if (h > 0 && ui.modal) ensureFieldVisible();
  }
  function ensureFieldVisible() {
    setTimeout(function () {
      var el = document.activeElement;
      if (!el || !el.closest || !el.closest('.sheet')) return;
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    }, 90);
  }
  function initKeyboard() {
    // Fallback browser: visualViewport (Chrome Android menyusut saat keyboard muncul)
    if (window.visualViewport) {
      var vv = window.visualViewport;
      var onVv = function () {
        if (kbState.native) return;
        var kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        setKb(kb > 80 ? kb : 0);
      };
      vv.addEventListener('resize', onVv);
      vv.addEventListener('scroll', onVv);
    }
    // Native (Capacitor): tinggi keyboard akurat dari plugin Keyboard
    var cap = window.Capacitor;
    if (cap && cap.Plugins && cap.Plugins.Keyboard) {
      var KB = cap.Plugins.Keyboard;
      try {
        if (KB.setResizeMode) KB.setResizeMode({ mode: 'none' }).catch(function () {});
        var applyKb = function (info) {
          var k = info && info.keyboardHeight ? info.keyboardHeight : 0;
          // Bila WebView sudah mengecil sendiri (adjustResize), jangan geser sheet dua kali
          setKb(viewportShrunk() ? 0 : k);
        };
        var onShow = function (info) {
          kbState.native = true;
          applyKb(info);
          setTimeout(function () { applyKb(info); }, 120);
          setTimeout(function () { applyKb(info); }, 350);
        };
        var onHide = function () { kbState.native = true; setKb(0); };
        KB.addListener('keyboardWillShow', onShow);
        KB.addListener('keyboardDidShow', onShow);
        KB.addListener('keyboardWillHide', onHide);
        KB.addListener('keyboardDidHide', onHide);
      } catch (e) { console.warn('keyboard plugin', e); }
    }
    document.addEventListener('focusin', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('.sheet') && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) ensureFieldVisible();
    });
    // jaga tinggi acuan viewport saat keyboard tertutup
    window.addEventListener('resize', function () {
      if (!viewportShrunk() && window.innerHeight > kbState.baseH) kbState.baseH = window.innerHeight;
      if (!viewportShrunk() && kbState.height > 0 && kbState.native) setKb(0);
      if (ui.modal) ensureFieldVisible();
    });
  }

  // ---------- init ----------
  function init() {
    S = load();
    if (!location.hash) location.hash = '#/home';
    window.addEventListener('hashchange', function () { closeModal(); render(); });
    window.addEventListener('scroll', function () {
      var tb = document.querySelector('.topbar');
      if (tb) tb.classList.toggle('scrolled', window.scrollY > 4);
    }, { passive: true });
    initKeyboard();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
