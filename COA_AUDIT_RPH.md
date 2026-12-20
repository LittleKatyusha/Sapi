# Audit Akuntansi RPH

Tanggal audit: 2026-12-20. Audit statis lintas controller RPH, service jurnal, mapping COA, report Neraca/Laba Rugi, dan test terkait. Tidak ada perubahan kode pada audit ini.

## Ringkasan

- 52/52 controller ditemukan di `app/Http/Controllers/Api/RPH` dicocokkan ke checklist dan ditelaah per slice: inventory, finance, sales/returns, slaughter dan analytics oleh beberapa agen.
- Semua 5 setting RPH lokal yang diperiksa memakai `inventory_method=perpetual`. Source default memetakan COA persediaan ke akun tipe Aset, penjualan ke Pendapatan, dan HPP ke Beban; ini memetakan ke Neraca/Laba Rugi menurut `AccountingReportService`.
- Ini **bukan bukti semua transaksi RPH patuh perpetual**. Risiko utama: RPH purchase/receipt, retur, konversi sapi menjadi hasil potong, karkas/boning/kulit parsial, Qurban, slaughter opname/loss, transfer, dan sebagian cross-office flow belum lulus integration tests.
- Temuan adalah risiko kode dengan efek akuntansi yang dapat diturunkan dari posting/stock flow; bukan rekonsiliasi saldo aktual. Data DB yang dibaca adalah lokal dummy dan tidak dijadikan dasar koreksi histori.

## Aturan Perpetual dan Report

- Pembelian hewan/vendor: `Dr 1110 Persediaan Hewan / Cr 2110 Utang Vendor`; penerimaan feedmil/OVK dari HO: debit aset persediaan yang sesuai dan kredit `2120 Utang HO`.
- Penjualan RPH: revenue/AR/cash dipost sesuai jenis usaha; barang yang keluar perlu `Dr 5000 HPP / Cr COA persediaan` sebesar biaya tercatat yang benar-benar dilepas.
- Biaya pakan/pemeliharaan, kematian, susut dan opname harus memakai akun Beban yang sesuai serta COA aset persediaan sumber.
- Laba Rugi hanya mengagregasi COA bertipe `Pendapatan`/`Beban` (`AccountingReportService.php:692-695`). Template gross sales memuat `4000, 4130, 4140, 4150, 4120`; COGS `5000, 6110, 6111, 6112`; operating expense memuat antara lain `7900` (`:653-689`). `6113` tidak masuk COGS; bila type Beban, masuk operating expense dinamis. `6200` adalah retired bucket; histori bermutasi masih dapat masuk expense dinamis.
- Neraca mengambil COA bertipe aset/kewajiban/modal dan aggregate GL; keberadaan mapping bukan bukti jurnal dibuat atau nilainya tepat.
- Mapping default source: 1110 hewan, 1120 feedmil, 1130 OVK, 1140 hasil potong, 1160 konsentrat, 1210 piutang RPH, 1220 piutang pedagang, 2110 vendor, 2120 HO, 4130 jasa RPH, 4140 penjualan eksternal peternakan, 4150 internal, 5000 HPP.
- Runtime mapping database tidak diverifikasi penuh secara aman untuk semua settings; query pada local DB menampilkan key COA aktif, tetapi agen audit tidak membaca DB remote `.env`. Jangan menyamakan hasil source/default dengan seluruh setting deployed.

## Temuan Prioritas

### P0/P1 Akuntansi Persediaan dan HPP

1. **Konversi sapi 1110 ke hasil potong 1140 belum ditemukan di jalur potong biasa.** `PotongSapiRphController` menyimpan batch/hasil dan sinkron stok operasional; tidak ditemukan jurnal konversi nilai. Tanpa transfer biaya GL ekuivalen, saldo 1110 bisa tetap utuh sementara 1140 dijual/dikreditkan.
2. **Karkas/boning/kulit menghitung HPP berdasarkan `hpp` hewan sumber, bukan layer biaya produk keluar.** Karkas `PenjualanKarkasController.php:94-107`; boning `PenjualanBoningController.php:44-62`; kulit `PenjualanKulitController.php:38-51`. Penjualan parsial dapat mengambil HPP penuh per hewan pada invoice pertama atau mengulanginya; stok dan laba kotor salah.
3. **Alokasi nilai karkas/boning/kulit dan susut belum didefinisikan end-to-end.** Operasional menyimpan berat/layer dan beberapa nilai alokasi; belum terbukti satu invariants yang merekonsiliasi biaya sapi sumber = nilai semua produk tersisa/terjual + loss yang diakui. Jangan pilih metode alokasi secara spekulatif.
4. **Retur Sapi Utuh/DOKA tidak memulihkan nilai persediaan/HPP.** Return controllers memanggil `postSalesReturn()` tanpa `hpp` (`ReturnPenjualanSapiUtuhController.php:570-583`; DOKA `:502-515`). Return sapi kini menolak detail tanpa perubahan karena HPP source per hewan belum dapat dipulihkan aman. Return Doka menolak detail duplikat/lintas-invoice dan mensyaratkan source journal posted; HPP retur tetap belum diposting. Ini guard mencegah jurnal salah, belum penyelesaian accounting return.
5. **Penjualan Qurban GL tidak memiliki owner aktif yang terbukti.** `route:list` mendapati route Qurban mengarah ke `QurbanController`; method `PenjualanQurbanController` yang mem-post sales invoice tidak punya route aktif. QurbanController menyimpan `total_harga`/payment type 11 dan menghubungkan sapi ke RPH tetapi tidak mem-post invoice GL. Settlement PaymentRph hanya mem-post payment, bukan initial invoice. Ini dapat meninggalkan RPH payable/HO receivable/revenue tanpa invoice journal. Lifecycle guard Qurban dan key relasi retur diperbaiki, tetapi owner GL belum diputuskan.
6. **Potong paksa sapi regular/Qurban mengubah status/snapshot modal tanpa posting atau reversal GL yang ditemukan.** `PotongPaksaSapiRphController.php:161-194,236-268,313-324`; qurban `PotongPaksaQurbanController.php:193-223`. Perlu aturan: hasil tetap persediaan vs write-off, biaya per keluaran, susut, edit/delete. Estimasi harga jual bukan basis biaya.
7. **Slaughter batch/reconciliation menyimpan loss, timbang dan varians operasional tanpa nilai/jurnal GL yang ditemukan.** `SlaughterBatchController/Service`; inventory reconciliation memodifikasi saldo operasional/kartu stok tetapi tidak mem-post jurnal atau valuation GL. Opname approved lain yang melewati `OpnameService` berbeda, jangan anggap menutup gap ini.

### P1/P2 Purchase, Settlement, dan Valuation

8. **Pembelian hewan/vendor bisa mengkredit utang ke pihak yang salah.** `PembelianRphController::store/update` memvalidasi `id_pemasok` sebagai office, sementara `vendorCounterparty()` mencarinya sebagai Supplier (`:377,582,992-1043`). Cocokkan foreign key, vendor AP subledger dan PaymentRph jenis 3.
9. **Receipt khusus Feedmil/OVK tidak membuat payment subledger/tagihan.** `PenerimaanFeedmilRphController.php:201-235`; OVK `:201-235` mem-post persediaan/utang HO tetapi tidak membuat `TrPembayaran` seperti PembelianRphController. GL AP dapat tidak punya settlement route standar.
10. **Lock sebelum transaksi di receipt Feedmil/OVK.** `lockForUpdate()` dipanggil sebelum `DB::transaction()` (`:153-168`), sehingga concurrency protection tidak mencakup keseluruhan validasi/konsumsi FIFO.
11. **Pencerminan receipt/pembayaran HO dapat gagal diam-diam.** Controller konsentrat/OVK RPH menangkap exception posting sisi HO lalu hanya log warning. Satu sisi GL/subledger dapat sukses sementara sisi lawan tidak.
12. **UUID idempotency suffix pada posting payment intercompany.** Replay dapat membuat event jurnal berbeda karena key baru setiap kali; cek reversal/retry harus deterministic.
13. **Return arithmetic mencampur credit note dengan refund.** Return Sapi Utuh/DOKA mengubah outstanding/payment fields; pengembalian barang tidak membuktikan kas direfund. Pisahkan credit note, AR, refund kas/bank, dan customer credit.
14. **Biaya Karkas mengirim seluruh total tagihan (produk+potong+delivery) ke DPP penjualan.** `PenjualanKarkasController.php:1106-1121`; service kreditkan DPP ke akun revenue. Biaya potong/delivery perlu klasifikasi pendapatan jasa/reimbursement berdasarkan kontrak/principal-agent.
15. **Pemakaian pakan/konsentrat/OVK** sebagian memiliki jurnal usage/COGS; metode layer, nilai batch, transaksi cancel dan duplicate protection harus konsisten. Pakan non-konsentrat hanya endpoint mutasi legacy yang pensiun 410; route read/recipe tetap aktif, replacement mutasi ada di Stok Sapi/Doka/Qurban tetapi posting biaya di replacement perlu diaudit.

### P1/P2 Stok dan Cross-Office Integrity

16. **Qurban potong paksa/kematian** tidak scope ternak dan pengganti ke RPH sesi/lock konsisten; dapat mutasi sapi RPH lain atau race.
17. **Pemakaian OVK dan pakan konsentrat per sapi** beberapa lookup tidak scope ke `id_rph`; id yang dapat ditebak bisa mengubah pemakaian stok kantor lain.
18. **Pemberian pakan cancel** berisiko double restore pada cancel paralel; availability check ada sebelum transaksi dan restoration tidak selalu dibatasi saldo awal.
19. **Inventory reconciliation slaughter finalize dapat replay.** verify/finalize tidak memeriksa adjustment sudah dipost; pengulangan dapat menambah/mengurangi stok berkali-kali. Selisih keluar lebih besar dari saldo memakai `max(...,0)` untuk saldo tetapi ledger mencatat penuh.
20. **Inventory reconciliation/slaughter batch/alerts/shift closing** sejumlah show/verify/resolve/reopen menerima ID tanpa scope office; role permission middleware bukan ownership check record. Risiko data cross-RPH dan mutasi batch/alert/shift.
21. **Jenis stock reconciliation DOKA/KARKAS diterima endpoint namun service hanya menangani BONING/KULIT**, berpotensi verifikasi tanpa penyesuaian jenis yang diminta.
22. **Potong paksa/kematian Qurban** update status ketersediaan tanpa lock serta delete tidak selalu memastikan relasi/scope; perlu regression tests concurrency dan kantor.

### P2/P3 Laporan Operasional/Perimeter

23. Persediaan OVK report menghitung jumlah baris (`SUM(... THEN 1)`) bukan field kuantitas; batch multi-unit menghasilkan mutasi masuk/keluar salah di report.
24. `DofRphController`, `PenawaranPenjualanController`, `HutangRphController`, `PiutangRphController`, `ForensicExportController` dan alert/shift mempunyai gap office scope untuk beberapa show/update/export; sebagian read-only/non-GL, tetapi data hutang/merchant atau audit sensitif ikut terdampak.
25. Bahan pembantu update dapat repost journal tanpa reversal terlihat; payment check dapat race dengan delete/update. Pastikan AP payment/biaya journal tidak berganda.
26. `KeuanganBiayaRphAccountingIntegrationTest` gagal 5 kasus sebelum assertion karena shared SQLite fixture tidak memiliki `sys_ms_item_lainlain`; journal expense/update/delete/AP settlement belum terverifikasi runtime oleh test itu.

## Checklist 52 Controller

Audit statis telah dibagi per kelompok dengan file list eksplisit; 52/52 controller tercakup. Status berarti dibaca, bukan seluruh alur lulus runtime.

### Penjualan / retur / Qurban
- [x] `PenjualanKarkasController.php`
- [x] `PenjualanDokaUtuhController.php`
- [x] `PenjualanBoningController.php`
- [x] `PenjualanQurbanController.php` (class tidak diroute sebagai endpoint aktif)
- [x] `PenjualanKulitController.php`
- [x] `PenjualanSapiUtuhController.php`
- [x] `ReturnPenjualanSapiUtuhController.php`
- [x] `ReturnPenjualanDokaUtuhController.php`
- [x] `QurbanController.php`

### Pembelian / payment / AP / finance
- [x] `PembelianRphController.php`
- [x] `PenerimaanFeedmilRphController.php`
- [x] `PenerimaanOvkRphController.php`
- [x] `PembelianKonsentratRphController.php`
- [x] `PembelianOvkRphController.php`
- [x] `PaymentRphController.php`
- [x] `KeuanganDocumentController.php`
- [x] `PoRphController.php`
- [x] `BahanPembantuRphController.php`
- [x] `BiayaRphController.php`
- [x] `DofRphController.php`
- [x] `HutangRphController.php`
- [x] `PiutangRphController.php`

### Persediaan / opname / event ternak
- [x] `OpnameKonsentratRphController.php`
- [x] `PemberianPakanKonsentratRphController.php`
- [x] `PersediaanPakanRphController.php`
- [x] `PersediaanHasilPotongRphController.php`
- [x] `StokDokaController.php`
- [x] `StokSapiEventDocumentController.php`
- [x] `PersediaanDocumentController.php`
- [x] `PersediaanOvkRphController.php`
- [x] `PemberianOvkSapiRphController.php`
- [x] `PotongPaksaQurbanController.php`
- [x] `PotongPaksaSapiRphController.php`
- [x] `PotongSapiRphController.php`
- [x] `SapiMatiQurbanController.php`
- [x] `SapiMatiRphController.php`
- [x] `PerpindahanTernakRphController.php`

### Finance / master / slaughter / analytics
- [x] `PemeliharaanSapiRphController.php`
- [x] `ForensicExportController.php`
- [x] `RphAlertController.php` (root)
- [x] `RphAnalyticsController.php`
- [x] `KandangRphController.php`
- [x] `PenawaranPenjualanController.php`
- [x] `InventoryReconciliationController.php`
- [x] `RiskScoringController.php`
- [x] `RphAlertController.php` (Slaughter)
- [x] `RphDashboardController.php`
- [x] `RphReportController.php`
- [x] `RphShiftClosingController.php`
- [x] `SlaughterBatchController.php`
- [x] `YieldBaselineController.php`

## Test Evidence dan Gaps (52/52 Controllers Audited)

Test yang ditemukan berhubungan: `PenjualanRphAccountingIntegrationTest`, `PenjualanDokaSapiAccountingIntegrationTest`, `PersediaanAccountingIntegrationTest`, `KeuanganBiayaRphAccountingIntegrationTest`, `PersediaanHasilPotongOpnameTest`, `AccountingIntegrationTest`, `OpnameServiceTest`, `Konsentrat/FullFlowTest`, `Konsentrat/CancelFlowTest`, dokumentasi/PDF tests.

Test dijalankan ulang saat audit: `php artisan test tests/Feature/PenjualanRphAccountingIntegrationTest.php tests/Feature/PenjualanDokaSapiAccountingIntegrationTest.php tests/Feature/PersediaanAccountingIntegrationTest.php` — **8 passed, 39 assertions**. `KeuanganBiayaRphAccountingIntegrationTest` — **5 gagal setup** karena fixture SQLite tidak mempunyai `sys_ms_item_lainlain` sebelum assertion.

Belum membuktikan end-to-end: pembelian/penerimaan RPH dan payment GL; HPP semua enam jenis penjualan; partial output allocation; invoice Qurban live path; returns memulihkan HPP/inventory; potong/slaughter conversion ke GL; potong paksa; nilai opname hasil potong dan slaughter; transfer biaya/GL; Feedmil/OVK mirror atomicity; RPH mapping setiap setting terhadap report output; cross-office mutation race.

## Temuan Tambahan dari Slice Finance/Slaughter

- **P1/P2** `PenerimaanFeedmilRphController` dan `PenerimaanOvkRphController` mem-post Dr inventory/Cr utang HO tanpa membuat `TrPembayaran` tagihan. Perlu dipastikan AP dapat diselesaikan melalui workflow pembayaran yang benar; bila tidak, GL/AP tidak punya subledger settlement normal.
- **P1** Mirror receipt/payment HO di controller konsentrat/OVK dapat gagal dalam `try/catch` yang hanya log warning; transaksi sisi RPH mungkin sukses tanpa jurnal lawan HO. Butuh failure-injection test untuk kedua sisi.
- **P1 — Sebagian diperbaiki, belum terverifikasi:** slaughter reconciliation tetap quantity-only tanpa GL/valuasi. Service kini menolak mass-balance negatif, tetapi finalize belum terbukti aman terhadap partial-ledger replay; office scope belum diverifikasi untuk semua method/entity.
- **P1** Konsentrat Qurban potong paksa/kematian, OVK/pakan per sapi dan beberapa `SlaughterBatch*`, alerts, shift actions tidak menegakkan ownership RPH pada record ID; middleware action permission bukan bukti ownership.
- **P2 — diperbaiki untuk transaksi baru:** mapping `BEBAN_PAKAN_VITAMIN` sebelumnya dimigrasikan ke COA 6150, namun migrasi berikutnya memensiunkan/menggabungkan 6150 ke 6110. Seeder RPH default kini 6110 dan migration `2026_12_21_000003_fix_rph_feed_expense_mapping` mengarahkan tiap setting RPH ke COA Beban 6110; GL historis tidak diubah. `RphMappingReportTest` coverage untuk lima setting RPH.
- `6113` tidak masuk kode COGS template dan tampil di operating expenses; `6112` tetap COGS; `7900` operating expenses.
- **P2** PiutangRph read-only tidak scope office; DOF, PenawaranPenjualan, HutangRph show/pay, forensic export beberapa endpoint kurang office scope. Tidak semuanya GL posting, tetapi menyentuh data/subledger yang mendasari saldo.
- Pakan: `PersediaanPakanRphController` memiliki route GET/report/recipe aktif; mutation `store/update/delete/copyToDate/beriMakan` return 410 dan menunjuk modal Beri Pakan Stok Sapi/Doka/Qurban. Journal timing di replacement belum masuk slice ini.
- Suite RPH terakhir (`RphMappingReportTest`, penjualan sapi utuh, Doka, inventory service): **9 passed/253 assertions**. Mapping test SQLite in-memory memeriksa lima setting (`entitas_id null, 1..4`), COA posting types, 4130/4140 dan 6110/6113 di P&L, serta persediaan di Neraca. Ini menguji seeder/fixture, bukan deployed runtime.
- **Status:** partial HPP layer, return guard/HPP, Boning/Karkas/Kulit reversal sekarang diuji end-to-end pada alur yang dapat dibangun fixture; belum terverifikasi seluruh variasi report/controllers.
- Retur sapi utuh/Doka hanya boleh dipost bila posted HPP akun 5000 cocok total `harga × berat`; HPP dan mapping inventory 1110 dikirim ke return journal. Paid return mempertahankan kas/DP; credit note hanya mengurangi AR belum dibayar; refund kas/bank terpisah.
- Valuasi cut: source pool `harga × berat`, nilai jual titik pisah relatif membagi cost. `RphCutCostLayerService` mengunci FIFO layer dan menulis consumption rows. Boning/Karkas/Kulit kini memakan layer proporsional, menyimpan `hpp_keluar`, restore/reverse saat edit/delete. Karkas partial two-sale/reversal, Boning journal/restore, dan skin attribution memiliki tests.
- Verifikasi terbaru: RPH layer/report/sales suite **17 passed/481 assertions**; tests mencakup Boning HPP 5000/1140+delete restore, Karkas partial two-sale/reversal, skin source consume/restore, report mapping, docs/scope dan inventory. Frontend Jest split valuation payload **1 passed**. Migration applied di disposable DB; no historical backfill.
- Migrations `000001`, `000003`, `000004`, `000005`, `000006`, `000007` applied pada disposable `ternasys_dev` batches 96–98; source-cost, consumption, skin/karkas link dan return HPP snapshot terverifikasi. Unrelated pending migrations tidak dijalankan; tidak ada historical backfill.
- Potong Sapi modal sekarang mewajibkan estimasi harga jual titik pisah per output, menyimpan field saat edit, dan mengirim `estimasi_harga_jual_per_kg`. Jest payload test lulus 1/1. Frontend commit `66d5a17b` sudah push; full build tetap terhalang 215 lint issues repo.
- Migration RPH `000001`, `000003`, `000004`, `000005` telah diterapkan di disposable `ternasys_dev` batch 96; layer tables dan return snapshot columns terverifikasi. Migration unrelated tetap pending, tidak dijalankan. Tidak ada backfill historis. Production deployment perlu promotion migration dan Potong Sapi UI bersama karena API memerlukan estimated split values; perubahan UI itu masih uncommitted milik user.
- Pembelian/receipt guards, tagihan dan scope diperketat; slaughter menolak mass-balance negatif. Tidak semua perubahan memiliki test end-to-end lulus.
- Residual: belum semua edit/refund/return variants dan production RPH runtime mappings dites. Qurban GL invoice owner belum ditentukan; full return-controller test belum selesai.

Jalankan suite setelah test environment diperbaiki. Jangan menafsirkan test dokumen/operasional sebagai bukti GL. Jangan menerapkan perubahan jurnal historis dummy berdasarkan anomali saldo; verifikasi kode transaksi baru dan aturan biaya terlebih dahulu.

## PSAK Costing Interpretation / Open Policy

- Perpetual mengharuskan biaya tercatat persediaan berpindah menjadi beban saat barang terjual/dipakai dan tetap sebagai aset sampai itu terjadi. Freight/cost yang dapat diatribusikan perlu masuk biaya persediaan; costs of conversion perlu dialokasikan ke output dengan konsisten.
- FIFO/weighted-average dapat menjadi formula biaya sesuai sifat persediaan; costing layer harus sama antara kartu stok dan GL. Data harga jual atau markup bukan biaya persediaan/HPP.
- Produk hasil potong/by-products: dasar alokasi (relative sales value, joint-cost, NRV by-product), susut normal/abnormal dan biaya pemrosesan belum terbukti diputuskan di source. Jangan memperbaiki HPP karkas/boning/kulit tanpa aturan biaya dan tes alokasi yang disetujui.
- Return hanya memulihkan stok/HPP sebesar biaya tercatat barang yang kembali; credit note, kas refund dan piutang adalah peristiwa berbeda.
- Penjualan Qurban RPH perlu menentukan owner invoice antar RPH/HO dan titik pengakuan. Jangan menyimpulkan PO/pembayaran sebagai pendapatan atau hutang jurnal.

## Batas Audit

Audit statis; tidak mengubah kode, data maupun migration. Controller-level statements di atas harus diverifikasi dengan feature tests yang memakai route/controller aktif, setting RPH, COA production, GL lines, dan report response. Audit bukan opini kepatuhan formal PSAK/SAK Indonesia; pengakuan pajak, principal/agent, by-products dan biaya abnormal memerlukan akuntan berwenang.
