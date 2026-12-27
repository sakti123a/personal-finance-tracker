# Personal Finance Tracker — Checkpoint v0.7 (Implementasi v1.0.0)

- **Tanggal:** 28 Desember 2026
- **Versi dokumen:** 0.7
- **Status:** v1.0.0 dibangun, diuji, dan di-push
- **Repo:** <https://github.com/sakti123a/personal-finance-tracker> (private)
- **Dokumen acuan:** `docs/PRD_v1.0_Konsolidasi.md` (PRD v1.0)
- **Kelanjutan dari:** Checkpoint v0.6 (PD-001…PD-057, tahap "Financial Accounts" belum dibahas)

---

## 1. Keputusan yang ditetapkan pada sesi ini

Lihat PRD v1.0 §6: **D-049…D-063** dan **PD-058**. Intinya:

- Jenis akun tetap 4; akun/kategori/pot hanya diarsipkan (tidak dihapus).
- Semua peringatan in-app (banner dashboard + toast), tanpa notifikasi sistem.
- Penyimpanan: satu state JSON di penyimpanan lokal WebView; tanpa PIN/enkripsi di v1.
- Format backup `saldo-backup` schema 1; CSV transaksi ber-ID; merge import union-by-ID.
- Implementasi: satu file HTML vanilla JS + Capacitor 7; APK dibangun GitHub Actions.
- Refund mengurangi expense bersih di periode tanggal refund (D-057).
- Saldo boleh negatif; dana likuid `max(0, total kas)` (D-058).
- Writeoff/reopen: tanpa arus kas, wajib alasan, dapat di-void (D-059).
- Bunga/admin/denda dicatat sebagai transaksi Pengeluaran terpisah (D-060).
- Akun sumber alokasi pot hanya informatif; tarik pot membebaskan alokasi (D-061).
- Mode Bagian Saya/Seluruh Tagihan = atribut penanda, tanpa pembagian otomatis (D-062).
- Nominal bulat rupiah (D-063); validasi edit mengecualikan transaksi itu sendiri (PD-058).

Pertanyaan Financial Accounts yang belum terjawab di v0.6 kini terselesaikan lewat D-049, D-050, D-053, D-058.

## 2. Yang dibangun

| Artefak | Lokasi | Keterangan |
|---|---|---|
| Inti domain | `src/core.js` | Saldo turunan, efek kas 16 tipe transaksi, pot & soft allocation, utang/piutang, peringatan, laporan bulanan, CSV, backup, merge |
| UI | `src/app.js`, `src/styles.css`, `src/index.template.html` | 15 view + modal bottom-sheet, hash router, vanilla JS |
| Bundle siap pakai | `offline/saldo.html` | ±166 KB satu file, tanpa dependency eksternal |
| Test logika | `tests/core.test.mjs` | 29 uji `node --test`, semua lulus |
| Kemasan Android | `mobile/` | Capacitor 7, `id.saldo.app`, plugin Filesystem+Share, ikon & splash teal |
| Pipeline APK | `.github/workflows/android.yml` | push `main` → artifact `saldo-debug-apk`; tag `v*` → GitHub Release + APK |
| Dokumen | `docs/PRD_v1.0_Konsolidasi.md`, `docs/CHECKPOINT_v0.7.md` | PRD final + checkpoint ini |

### Fitur yang berjalan (sesuai PRD §7)
Dashboard, transaksi 16 tipe (pemasukan, pengeluaran, transfer, audit, piutang/pinjamkan, terima piutang, utang, bayar utang, PayLater beli/bayar, alokasi/tarik pot, alokasi saldo gabungan, refund, writeoff, reopen), edit/void/restore, akun & saldo awal & audit multi-akun, pot dengan Dana Darurat bawaan + soft allocation + shortfall, utang/piutang dengan cicilan & riwayat & jatuh tempo & multi-pihak, peringatan pengeluaran harian/mingguan/bulanan, laporan bulanan dinamis + pembanding + insight, export CSV rentang tanggal, backup JSON, import dengan tinjauan & deteksi duplikat, log aktivitas append-only + pencarian + filter + export CSV, pengaturan.

## 3. Bukti verifikasi

**Unit test** (`node --test tests/*.test.mjs`): 29 lulus, 0 gagal. Mencakup: saldo per tipe transaksi, transaksi tanpa akun, saldo awal bukan income, alokasi saldo gabungan, transfer, PayLater beli & bayar, pinjaman, piutang + cicilan multi-pihak, validasi kelebihan bayar, refund & batasnya, audit & selisih nol, soft allocation/shortfall, tarik pot berlebih, peringatan harian/mingguan (mulai Senin)/bulanan + hitung ulang saat void, void/report, laporan dinamis saat transaksi bulan lalu diedit, PayLater masuk warning, validasi tanggal/kategori/transfer, writeoff + revert, koreksi pokok vs pembayaran, validasi edit terhadap diri sendiri, refund edit, CSV range + parse balik, backup/merge/dedupe, jatuh tempo H-7, normalizeState idempoten.

**Uji E2E lewat browser** (halaman dilayani lokal, interaksi DOM nyata):
- Buat akun dengan saldo awal Rp1.000.000 → kas Rp1.000.000.
- Buat kategori inline di form transaksi → pengeluaran Rp25.000 → kas Rp975.000.
- Pemasukan Rp500.000 (kategori inline) → akun kedua "Bank", transfer Rp100.000 → total kas Rp1.475.000.
- PayLater Rp120.000 (Shopee) → utang Rp120.000, kas tetap; bayar Rp50.000 dari Bank → sisa Rp70.000, kas turun.
- Alokasi pot Rp200.000 → dana teralokasi Rp200.000, kas tetap; buat pot "Dana KKN" target Rp600.000.
- Audit Tunai selisih −Rp5.000 → saldo menyesuaikan, tidak masuk laporan.
- Refund Rp5.000 dari expense asal, edit expense 25.000→30.000, void refund (laporan berubah) lalu restore → keduanya tercatat di log dengan alasan.
- Piutang Rp100.000 dengan dua pihak (Ani, Budi), cicilan Rp40.000, writeoff Rp30.000, edit jatuh tempo/ nama.
- Import backup perangkat kedua: +2 transaksi, 8 dilewati (ID sama), 1 potensi duplikat ditampilkan; konfirmasi → data masuk, log import tercatat.
- Semua view (home, txs, pots, debts, report, settings, accounts, categories, warn, data, log, about, detail) dirender tanpa error JavaScript (`window.__errs` kosong).

**Build Android**: workflow GitHub Actions dijalankan pada push `main`; hasil APK dilampirkan pada release `v1.0.0` di halaman Releases repo.

## 4. Catatan implementasi & jebakan yang ditemukan

1. Validasi transaksi untuk `lend/borrow/paylater_purchase` harus melihat catatan utang yang baru dibuat — record sementara dimasukkan dulu ke state, dibatalkan bila validasi gagal.
2. Input tanggal jatuh tempo/target pot harus bebas tanggal masa depan; atribut `max=today` hanya untuk tanggal transaksi (kalau tidak, tombol Simpan diblokir validasi HTML tanpa pesan).
3. Pilihan akun default pada form PayLater/Writeoff/Reopen/Tarik pot harus di-null-kan — sebelumnya akun ikut tersimpan padahal tidak ada dampak kas.
4. Form modal memakai satu `<form>` pembungkus body+footer agar tombol submit di footer memicu submit form.
5. `amountField` butuh nama field eksplisit (`amount`/`opening`/`goal`) karena dipakai di beberapa modal.

## 5. Batas yang diketahui

Lihat README §"Batas yang diketahui": hanya Android APK debug/self-signed, IDR saja, tanpa grafik, tanpa PIN/enkripsi, tanpa transaksi berulang/lampiran/sinkronisasi cloud, mode utang hanya penanda, bunga/admin terpisah, ekspor APK via Dokumen+Share.

## 6. Langkah berikutnya (usulan)

1. Pasang APK `saldo-v1.0.0.apk` di HP, coba alur nyata: buat akun & kategori, catat transaksi harian, alokasi pot, utang/piutang, dan uji export/import antar-HP.
2. Kumpulkan umpan balik penggunaan 1–2 minggu sebelum menambah fitur (grafik, PIN, bunga otomatis, dll).
3. Bila lolos: naikkan versi (tag `v1.1.0`), tambah grafik laporan & PIN/enkripsi.

**Checkpoint v0.7:** implementasi v1.0.0 selesai, terverifikasi, dan tersedia di repo + release APK.
