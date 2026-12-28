import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calculator,
  Layers,
  FileText,
  Scale,
  TrendingUp,
  BarChart3,
  Settings,
  Calendar,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Building2,
  Sparkles,
  Wallet,
  Landmark,
} from 'lucide-react';

const MENU_SHORTCUTS = [
  { name: 'Chart of Accounts (COA)', path: '/akuntansi/coa', icon: Layers, desc: 'Master daftar rekening dan struktur akun' },
  { name: 'Saldo Awal', path: '/akuntansi/saldo-awal', icon: Landmark, desc: 'Input saldo awal per akun dan posting jurnal OPENING' },
  { name: 'Jurnal Umum', path: '/akuntansi/jurnal', icon: FileText, desc: 'Pencatatan dan posting jurnal memorial/operasional' },
  { name: 'Buku Besar', path: '/akuntansi/buku-besar', icon: BookOpen, desc: 'Kartu mutasi detail per akun dan saldo berjalan' },
  { name: 'Neraca Saldo', path: '/akuntansi/neraca-saldo', icon: Scale, desc: 'Pengecekan keseimbangan debit dan kredit' },
  { name: 'Laporan Laba Rugi', path: '/akuntansi/laba-rugi', icon: TrendingUp, desc: 'Kinerja pendapatan dan beban operasional' },
  { name: 'Laporan Neraca', path: '/akuntansi/neraca', icon: BarChart3, desc: 'Posisi aset, kewajiban, dan ekuitas' },
  { name: 'Laporan Arus Kas', path: '/akuntansi/arus-kas', icon: Wallet, desc: 'Penerimaan dan pengeluaran kas (operasi, investasi, pendanaan)' },
  { name: 'Pengaturan Akunting', path: '/akuntansi/setting', icon: Settings, desc: 'Konfigurasi entitas dan pemetaan akun' },
  { name: 'Periode Akunting', path: '/akuntansi/periode', icon: Calendar, desc: 'Pembukaan dan penutupan buku bulanan' },
  { name: 'Aset Tetap & Investasi', path: '/akuntansi/aset-tetap', icon: Building2, desc: 'Pencatatan aset susut (mobil/mesin) & apresiasi (emas/tanah)' },
  { name: 'Piutang & ECL', path: '/akuntansi/piutang', icon: Wallet, desc: 'Penyisihan kerugian kredit ekspektasian' },
];

const SECTIONS = [
  { id: 'all', label: 'Semua Panduan' },
  { id: 'workflow', label: '1. Alur & Siklus' },
  { id: 'coa', label: '2. COA' },
  { id: 'coa-usecase', label: '3. Usecase COA (LR & Neraca)' },
  { id: 'journal', label: '4. Jurnal Umum' },
  { id: 'ledger', label: '5. Buku Besar & Neraca Saldo' },
  { id: 'reports', label: '6. Laporan Keuangan' },
  { id: 'setup', label: '7. Pengaturan & Periode' },
  { id: 'nrv-ecl', label: '8. NRV & ECL' },
  { id: 'faq', label: '9. FAQ & Solusi' },
];

const COA_USECASES = [
  {
    report: 'Laporan Laba Rugi',
    tone: 'emerald',
    groups: [
      {
        title: 'Penjualan',
        items: [
          { coa: 'Penjualan & Jasa RPH', menu: 'RPH > Penjualan > Sapi Jogrok, Penjualan Doka, Karkas, Boning, Kulit', example: 'Penjualan sapi jogrok, doka, karkas, daging boning, kulit ke pedagang' },
          { coa: 'Penjualan Eksternal Peternakan', menu: 'Head Office > Penjualan > Penjualan Sapi, Feedmill > Penjualan Konsentrat / Penjualan OVK', example: 'Penjualan sapi hidup, konsentrat, dan OVK ke pembeli eksternal' },
          { coa: 'Penjualan Internal', menu: 'Head Office > Penjualan > Penjualan Sapi, Feedmill > Penjualan Konsentrat / Penjualan OVK', example: 'Kiriman sapi, konsentrat, dan OVK dari HO/Feedmill ke cabang RPH' },
          { coa: 'Retur Penjualan', menu: 'RPH > Penjualan > Sapi Jogrok / Penjualan Doka / Karkas / Boning / Kulit', example: 'Pengembalian barang/hewan terjual dari pedagang' },
          { coa: 'Potongan Penjualan', menu: 'Akuntansi > Transaksi > Jurnal Umum / menu Penjualan', example: 'Diskon atau potongan pembayaran faktur penjualan' },
        ],
      },
      {
        title: 'Harga Pokok Penjualan',
        items: [
          { coa: 'Pembelian', menu: 'Head Office > Pembelian > Pembelian Doka & Sapi, RPH > Pembelian RPH > Pembelian Doka & Sapi', example: 'Pembelian sapi, doka, kulit, serta pengakuan HPP saat penjualan' },
          { coa: 'Persediaan Awal', menu: 'Akuntansi > Setup & Master > Saldo Awal', example: 'Saldo awal persediaan sapi, doka, hasil potong, pakan, dan OVK' },
          { coa: 'Persediaan Akhir', menu: 'RPH > Persediaan > Stok Sapi / Stok Doka / Stok Sapi Qurban / Persediaan Hasil Potong, Warehouse > Stok Feedmil / Stok OVK', example: 'Nilai stok akhir persediaan pada akhir periode laporan' },
          { coa: 'Beban Pemeliharaan Hewan', menu: 'Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Pemeliharaan Hewan, UPAH TENAGA KERJA' },
          { coa: 'Beban Kerugian Kematian Ternak', menu: 'Akuntansi > Transaksi > Jurnal Umum', example: 'Penyesuaian kerugian sapi/ternak mati' },
          { coa: 'Beban Overhead Peternakan', menu: 'Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Overhead Peternakan' },
          { coa: 'Beban Penyusutan bobot', menu: 'Akuntansi > Transaksi > Jurnal Umum', example: 'Koreksi susut bobot ternak selama pemeliharaan' },
        ],
      },
      {
        title: 'Beban Operasional',
        items: [
          { coa: 'Beban Gaji & THR', menu: 'Head Office > Pengajuan Biaya, Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Gaji & THR' },
          { coa: 'Beban Transport', menu: 'Head Office > Pengajuan Biaya, Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Transport, Parkir, E-toll & BBM, Perjalanan Survei Kandang' },
          { coa: 'Beban Pengiriman Barang', menu: 'Head Office > Pembelian > Pembelian Doka & Sapi / Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Pengiriman Barang, ongkos kirim/ekspedisi sapi' },
          { coa: 'Beban Listrik, Internet dan Telepon', menu: 'Head Office > Pengajuan Biaya, Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'LISTRIK HO, PEMBAYARAN TOKEN LISTRIK RPH BEKASI, PEMBAYARAN TOKEN LISTRIK RPH DEPOK' },
          { coa: 'Beban Pemeliharaan Kendaraan', menu: 'Head Office > Pengajuan Biaya, Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Pemeliharaan Kendaraan (servis, suku cadang mobil/truk)' },
          { coa: 'Beban Pemeliharaan Peralatan Kantor', menu: 'Head Office > Pengajuan Biaya, Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Pemeliharaan Peralatan Kantor' },
          { coa: 'Beban Jasa Profesional', menu: 'Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item FEE & JASA, Jasa Profesional (konsultan, notaris, audit)' },
          { coa: 'Beban Marketing', menu: 'Head Office > Pengajuan Biaya, Head Office > Pembelian > Pembelian Lain Lain', example: 'Item Marketing (promosi, iklan, materi penjualan)' },
          { coa: 'Beban Pengurusan Izin & Dokumen', menu: 'Head Office > Pengajuan Biaya, Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Pengurusan Izin & Dokumen' },
          { coa: 'Beban Retribusi Keamanan, Kebersihan & Sosial', menu: 'Head Office > Pembelian > Pembelian Lain Lain, Akuntansi > Aset & Investasi > Retribusi Dibayar Dimuka', example: 'Item CSR, Retribusi Keamanan, Kebersihan & Sosial' },
          { coa: 'Beban Perlengkapan Kantor', menu: 'Akuntansi > Persediaan & Opname > Kartu Stok Perlengkapan / Opname Perlengkapan', example: 'Pemakaian dan opname item PERLENGKAPAN KANTOR (ATK & habis pakai)' },
          { coa: 'Beban Perawatan Kandang', menu: 'Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Perawatan Kandang' },
          { coa: 'Beban Pemeliharaan Gedung', menu: 'Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Pemeliharaan Gedung' },
          { coa: 'Beban Sewa Kendaraan', menu: 'Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Sewa Kendaraan' },
          { coa: 'Beban Sewa Peralatan', menu: 'Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Sewa Peralatan' },
          { coa: 'Beban Sewa Tempat Usaha', menu: 'Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Sewa Tempat Usaha' },
          { coa: 'Beban Asuransi', menu: 'Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Asuransi' },
          { coa: 'Beban Penyusutan Bangunan', menu: 'Akuntansi > Aset & Investasi > Aset Tetap', example: 'Depresiasi bulanan aset kategori bangunan' },
          { coa: 'Beban Penyusutan Kendaraan', menu: 'Akuntansi > Aset & Investasi > Aset Tetap', example: 'Depresiasi bulanan aset kategori kendaraan' },
          { coa: 'Beban Penyusutan Mesin dan Peralatan RPH/Kandang', menu: 'Akuntansi > Aset & Investasi > Aset Tetap', example: 'Depresiasi bulanan genset, chopper, timbangan, alat RPH/kandang' },
          { coa: 'Beban Penyusutan Peralatan dan Inventaris Kantor', menu: 'Akuntansi > Aset & Investasi > Aset Tetap', example: 'Depresiasi bulanan inventaris & prasarana kantor' },
          { coa: 'Beban Administrasi Bank', menu: 'Head Office > Keuangan > Pengeluaran, RPH > Keuangan > Pengeluaran, Akuntansi > Transaksi > Jurnal Umum', example: 'Item Administrasi Bank, biaya admin rekening/transfer' },
          { coa: 'Beban Lain-lain', menu: 'Head Office > Pengajuan Biaya, Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Lain-lain, ONGKOS OPERASIONAL' },
        ],
      },
      {
        title: 'Beban Non Operasional',
        items: [
          { coa: 'Beban Bunga Pinjaman Bank/Leasing', menu: 'Akuntansi > Transaksi > Pinjaman & Cerukan', example: 'Porsi bunga saat pembayaran angsuran pinjaman/leasing' },
          { coa: 'Beban Pajak', menu: 'Head Office > Pengajuan Biaya, Head Office > Pembelian > Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain', example: 'Item Pajak (PPh, PBB, pajak kendaraan/retribusi)' },
        ],
      },
    ],
  },
  {
    report: 'Laporan Neraca',
    tone: 'blue',
    groups: [
      {
        title: 'Aktiva Lancar',
        items: [
          { coa: 'Kas dan Setara Kas', menu: 'Head Office > Keuangan > Penerimaan / Pengeluaran, RPH > Keuangan > Penerimaan / Pengeluaran', example: 'Mutasi kas tunai dan saldo rekening bank operasional' },
          { coa: 'Piutang Dagang', menu: 'RPH > Penjualan > Sapi Jogrok / Penjualan Doka / Karkas / Boning / Kulit, Head Office > Penjualan > Penjualan Sapi, Akuntansi > Transaksi > Piutang', example: 'Tagihan kredit ke pedagang RPH, piutang HO ke RPH, dan penyisihan ECL' },
          { coa: 'Piutang Lain-lain', menu: 'Akuntansi > Transaksi > Piutang', example: 'Kas bon, klaim, dan piutang non-dagang' },
          { coa: 'Persediaan Hewan Potong & Qurban', menu: 'Head Office > Pembelian > Pembelian Doka & Sapi, RPH > Pembelian RPH > Pembelian Doka & Sapi / Pembelian Sapi Qurban, RPH > Persediaan > Stok Sapi / Stok Doka / Stok Sapi Qurban', example: 'Sapi, doka, dan sapi qurban hidup' },
          { coa: 'Persediaan Bahan Baku, Produk Pakan dan OVK', menu: 'Feedmill > Pembelian Feedmil / Pembelian OVK / Resep Konsentrat, RPH > Pembelian RPH > Pembelian Konsentrat / Pembelian OVK, Warehouse > Penerimaan / Distribusi / Stok Feedmil / Stok OVK', example: 'Bahan pakan feedmil, konsentrat, obat/vaksin OVK, barang dalam pengiriman' },
          { coa: 'Perlengkapan Kantor', menu: 'Head Office > Pembelian > Pembelian Lain Lain, Akuntansi > Persediaan & Opname > Kartu Stok Perlengkapan / Opname Perlengkapan', example: 'Item PERLENGKAPAN KANTOR (ATK & habis pakai sebelum dikonsumsi)' },
          { coa: 'Beban Dibayar Dimuka', menu: 'Head Office > Pembelian > Pembelian Lain Lain, Akuntansi > Aset & Investasi > Retribusi Dibayar Dimuka, Laporan > Laporan Pajak', example: 'Item RETRIBUSI DIBAYAR DI MUKA, PPN Masukan, sewa/asuransi dibayar di muka' },
        ],
      },
      {
        title: 'Aktiva Tetap',
        items: [
          { coa: 'Tanah', menu: 'Akuntansi > Aset & Investasi > Aset Tetap', example: 'Aset tanah (tampil 0 bila belum ada transaksi/COA khusus)' },
          { coa: 'Bangunan', menu: 'Head Office > Pembelian > Pembelian Lain Lain, Akuntansi > Aset & Investasi > Aset Tetap', example: 'Gedung kantor, kandang, bangunan RPH yang dikapitalisasi' },
          { coa: 'Kendaraan', menu: 'Head Office > Pembelian > Pembelian Lain Lain, Akuntansi > Aset & Investasi > Aset Tetap', example: 'Mobil/truk operasional (contoh item: TOYOTA HILUX RANGGA)' },
          { coa: 'Mesin dan Peralatan RPH/Kandang', menu: 'Head Office > Pembelian > Pembelian Lain Lain, Akuntansi > Aset & Investasi > Aset Tetap', example: 'Genset, chopper, timbangan sapi, mesin dan alat potong RPH' },
          { coa: 'Peralatan dan Inventaris Kantor', menu: 'Head Office > Pembelian > Pembelian Lain Lain, Akuntansi > Aset & Investasi > Aset Tetap', example: 'Komputer, printer, meja/kursi, dan inventaris kantor' },
          { coa: 'Akumulasi Penyusutan Aktiva Tetap', menu: 'Akuntansi > Aset & Investasi > Aset Tetap', example: 'Akumulasi depresiasi bangunan, kendaraan, mesin, dan inventaris' },
        ],
      },
      {
        title: 'Utang Lancar',
        items: [
          { coa: 'Utang Usaha', menu: 'Head Office > Pembelian > Pembelian Doka & Sapi / Pembelian Kulit / Pembelian Lain Lain, RPH > Pembelian RPH > Pembelian Lain Lain, Head Office / RPH > Keuangan > Pengeluaran', example: 'Tagihan pembelian sapi/pakan/OVK/jasa yang belum dibayar ke supplier' },
          { coa: 'Pinjaman Jangka Pendek dan Cerukan Bank', menu: 'Akuntansi > Transaksi > Pinjaman & Cerukan', example: 'Kredit modal kerja bank (< 1 tahun) dan cerukan rekening' },
          { coa: 'Uang Muka Pelanggan/Pendapatan Diterima Di muka', menu: 'Akuntansi > Transaksi > Jurnal Umum', example: 'DP atau titipan uang muka pelanggan sebelum penyerahan barang' },
          { coa: 'Utang Lain-lain', menu: 'Akuntansi > Transaksi > Pinjaman & Cerukan, Akuntansi > Transaksi > Jurnal Umum', example: 'Talangan pemilik/pribadi dan kewajiban jangka pendek non-supplier' },
          { coa: 'Utang Pajak', menu: 'RPH > Penjualan, Head Office > Penjualan, Laporan > Laporan Pajak', example: 'PPN Keluaran atas transaksi penjualan ber-PPN' },
        ],
      },
      {
        title: 'Utang Jangka Panjang',
        items: [
          { coa: 'Utang Bank Jangka Panjang', menu: 'Akuntansi > Transaksi > Pinjaman & Cerukan', example: 'Fasilitas pinjaman investasi bank (> 1 tahun)' },
          { coa: 'Utang Leasing', menu: 'Head Office > Pembelian > Pembelian Lain Lain, Akuntansi > Transaksi > Pinjaman & Cerukan', example: 'Cicilan pembiayaan/leasing kendaraan atau mesin' },
          { coa: 'Utang Jangka Panjang Lainnya', menu: 'Akuntansi > Transaksi > Pinjaman & Cerukan, Akuntansi > Transaksi > Jurnal Umum', example: 'Utang jangka panjang non-bank/non-leasing' },
        ],
      },
      {
        title: 'Modal',
        items: [
          { coa: 'Modal Disetor', menu: 'Akuntansi > Setup & Master > Saldo Awal, Akuntansi > Transaksi > Jurnal Umum', example: 'Setoran modal awal dan tambahan modal pemilik' },
          { coa: 'Laba Ditahan', menu: 'Akuntansi > Pengendalian & Anggaran > Tutup Tahun, Akuntansi > Setup & Master > Periode Akunting', example: 'Akumulasi laba/rugi tahun-tahun sebelumnya hasil tutup buku' },
          { coa: 'Prive', menu: 'Akuntansi > Transaksi > Jurnal Umum, Head Office > Keuangan > Pengeluaran', example: 'Item PRIVE PEMILIK (penarikan dana pribadi oleh pemilik)' },
          { coa: 'Laba Periode Berjalan', menu: 'Akuntansi > Laporan > Laporan Laba Rugi', example: 'Otomatis terhitung dari Pendapatan dikurangi Beban periode berjalan' },
        ],
      },
    ],
  },
];

export default function AccountingGuidePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [expandedFaq, setExpandedFaq] = useState({});
  const [usecaseQuery, setUsecaseQuery] = useState('');

  const toggleFaq = (index) => {
    setExpandedFaq((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const isVisible = (tabId) => activeTab === 'all' || activeTab === tabId;

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-950 p-6 md:p-8 text-white shadow-lg">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-200 border border-emerald-400/30 mb-3 backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
            Dokumentasi & Panduan Resmi
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
            Petunjuk Penggunaan Modul Akuntansi
          </h1>
          <p className="mt-2 text-sm md:text-base text-emerald-100/90 leading-relaxed">
            Panduan lengkap tata cara pembukuan, master Chart of Accounts (COA), siklus jurnal umum, buku besar, neraca saldo, hingga pelaporan laba rugi dan neraca keuangan di sistem TernaSys.
          </p>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500 mb-3">
          Akses Cepat Sub-Modul Akuntansi
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MENU_SHORTCUTS.map((menu) => {
            const Icon = menu.icon;
            return (
              <button
                key={menu.path}
                type="button"
                onClick={() => navigate(menu.path)}
                className="group flex flex-col justify-between p-4 rounded-xl border border-gray-200 bg-white hover:border-emerald-500 hover:shadow-md transition-all text-left"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <ExternalLink className="w-4 h-4 text-gray-400 group-hover:text-emerald-600 transition-colors" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 text-sm group-hover:text-emerald-700 transition-colors">
                    {menu.name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                    {menu.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabs Filter */}
      <div className="flex flex-wrap gap-1.5 pt-2">
        {SECTIONS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => setActiveTab(sec.id)}
            className={`px-3 py-1.5 rounded-lg text-xs md:text-sm font-medium transition-all ${
              activeTab === sec.id
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {sec.label}
          </button>
        ))}
      </div>

      {/* Section 1: Workflow */}
      {isVisible('workflow') && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">1. Alur & Siklus Kerja Akuntansi TernaSys</h2>
              <p className="text-xs text-gray-500">Urutan proses standar dari pembukaan periode hingga pelaporan keuangan.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-col justify-between">
              <div>
                <span className="bg-emerald-600 text-white text-[11px] font-bold px-2 py-0.5 rounded">Langkah 1</span>
                <h3 className="font-semibold text-gray-900 text-sm mt-2">Buka Periode Akuntansi</h3>
                <p className="text-xs text-gray-600 mt-1">
                  Pastikan entitas (HO/RPH/Feedmill) memiliki periode bulan berjalan dengan status <b className="text-emerald-700">OPEN</b>. Tanpa periode buka, posting jurnal akan ditolak.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-200">
                <span className="text-[11px] font-medium text-emerald-700">Menu: Periode Akunting</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-col justify-between">
              <div>
                <span className="bg-emerald-600 text-white text-[11px] font-bold px-2 py-0.5 rounded">Langkah 2</span>
                <h3 className="font-semibold text-gray-900 text-sm mt-2">Master COA & Pemetaan</h3>
                <p className="text-xs text-gray-600 mt-1">
                  Susun rekening di <b>COA</b> dan pastikan pemetaan akun operasional (kas, piutang, hutang, omset, persediaan) terhubung di <b>Pengaturan Akunting</b>.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-200">
                <span className="text-[11px] font-medium text-emerald-700">Menu: COA & Pengaturan</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-col justify-between">
              <div>
                <span className="bg-emerald-600 text-white text-[11px] font-bold px-2 py-0.5 rounded">Langkah 3</span>
                <h3 className="font-semibold text-gray-900 text-sm mt-2">Pencatatan & Posting Jurnal</h3>
                <p className="text-xs text-gray-600 mt-1">
                  Transaksi operasional (penjualan, pembelian, kasir) memicu jurnal otomatis. Jurnal non-operasional diinput manual lalu di-<b>POST</b>.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-200">
                <span className="text-[11px] font-medium text-emerald-700">Menu: Jurnal Umum</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-col justify-between">
              <div>
                <span className="bg-emerald-600 text-white text-[11px] font-bold px-2 py-0.5 rounded">Langkah 4</span>
                <h3 className="font-semibold text-gray-900 text-sm mt-2">Verifikasi & Laporan</h3>
                <p className="text-xs text-gray-600 mt-1">
                  Verifikasi keseimbangan di <b>Neraca Saldo</b> dan mutasi di <b>Buku Besar</b>. Laporan <b>Laba Rugi</b> dan <b>Neraca</b> tersaji secara realtime.
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-200">
                <span className="text-[11px] font-medium text-emerald-700">Menu: Laporan Keuangan</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs md:text-sm text-emerald-900 flex items-start gap-3 mt-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Prinsip Multi-Entitas TernaSys:</p>
              <p className="mt-0.5 text-emerald-800">
                Setiap entitas (HO, RPH Depok, RPH Tapos, RPH Bekasi, dan Feedmill) memiliki pembukuan dan buku besar independen. Selalu pilih entitas yang tepat pada filter halaman.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Section 2: COA */}
      {isVisible('coa') && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <div className="p-1.5 bg-blue-100 text-blue-800 rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">2. Petunjuk Chart of Accounts (COA)</h2>
              <p className="text-xs text-gray-500">Struktur rekening, aturan saldo normal, dan pembedaan akun posting.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Klasifikasi Akun & Saldo Normal
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border border-gray-200 rounded-lg">
                  <thead className="bg-gray-50 text-gray-700">
                    <tr>
                      <th className="p-2 border-b">Kode Kepala</th>
                      <th className="p-2 border-b">Tipe Akun</th>
                      <th className="p-2 border-b">Saldo Normal</th>
                      <th className="p-2 border-b">Contoh Rekening</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr>
                      <td className="p-2 font-mono font-bold text-gray-800">1xxx</td>
                      <td className="p-2 font-medium">Aset (Harta)</td>
                      <td className="p-2 text-emerald-700 font-semibold">Debit (D)</td>
                      <td className="p-2 text-gray-500">Kas, Bank, Piutang, Persediaan Hewan</td>
                    </tr>
                    <tr>
                      <td className="p-2 font-mono font-bold text-gray-800">2xxx</td>
                      <td className="p-2 font-medium">Kewajiban (Hutang)</td>
                      <td className="p-2 text-blue-700 font-semibold">Kredit (K)</td>
                      <td className="p-2 text-gray-500">Hutang Vendor, Hutang Operasional</td>
                    </tr>
                    <tr>
                      <td className="p-2 font-mono font-bold text-gray-800">3xxx</td>
                      <td className="p-2 font-medium">Ekuitas (Modal)</td>
                      <td className="p-2 text-blue-700 font-semibold">Kredit (K)</td>
                      <td className="p-2 text-gray-500">Modal Disetor, Laba Ditahan</td>
                    </tr>
                    <tr>
                      <td className="p-2 font-mono font-bold text-gray-800">4xxx</td>
                      <td className="p-2 font-medium">Pendapatan</td>
                      <td className="p-2 text-blue-700 font-semibold">Kredit (K)</td>
                      <td className="p-2 text-gray-500">Penjualan Karkas, Penjualan Sapi, Jasa</td>
                    </tr>
                    <tr>
                      <td className="p-2 font-mono font-bold text-gray-800">5xxx</td>
                      <td className="p-2 font-medium">HPP (Beban Pokok)</td>
                      <td className="p-2 text-emerald-700 font-semibold">Debit (D)</td>
                      <td className="p-2 text-gray-500">HPP Sapi, HPP Pakan, Biaya Potong</td>
                    </tr>
                    <tr>
                      <td className="p-2 font-mono font-bold text-gray-800">6xxx</td>
                      <td className="p-2 font-medium">Beban Operasional</td>
                      <td className="p-2 text-emerald-700 font-semibold">Debit (D)</td>
                      <td className="p-2 text-gray-500">Beban Gaji, Listrik, Angkut, Pemeliharaan</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Ketentuan Header vs Akun Posting
              </h3>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3 text-xs">
                <div>
                  <span className="font-semibold text-gray-900 block text-sm">Akun Header (Induk):</span>
                  <p className="text-gray-600 mt-0.5">
                    Centang <b>"Akun Posting" dikosongkan</b>. Berfungsi murni sebagai pengelompokan hierarki (contoh: <code>1000 - Aset Lancar</code>). Akun header tidak dapat dipilih saat membuat jurnal.
                  </p>
                </div>
                <div className="border-t border-gray-200 pt-2">
                  <span className="font-semibold text-gray-900 block text-sm">Akun Posting (Anak / Transaksi):</span>
                  <p className="text-gray-600 mt-0.5">
                    Centang <b className="text-emerald-700">"Akun Posting" aktif</b>. Memiliki induk ke akun header (contoh: <code>1010 - Kas Operasional</code>). Akun inilah yang menyimpan saldo riil dan dipilih di jurnal.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 3: Usecase COA Laba Rugi & Neraca */}
      {isVisible('coa-usecase') && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
          <div className="flex flex-col gap-3 border-b border-gray-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">3. Usecase Input COA (Laba Rugi &amp; Neraca)</h2>
                <p className="text-xs text-gray-500">Pemetaan nama akun ke menu asli frontend beserta contoh barang/transaksi nyata.</p>
              </div>
            </div>
            <input
              type="search"
              value={usecaseQuery}
              onChange={(e) => setUsecaseQuery(e.target.value)}
              placeholder="Cari nama COA, menu, atau contoh barang..."
              className="w-full sm:w-72 rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="space-y-6">
            {COA_USECASES.map((section) => {
              const q = usecaseQuery.trim().toLowerCase();
              const filteredGroups = section.groups
                .map((group) => ({
                  ...group,
                  items: q
                    ? group.items.filter((item) =>
                        `${item.coa} ${item.menu} ${item.example}`.toLowerCase().includes(q)
                      )
                    : group.items,
                }))
                .filter((group) => group.items.length > 0);

              if (!filteredGroups.length) return null;

              const badgeTone = section.tone === 'emerald'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-blue-50 text-blue-800 border-blue-200';

              return (
                <div key={section.report} className="space-y-3">
                  <h3 className={`inline-flex items-center rounded-lg border px-3 py-1 text-sm font-bold ${badgeTone}`}>
                    {section.report}
                  </h3>
                  <div className="space-y-4">
                    {filteredGroups.map((group) => (
                      <div key={`${section.report}-${group.title}`} className="overflow-hidden rounded-xl border border-gray-200">
                        <div className="bg-gray-50 px-3 py-2 text-xs font-bold uppercase tracking-wide text-gray-700 border-b border-gray-200">
                          {group.title}
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-white text-gray-500 border-b border-gray-100">
                              <tr>
                                <th className="p-2.5 w-1/4 font-semibold">Nama COA</th>
                                <th className="p-2.5 w-2/5 font-semibold">Menu Input Frontend</th>
                                <th className="p-2.5 font-semibold">Contoh Barang / Transaksi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                              {group.items.map((item) => (
                                <tr key={`${section.report}-${group.title}-${item.coa}`} className="hover:bg-gray-50/70">
                                  <td className="p-2.5 font-semibold text-gray-900 align-top">{item.coa}</td>
                                  <td className="p-2.5 text-emerald-800 align-top">{item.menu}</td>
                                  <td className="p-2.5 text-gray-600 align-top">{item.example}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 4: Journal */}
      {isVisible('journal') && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <div className="p-1.5 bg-amber-100 text-amber-800 rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">4. Petunjuk Jurnal Umum & Siklus Posting</h2>
              <p className="text-xs text-gray-500">Mekanisme input transaksi, validasi keseimbangan debit-kredit, dan aturan immutable.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg border border-yellow-200 bg-yellow-50">
                <span className="font-bold text-yellow-800 text-sm block">1. Draft</span>
                <p className="text-yellow-700 mt-1">
                  Jurnal tersimpan sementara. Masih dapat diedit nilai barisnya atau dihapus. Belum masuk buku besar.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-blue-200 bg-blue-50">
                <span className="font-bold text-blue-800 text-sm block">2. Submitted</span>
                <p className="text-blue-700 mt-1">
                  Diajukan untuk review akuntan / internal control. Menunggu persetujuan posting.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50">
                <span className="font-bold text-emerald-800 text-sm block">3. Posted</span>
                <p className="text-emerald-700 mt-1">
                  Resmi dibukukan ke Buku Besar. <b>Bersifat permanen (immutable)</b> dan tidak dapat diubah langsung.
                </p>
              </div>
              <div className="p-3 rounded-lg border border-red-200 bg-red-50">
                <span className="font-bold text-red-800 text-sm block">4. Void</span>
                <p className="text-red-700 mt-1">
                  Pembatalan jurnal posted. Sistem otomatis menciptakan jurnal pembalik (reversing entry) demi audit trail.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2 text-xs md:text-sm text-gray-700">
              <h4 className="font-bold text-gray-900">Aturan Penting Pengisian Jurnal:</h4>
              <ul className="list-disc list-inside space-y-1 text-gray-600">
                <li><b>Keseimbangan (Balance):</b> Total Debit harus sama persis dengan Total Kredit (selisih nol).</li>
                <li><b>Validasi Periode:</b> Tanggal transaksi wajib masuk dalam periode yang berstatus <b>OPEN</b>.</li>
                <li><b>Akun Posting:</b> Hanya akun yang berstatus <code>is_posting = true</code> yang dapat dipilih.</li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Section 4: Ledger & Trial Balance */}
      {isVisible('ledger') && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <div className="p-1.5 bg-indigo-100 text-indigo-800 rounded-lg">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">5. Buku Besar & Neraca Saldo</h2>
              <p className="text-xs text-gray-500">Penelusuran mutasi akun, riwayat transaksi, dan verifikasi keseimbangan saldo.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-gray-200 rounded-xl p-4 bg-white space-y-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-gray-900 text-sm">Buku Besar (General Ledger)</h3>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Kartu kendali untuk melihat riwayat mutasi satu rekening tertentu dalam rentang waktu yang dipilih:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-xs text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
                <li>Pilih <b>Entitas</b> (HO atau RPH cabang).</li>
                <li>Pilih <b>Akun</b> (misal: Kas, Hutang Vendor).</li>
                <li>Tentukan rentang tanggal transaksi.</li>
                <li>Lihat saldo awal, mutasi debit/kredit, serta running balance.</li>
                <li>Gunakan tombol <b>Ekspor Excel</b> untuk kebutuhan rekonsiliasi audit.</li>
              </ol>
            </div>

            <div className="border border-gray-200 rounded-xl p-4 bg-white space-y-3">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-gray-900 text-sm">Neraca Saldo (Trial Balance)</h3>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                Menyajikan ringkasan seluruh akun sekaligus beserta total saldo debit dan kreditnya:
              </p>
              <ul className="list-disc list-inside space-y-1 text-xs text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
                <li>Periksa baris <b>Total</b> pada bagian paling bawah tabel.</li>
                <li>Nilai <b>Total Debit</b> harus sama persis dengan <b>Total Kredit</b>.</li>
                <li>Jika terjadi selisih, telusuri jurnal yang belum seimbang atau transaksi draft.</li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Section 5: Reports */}
      {isVisible('reports') && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <div className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">6. Laporan Keuangan (Laba Rugi, Neraca, & Arus Kas)</h2>
              <p className="text-xs text-gray-500">Standar pelaporan kinerja operasional, posisi kekayaan, dan arus kas perusahaan.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-emerald-100 rounded-xl p-4 bg-emerald-50/50 space-y-3">
              <h3 className="font-bold text-emerald-950 text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-700" />
                Laporan Laba Rugi
              </h3>
              <div className="rounded-lg bg-white p-3 border border-emerald-200 text-xs font-mono space-y-1 text-gray-800">
                <div className="flex justify-between"><span>Pendapatan Penjualan</span><span>(+)</span></div>
                <div className="flex justify-between text-red-600"><span>HPP (Harga Pokok)</span><span>(-)</span></div>
                <div className="flex justify-between border-t border-gray-200 font-bold pt-1 text-emerald-800"><span>= Laba Kotor</span><span></span></div>
                <div className="flex justify-between text-red-600"><span>Beban Operasional</span><span>(-)</span></div>
                <div className="flex justify-between border-t-2 border-emerald-500 font-bold pt-1 text-emerald-900"><span>= Laba / Rugi Bersih</span><span></span></div>
              </div>
            </div>

            <div className="border border-blue-100 rounded-xl p-4 bg-blue-50/50 space-y-3">
              <h3 className="font-bold text-blue-950 text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-700" />
                Laporan Neraca
              </h3>
              <div className="rounded-lg bg-white p-3 border border-blue-200 text-xs font-mono space-y-1 text-gray-800">
                <div className="flex justify-between font-bold text-blue-800"><span>Total Aset (Lancar & Tetap)</span><span>[A]</span></div>
                <div className="flex justify-between"><span>Total Kewajiban (Hutang)</span><span>[K]</span></div>
                <div className="flex justify-between"><span>Total Ekuitas (Modal)</span><span>[E]</span></div>
                <div className="flex justify-between border-t-2 border-blue-500 font-bold pt-1 text-blue-900"><span>Keseimbangan: A = K + E</span><span></span></div>
              </div>
            </div>

            <div className="border border-purple-100 rounded-xl p-4 bg-purple-50/50 space-y-3">
              <h3 className="font-bold text-purple-950 text-sm flex items-center gap-2">
                <Wallet className="w-4 h-4 text-purple-700" />
                Laporan Arus Kas
              </h3>
              <div className="rounded-lg bg-white p-3 border border-purple-200 text-xs font-mono space-y-1 text-gray-800">
                <div className="flex justify-between text-emerald-700"><span>Arus Kas Operasi</span><span>[+/-]</span></div>
                <div className="flex justify-between text-amber-700"><span>Arus Kas Investasi</span><span>[+/-]</span></div>
                <div className="flex justify-between text-purple-700"><span>Arus Kas Pendanaan</span><span>[+/-]</span></div>
                <div className="flex justify-between border-t-2 border-purple-500 font-bold pt-1 text-purple-900"><span>Awal + Mutasi = Akhir</span><span></span></div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 6: Setup & Period */}
      {isVisible('setup') && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <div className="p-1.5 bg-purple-100 text-purple-800 rounded-lg">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">7. Pengaturan Akunting & Periode Akunting</h2>
              <p className="text-xs text-gray-500">Konfigurasi entitas, pemetaan akun otomatis, serta aturan buka-tutup periode.</p>
            </div>
          </div>

          <div className="space-y-3 text-xs md:text-sm text-gray-700">
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
              <h4 className="font-bold text-gray-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-purple-700" />
                Pengaturan Entitas & Pemetaan Akun (Mapping)
              </h4>
              <p className="text-gray-600">
                Agar modul operasional (penjualan karkas, pembelian pakan, atau kasir pembayaran) menerbitkan jurnal otomatis, pemetaan akun wajib terkonfigurasi:
              </p>
              <ul className="list-disc list-inside space-y-1 text-gray-600 font-mono text-xs">
                <li><code>PENJUALAN_PENDAPATAN</code>: Akun omset penjualan karkas/sapi.</li>
                <li><code>PENJUALAN_PIUTANG</code> / <code>PIUTANG_PEDAGANG</code>: Akun piutang tempo pembeli.</li>
                <li><code>PEMBELIAN_PERSEDIAAN</code>: Akun persediaan hewan / konsentrat.</li>
                <li><code>HUTANG_VENDOR</code>: Akun kewajiban bayar ke pemasok.</li>
                <li><code>KAS</code> & <code>BANK</code>: Rekening penampung pelunasan.</li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
              <h4 className="font-bold text-gray-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-700" />
                Siklus Periode Akunting
              </h4>
              <ol className="list-decimal list-inside space-y-1.5 text-gray-600 text-xs">
                <li><b>Awal Bulan:</b> Masuk menu <b>Periode Akunting</b>, pilih entitas, masukkan Tahun dan Bulan, lalu klik <b>Tambah Periode</b>.</li>
                <li><b>Status Open:</b> Jurnal hanya dapat di-post saat status periode adalah <b>OPEN</b>.</li>
                <li><b>Tutup Buku:</b> Setelah audit dan rekonsiliasi kas/bank selesai, ubah status menjadi <b>CLOSED</b>.</li>
                <li><b>Buka Kembali (Reopen):</b> Hanya periode terakhir yang berstatus CLOSED yang dapat dibuka kembali.</li>
              </ol>
            </div>
          </div>
        </section>
      )}

      {isVisible('nrv-ecl') && (
        <section className="space-y-5 rounded-xl border border-amber-200 bg-white p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-amber-100 pb-3">
            <div className="rounded-lg bg-amber-100 p-1.5 text-amber-800"><Scale className="h-5 w-5" /></div>
            <div><h2 className="text-lg font-bold text-gray-900">8. Panduan NRV & ECL</h2><p className="text-xs text-gray-500">Penilaian persediaan PSAK 14 dan kerugian kredit piutang PSAK 71.</p></div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <article className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              <h3 className="font-bold">NRV Perlengkapan</h3>
              <p className="mt-2">NRV adalah estimasi harga jual normal dikurangi biaya penyelesaian dan biaya penjualan. Untuk perlengkapan, gunakan <b>Akuntansi → Kartu Stok Perlengkapan</b> lalu ikon <b>⬇ NRV</b> pada barang.</p>
              <pre className="mt-3 overflow-x-auto rounded bg-white p-3 text-xs">NRV = harga jual estimasian - biaya penyelesaian - biaya penjualan{`\n`}Nilai persediaan = terendah(biaya, NRV)</pre>
              <ol className="mt-3 list-decimal space-y-1 pl-5"><li>Buka <b>Kartu Stok Perlengkapan</b>.</li><li>Pilih barang dan klik ikon <b>NRV</b>.</li><li>Isi NRV per unit dan catatan dasar penilaian.</li><li>Klik <b>Posting</b>. Jurnal hanya terbentuk bila NRV di bawah biaya.</li></ol>
              <div className="mt-3 rounded bg-white p-3 text-xs"><b>Penurunan:</b><br />Dr Beban Penurunan Nilai Perlengkapan `6298`<br />Cr Persediaan Perlengkapan `1180`</div>
              <p className="mt-3 text-xs">Halaman <b>Penilaian NRV Persediaan</b> tingkat item telah disembunyikan. NRV perlengkapan tetap dapat dipakai dari <b>Kartu Stok Perlengkapan</b>.</p>
            </article>
            <article className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
              <h3 className="font-bold">ECL Piutang</h3>
              <p className="mt-2">ECL adalah estimasi kerugian kredit ekspektasian atas piutang berdasarkan aging, histori pembayaran, kondisi debitur, dan informasi forward-looking.</p>
              <ol className="mt-3 list-decimal space-y-1 pl-5"><li>Buka <b>Akuntansi → Piutang</b>.</li><li>Pastikan invoice, pihak, jatuh tempo, pembayaran, dan aging sudah benar.</li><li>Klik <b>Input ECL</b>.</li><li>Isi tanggal, nilai penyisihan, dan dasar analisis/approval finance.</li><li>Nilai positif membentuk penyisihan; nilai negatif membalik penyisihan.</li></ol>
              <div className="mt-3 rounded bg-white p-3 text-xs"><b>Pembentukan:</b><br />Dr Beban Kerugian Kredit Ekspektasian `6350`<br />Cr Penyisihan Kerugian Piutang `1250`<br /><br /><b>Pembalikan:</b><br />Dr `1250`<br />Cr `6350`</div>
              <p className="mt-3 text-xs">Jangan mengisi ECL tanpa dasar. Nilai nol tetap perlu keterangan bahwa penilaian sudah dilakukan dan tidak material.</p>
            </article>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700"><b>Kontrol wajib:</b> periode harus OPEN; bukti penilaian disimpan; draft direview; posted journal immutable; koreksi melalui reversal; saldo Neraca harus ditie-out dengan kartu stok/aging.</div>
        </section>
      )}

      {/* Section 7: FAQ */}
      {isVisible('faq') && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
            <div className="p-1.5 bg-teal-100 text-teal-800 rounded-lg">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">9. Tanya Jawab & Masalah Umum (FAQ)</h2>
              <p className="text-xs text-gray-500">Solusi cepat kendala operasional yang sering ditemui.</p>
            </div>
          </div>

          <div className="space-y-2">
            {[
              {
                q: 'Muncul pesan: "Periode akuntansi untuk tanggal jurnal belum dibuat". Mengapa?',
                a: 'Sistem mewajibkan adanya periode akuntansi aktif (OPEN) untuk setiap tanggal transaksi. Solusinya: Buka menu "Periode Akunting" di sidebar, pilih entitas Anda, buat periode untuk bulan dan tahun bersangkutan dengan status OPEN.',
              },
              {
                q: 'Bagaimana cara merevisi nominal jurnal yang salah bila statusnya sudah "Posted"?',
                a: 'Jurnal posted bersifat immutable (terkunci) demi kepatuhan jejak audit. Solusinya: Klik tombol "Void" pada jurnal tersebut untuk membuat jurnal pembalik, lalu buat jurnal baru dengan nilai yang benar.',
              },
              {
                q: 'Mengapa rekening baru di COA tidak bisa dipilih saat input Jurnal Umum?',
                a: 'Hanya rekening dengan opsi "Akun Posting" yang dicentang yang bisa dipilih di baris jurnal. Rekening tanpa centang posting berfungsi sebagai Header (kategori induk).',
              },
              {
                q: 'Mengapa laporan keuangan cabang RPH saya kosong?',
                a: 'Pastikan filter Entitas di atas halaman laporan telah diarahkan ke nama RPH bersangkutan (misal: RPH DEPOK / RPH TAPOS / RPH BEKASI), serta rentang tanggal sudah mencakup tanggal transaksi.',
              },
              {
                q: 'Kapan transaksi harian penjualan/pembelian otomatis masuk ke jurnal?',
                a: 'Jurnal otomatis tercipta saat transaksi operasional diselesaikan atau disetujui, selama pemetaan akun sudah terisi dan periode akuntansi bulan tersebut berstatus OPEN.',
              },
            ].map((item, idx) => {
              const isOpen = !!expandedFaq[idx];
              return (
                <div key={idx} className="rounded-xl border border-gray-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    className="w-full flex items-center justify-between p-4 text-left bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <span className="font-semibold text-gray-900 text-xs md:text-sm flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      {item.q}
                    </span>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
                  </button>
                  {isOpen && (
                    <div className="p-4 bg-white border-t border-gray-200 text-xs md:text-sm text-gray-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Footer Support Banner */}
      <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 md:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-full bg-emerald-600 text-white shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-gray-900 text-sm">Butuh Konsultasi Pembukuan Lanjutan?</h4>
            <p className="text-xs text-gray-600">
              Hubungi Super Administrator atau Finance Internal Control TernaSys untuk bantuan teknis dan audit.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/akuntansi/coa')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-xs md:text-sm shadow-sm transition-all"
        >
          Buka Chart of Accounts
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
