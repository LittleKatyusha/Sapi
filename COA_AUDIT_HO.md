# Audit Akuntansi Persediaan Modul HO

Tanggal audit: 2026-12-20 (backend `b99a0c8`; semua controller HO dibaca pada audit ini)
Cakupan: controller API `ternasys/app/Http/Controllers/Api/HO`, jurnal perpetual, perpindahan stok, reversal, dan opname. Audit berbasis kode lokal; bukan sertifikasi seluruh data transaksi.

## Ringkasan

- Pemeriksaan DB lokal sebelum pull menunjukkan 8/8 setting `perpetual`; status tersebut berasal dari migration lokal, bukan commit remote `b99a0c8`.
- Migration lokal `2026_12_20_000002` dan `000003` memaksa mapping pembelian HO ke 1110, bertentangan dengan `AccountingMappingSeeder.php` yang memetakan `PEMBELIAN_PERSEDIAAN` HO ke 5000. Dampak harus diperiksa per jenis pembelian.
- HO mengelola persediaan ternak, feedmil, OVK, konsentrat, kulit, dan perlengkapan. Aset tetap, prepaid, dan beban tetap bukan persediaan dagang.
- Opname stok HO tersedia untuk Feedmil, OVK, dan Konsentrat; jurnal koreksi tetap berjalan.
- Temuan berisiko: retur pembelian tidak mengurangi akun persediaan; retur penjualan internal OVK perlu memakai akun persediaan spesifik; transaksi antar entitas perlu tes kegagalan parsial.
- Seluruh 28 controller API HO sudah dicocokkan dengan inventaris dan dibaca, termasuk tiga controller Konsentrat yang agen gagal akses lalu dibaca langsung. Audit statis; bukan validasi semua data runtime.

## Matriks Modul

| Modul HO | Perlakuan yang ditemukan | Opname/reversal | Hasil audit |
|---|---|---|---|
| Pembelian ternak (`PembelianController`) | Posting pembelian ke persediaan hewan; pembayaran terpisah | Header edit membalik/repost; hapus membalik | Temuan: detail update tidak repost jurnal; foreign detail PID bisa dipindah ke header lain; detail delete melewati guard stok terpakai; header delete dereferensi missing row; nilai invoice/payment composition perlu cocokkan |
| Penjualan ternak (`PenjualanController`) | Jurnal penjualan menyertakan HPP `total_harga_beli` | Edit/hapus/batal mengubah stok/jurnal | Temuan: update lock sebelum transaction; missing-row delete/cancel meninggalkan transaction terbuka; restore batch menghapus linkage batch parsial; payment method menerima nilai selain cash/bank |
| Penjualan HO ke RPH (`PenjualanDokaSapiController`) | HO Dr piutang / Cr penjualan, Dr HPP / Cr persediaan; RPH membuat jurnal pembelian | Approval membungkus jurnal HO/RPH dalam satu DB transaction | Atomicity DB terkonfirmasi; semantik nilai `harga`/`hpp` tetap perlu dicocokkan dengan detail sumber |
| Pembelian Feedmil (`Feedmil/PembelianFeedmilController`) | Dr persediaan feedmil / Cr hutang vendor | Create/cancel transactional; cancel cek stok terpakai | Temuan: edit/detail delete bisa melewati ledger, guard pemakaian, dan repost; detail lookup tidak dibatasi purchase; request create tidak idempotent |
| Pembelian OVK (`Ovk/PembelianOvkController`) | Dr persediaan OVK / Cr hutang vendor | Hapus membalik invoice; opname tersedia | Temuan: detail CRUD tidak sync journal/total; delete missing header dereference; request detail bisa menarget header tak terkait; create/update value belum direkonsiliasi |
| Produksi konsentrat (`Konsentrat/ResepKonsentratHoController`) | FIFO mengurangi feedmil; Dr konsentrat / Cr feedmil | Create/cancel transactional | Dibaca langsung penuh; HPP dibagi `stok_awal_kg` request, yield/waste belum direkonsiliasi; cancel guard sebelum transaction |
| Penjualan konsentrat HO (`Konsentrat/PenjualanKonsentratHoController`) | FIFO kurangi stok resep; HO sales/HPP, RPH purchase bila internal | Create/cancel transactional | Dibaca langsung penuh; cancel check sebelum transaction tanpa lock, store fallback office, tidak request-idempotent |
| Opname Feedmil/OVK/Konsentrat | Selisih mengubah stok dan akun persediaan spesifik | Feedmil/OVK journal mapping spesifik; konsentrat mewarisi base controller | Temuan scope office bergantung route/role; setting hilang dapat menyetujui tanpa GL |
| Pembelian kulit (`Kulit/PembelianKulitController`) | Dr hasil potong / Cr hutang vendor | Header update/delete journal paths | Temuan: delete missing header dereference; nilai mungkin double-count jika `biaya_total` sudah termasuk biaya tambahan; update repost tanpa reversal; detail PID lintas header |
| Pembelian lain-lain (`LainLain/PembelianLainLainController`) | Akun dari kategori: aset, beban, prepaid, perlengkapan | Delete reverse; header edit reverse/repost jurnal | Temuan: edit tidak resync stock/prepaid/fixed-asset; detail delete tidak syncJournal; total terbayar dapat melebihi invoice setelah edit |
| Beban biaya (`LainLain/PembelianBebanBiayaController`) | Beban/Prive, prepaid; perlengkapan 118x sinkron ke kartu stok | Hapus reverse jurnal/stok | Temuan: edit postJournal UUID baru tanpa reverse; stock/prepaid lama dapat tertinggal saat COA berubah |
| Bahan pembantu (`LainLain/PembelianBahanPembantuController`) | Dr beban lain-lain / Cr hutang | Hapus reversal | Temuan: update post ulang UUID tanpa reverse; delete dapat meninggalkan payment header |
| Payment/Penerimaan HO | Pelunasan hutang/piutang | Update/delete reversal event | Temuan: payment detail pindah parent tidak hitung ulang kedua total; delete tidak reset settlement date; bulk status bypass jurnal; receipt check sebelum transaction |
| Pengajuan biaya | Create/update pengajuan, approve pembayaran via kas/bank | Delete approve controller hanya reversal jurnal | Temuan: approve retry berpotensi menggandakan pembayaran+jurnal; delete tidak membersihkan payment row; generic update/delete tidak koreksi jurnal |
| Hutang/piutang vendor/cabang | Query dan ringkasan | Read-only | Qurban `purchase_type=11` salah label vendor; jumlah cabang summary dapat kurang karena max dua sumber |
| Pengeluaran HO | Query/list/export/summary | Read-only | Ringkasan nominal status partial berbeda dengan cabang non-HO |
| Feedmill keuangan | Query kartu pembayaran | Read-only | Aggregates memasukkan soft-deleted payment/detail rows |
| Transfer bank/deposit | Mutasi Kas/Bank saja | Edit/hapus reversal | Deposit tanpa validasi kas cukup; file MinIO tidak ikut transaksi DB |
| Opname Feedmil/OVK | Penyesuaian langsung dan workflow hitung-verifikasi-setujui | Mapping COA spesifik tersedia | Temuan: scope office workflow bergantung middleware; service lookup hanya pubid dan dapat fallback ke office lain |
| Stok Feedmil/OVK | Query saldo operasional dan status opname | Opname terpisah | Cabang non-HO membaca/menghitung seluruh stok tanpa filter office; dampak bergantung route access |
| Eartag | CRUD tautan eartag ke detail pembelian | Tidak membuat jurnal langsung | Temuan: operasi/list tidak memeriksa ownership office; duplicate assignment race tanpa row lock/unique constraint yang terlihat |

## Temuan Audit Awal (Historis)

Bagian ini merekam kondisi sebelum perbaikan. Jangan baca sebagai status terkini bila bertentangan dengan `Status Perbaikan 2026-12-20`. Temuan yang belum selesai secara eksplisit tercantum di butir “Masih perlu ditangani” pada bagian status perbaikan.

### Tinggi: Retur pembelian tidak mengurangi persediaan

`ternasys/app/Services/Accounting/TransactionJournalService.php:597-609` mencatat retur pembelian dengan kredit akun retur/pajak, tidak mengkredit akun persediaan. Pada perpetual, nilai stok bisa tertinggal lebih tinggi setelah barang dikembalikan. Berlaku untuk setiap modul HO yang memakai `postPurchaseReturn`.

### Tinggi: Edit detail pembelian ternak tidak repost jurnal

`ternasys/app/Http/Controllers/Api/HO/PembelianController.php:800-815` mengubah detail melalui `updatePembelianDetail()` tanpa reversal/repost. Header update melakukan reversal dan posting ulang (`:1321-1331`). Jika detail mengubah biaya, GL persediaan berpotensi tertinggal.

### Sedang: Update detail pembayaran tidak hitung ulang total/status

`ternasys/app/Http/Controllers/Api/HO/Payment/PaymentHOController.php:808-820` membalik dan mem-post ulang jurnal detail, tetapi tidak memperbarui total terbayar/status header. Jalur hapus justru menghitung ulang keduanya (`:859-891`).

### Tinggi: Edit pembelian beban dapat menggandakan jurnal

`PembelianBebanBiayaController.php:278-282` dan `PembelianBahanPembantuController.php:282-286` memanggil `postJournal()` pada update. Kedua helper memakai UUID idempotency baru; jalur update tidak terlihat membalik jurnal terdahulu. Dampak: beban/hutang dapat ter-post dua kali.

### Tinggi: Edit subledger pembelian lain-lain tidak disinkronkan

`PembelianLainLainController.php:554-569` hanya reverse/repost jurnal saat edit. Sinkron stok perlengkapan, prepaid, dan aset terjadi di `:534-545`, tidak dipanggil untuk rekonsiliasi nilai lama pada edit. Detail delete juga tidak memanggil `syncJournal()` (`:425-440`).

### Tinggi: Pembelian Feedmil/OVK detail CRUD melewati konsistensi

Feedmil detail sync/delete (`PembelianFeedmilController.php:778-837, 416-423`) tidak selalu mengubah stock ledger atau repost invoice, bahkan detail PID tidak dibatasi purchase. OVK detail CRUD (`PembelianOvkController.php:619-633`) tidak sinkronkan invoice/payment totals atau jurnal. Header delete OVK menyentuh `$data->id` sebelum null guard (`:245-257`).

### Tinggi: Cancel penjualan OVK/konsentrat dapat race

Penjualan OVK cek status sebelum transaksi (`PenjualanOvkHoController.php:425-435`) lalu restore FIFO dan reverse jurnal di transaksi. Penjualan konsentrat juga load `is_cancel=0` sebelum transaction (`PenjualanKonsentratHoController.php:499-511`). Tanpa lock/recheck, dua cancel paralel dapat restore stok/reverse dua kali.

### Sedang: Penjualan eksternal konsentrat dapat memakai office dari request/fallback

`PenjualanKonsentratHoController.php:155-171` menerima `id_office` request atau fallback ke office pertama bernama Feedmill/HO/1. Pastikan middleware membatasi target; jika tidak, user dapat memengaruhi office stok/FIFO yang dipakai.

### Sedang: Pembelian kulit berisiko biaya jurnal ganda dan update tidak reversal

`PembelianKulitController.php:325-335` menjumlah `biaya_total + biaya_lain + biaya_truk`; pembayaran memakai formula serupa. Update memanggil posting lagi tanpa reverse (`:248-250`), detail update tidak sync total. Dampak biaya ganda bergantung definisi `biaya_total`.

### Sedang: Approval pengeluaran biaya langsung mencatat pelunasan

Kas dan bank mengubah status pengajuan dan membuat payment lunas serta jurnal saat approve (`PengeluaranPengajuanBiayaKasController.php:145-155, 349-360`; versi bank `:145-155, 350-360`). Jika approval bukan bukti pembayaran aktual, ini dapat mengakui kas keluar terlalu dini atau menyebabkan pembayaran ganda.

### Sedang: Penerimaan dapat overshoot tagihan bersamaan

`PenerimaanHOController.php:569-594` menghitung sisa sebelum membuka transaksi dan tidak mengunci parent payment. Request paralel bisa sama-sama lolos validasi saldo lalu menambah total melebihi tagihan.

### Sedang: Pengajuan biaya umum dapat meninggalkan jurnal/payment

`PengajuanBiayaController.php:181-235` update/delete pengajuan tanpa reversal/repost. Delete approval kas/bank hanya membalik jurnal namun tidak membersihkan `TrPembayaran` (`PengeluaranPengajuanBiayaKasController.php:205-217`, bank path setara). Bila pengajuan sudah disetujui, subledger pembayaran dapat orphan.

### Sedang: Deposit bank tidak mengikat file ke rollback DB

`TrBankDepositController.php:115-147, 164-206` melakukan upload MinIO dalam transaksi DB; rollback DB tidak menghapus object. Delete menghapus file sebelum reversal (`:223-238`), sehingga kegagalan sesudahnya dapat menghilangkan bukti pembayaran.

### Sedang: Hutang/piutang dan Feedmill summary dapat salah

`HutangVendorController.php:27-34, 141-147` tidak memetakan supplier bagi `purchase_type=11` (Qurban). `PiutangCabangController.php:95-105, 377-411` menghitung jumlah cabang dengan `max()` dua kelompok, bukan union. Feedmill aggregates memasukkan soft-deleted header/detail (`FeedmillKeuanganController.php:490-515, 567-610`).

### Sedang: Stok/Eartag tidak memvalidasi scope di controller

Feedmil/OVK stock API branch non-HO mengambil semua office (`StokFeedmilHoController.php:26-50`, `StokOvkHoController.php:26-53`; summary `:88-96`, `:91-99`). `EartagController.php:26-35, 64-69, 98-119, 144-153` tidak membatasi office/ownership; perlu pastikan middleware.

### Tinggi: Opname dapat lintas-office bila middleware tidak membatasi

Opname Feedmil/OVK mengambil office dari request user/fallback (`OpnameFeedmilController.php:114-124`, `OpnameOvkController.php:114-124`); workflow actions hanya mengirim pubid ke service (`:161-224`). Service lookup berdasarkan pubid saja (`OpnameService.php:430-435, 472-477`) dan resolver stock dapat fallback ke office lain (`:341-349`). Konfirmasi permission route diperlukan; service tidak menegakkan office scope sendiri.

### Sedang: Opname kematian/bobot dapat approved tanpa jurnal

`OpnameService.php:509-530` membuat jurnal shrinkage hanya bila setting ditemukan; jika tidak, proses tetap dapat menyetujui opname dan menyimpan tanpa journal ID. Ini memisahkan stok operasional dari GL.

### Sedang: Opname konsentrat mengikuti otoritas role tanpa scope service

`BaseOpnameKonsentratController.php:23-35, 64-72, 141-152` menghilangkan filter office untuk role `404`, dan `guardWorkflow()` default no-op (`:43-47, 203-213`). Validasi lebih lanjut perlu memastikan role itu memang otoritas global; service workflow tidak membatasi office sendiri.

### Sedang: OVK pembelian detail CRUD dapat mengubah header tanpa jurnal

`PembelianOvkController.php:277-285` detail delete memperbarui jumlah dan soft-delete detail, tetapi tidak reverse/repost jurnal. Update detail membuat row dari `id_pembelian` request tanpa ownership check (`:568-577, 619-631`).

### Sedang: Resep konsentrat cancel guard di luar transaksi

`ResepKonsentratHoController.php:305-324` membaca stok dan mengecek belum terjual sebelum memulai transaksi. Penjualan bersamaan dapat mengubah `total_jumlah` di antara guard dan reversal/restock; perlu lock/recheck di transaksi.

### Sedang: Daftar stok dan eartag kurang scope

StokFeedmil/OVK query semua baris di branch non-HO (`StokFeedmilHoController.php:26-50`, `StokOvkHoController.php:26-53`), termasuk summary count (`:88-96`, `:91-99`). `EartagController.php:26-35, 64-69, 98-119, 144-153` tidak memeriksa ownership office; perlu verifikasi middleware.

### Tinggi: Pembatalan opname memulihkan batch tanpa memeriksa transaksi sesudahnya

`OpnameService.php:2590-2598` reversal opname arah `KELUAR` menambah qty dan mengaktifkan batch, tanpa mengecek apakah batch sudah dikonsumsi/dikeluarkan setelah opname. Membatalkan opname lama dapat menambah stok operasional berlebih.

### Tinggi: Approval opname konsentrat RPH tidak membatasi batch ke RPH sesi

`OpnameService.php:1250-1252` memilih `sys_tr_stok_konsentrat_rph` hanya dari `id_ref_row`; scope `id_office`/`id_rph` sesi tidak ikut query. ID batch yang mismatch berisiko mengubah stok RPH lain.

### Tinggi: Hapus eartag dapat membebaskan tag yang masih dipakai

`EartagController.php:147-152` mengubah `used_status=0` tanpa memeriksa status sapi atau relasi aktif lain. Tag dapat kembali tersedia saat masih terikat pada ternak yang telah diproses.

### Sedang: Validasi pembelian OVK dipulangkan sebagai HTTP 500

`PembelianOvkController.php:432-460` melempar exception validasi yang ditangkap `store()` sebagai 500 (`:192-194`). Input salah dilaporkan sebagai kegagalan server.

### Sedang: Pembayaran biaya kas/bank diakui pada tahap approval

Approval kas/bank langsung menetapkan status disetujui, membuat payment lunas, dan posting jurnal (`PengeluaranPengajuanBiayaKasController.php:145-155, 349-360`; bank `PengeluaranPengajuanBiayaBankController.php:145-155, 350-360`). Bila approval bukan bukti pembayaran aktual, saldo kas/bank dan hutang akan salah waktu.

### Sedang: Akun generik pada retur penjualan

`ternasys/app/Services/Accounting/TransactionJournalService.php:467-469` mendebit mapping persediaan generik; jurnal penjualan mendukung `persediaan_mapping` khusus (`:353-355`). Retur penjualan internal OVK berpotensi memulihkan nilai ke akun salah. Untuk retur penjualan ternak RPH, pastikan controller membawa biaya sumber dan mapping persediaan hewan; perlu audit lanjutan RPH.

### Sedang: Pembelian lain-lain perlu klasifikasi stok eksplisit

`ternasys/app/Http/Controllers/Api/HO/LainLain/PembelianLainLainController.php:483-545` memilih akun menurut kategori; hanya perlengkapan 118x disinkron ke kartu stok. Ini mencegah aset tetap/beban masuk persediaan, tetapi tidak otomatis menjadikan barang tahan lama sebagai stok. Validitas bergantung pada klasifikasi master.

### Sedang: Transaksi antar entitas perlu bukti atomik

Penjualan OVK/konsentrat membuat jurnal HO dan RPH terpisah; PO ternak approval sudah satu DB transaction. Jalur OVK/konsentrat tetap perlu test kegagalan parsial.

### Sedang: Histori COA tidak direklasifikasi saat setting jadi perpetual

Migration `ternasys/database/migrations/2026_12_20_000002_restore_perpetual_inventory_all_entities.php:11-21` mengubah setting dan mapping pembelian baru, tetapi tidak mereklasifikasi jurnal lama yang sebelumnya masuk akun pembelian `5000`. Neraca/COGS historis dapat tetap memakai klasifikasi periodik. Migration `...000003_fix_perpetual_purchase_inventory_mappings.php` mengulang mapping dan redundan.

### Rendah: Perhitungan HPP periodik masih ada di laporan

`AccountingReportService.php:786-795` tetap memiliki cabang periodik. Semua setting lokal telah dipindahkan ke perpetual, namun entitas periodik yang dibuat/diubah kemudian tetap akan memakai cabang lama.

### Sedang: Period-end service tidak menolak setting perpetual

`InventoryPeriodEndService::post()` tidak memvalidasi metode inventory. Meski UI period-end dihapus, pemanggilan API/service langsung masih dapat mem-post jurnal period-end untuk setting perpetual.

### Sedang: Migration mapping tidak mereklasifikasi jurnal lama

Migration lokal 20/12 hanya mengubah setting dan mapping transaksi baru; jurnal periode lama yang memakai akun pembelian `5000` tidak direklasifikasi. Historical COA dan laporan dapat mencampur klasifikasi periodik/perpetual.

## Opname

- Opname feedmil/OVK/konsentrat dicatat oleh controller khusus dan `App\Services\HO\OpnameService`.
- Opname ternak/bobot menggunakan jurnal selisih bobot; aset tetap menggunakan alur opname aset dan COA aset, bukan COA persediaan.
- Ada cabang `OpnameService::postOpnameJournal` yang menyimpan nilai opname tetapi hanya menulis warning dan tidak menjurnal bila setting akuntansi tidak ditemukan (`ternasys/app/Services/HO/OpnameService.php:1480-1489`). Ini harus dimonitor; persetujuan opname tetap dapat menghasilkan perubahan stok operasional tanpa perubahan GL.
- Pembelian Feedmil/OVK dan penjualan OVK memakai transaksi DB untuk stok dan jurnal; jalur setting opname yang hilang tetap dapat melewati GL.
- Laporan rekonsiliasi menggunakan opname approved/posted untuk sebagian sumber dan fallback ke GL bila query opname gagal (`AccountingReportService.php:852-895, 902-936`); hasil fallback dapat tampak normal meski opname tak terbaca.
- Validasi setting/mapping berasal dari migration dan working tree lokal; commit remote `b99a0c8` sendiri hanya menyentuh perlindungan struktur COA, bukan perpetual/opname.
- Rangkuman finance HO menunjukkan hutang vendor tidak melabeli `purchase_type=11` (Qurban) (`HutangVendorController.php:27-34, 141-147`); Feedmill finance aggregate dapat memasukkan detail/header soft-deleted (`FeedmillKeuanganController.php:490-515, 567-610`).
- Jangan menjalankan period-end persediaan untuk entitas perpetual. Opname tetap dipakai untuk koreksi kuantitas/nilai selisih.

## Cakupan Tes

### Checklist Controller (28/28)

- [x] `PembelianController.php`
- [x] `PenjualanController.php`
- [x] `TrBankDepositController.php`
- [x] `EartagController.php`
- [x] `Feedmil/FeedmillKeuanganController.php`
- [x] `Feedmil/OpnameFeedmilController.php`
- [x] `Feedmil/PembelianFeedmilController.php`
- [x] `HutangPiutang/HutangVendorController.php`
- [x] `HutangPiutang/PiutangCabangController.php`
- [x] `Konsentrat/OpnameKonsentratHoController.php` (inherited base controller turut ditelusuri)
- [x] `Konsentrat/PenjualanKonsentratHoController.php` (dibaca langsung)
- [x] `Konsentrat/ResepKonsentratHoController.php` (dibaca langsung)
- [x] `Kulit/PembelianKulitController.php`
- [x] `LainLain/PembelianBahanPembantuController.php`
- [x] `LainLain/PembelianBebanBiayaController.php`
- [x] `LainLain/PembelianLainLainController.php`
- [x] `Ovk/OpnameOvkController.php`
- [x] `Ovk/PembelianOvkController.php`
- [x] `Ovk/PenjualanOvkHoController.php`
- [x] `Payment/PaymentHOController.php`
- [x] `Payment/PenerimaanHOController.php`
- [x] `Payment/PengeluaranController.php`
- [x] `PengajuanBiaya/PengajuanBiayaController.php`
- [x] `PengajuanBiaya/PengeluaranPengajuanBiayaBankController.php`
- [x] `PengajuanBiaya/PengeluaranPengajuanBiayaKasController.php`
- [x] `Penjualan/PenjualanDokaSapiController.php`
- [x] `Stok/StokFeedmilHoController.php`
- [x] `Stok/StokOvkHoController.php`

Test tersedia: `tests/Feature/PembelianAccountingIntegrationTest.php`, `PenjualanDokaSapiAccountingIntegrationTest.php`, `AccountingIntegrationTest.php`, `PersediaanAccountingIntegrationTest.php`, `AnimalExpenseCoaCertificationTest.php`, `AccountingCycleRegressionTest.php`, `tests/Unit/OpnameServiceTest.php`, `tests/Feature/Konsentrat/{FullFlowTest,CancelFlowTest}.php`, dan `ExternalPenjualanKonsentratTest.php`. Tidak ditemukan tes office-scope opname/eartag, payment-detail/bulk status, approval biaya retry, atau seluruh controller CRUD/cancel. PHPUnit tidak dijalankan: executable tidak tersedia; `php artisan test` hanya mengembalikan wrapper.

## Tindak Lanjut Awal (Historis)

1. Perbaiki `postPurchaseReturn` agar memakai akun persediaan sumber pada perpetual.
2. Ubah retur penjualan agar membawa `persediaan_mapping` asal.
3. Tambahkan test Feature controller HO untuk pembelian/retur, OVK dua entitas, resep FIFO, opname, edit, dan cancel.
4. Rekonsiliasi mapping HO 1110 vs 5000 dan dampak jurnal historis; mapping baru tidak mengubah jurnal lama.
5. Tambahkan guard service period-end agar menolak setting perpetual.

## Status Terkini Setelah Perbaikan 2026-12-20

Dokumen ini mencakup perubahan dari beberapa sesi. Baris Git “36 modified + 4 untracked” terakhir mencakup semua perubahan setelah push sebelumnya; jumlah file berbeda dari 36 karena angka awal berasal dari status sebelum perubahan PSAK/report tests.

- Pembelian ternak, kulit, bahan pembantu, dan beban biaya: update menggunakan idempotency suffix berbasis hitungan reversal; detail PID dibatasi ke header terkait; jurnal disinkronkan setelah detail berubah.
- Retur pembelian pada perpetual: service menerima HPP untuk debit HPP dan kredit persediaan; metode periodik tidak mem-post komponen perpetual tersebut. Belum ditemukan controller HO yang memanggil service retur ini; integrasi caller dan nominal HPP tetap terbuka.
- Feedmil/OVK: detail dibatasi parent; validasi OVK 422; pembatalan melindungi payment detail; jurnal/stock update disinkronkan. OVK header+detail diposting sekali dari outer update; detail-only delete/update reverse lalu repost dengan suffix dari reversal count.
- Penjualan ternak/OVK/konsentrat dan resep: lock transaksi ditambahkan pada approval/cancel dan pemulihan stok; sebagian race serta office fallback ditangani.
- Payment: parent totals/status/settlement date dihitung ulang; penerimaan mengunci parent dan rollback pada nominal berlebih; approval kas/bank dibuat idempoten.
- Opname/eartag: office scope diperketat; jurnal wajib tersedia untuk adjustment; cancel ditolak bila batch sudah dipakai; tag tidak dilepas jika masih ada pemasangan lain. Global role 404 tetap by-design; feed/OVK stock read role lain dibatasi.
- Masih perlu ditangani: validasi mapping COA dan historical journal backfill. Office global (role 404) tetap bypass-by-design; role lain kini dibatasi pada read stok Feedmil/OVK. Eartag master tidak mempunyai kolom ownership office, jadi delete hanya mengunci assignment dan mengecek relasi lain.
- `reverseEvent()` kini strict untuk call bertipe; mismatch mengembalikan null dan tidak membalik event lain. Call tanpa tipe mempertahankan fallback legacy. Regression test typed/legacy: 3 passed, 11 assertions.
- Validasi costing terakhir: suite alignment HO/accounting/laporan **82 passed, 645 assertions**, mencakup freight kapitalisasi, HPP sapi utuh/Doka berbasis biaya beli, payment, mapping, dan opname. Test mapping Beban Lain-lain tambahan **1 passed/6 assertions**, memverifikasi akun 7900 pada baris operating expense Laba Rugi. Full Feature+Unit setelah costing: **290 passed, 244 failed (1.943 assertions)**; kegagalan fixture/migration lintas modul (permission schema, timezone migration, pedagang, duplicate tables), bukan suite fokus HO. Qurban belum punya test khusus; karkas/boning belum punya alokasi hasil potong; OVK detail repost belum punya test khusus.

## Verifikasi Laporan & Mapping Runtime

Pemeriksaan read-only DB lokal, 2026-12-20:

- Semua 8 `sys_acc_settings` bernilai `perpetual`; seluruh mapping yang dipakai di laporan (1110-1160, 5000) menunjuk COA aktif dan posting; tidak ada mapping utama yang hilang per setting.
- Laba Rugi menampilkan komponen HPP (`5000`, `6110`, `6111`, `6112`) karena seluruhnya mempunyai/menghasilkan GL; tidak mengubah rumus ke periodik saat method perpetual.
- Neraca menyajikan akun stok menurut COA aktual. HO menampilkan 1110 dan 1130; RPH Depok menampilkan 1110, 1140, 1160; RPH lain menampilkan akun yang punya GL; Feedmill menampilkan 1110/1120/1130/1160.
- Saldo akun stok yang saat ini ada di GL (agregat semua setting, debit dikurangi kredit): 1110 Rp27.209.862.124,35; 1120 Rp2.251.013.396,30; 1130 Rp51.240.977,00; 1140 minus Rp1.096.903,21; 1160 Rp698.065.747,77. Bukan rekonsiliasi nilai fisik.
- Mapping `PEMBELIAN_RETUR` setiap entitas belum semuanya selaras: setting Feedmill saat ini menunjuk 1110, bukan 1120. Tidak ada HO controller ditemukan memanggil `postPurchaseReturn`; jangan ubah mapping atau backfill hanya berdasarkan pola laporan tanpa bukti transaksi retur.
- Neraca setting HO menampilkan Persediaan Hewan Potong & Qurban (1110) Rp14.058.727.500 dan kelompok bahan Rp51.628.639. RPH Depok menampilkan 1110 Rp13.150.734.624,35, 1140 minus Rp1.096.903,21, 1160 Rp325.840.930. Saldo negatif 1140 perlu rekonsiliasi GL sumber, bukan menyembunyikan akun.

## Batas PSAK & Model Biaya

- Prinsip yang dipakai untuk pengujian: persediaan diakui sebagai aset sebesar biaya yang memenuhi kriteria biaya persediaan; biaya tersebut diakui sebagai beban/HPP saat persediaan terjual/dipakai, dengan nilai tercatat tetap di Neraca sampai itu terjadi. Write-down/kehilangan diakui saat terjadi dan terverifikasi. Penentuan kepatuhan formal PSAK tetap memerlukan penelaahan akuntan berwenang.
- Perpetual konsisten dengan tujuan ini hanya jika semua pembelian persediaan masuk akun aset yang sesuai, biaya langsung yang dapat diatribusikan dikapitalisasi sesuai kebijakan, dan pelepasan/pemakaian memindahkan nilai tercatat ke HPP/beban.
- Biaya pembelian ternak: implementasi kini mem-post DPP 20.000.000 + inbound truck 500.000 ke 1110; `biaya_lain` generik 200.000 tetap expense 6200; Cr hutang Rp20.700.000. Neraca mengakui 1110 sebesar Rp20,5 juta; truck tidak masuk beban 6210. Pembelian integration test 5 passed/37 assertions.
- HPP ternak: UI mengonfirmasi `harga × berat` = biaya beli, `hpp` = harga jual bermarkup. Penjualan sapi utuh/Doka/Qurban sebelumnya menjumlah `hpp`; controller sapi utuh dan Doka telah dikoreksi ke `harga × berat`, regression lulus 2 test/16 assertions. Qurban dikoreksi tetapi belum punya test khusus. Karkas/boning tetap memerlukan alokasi biaya hasil potong.
- Transfer HO→RPH harus membentuk nilai tercatat pada setting RPH sebelum pelepasan RPH mengkredit persediaan. Jika posting pembelian/transfer sisi RPH tidak terjadi, HPP RPH dapat mengkredit saldo persediaan yang belum pernah didebit di RPH.
- Ongkos `OVK` HO→RPH mengubah nilai jual header, sementara HPP tetap nilai biaya batch. Itu benar bila diskon/tambahan murni komersial; tidak benar bila komponen merupakan ongkos yang seharusnya jadi biaya persediaan.
- Laba Rugi mengelompokkan akun pendapatan 4000/4130/4140/4150 sebagai penjualan, 5000/6110/6111/6112 sebagai HPP, dan akun beban lainnya sesuai tipe/nama template. Neraca mengelompokkan COA bertipe Aset seperti 1110-1160 sebagai persediaan.
- Mapping `BEBAN_LAIN_LAIN` ditambahkan ke default HO pada COA `7900` bertipe Beban; `BebanLainLainMappingTest` menyuntik mutasi GL dan memastikan baris 7900 tampil di operating expenses Laba Rugi (1 test/6 assertions).
- `PERSEDIAAN_KONSENTRAT` mengarah ke COA `1160` bertipe Aset, jadi tampil di Neraca. Pelepasan konsentrat harus mendebit HPP/Beban (umumnya 5000), bukan mendebit persediaan; akun 1160 hanya dikredit sebagai nilai tercatat keluar.
- Guard utama yang masih harus dibuktikan transaksi demi transaksi: feedmil, OVK, konsentrat dan hewan harus mengkredit COA aset yang sama dengan akun Neraca; debit HPP harus mencatat biaya terlepas (bukan harga jual). Retur harus membalik biaya persediaan/HPP, bukan sekadar mencatat akun kontra-pembelian tanpa mengurangi aset.
- Karena tidak ada controller HO yang memanggil `postPurchaseReturn`, retur pembelian belum end-to-end terpasang. Mapping COA yang tampil di laporan tidak membuktikan adanya alur retur.
- Jangan mengubah mapping hanya agar nama akun terlihat di laporan. Baris laporan mengikuti tipe COA dan GL; pemetaan transaksi harus ditentukan oleh substansi barang dan metode biaya, lalu diuji dengan jurnal aktual.
