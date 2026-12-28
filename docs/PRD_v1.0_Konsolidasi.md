# Personal Finance Tracker — PRD v1.0 (Konsolidasi)

- **Dokumen:** PRD (konsolidasi final sesi discovery + implementasi v1.0)
- **Versi:** 1.0
- **Status:** Implemented (v1.0.0, repo `sakti123a/personal-finance-tracker`)
- **Diperbarui:** 28 Desember 2026
- **Platform:** Android (APK via Capacitor 7), web offline satu-file
- **Pendekatan:** Local-first, tanpa server, satu database lokal per perangkat
- **Mata uang:** IDR (jumlah rupiah bulat)
- **Dokumen asal:** PRD 0.1 + Checkpoint v0.6 (D-001…D-048, PD-001…PD-057), dilanjutkan keputusan D-049…D-063 di bawah

Dokumen ini adalah sumber kebenaran produk. Keputusan bernomor `D-` = keputusan produk/arsitektur; `PD-` = keputusan detail dari sesi sebelumnya (tetap berlaku).

---

## 1. Ringkasan

Aplikasi mobile pribadi untuk mencatat pemasukan, pengeluaran, transfer, audit saldo, utang/piutang/PayLater, pengalokasian ke pot tabungan virtual, peringatan batas pengeluaran, laporan bulanan dinamis, pertukaran data antarperangkat berbasis file, dan log aktivitas append-only.

Nama produk: **Saldo**. App ID: `id.saldo.app`.

## 2. Platform & teknis (D-056)

| Aspek | Keputusan |
|---|---|
| Klien | Satu file HTML mandiri (vanilla JS, tanpa dependency, tanpa build toolchain selain inline) |
| Kemasan Android | Capacitor 7, plugin `@capacitor/filesystem` + `@capacitor/share` untuk ekspor file |
| Penyimpanan | Satu state JSON di penyimpanan lokal WebView (`localStorage`, kunci `saldo.state.v1`) — D-053 |
| Backend | Tidak ada. Tidak ada sinkronisasi cloud (D-008, D-009) |
| APK | GitHub Actions (Node 22, Java 21, Gradle 8.11): push `main` → artifact, tag `v*` → release |
| Test | `node --test`: 29 uji logika domain (core.js) |

## 3. Model data (entitas)

- **meta**: `app`, `schema` (1), `deviceId`, `createdAt`, `updatedAt`.
- **settings**: `poolOpening` (saldo awal gabungan), `warn.{daily,weekly,monthly}.{on,limit}`.
- **accounts**: `id, name, type (cash|bank|ewallet|other), opening, archived, createdAt`.
- **categories**: `id, name, type (income|expense), archived, createdAt`.
- **pots**: `id, name, goal, targetDate, isEmergency, archived, createdAt` (Dana Darurat `pot_emergency` selalu ada).
- **debts**: `id, kind (debt|receivable), subtype (loan|paylater|lend), party, amount (pokok), dueDate, note, mode (mine|group), parties[], archived, createdAt, updatedAt`.
- **transactions** (satu-satunya sumber kebenaran saldo):
  `id, type, date (YYYY-MM-DD), time?, amount, accountId?, toAccountId?, categoryId?, potId?, debtId?, partyId?, refundOf?, target?/prev? (audit), status (posted|voided), voidReason?, voidNote?, voidedAt?, reason? (writeoff/reopen), note?, desc?, createdAt, updatedAt, deviceId`.
- **activity** (append-only): `id, ts, action (create|update|void|restore|import|export), entityType, entityId, summary, before?, after?, changed[], reason?, note?, deviceId`.

Saldo **tidak pernah disimpan** — selalu dihitung: `saldo = saldo awal + Σ efek kas transaksi aktif`.

## 4. Aturan keuangan inti (ledger)

| Tipe transaksi | Efek kas | Efek lain | Laporan |
|---|---|---|---|
| `income` | + akun/tanpa akun | — | Pemasukan |
| `expense` | − akun/tanpa akun | — | Pengeluaran + Expense Warning |
| `paylater_purchase` | 0 | Utang PayLater +amount; kategori wajib | Pengeluaran + Expense Warning (D-035) |
| `transfer` | − sumber, + tujuan (sumber/tujuan boleh akun atau "Tanpa akun"; saldo sumber harus cukup) | — | Bukan income/expense/warning (D-029, D-064) |
| `audit` | ± selisih (target − saldo aplikasi) | simpan `target`,`prev` | Dikecualikan (D-022/D-024) |
| `lend` | − akun | Piutang +amount | Bukan expense (D-031) |
| `receivable_payment` | + akun (wajib akun) | Piutang −amount; opsional pihak pembayar | Bukan income (D-032, PD-047) |
| `borrow` | + akun | Utang +amount | Bukan income (D-033) |
| `debt_payment` | − akun (wajib akun) | Utang pokok −amount | Bukan expense (D-034) |
| `paylater_payment` | − akun (wajib akun) | Utang PayLater −amount | Bukan expense lagi (D-035) |
| `pot_allocate` | 0 (virtual) | Pot +amount; akun sumber hanya informatif | Bukan pemasukan/pengeluaran (D-010, PD-002) |
| `pot_withdraw` | 0 | Pot −amount | idem |
| `pool_alloc` | − saldo gabungan, + akun | — | Bukan income/expense (D-021) |
| `refund` | + akun | Terhubung `refundOf` ke expense asal | Pengeluaran bersih −amount (PD-004) |
| `writeoff` | 0 | Utang/piutang −amount; alasan wajib | Tidak masuk laporan arus (PD-051) |
| `reopen` | 0 | Pokok utang/piutang +amount; alasan wajib | idem (PD-057) |

Turunan: `Total Kas = pool + Σ saldo akun`; `Aset = Kas + Σ sisa piutang`; `Kewajiban = Σ sisa utang (termasuk PayLater)`; `Net Worth = Aset − Kewajiban`. Pot tidak menambah aset.

## 5. Aturan per modul

### 5.1 Akun & saldo
- Jenis akun: tunai, bank, e-wallet, lainnya (D-049). Saldo awal per akun + saldo awal gabungan `poolOpening`; keduanya bukan pemasukan (D-020).
- Transaksi tanpa akun selalu boleh (D-019). "Tanpa akun" diperlakukan setara akun biasa: tampil sejajar akun lain, bisa dituju/dari transfer, dan bisa diaudit. Fitur `pool_alloc` ("Alokasikan saldo") dihapus (D-064).
- Akun tidak dihapus, hanya diarsipkan (D-050). Saldo negatif diizinkan (D-058).
- Audit: masukkan saldo aktual → selisih dihitung otomatis, bisa satu atau banyak akun/saldo gabungan per sesi, boleh diedit/dihapus-void dengan jejak log (D-022…D-026, D-030).

### 5.2 Transaksi
- Kategori wajib (D-023), tanpa kategori bawaan (D-017); kategori bisa dibuat inline di form (FR-062). Kategori bertipe pemasukan/pengeluaran (PD-032).
- Form: nominal, kategori, akun, tanggal, waktu opsional, catatan, deskripsi (FR-061, D-018, PD-028, PD-033).
- Tanggal wajib, tidak boleh masa depan (PD-028, PD-034); waktu opsional tidak pernah diisi otomatis dari `createdAt` (PD-028).
- Simpan langsung `posted`, tanpa draft (PD-009). Posted tidak bisa dihapus permanen (PD-010) — koreksi via Edit, pembatalan via Void.
- Edit yang diizinkan: nominal, akun, kategori, tanggal, waktu, catatan, deskripsi, akun transfer, pihak, relasi (selama valid), pokok catatan utang/piutang pembentuk (PD-027…PD-049). Jenis transaksi & mata uang tidak dapat diubah (PD-029, PD-043).
- Void: wajib alasan (+catatan opsional), efek dihitung ulang otomatis, restore kapan saja dengan alasan (PD-005…PD-008, PD-011…PD-018).
- Refund: tidak boleh melebihi expense asal, tidak mendahului tanggal asal, mengurangi expense bersih pada periode tanggal refund (PD-004, PD-037, D-057).

### 5.3 Pot tabungan
- Dana Darurat default, pengisian opsional (D-004, FR-033/FR-034).
- Pot tujuan dengan target nominal & tanggal target (FR-035/FR-036); alokasi virtual lintas akun (D-010, PD-002).
- Soft allocation (D-011): pengeluaran tetap boleh membuat dana tersedia < total alokasi; tampilkan `Allocation Shortfall = max(0, alokasi − dana likuid)`; pot tidak dipotong otomatis. `Eligible liquid funds = max(0, total kas)` (D-058).
- Tarik pot tidak boleh melebihi saldo pot.

### 5.4 Utang & piutang
- Utang: satu pemberi pinjaman (D-048); dua masukan: pinjaman uang (`borrow`) & PayLater (`paylater_purchase`); pembayaran sebagian/penuh dengan akun terdaftar, satu akun per pembayaran (PD-053, PD-054).
- Piutang: satu atau banyak pihak pembayar (D-045…D-047), nominal kewajiban per pihak opsional, identitas pembayar dicatat per pembayaran.
- Jatuh tempo opsional (PD-055); pengingat H-7/H-3/H-1 in-app di dashboard (D-038, D-052), otomatis berhenti saat lunas (D-040) dan mengikuti tanggal terbaru (PD-050).
- Riwayat pembayaran lengkap (tanggal, nominal, sisa), bisa diedit/void dengan hitung ulang (D-043, D-044).
- Hapuskan sebagian (writeoff) & buka kembali (reopen) dengan alasan, tanpa arus kas, dapat dibatalkan (PD-051, PD-052, PD-057).
- Koreksi pokok ditolak bila lebih kecil dari total dibayar/dihapuskan (PD-047, PD-048).
- Mode "Bagian Saya" (default) vs "Seluruh Tagihan" disimpan sebagai penanda `mode`; tidak membagi nominal otomatis (PD-045, PD-046; D-062).
- Bunga/biaya admin/denda = transaksi `expense` terpisah (D-036); akun/uang mengikuti aturan kas biasa.

### 5.5 Peringatan pengeluaran
- Batas agregat seluruh kategori; periode harian, mingguan (Senin–Minggu), bulanan; tiap periode bisa on/off independen; nominal diatur pengguna (D-012…D-014, FR-040…FR-044).
- Total = Σ expense + Σ paylater_purchase − Σ refund pada rentang periode (D-057).
- Ditampilkan in-app saat transaksi melewati batas dan di dashboard; dihitung ulang tiap perubahan (D-015, D-016, PD-001).

### 5.6 Laporan & insight
- Laporan bulanan dihitung ulang dari data transaksi terkini (D-005) — bukan snapshot.
- Isi: pemasukan, pengeluaran, sisa; pembanding bulan sebelumnya + persentase; kategori; insight kalimat; aktivitas lain (pot, utang, piutang, PayLater, refund, audit).
- Insight dashboard: rasio sisa pemasukan, peringatan batas, shortfall pot, jatuh tempo, kategori terbesar.

### 5.7 Data & konsolidasi (D-054, D-055)
- Export CSV transaksi dengan rentang tanggal; kolom: `id;tanggal;waktu;jenis;status;nominal;akun;akun_tujuan;kategori;pot;pihak;catatan;deskripsi;void_alasan;dibuat;entitas_terkait;alasan`; UTF-8 BOM, pemisah `;`, siap Excel/Sheets.
- Backup JSON: `{format:"saldo-backup", schema:1, exportedAt, exportedBy, data:{…state}}` — memuat semua relasi + deviceId.
- Import: validasi struktur; tinjauan (jumlah baru/dilewati per entitas); potensi duplikat = tanggal+jenis+nominal sama dengan ID berbeda; konfirmasi; merge union-by-ID (data lokal tidak ditimpa); aktivitas import dicatat.
- Karena posted tidak pernah dihapus, tidak diperlukan tombstone; penghapusan hanya via void yang tersinkron sebagai status entitas.

### 5.8 Log aktivitas (PD-019…PD-026)
- Append-only, tidak bisa diedit/dihapus pengguna; satu halaman khusus; cari + filter tindakan; ekspor CSV.
- Mencatat create/update/void/restore/import/export untuk transaksi, akun, kategori, pot, utang/piutang, pengaturan; `before`/`after` + daftar field berubah + alasan + catatan + deviceId.
- Aktivitas pasif (melihat, mencari) tidak dicatat.

## 6. Keputusan baru sesi ini

| ID | Keputusan | Status |
|---|---|---|
| D-049 | Jenis akun tetap: tunai, bank, e-wallet, lainnya; satu akun satu mata uang IDR; multi-mata uang di luar scope v1. | Confirmed |
| D-050 | Akun, kategori, pot tidak dihapus — hanya diarsipkan; arsip tidak muncul di pilihan transaksi baru, riwayat tetap tampil. | Confirmed |
| D-051 | `time` opsional (HH:MM) tersimpan terpisah dari tanggal; tidak pernah diturunkan dari `createdAt`. | Confirmed |
| D-052 | Seluruh peringatan (batas pengeluaran, jatuh tempo, shortfall pot) hanya in-app (banner dashboard + toast); tanpa notifikasi sistem. Pengingat jatuh tempo tampil bila sisa ≤ 7 hari atau sudah lewat. | Confirmed |
| D-053 | Penyimpanan v1: satu state JSON di `localStorage` WebView; tanpa PIN/enkripsi aplikasi (batas keamanan = kunci perangkat); backup file disarankan. | Confirmed |
| D-054 | Format backup `saldo-backup` schema 1 + CSV transaksi ber-ID; keduanya adalah jalur resmi backup & konsolidasi. | Confirmed |
| D-055 | Merge import: union-by-ID, lokal menang untuk ID sama, potensi duplikat ditandai namun tetap diimpor setelah tinjauan; tanpa penimpaan otomatis. | Confirmed |
| D-056 | Implementasi: satu file HTML vanilla JS; APK Capacitor 7 (`id.saldo.app`); build APK via GitHub Actions; plugin Filesystem+Share untuk ekspor. | Confirmed |
| D-057 | Refund mengurangi expense bersih pada periode tanggal refund; tidak boleh mendahului tanggal expense asal. | Confirmed |
| D-058 | Saldo akun boleh negatif (tidak ada pemblokiran overdraft). Dana likuid = `max(0, total kas)`; saldo awal dihitung bagian dari kas. | Confirmed |
| D-059 | Writeoff/reopen tidak menghasilkan arus kas, wajib alasan, dapat di-void, tidak masuk laporan pemasukan/pengeluaran. | Confirmed |
| D-060 | Biaya bunga/admin/denda tidak dijadikan field otomatis pada form pembayaran; pengguna mencatatnya sebagai transaksi Pengeluaran terpisah. | Confirmed |
| D-061 | Akun sumber alokasi pot hanya informatif (virtual); penarikan pot membebaskan alokasi, bukan memindahkan uang. | Confirmed |
| D-062 | Mode Bagian Saya / Seluruh Tagihan adalah atribut catatan untuk panduan pengguna; aplikasi tidak menghitung pembagian otomatis. | Confirmed |
| D-063 | Semua nominal bilangan bulat rupiah; input non-digit diabaikan. | Confirmed |
| PD-058 | Validasi edit memakai state yang mengecualikan transaksi yang sedang diedit (agar tidak bentrok dengan dirinya sendiri). | Confirmed |
| D-064 | "Alokasikan saldo" (`pool_alloc`) dihapus dari UI; "Tanpa akun" diperlakukan sebagai akun biasa sehingga perpindahan uang memakai Transfer. Transfer boleh dari/ke "Tanpa akun" dan wajib saldo sumber cukup (ditolak bila melebihi saldo sumber; data `pool_alloc` lama tetap tervalidasi). Label "Saldo gabungan (tanpa akun)" diganti "Tanpa akun". | Confirmed |

## 7. Status implementasi

| Modul | Status |
|---|---|
| Dashboard (total kas, utang, piutang, net worth, akun, pot, insight, banner) | Selesai |
| Transaksi (16 tipe, form dinamis, edit, void, restore, filter/cari) | Selesai |
| Akun (CRUD+arsip, saldo awal, saldo gabungan, alokasi saldo, audit) | Selesai |
| Pot (default dana darurat, CRUD+arsip, alokasi/tarik, soft allocation, riwayat) | Selesai |
| Utang/piutang/PayLater (buat, bayar, riwayat, writeoff, reopen, edit, arsip, jatuh tempo) | Selesai |
| Peringatan pengeluaran (harian/mingguan/bulanan, agregat, hitung ulang) | Selesai |
| Laporan bulanan dinamis + pembanding + insight + export CSV bulan | Selesai |
| Data (CSV range, backup JSON, import dengan tinjauan & dedupe) | Selesai |
| Log aktivitas (cari, filter, detail before/after, export CSV) | Selesai |
| APK Android + ikon/splash + pipeline GitHub Actions | Selesai |

## 8. Backlog / belum dibuat

1. Grafik visual (pie/line) di dashboard & laporan.
2. PIN/biometrik + enkripsi database; auto-lock.
3. Multi-mata uang & transfer lintas mata uang.
4. Field otomatis bunga/admin/denda di form pembayaran utang.
5. Pembagian nominal per pihak (share) untuk piutang multi-pihak.
6. Target/anggaran per kategori (saat ini sengaja di luar scope, D-012/D-013).
7. Ekspor PDF laporan bulanan.
8. Pencarian global & filter rentang tanggal di daftar transaksi.
9. Enkripsi/kompresi backup, verifikasi checksum.
10. Notifikasi sistem (opsional, bila ingin keluar dari PD-001).
