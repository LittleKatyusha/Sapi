# COA Operational Test Tracker

Last updated: 2026-12-20

Scope: active, posting COAs tested through operational workflows (not manual journal entry). A checked row means at least one posted journal containing that COA was observed; it does not mean every transaction path or business rule for that COA is covered.

Progress: **22 / 88 tested; 66 remaining.** Eight active non-posting/parent COAs are excluded from transaction coverage.

| Done | Code | Account | Evidence / next target |
|---|---:|---|---|
| [x] | 1010 | Kas | Feedmill payment, journal #1711: Dr 2110 / Cr 1010, Rp1,000 |
| [x] | 1020 | Bank | RPH BCA payment; customer advance receipt |
| [x] | 1110 | Persediaan Hewan | RPH purchase via approved HO PO #3 (source purchase #27): journal #349, Dr 1110 / Cr 2120 Rp490,019,898.38; 14 head, 7,854 kg; matched source details; balanced, posted, not reversed |
| [x] | 1120 | Persediaan Feedmil | Feedmill purchase, journal #1710: Dr 1120 / Cr 2110, Rp1,000 |
| [x] | 1130 | Persediaan OVK | HO OVK transfer/sale to RPH, invoice FVO-26120003 |
| [x] | 1140 | Persediaan Hasil Potong | RPH karkas sale #17, journal #527: Cr 1140 Rp60,879.68; balanced, posted, not reversed. Valuation mismatch noted below; mapping observed, correctness unresolved |
| [ ] | 1150 | Persediaan Dalam Pengiriman | Inter-office shipment workflow |
| [x] | 1160 | Persediaan Konsentrat | RPH purchase from HO invoice FKP-26110048, journal #1545: Dr 1160 / Cr 2120 Rp6,711,500; source total matches; balanced, posted, not reversed |
| [ ] | 1170 | PPN Masukan | Taxable purchase workflow |
| [ ] | 1180 | Perlengkapan | Supply purchase/usage workflow |
| [ ] | 1190 | Sewa Dibayar di Muka | Prepaid rent workflow |
| [ ] | 1191 | Asuransi Dibayar di Muka | Prepaid insurance workflow |
| [x] | 1192 | Retribusi Dibayar di Muka | HO prepaid levy purchase #378 (`PI3202611280003`), schedule #1 / line #1, journal #1646: Cr 1192 Rp3,000,000; source purchase Rp12,000,000 allocated over 4 periods; balanced, posted, not reversed |
| [x] | 1210 | Piutang RPH (HO) | HO OVK transfer/sale to RPH, invoice FVO-26120003 |
| [x] | 1220 | Piutang Pedagang (RPH) | RPH karkas credit sale #17, journal #527: Dr 1220 Rp31,670,000, matches source `total_bayar`; balanced, posted |
| [ ] | 1230 | Piutang Pendapatan | Accrued revenue workflow |
| [ ] | 1240 | Piutang Lain-lain | Other receivable workflow |
| [ ] | 1250 | Penyisihan Kerugian Piutang | Impairment/allowance workflow |
| [ ] | 1510 | Bangunan | Fixed-asset acquisition workflow |
| [ ] | 1520 | Kendaraan | Vehicle acquisition workflow |
| [ ] | 1530 | Mesin & Peralatan | Equipment acquisition workflow |
| [ ] | 1540 | Inventaris & Prasarana | Furniture/infrastructure acquisition workflow |
| [ ] | 1620 | Akumulasi Penyusutan Aset Tetap | Depreciation posting workflow |
| [ ] | 1621 | Akumulasi Penyusutan Bangunan | Building depreciation workflow |
| [ ] | 1622 | Akumulasi Penyusutan Kendaraan | Vehicle depreciation workflow |
| [ ] | 1623 | Akumulasi Penyusutan Mesin | Machinery depreciation workflow |
| [ ] | 1624 | Akumulasi Penyusutan Inventaris & Prasarana | Furniture depreciation workflow |
| [x] | 2110 | Hutang Supplier | Feedmill purchase journal #1710; HO cattle purchase |
| [x] | 2120 | Hutang HO (RPH) | RPH OVK purchase/receipt and payment |
| [ ] | 2130 | Hutang Bank Jangka Pendek | Short-term loan workflow |
| [ ] | 2140 | Hutang Pemilik / Pribadi | Owner advance/loan workflow |
| [ ] | 2150 | Hutang PPN Keluaran | Taxable sales workflow |
| [ ] | 2160 | Utang Beban | Accrued expense workflow |
| [x] | 2170 | Pendapatan Diterima di Muka | RPH customer advance receipt |
| [ ] | 2510 | Hutang Bank Jangka Panjang | Long-term loan workflow |
| [ ] | 2520 | Hutang Leasing / Pembiayaan | Lease financing workflow |
| [ ] | 3000 | Modal | Capital contribution workflow |
| [ ] | 3010 | Prive Pemilik | Owner withdrawal workflow |
| [ ] | 3100 | Laba Ditahan | Year-end closing workflow |
| [ ] | 3200 | Surplus Revaluasi Aset | Asset revaluation workflow |
| [x] | 4000 | Penjualan | Feedmill konsentrat sales #45-47, journals #924-926: Dr 1210 / Cr 4000 source-matched Rp4,106,575 / Rp4,291,525 / Rp3,527,750; Dr 5000 / Cr 1160 HPP Rp3,597,000 / Rp3,759,000 / Rp3,090,000; balanced, posted, not reversed |
| [ ] | 4010 | Retur Penjualan | Sales return workflow |
| [ ] | 4020 | Potongan Penjualan | Sales discount workflow |
| [ ] | 4100 | Keuntungan Pelepasan Aset Tetap | Fixed-asset disposal workflow |
| [ ] | 4110 | Pendapatan Bunga | Interest receipt workflow |
| [ ] | 4120 | Pendapatan Sewa Kandang | Barn rental workflow |
| [x] | 4130 | Penjualan & Jasa RPH | RPH karkas sale #17, journal #527: Cr 4130 Rp31,670,000, matches source `total_bayar`; balanced, posted |
| [ ] | 4140 | Penjualan Eksternal Peternakan | External farm sales workflow |
| [x] | 4150 | Penjualan Internal | HO OVK transfer/sale to RPH, invoice FVO-26120003 |
| [x] | 5000 | Pembelian | HO cattle purchase; RPH OVK purchase |
| [ ] | 6010 | Beban Gaji & THR | Payroll workflow |
| [x] | 6110 | Beban Pemeliharaan Hewan | RPH feed-concentrate issue #1, journal #273: Dr 6110 / Cr 1160 Rp851,760; source 93.6 kg x Rp9,100 matches; balanced, posted, not reversed |
| [ ] | 6111 | Beban Kerugian Kematian Ternak | Livestock mortality workflow |
| [ ] | 6112 | Beban Overhead Peternakan | Farm overhead workflow |
| [ ] | 6113 | Beban Penyusutan Bobot | Weight-loss adjustment workflow |
| [ ] | 6120 | Beban Pemeliharaan Kendaraan | Vehicle maintenance workflow |
| [ ] | 6130 | Beban Perawatan Kandang | Barn maintenance workflow |
| [ ] | 6140 | Beban Pemeliharaan Gedung | Building maintenance workflow |
| [ ] | 6160 | Beban Pemeliharaan Peralatan Kantor | Office equipment maintenance workflow |
| [x] | 6210 | Beban Angkut | HO purchase #62, journal #1685: Dr 6210 Rp1,000,000; matches `biaya_truk`; balanced invoice |
| [ ] | 6220 | Beban Pengiriman Barang | Delivery expense workflow |
| [ ] | 6231 | Beban Transport | Transport expense workflow |
| [ ] | 6240 | Beban Listrik, Internet dan Telepon | Utilities workflow |
| [ ] | 6250 | Beban Perlengkapan Kantor | Office supplies workflow |
| [ ] | 6260 | Beban Peralatan Kantor | Office equipment expense workflow |
| [x] | 6270 | Beban Retribusi Keamanan, Kebersihan & Sosial | HO expense purchase #372 (`PI3202611240129`), journal #1588: Dr 6270 / Cr 2110 Rp90,000; source total matches; balanced, posted, not reversed |
| [ ] | 6280 | Beban Jasa Profesional | Professional service workflow |
| [ ] | 6290 | Beban Pengurusan Izin & Dokumen | Permit/document expense workflow |
| [ ] | 6291 | Beban Angsuran Bank | Bank installment workflow |
| [ ] | 6292 | Beban Marketing | Marketing expense workflow |
| [ ] | 6298 | Beban Penurunan Nilai Perlengkapan | Supplies impairment workflow |
| [ ] | 6299 | Beban Kerugian Kehilangan Perlengkapan | Lost supplies workflow |
| [x] | 6300 | Beban Pajak | HO prepaid levy purchase #378 (`PI3202611280003`), journal #1646: Dr 6300 Rp3,000,000; balanced with Cr 1192, posted, not reversed; current schedule mapping mismatch below |
| [ ] | 6350 | Beban Kerugian Kredit Ekspektasian | Expected credit loss workflow |
| [ ] | 6410 | Beban Sewa Kendaraan | Vehicle rental workflow |
| [ ] | 6420 | Beban Sewa Peralatan | Equipment rental workflow |
| [ ] | 6430 | Beban Sewa Tempat Usaha | Premises rental workflow |
| [ ] | 6510 | Beban Asuransi | Insurance expense workflow |
| [ ] | 6710 | Beban Penyusutan Bangunan | Building depreciation workflow |
| [ ] | 6720 | Beban Penyusutan Kendaraan | Vehicle depreciation workflow |
| [ ] | 6730 | Beban Penyusutan Mesin | Machinery depreciation workflow |
| [ ] | 6740 | Beban Penyusutan Inventaris Pra Sarana | Furniture depreciation workflow |
| [ ] | 6900 | Selisih Persediaan | Inventory adjustment workflow |
| [ ] | 7100 | Kerugian Pelepasan Aset Tetap | Fixed-asset disposal workflow |
| [ ] | 7110 | Rugi Penurunan Nilai Aset | Asset impairment workflow |
| [ ] | 7210 | Beban Administrasi Bank | Bank fee workflow |
| [ ] | 7220 | Beban Bunga Pinjaman Bank/Leasing | Loan/lease interest workflow |
| [x] | 7900 | Beban Lain-lain | HO purchase #62, journal #1685: Dr 7900 Rp500,000; matches `biaya_lain`; balanced invoice |

## Verification rule

For each checked COA, retain the operational transaction reference, office/setting, journal ID, debit/credit lines, and balanced totals. Do not create manual journals from Accounting to claim operational coverage. Mark a row complete only after the posted journal is read back and matched to the source transaction.

## Open findings

- HO purchase #59 / journal #1334 (posted 2026-11-21): source truck cost Rp4,250,000 was debited to 1020 instead of 6210; invoice credited 2110 Rp487,240,000, but four payment journals total only Rp482,990,000. Leaves Rp4,250,000 in 2110 and false Rp4,250,000 increase in 1020. Current mapping is 6210; historical journal not changed.
- RPH karkas sale #17 / journal #527: HPP posts Rp60,879.68 (Dr 5000 / Cr 1140). Linked animal #20 has `hpp` Rp60,879.68/kg and `total_harga` Rp31,231,277.37; controller sums `hpp` once per animal. Confirm intended cost allocation before correcting; no journal or source data changed.
- HO prepaid levy purchase #378 (`PI3202611280003`) / schedule #1: source Rp12,000,000 matches four Rp3,000,000 periods. Posted journal #1646 debits COA 6300, but the current schedule points to COA 6270 (ID 45); journal is balanced and not reversed. Historical mapping/reclassification is unresolved; do not alter the journal until accounting confirms the intended treatment.
