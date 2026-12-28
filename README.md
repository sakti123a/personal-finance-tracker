# Saldo — Personal Finance Tracker

Aplikasi keuangan pribadi **lokal-first** untuk Android. Semua data tersimpan di HP (tanpa server, tanpa akun, tanpa internet). Satu file HTML mandiri (`offline/saldo.html`) dibungkus Capacitor menjadi APK.

Repo: <https://github.com/sakti123a/personal-finance-tracker>

## Fitur

- **Kas & akun**: tunai, bank, e-wallet, lainnya; saldo awal per akun; "Tanpa akun" (uang yang belum terikat akun) diperlakukan setara akun — total semua akun = Tanpa akun + seluruh akun; audit saldo (input saldo aktual, selisih dihitung otomatis).
- **Transaksi**: pemasukan, pengeluaran, transfer (termasuk dari/ke "Tanpa akun"; saldo sumber harus cukup), audit, refund (terhubung ke pengeluaran asal, mengurangi expense bersih).
- **Pot tabungan**: Dana Darurat bawaan (opsional diisi), pot untuk tujuan/target/tanggal, alokasi virtual (tidak mengubah kas), soft allocation + peringatan shortfall, riwayat alokasi/tarik.
- **Utang & piutang**: pinjaman uang (kas ±), PayLater (expense + utang tanpa potong kas; bayar potong kas + utang), cicilan/parsial, riwayat pembayaran, multi-pihak pembayar untuk piutang, jatuh tempo + pengingat H-7/H-3/H-1 di dashboard, hapuskan sebagian (writeoff), buka kembali, arsip.
- **Peringatan pengeluaran**: batas harian/mingguan (Senin–Minggu)/bulanan atas total gabungan, bisa dinyalakan terpisah, muncul in-app saat transaksi melewati batas, dihitung ulang saat edit/void.
- **Laporan bulanan dinamis**: pemasukan, pengeluaran, sisa, perbandingan bulan lalu, per kategori, insight, aktivitas lain (utang, piutang, pot, PayLater, refund, audit). Dihitung dari transaksi terkini — edit transaksi bulan lama langsung mengubah laporan.
- **Edit / Void / Restore**: transaksi **posted tidak bisa dihapus permanen**. Edit untuk koreksi detail; Void dengan alasan untuk membatalkan pencatatan (riwayat tetap ada); Restore kapan saja dengan alasan.
- **Data**: export CSV transaksi dengan rentang tanggal (siap Excel/Sheets), backup JSON lengkap, import dengan validasi + tinjauan sebelum konfirmasi + deteksi duplikat (ID sama dilewati; tanggal+jenis+nominal sama dengan ID berbeda ditandai "mirip").
- **Log aktivitas**: append-only, mencatat create/update/void/restore/import/export dengan nilai sebelum–sesudah, alasan, catatan, waktu, dan ID perangkat; bisa dicari, difilter, dan diekspor CSV.

## Pakai

**Di HP:** pasang APK dari [release terbaru](https://github.com/sakti123a/personal-finance-tracker/releases/latest) (`saldo-vX.Y.Z.apk`). Ikon berlabel "Saldo".

**Di browser/desktop:** buka `offline/saldo.html`.

**Konsolidasi dua HP:** HP A → Pengaturan → Data & Backup → Backup JSON → kirim file ke HP B → HP B → Data & Backup → Import → tinjau → konfirmasi. Data dengan ID sama dilewati; potensi duplikat ditampilkan dulu.

## Development

```bash
node scripts/build.mjs      # src/* → offline/saldo.html (satu file)
node --test tests/*.test.mjs # 29 uji logika (core)
```

Struktur:

```
src/
  core.js                 logika domain murni (saldo, pot, utang, warning, laporan, csv, merge)
  app.js                  UI vanilla JS (view, form, modal, event delegation)
  styles.css
  index.template.html
scripts/build.mjs         inline semua → offline/saldo.html
tests/core.test.mjs       node --test
mobile/                   Capacitor 7 (id.saldo.app), plugin Filesystem + Share
.github/workflows/android.yml  build APK di GitHub Actions (push main = artifact; tag v* = release)
```

Android lokal:

```bash
cd mobile && npm install
npm run sync        # copy offline/saldo.html ke www + cap sync
npm run assets      # gambar ulang ikon & splash
```

APK dibangun GitHub Actions (Java 21, Gradle 8.11): push ke `main` menghasilkan artifact `saldo-debug-apk`; push tag `v*` membuat release dengan APK terlampir.

## Keputusan penting

- **Satu file HTML** — mudah diaudit, tidak ada build toolchain, jalan di WebView Capacitor.
- **Saldo diturunkan dari transaksi** (opening balance + efek transaksi), tidak pernah disimpan sebagai angka. Edit/void otomatis konsisten di saldo, laporan, peringatan.
- **Posting langsung** — tidak ada draft; koreksi lewat Edit, pembatalan lewat Void (bukan hapus).
- **Tanpa akun = akun biasa** — fitur "Alokasikan saldo" dihapus; memindahkan uang antara "Tanpa akun" dan akun memakai Transfer (sumber harus punya saldo cukup).
- **ID unik global** per entitas (`tx_…`, `acc_…`) + `deviceId` untuk konsolidasi file.
- **Void bukan tombstone** — karena posted tidak pernah dihapus, relasi tidak butuh aturan hapus bertingkat.
- **Mata uang IDR saja** (v1); modul lintas mata uang belum ada.
- **Tanpa PIN/enkripsi aplikasi** — batas keamanan = kunci layar perangkat; backup file disarankan.

## Batas yang diketahui (v1.0)

- Hanya Android (APK debug/self-signed, bukan Play Store).
- IDR saja; tidak ada konversi mata uang.
- Tidak ada grafik pie/line — dashboard memakai kartu angka, progress bar, dan insight kalimat.
- Tidak ada budgeting per kategori / amplop (keputusan produk: cukup batas agregat + perencanaan di spreadsheet).
- Tidak ada transaksi berulang, lampiran/struk, atau sinkronisasi cloud.
- Mode "Bagian Saya / Seluruh Tagihan" disimpan sebagai penanda; aplikasi tidak membagi nominal otomatis.
- Bunga/admin/denda dicatat sebagai transaksi Pengeluaran terpisah (bukan field otomatis di form pembayaran).
- Ekspor di APK menulis ke folder Dokumen lalu membuka menu Bagikan; di browser memakai unduhan biasa.
