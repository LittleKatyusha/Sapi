import { accountingRoutes } from './accounting';

describe('accounting route registry (P1-10)', () => {
  const paths = accountingRoutes.map((route) => route.path);

  it.each([
    '/akuntansi/buku-besar-pembantu',
    '/akuntansi/perubahan-ekuitas',
    '/akuntansi/konsolidasi',
    '/akuntansi/audit-trail',
    '/akuntansi/exception-dashboard',
    '/akuntansi/rekonsiliasi-bank',
    '/akuntansi/tutup-tahun',
    '/akuntansi/anggaran',
    '/akuntansi/pusat-biaya',
    '/akuntansi/pajak',
    '/akuntansi/alokasi-biaya',
    '/akuntansi/jurnal-berulang',
  ])('registers %s', (path) => {
    expect(paths).toContain(path);
  });

  it('does not register the hidden NRV route', () => {
    expect(paths).not.toContain('/akuntansi/penilaian-nrv');
  });

  it('does not declare duplicate paths', () => {
    expect(new Set(paths).size).toBe(paths.length);
  });
});
