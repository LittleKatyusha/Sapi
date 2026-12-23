# COA yang Tampil di Laporan Keuangan

Dokumentasi ini mencatat COA dan kelompok akun yang dipakai halaman **Laporan Laba Rugi** (`/akuntansi/laba-rugi`) dan **Laporan Neraca** (`/akuntansi/neraca`). Nama akun aktual mengikuti master COA per entitas.

## Laporan Laba Rugi

Rentang tanggal menentukan mutasi yang masuk. Baris template tetap muncul walau nilainya nol; nilai COA lain yang mempunyai mutasi periode juga dapat muncul.

| Kelompok/baris | Kode COA |
| --- | --- |
| Penjualan bruto | 4000, 4130, 4140, 4150 |
| Pendapatan lain | 4100 keuntungan pelepasan aset, 4110 bunga, 4120 sewa kandang |
| Retur penjualan | 4010 |
| Diskon penjualan | 4020 |
| HPP | 5000, 6110, 6111, 6112, 6113 |
| Beban operasional | 6010, 6220, 6231, 6240, 6120, 6160, 6280, 6290, 6270, 6250, 6260, 6292, 6130, 6140, 6410, 6420, 6430, 6510, 6710, 6720, 6730, 6740, 7900, 6291 |
| Beban non-operasional | 7100, 7110, 7220 |
| Beban pajak | 6300 |

Laporan menghitung penjualan neto setelah retur dan diskon, laba kotor setelah HPP, kemudian laba sebelum pajak dan laba bersih. Akun pendapatan/beban yang bermutasi tetapi bukan bagian template tetap dimasukkan ke kelompok pendapatan atau beban sesuai tipe COA.

## Laporan Neraca

Neraca memakai saldo buku besar sampai tanggal laporan. Akun posting aktif dan akun yang masih memiliki mutasi ditampilkan; daftar kode tidak sepenuhnya statis. Baris kelompok di bawah mengikuti klasifikasi COA di backend.

| Kelompok baris | Kode COA / aturan |
| --- | --- |
| Kas dan Setara Kas | Awalan `10` (termasuk COA kas 1010 dan bank 1020, tetap COA terpisah) |
| Persediaan Hewan Potong & Qurban | 1110 |
| Persediaan Hasil Potong (Barang Jadi) | 1140 |
| Persediaan Bahan Baku, Produk Pakan dan OVK | 1120, 1130, 1150, 1160 |
| Perlengkapan Kantor | 1180 |
| Pajak Dibayar di Muka | 1170 |
| Sewa Dibayar di Muka | 1190 |
| Asuransi Dibayar di Muka | 1191 |
| Retribusi Dibayar Dimuka | 1192 |
| Piutang RPH (Intercompany) | 1210 |
| Piutang Pedagang | 1220 |
| Piutang Pendapatan | 1230 |
| Piutang Lain-lain | 1240 |
| Piutang Usaha Lainnya | Awalan `12` selain kode piutang yang dirinci di atas |
| Penyisihan Kerugian Piutang | 1250 |
| Tanah | 1500-1509 |
| Bangunan | 1510 |
| Kendaraan | 1520 |
| Mesin-mesin | 1530 |
| Peralatan Kantor | 1540 |
| Akumulasi Penyusutan Aktiva Tetap | 1600-1699, nama akun mengandung “akumulasi” atau “penyusutan” |
| Aset Tetap Lainnya | Kode `>=1500` yang tidak masuk kelompok aset tetap di atas |
| Aset Lainnya | Aset lain yang tidak terpetakan |
| Utang Usaha | 2110 |
| Hutang HO (Intercompany) | 2120 |
| Pinjaman Jangka Pendek dan Cerukan Bank | 2130 |
| Utang Pajak | 2150 |
| Utang Beban (Akrual) | 2160 |
| Uang Muka Pelanggan/Pendapatan Diterima Di muka | 2170 |
| Utang Lain-lain | 2100-2499 selain kode yang dirinci di atas |
| Utang Bank Jangka Panjang | 2510 |
| Utang Leasing | 2520 |
| Utang Jangka Panjang Lainnya | Kode `>=2500` selain 2510 dan 2520 |
| Kewajiban Lainnya | Kewajiban lain yang tidak terpetakan |
| Modal Awal | 3000 |
| Prive | 3010 |
| Laba Ditahan | 3100 |
| Surplus Revaluasi | 3200 |
| Ekuitas Lainnya | Modal lain yang tidak terpetakan |
| Laba Tahun Lalu (Belum Ditutup) | Hasil perhitungan saldo laba periode sebelumnya |
| Laba Periode Berjalan | Hasil perhitungan laba/rugi sampai tanggal laporan |

## Catatan

- Saldo nol tetap dapat ditampilkan sebagai baris template pada Laba Rugi. Baris Neraca tersedia sebagai kelompok; nominal nol tidak berarti ada COA aktif dengan saldo.
- Detail akun berisi kode, nama COA, dan nilai. Untuk dokumentasi hasil aktual suatu entitas/tanggal, cocokkan dengan respons laporan atau ekspor pada parameter yang sama.
- Neraca menampilkan total aset dibanding total kewajiban dan ekuitas. Akun kontra-aset dan Prive mengurangi total terkait.

## Alur Pengujian FE End-to-End

Gunakan entitas uji, periode terbuka, dan tanggal transaksi yang sama. Jangan input jurnal langsung untuk menggantikan transaksi operasional; tujuannya menguji workflow asli hingga jurnal otomatis. Sebelum mulai, catat saldo awal agar perubahan setiap skenario bisa dibandingkan.

### Persiapan

1. Buka **Akuntansi > Pengaturan Akunting** (`/akuntansi/setting`), pilih entitas, pastikan mapping aktif menunjuk COA posting yang dimaksud.
2. Buka **Akuntansi > COA** (`/akuntansi/coa`), pastikan COA uji aktif dan dapat diposting.
3. Buka **Akuntansi > Periode** (`/akuntansi/periode`), pastikan tanggal uji berada dalam periode OPEN.
4. Buka **Akuntansi > Saldo Awal** (`/akuntansi/saldo-awal`), pastikan saldo awal aset, kewajiban, dan modal sudah ada untuk uji Neraca.
5. Gunakan **Akuntansi > Jurnal Umum** (`/akuntansi/jurnal`) hanya untuk transaksi memorial yang memang tidak punya menu operasional, misalnya akrual, penyusutan, pajak, revaluasi, serta saldo koreksi. Posting jurnal seimbang dan simpan bukti.

### Skenario Transaksi

| Uji COA | Input melalui menu FE | COA yang diharapkan pada laporan | Pemeriksaan penting |
| --- | --- | --- | --- |
| 1010 Kas; 1020 Bank | Menu keuangan/penerimaan atau pengeluaran entitas (contoh HO: `/ho/keuangan/penerimaan`, `/ho/keuangan/pengeluaran`; RPH: `/rph/keuangan/penerimaan`, `/rph/keuangan/pengeluaran`) pilih sumber Kas/Bank | Kas dan Setara Kas pada Neraca; Kas/Bank tetap terpisah di detail | Periksa pembayaran/penerimaan dan jurnalnya; transaksi bank mengubah 1020, bukan 1010 |
| 1110 Persediaan Hewan Potong & Qurban | Pembelian ternak melalui menu entitas: HO `/ho/pembelian`, RPH `/rph/pembelian-sapi`; qurban gunakan menu pembelian/stok qurban yang tersedia untuk entitas | 1110 pada Neraca; pembelian bisa berdampak ke HPP sesuai metode persediaan entitas | Verifikasi kuantitas, nilai, status posting, dan akun kredit hutang/kas |
| 1120, 1130, 1150, 1160 persediaan bahan/pakan/OVK | Feedmil `/feedmil/pembelian-feedmil`; OVK `/feedmil/pembelian-ovk`; konsentrat/pakan gunakan menu pembelian konsentrat entitas | Kelompok Persediaan Bahan Baku, Produk Pakan dan OVK | Pastikan jenis barang benar dan saldo masuk COA persediaan yang sesuai mapping |
| 1140 Persediaan Hasil Potong | `/rph/stok-sapi`, tindakan Potong Sapi; cek `/rph/persediaan-hasil-potong` | Seharusnya debit 1140, kredit 1110 saat konversi | BLOCKED: alur yang diaudit membuat cost layer operasional, belum memposting konversi GL; jangan tandai lulus hanya karena stok bertambah |
| 1180 Perlengkapan Kantor | Catat pembelian perlengkapan dari menu pembelian non-stok yang sesuai, atau jurnal operasional jika aplikasi tidak menyediakan alur khusus | 1180 pada Neraca | Pastikan bukan diposting ke beban alat tulis/peralatan kantor |
| 1170 Pajak dibayar di muka; 1190 sewa; 1191 asuransi | Catat pembayaran di muka melalui menu transaksi yang tersedia, atau jurnal memorial terlampir bila tidak ada modul FE | Masing-masing COA pada Neraca | Uji pembayaran awal dan amortisasi/pemakaian periode berikutnya |
| 1192 Retribusi dibayar di muka | **Akuntansi > Retribusi Dibayar Dimuka** (`/akuntansi/retribusi-dibayar-dimuka`) | 1192 pada Neraca | Buat pembayaran/penambahan saldo dan uji pengakuan beban sesuai fitur modul |
| 1210 Piutang RPH; 1220 piutang pedagang; 1230 piutang pendapatan; 1240 piutang lain; 1250 penyisihan | Penjualan kredit dari menu penjualan sesuai jenis transaksi: HO `/ho/penjualan-sapi`; RPH `/rph/penjualan-sapi-utuh`, `/rph/penjualan-doka-utuh`, `/rph/penjualan-karkas` atau `/rph/penjualan-boning`. Penyisihan melalui jurnal memorial | Kelompok piutang yang dipetakan pada Neraca | Uji invoice belum dibayar, lalu pelunasan dari menu penerimaan. Detail Neraca harus menampilkan pihak dan sisa saldo; penyisihan mengurangi piutang |
| 1500-1540 aset tetap; 1600-1699 akumulasi penyusutan | **Akuntansi > Aset Tetap** (`/akuntansi/aset-tetap`): daftarkan aset, catat perolehan, jalankan/catat penyusutan sesuai fitur | Aset tetap dan Akumulasi Penyusutan Aktiva Tetap pada Neraca | Cocokkan harga perolehan, tanggal mulai, beban penyusutan, akumulasi, dan nilai buku |
| 2110 utang usaha; 2120 hutang HO; 2130 pinjaman jangka pendek; 2150 utang pajak; 2160 akrual; 2170 uang muka pelanggan | Buat pembelian kredit, transaksi antar-entitas, pinjaman, penerimaan uang muka atau jurnal akrual/pajak sesuai menu yang tersedia | Baris kewajiban terkait pada Neraca | Periksa saldo sebelum pembayaran; pelunasan harus menurunkan kewajiban dan Kas/Bank |
| 2510 utang bank jangka panjang; 2520 leasing | **Akuntansi > Pinjaman** (`/akuntansi/pinjaman`) untuk pinjaman; leasing melalui pencatatan kewajiban yang disediakan atau jurnal memorial | Utang Bank Jangka Panjang / Utang Leasing | Uji pencairan, angsuran pokok, dan beban bunga terpisah |
| 3000 Modal Awal; 3010 Prive; 3100 Laba Ditahan; 3200 Surplus Revaluasi | **Akuntansi > Jurnal Umum** (`/akuntansi/jurnal`) untuk setoran/modal, prive, penutupan laba, revaluasi | Baris ekuitas pada Neraca | Prive bersaldo normal debit dan mengurangi ekuitas; jangan mencatat prive sebagai utang supplier |
| 4000, 4130-4150 pendapatan penjualan | HO `/ho/penjualan-sapi` adalah persetujuan PO internal RPH; RPH `/rph/penjualan-sapi-utuh`, `/rph/penjualan-doka-utuh`, `/rph/penjualan-karkas`, `/rph/penjualan-boning` | Internal 4150, penjualan/jasa RPH 4130 sesuai klasifikasi sumber | Jangan gunakan menu internal untuk menguji penjualan eksternal peternakan 4140; classifier eksternal saat ini perlu koreksi workflow tersendiri |
| 4120 pendapatan sewa kandang | Bukti sewa kandang melalui jurnal akrual/memorial yang sah; menu operasional khusus belum terverifikasi | Pendapatan lain, bukan baris nol penjualan bruto | Verifikasi debit Kas/Bank atau piutang pendapatan dan kredit 4120 |
| 4010 retur; 4020 diskon | Retur melalui aksi/menu retur transaksi asal; diskon melalui transaksi penjualan yang mendukung diskon | Retur dan Diskon Penjualan pada Laba Rugi | Nilai mengurangi penjualan bruto; jangan input sebagai beban biasa |
| 5000, 6110-6113 HPP | 5000 dari pelepasan persediaan saat penjualan perpetual; 6110 pemakaian pakan/OVK; 6111 kematian; 6113 opname bobot disetujui | Kelompok HPP laporan manajemen | Seluruh setting DB saat audit perpetual. Jangan menambahkan jurnal period-end HPP. 6112 tidak boleh diisi dari ONGKOS OPERASIONAL historis yang sudah dibatalkan |
| 6010, 6120-6160, 6220-6292, 6410-6430, 6510, 6710-6740, 7900 beban operasional | Buat transaksi dari menu pengeluaran HO/RPH sesuai sumber biaya; untuk yang tidak punya modul khusus gunakan jurnal memorial dari bukti biaya. Aset tetap dibeli lewat modul aset tetap, bukan langsung dibebankan | Beban operasional pada Laba Rugi | Jalankan satu transaksi per mapping yang mau diuji; cek jurnal untuk memastikan COA detail yang dipakai, terutama kode dalam kelompok template |
| 7220 beban non-operasional; 6300 pajak | Bunga/biaya non-operasional dari pinjaman atau jurnal memorial; pajak melalui proses pajak yang tersedia atau jurnal memorial | Beban non-operasional / Beban Pajak pada Laba Rugi | Pastikan 6300 tampil sebagai pajak, bukan terhitung ganda sebagai non-operasional |

Menu operasional mengandalkan mapping per entitas. Karena itu, kode pada jurnal hasil posting adalah bukti utama; jangan menganggap semua transaksi dari nama menu selalu memakai satu kode tetap.

### Verifikasi Setiap Skenario

1. Buka **Akuntansi > Jurnal Umum** dan cari nomor jurnal dari transaksi; pastikan debit = kredit, COA benar, sumber transaksi benar, dan status posted.
2. Buka **Akuntansi > Buku Besar** (`/akuntansi/buku-besar`), pilih COA dan rentang tanggal; pastikan mutasi serta saldo akhir sesuai nilai transaksi.
3. Buka **Akuntansi > Neraca Saldo** (`/akuntansi/neraca-saldo`); pastikan total debit dan kredit tetap seimbang dan COA muncul.
4. Buka **Akuntansi > Laba Rugi** (`/akuntansi/laba-rugi`) untuk akun pendapatan/beban; pastikan kode/nama dan nilai pada kelompok yang benar.
5. Buka **Akuntansi > Neraca** (`/akuntansi/neraca`) untuk akun aset/kewajiban/modal; gunakan tanggal setelah transaksi dan buka **Detail** pada kelompok terkait untuk melihat COA individual.
6. Simpan nomor transaksi, nomor jurnal, kode/nama COA, debit/kredit, nilai laporan, entitas, serta tanggal sebagai bukti uji.

### Cara Menuntaskan Semua Kode

Jalankan satu uji untuk setiap kode tabel Laba Rugi, bukan hanya satu transaksi per kelompok. Untuk kelompok Neraca, uji setiap kode COA aktif yang ada di master; kelompok rentang/prefix seperti kas, piutang, dan aset lainnya perlu diuji menggunakan COA aktual entitas. Catat **N/A** bila entitas tidak memiliki kode tersebut atau tidak ada menu transaksi asli, sertakan alasan. Jangan membuat transaksi palsu hanya demi mengisi setiap baris template.

Kriteria lulus: transaksi operasional tersimpan; jurnal seimbang dan memakai COA yang diharapkan; Buku Besar/Neraca Saldo konsisten; akun muncul pada laporan yang benar; total Neraca seimbang; detail laporan dapat ditelusuri kembali ke jurnal sumber.

## Sumber Implementasi

- `ternasys/app/Services/Accounting/AccountingReportService.php`: template Laba Rugi, agregasi tipe akun, dan pemetaan baris Neraca.
- `Sapi/src/pages/accounting/IncomeStatementPage.jsx`: halaman Laba Rugi.
- `Sapi/src/pages/accounting/BalanceSheetPage.jsx`: halaman Neraca.

## Hasil Audit 21 Desember 2026

Target baca: `ternasys_dev`. Pemeriksaan mencakup 448 mapping aktif, seluruh master COA, agregasi GL, pemanggil posting, dan route FE. Tidak ada target mapping aktif yang menunjuk COA hilang/nonaktif/non-posting; tidak ada GL tanpa master COA. Validitas target tidak berarti semua workflow sudah lengkap. Tidak dilakukan pengujian UI pada audit ini.

### Kebijakan yang Dipertahankan

- Semua delapan setting menggunakan perpetual. Commit `82168e8` dan `1a4f7d4` menggantikan keputusan HO periodik sebelumnya; migration restore perpetual sudah tercatat pada DB. Periodik/perpetual bukan pilihan yang diwajibkan PSAK untuk seluruh entitas.
- Pembelian ternak RPH masuk 1110; hasil potong 1140. Perbedaan ini benar secara jenis persediaan, tetapi harus dihubungkan jurnal konversi, bukan remap pembelian.
- Kas 1010 dan Bank 1020 terpisah. Utang supplier 2110 dan utang internal HO 2120 terpisah. Retur/diskon 4010/4020 mengurangi pendapatan. Prive 3010 mengurangi ekuitas.
- 1150 adalah persediaan dalam pengiriman, bukan bahan baku walaupun saat ini kelompok tampilan Neraca menggabungkannya. 1540 bernama Inventaris & Prasarana di DB, sedangkan label laporan Peralatan Kantor. Label bukan bukti klasifikasi/pengukuran lengkap PSAK.

### Koreksi Terbatas

| Bagian | Sebelum | Sesudah dalam implementasi |
| --- | --- | --- |
| Mapping bobot | Hanya alias `BEBAN_SUSUT_BOBOT`, engine memakai `PENYUSUTAN_BOBOT` yang belum ada | Tambah `PENYUSUTAN_BOBOT=6113` bila belum dikonfigurasi |
| Mapping ECL | `PENYISIHAN_PIUTANG` dan `BEBAN_ECL_PIUTANG` belum ada | Tambah 1250 dan 6350 bila belum dikonfigurasi |
| Uang muka | `CUSTOMER_ADVANCE` tidak ada pada setting HO/Warehouse | Lengkapi 2170, tanpa menimpa mapping operator |
| Eksternal peternakan HO | Mapping 4140 belum ada | Tambah mapping HO 4140; tidak mengubah semua penjualan HO menjadi eksternal |
| Feedmill | `PERSEDIAAN` dan `PEMBELIAN_RETUR` generik memakai 1110 | Koreksi prospektif ke 1120 hanya bila masih menunjuk 1110 aktif; pilihan custom dipertahankan |
| Laba Rugi | 4120 muncul sebagai template penjualan nol dan pendapatan lain bermutasi | Satu kelompok pendapatan lain; template 4100/4110/4120 |
| Rugi aset | 7100/7110 jatuh ke beban operasional | Kelompok non-operasional bersama 7220; pilihan penyajian, bukan kode wajib PSAK |
| Neraca | `-abs` menyembunyikan saldo terbalik akun kontra | Pertahankan tanda saldo aktual akun kontra |
| Retur ternak | Parameter akun persediaan spesifik diabaikan | Pengembalian ke 1110 jika pemanggil memberikan `PERSEDIAAN_HEWAN`; generic hanya fallback |

Migration khusus `2026_12_21_000008_align_accounting_mapping_workflows.php` melengkapi mapping tanpa mengedit jurnal/GL historis. Seeder diperbaiki agar instalasi baru tidak memakai bucket pensiun 6200, PPN keluaran ke supplier, atau bunga bank ke penjualan. Rollback migration sengaja tidak menghapus mapping yang mungkin sudah dipakai; pemulihan konfigurasi memerlukan review tersendiri.

Status penerapan: migration selesai pada `ternasys_dev`, batch 99. Mapping aktif bertambah dari 448 menjadi 475 (27 mapping baru); dua target Feedmill berubah ke 1120. Keempat mapping inti tersedia di seluruh delapan setting; target tidak valid tetap nol. Jumlah GL tetap 3.890, sama dengan total baris per tipe sebelum migration.

Validasi service laporan per 21 Desember 2026: semua delapan Neraca seimbang; laba bersih 1 Januari-21 Desember sama dengan laba berjalan Neraca untuk masing-masing setting. Ini membuktikan tie-out aritmetis, bukan kelengkapan transaksi atau kewajaran valuasi. Regresi SQLite terisolasi: 47 pengujian, 609 assertion lulus; PHPUnit melaporkan 85 deprecation. Pengujian UI Playwright belum dijalankan.

### Gap yang Tidak Bisa Diselesaikan dengan Mapping

| Prioritas | Bukti | Tindakan lanjutan aman |
| --- | --- | --- |
| Tinggi | Potong RPH hanya menyimpan cost layer; GL setting 4 menunjukkan pembelian debit 1110 Rp13.150.734.624,35 tanpa kredit 1110, sementara penjualan mengkredit 1140 | Tambah konversi atomik/idempoten beserta reversal edit/hapus; tentukan carrying amount terlebih dahulu |
| Tinggi | Potong memakai harga supplier, penerimaan RPH memakai harga transfer; biaya angkut yang dikapitalisasi tidak seluruhnya ikut FIFO | Samakan basis nilai buku GL dan cost layer; jangan menghapus laba internal dari buku individual |
| Tinggi | Pembelian OVK memposting HO, penjualan memposting Feedmill | Pastikan pemilik stok dari data transaksi dan transfer; nama menu bukan dasar kepemilikan |
| Tinggi | Eliminasi dapat mengubah approved menjadi draft tanpa reversal; laba persediaan mengurangi pendapatan dua kali; eliminasi AR/AP belum lengkap | Pisahkan buku konsolidasi, lifecycle reversal, eliminasi saldo, dan laba belum terealisasi; bukan mengubah mapping individual |
| Tinggi | 6291 memiliki saldo neto Rp422.783.673 dari pembelian lain-lain dan reklasifikasi | Periksa rincian pokok/bunga/biaya tiap bukti. Modul `/akuntansi/pinjaman` sudah memisahkan pokok ke utang dan bunga 7220. Jangan remap seluruh 6291 ke satu akun utang |
| Menengah | Pembelian lain-lain dapat mengambil COA detail pertama untuk nilai seluruh dokumen | Pecah debit per akun detail atau validasi satu akun per dokumen |
| Menengah | Classifier eksternal ternak mengenali tabel RPH; FE HO yang diperiksa merupakan PO internal | Klasifikasi berdasarkan tipe transaksi nyata; mapping 4140 tersedia bukan bukti workflow eksternal sudah benar |

Saldo audit di atas merupakan agregasi GL termasuk reversal, bukan konfirmasi saldo transaksi aktif atau semua periode laporan. Data memiliki jurnal masa depan 31 Desember 2026, termasuk period-end Feedmill; jangan memasukkannya ketika menguji laporan per 21 Desember. Kode 4120/6900/7100/7110 belum memiliki GL pada snapshot audit.

### Dasar Standar dan Batas Klaim

Rujukan resmi IAI: [Daftar PSAK](https://web.iaiglobal.or.id/SAK-IAI/PSAK%20Umum), [PSAK 202](https://web.iaiglobal.or.id/PSAK-Umum/16). Nomor relevan: PSAK 201 penyajian, 202 persediaan, 216 aset tetap, 241 agrikultur, 109 instrumen keuangan, 115 pendapatan, 110 konsolidasi, 116 sewa, 212 pajak penghasilan.

- [IAS 2](https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/): biaya persediaan mencakup pembelian, konversi dan biaya membawa ke lokasi/kondisi kini; kerugian persediaan diakui sebagai beban. Tidak semua susut bobot otomatis abnormal atau boleh dikapitalisasi.
- [IAS 41](https://www.ifrs.org/issued-standards/list-of-standards/ias-41-agriculture/): aktivitas agrikultur melibatkan pengelolaan transformasi biologis. Populasi ternak dagangan versus penggemukan/pembiakan harus dibedakan; belum ada model aset biologis/nilai wajar pada implementasi yang diaudit. Jangan menyatakan seluruh 1110 patuh PSAK 241.
- [IFRS 9](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-9-financial-instruments/): kewajiban pinjaman diakui sebagai liabilitas; pelunasan pokok mengurangi liabilitas, bukan beban angsuran. ECL perlu estimasi berbasis bukti, bukan sekadar mapping tersedia.
- [IFRS 16](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-16-leases/): periksa kontrak dan pengecualian; jangan otomatis membebankan seluruh sewa tanpa evaluasi hak-guna/liabilitas.
- [IFRIC Maret 2026, adendum final April](https://www.ifrs.org/news-and-events/updates/ifric/2026/ifric-update-march-2026/): saldo/transaksi intragrup dieliminasi pada konsolidasi, bukan dihapus dari buku individual.

Ringkasan publik IFRS membantu interpretasi, bukan pengganti teks PSAK Indonesia edisi berlaku. Audit ini bukan sertifikasi kepatuhan PSAK. Pengukuran aset biologis, kapitalisasi biaya, kontrak sewa, jatuh tempo utang, pajak penghasilan versus pajak lain pada 6300, dan eliminasi konsolidasi masih memerlukan penyelesaian substantif.
