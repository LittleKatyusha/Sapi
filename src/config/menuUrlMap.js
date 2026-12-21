/**
 * URL mapping from backend sys_menu.url to frontend React Router paths.
 * Single source of truth — used by useDynamicMenu hook and any other
 * component that needs to normalize menu URLs.
 *
 * When adding a new menu item, add the mapping here once.
 */
export const MENU_URL_MAPPING = {
  // Dashboard
  'dashboard': '/dashboard',

  // HO modules
  'pembelian': '/ho/pembelian',
  'penjualan': '/ho/penjualan',

  // Feedmil modules (top-level parent)
  'pembelian-feedmil': '/feedmil/pembelian-feedmil',
  'pembelian-ovk': '/feedmil/pembelian-ovk',
  'pembelian-lain-lain-feedmil': '/feedmil/pembelian-lain-lain',
  'resep-konsentrat': '/feedmil/resep-konsentrat',
  'penjualan-konsentrat': '/feedmil/penjualan-konsentrat',
  'penjualan-ovk-ho': '/feedmil/penjualan-ovk',
  'penerimaan-feedmill': '/feedmil/keuangan/penerimaan',
  'pengeluaran-feedmill': '/feedmil/keuangan/pengeluaran',
  'keuangan/pengeluaran': '/ho/keuangan/pengeluaran',
  'keuangan-pengeluaran': '/ho/keuangan/pengeluaran',
  'keuangan/penerimaan': '/ho/keuangan/penerimaan',
  'keuangan-penerimaan': '/ho/keuangan/penerimaan',

  // Master data
  'kandang-office': '/master-data/kandang-office',
  'jenis-hewan': '/master-data/jenis-hewan',
  'klasifikasi-hewan': '/master-data/klasifikasi-hewan',
  'klasifikasi-ovk': '/master-data/klasifikasi-ovk',
  'klasifikasi-feedmil': '/master-data/klasifikasi-feedmil',
  'supplier': '/master-data/supplier',
  'pelanggan': '/master-data/pelanggan',
  'outlet': '/master-data/outlet',
  'produk-gds': '/master-data/produk-gds',
  'eartag': '/master-data/eartag',
  'reseller': '/master-data/reseller',
  'pembeli-ho': '/master-data/pembeli-ho',
  'item-kulit': '/master-data/item-kulit',
  'item-feedmil': '/master-data/item-feedmil',
  'item-ovk': '/master-data/item-ovk',
  'item-lain-lain': '/master-data/item-lain-lain',
  'nama-item': '/master-data/nama-item',
  'klasifikasi-lain-lain': '/master-data/klasifikasi-lain-lain',
  'persetujuan-ho': '/master-data/persetujuan-ho',
  'persetujuan-rph': '/master-data/persetujuan-rph',
  'persetujuan-feedmil': '/master-data/persetujuan-feedmil',
  'satuan': '/master-data/satuan',
  'barang': '/master-data/barang',
  'item-potong': '/master-data/item-potong',
  'boning': '/master-data/boning',
  'item-boning': '/master-data/boning',
  'daging': '/master-data/daging',
  'karkas': '/master-data/karkas',
  'tarifdof': '/master-data/tarif-dof',
  'jenispenjualanho': '/master-data/jenis-penjualan-ho',
  'provinsi': '/master-data/provinsi',
  'kabupaten': '/master-data/kabupaten',
  'kecamatan': '/master-data/kecamatan',
  'kelurahan': '/master-data/kelurahan',
  'bank': '/master-data/bank',
  'parameter': '/master-data/parameter',

  // RPH modules
  'penjualan-sapi-utuh': '/rph/penjualan-sapi-utuh',
  'penjualan-doka-utuh': '/rph/penjualan-doka-utuh',
  'penjualan-kulit': '/rph/penjualan-kulit',
  'penawaran': '/rph/penawaran',
  'stok-sapi-qurban': '/rph/stok-sapi-qurban',
  'stok-doka': '/rph/stok-doka',
  'perpindahan-ternak': '/rph/perpindahan-ternak',
  'pembelian-konsentrat': '/rph/pembelian-konsentrat',
  'pembelian-ovk-rph': '/rph/pembelian-ovk',

  // Reports
  'nota-supplier': '/reports/nota-supplier',
  'semua-supplier': '/reports/semua-supplier',
  'pajak': '/reports/pajak',

  // Accounting
  'akuntansi/aset-tetap': '/akuntansi/aset-tetap',
  'akuntansi/pinjaman': '/akuntansi/pinjaman',
  'akuntansi/piutang': '/akuntansi/piutang',
  'akuntansi/arus-kas': '/akuntansi/arus-kas',
  'akuntansi/saldo-awal': '/akuntansi/saldo-awal',
  'akuntansi/panduan': '/akuntansi/panduan',
  'akuntansi/petunjuk': '/akuntansi/panduan',
  'akuntansi/buku-besar-pembantu': '/akuntansi/buku-besar-pembantu',
  'akuntansi/perubahan-ekuitas': '/akuntansi/perubahan-ekuitas',
  'akuntansi/konsolidasi': '/akuntansi/konsolidasi',
  'akuntansi/audit-trail': '/akuntansi/audit-trail',
  'akuntansi/exception-dashboard': '/akuntansi/exception-dashboard',
  'akuntansi/rekonsiliasi-bank': '/akuntansi/rekonsiliasi-bank',
  'akuntansi/tutup-tahun': '/akuntansi/tutup-tahun',
  'akuntansi/anggaran': '/akuntansi/anggaran',
  'akuntansi/pusat-biaya': '/akuntansi/pusat-biaya',
  'akuntansi/pajak': '/akuntansi/pajak',
  'akuntansi/alokasi-biaya': '/akuntansi/alokasi-biaya',
  'akuntansi/jurnal-berulang': '/akuntansi/jurnal-berulang',

  // System
  'permission-management': '/system/permission-management',
  'roles': '/system/roles',
  'users': '/system/users',
  'manual-job': '/system/manual-job',
  'system': '#',

  // HRIS
  'hr/employees': '/hr/employees',
  'hr/attendance': '/hr/attendance',
  'hr/leave-requests': '/hr/leave-requests',

  // Settings
  'settings': '/settings',
};

/**
 * Normalize a backend menu URL to a frontend route path.
 * Falls back to `/${cleanUrl}` if no mapping exists.
 */
export const normalizeMenuUrl = (url) => {
  // Preserve virtual parent anchors; they toggle children and have no route.
  if (!url || url === '#' || url.startsWith('#') || url.startsWith('/#')) return url;
  const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
  return MENU_URL_MAPPING[cleanUrl] || `/${cleanUrl}`;
};
