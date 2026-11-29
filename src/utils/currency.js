/**
 * Formatter uang standar modul pinjaman/akuntansi.
 * Output: Rp 12.000.000
 */
export const formatCurrency = (value) => {
  const numeric = Number(value || 0);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return `Rp ${safe.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
};

export default formatCurrency;
