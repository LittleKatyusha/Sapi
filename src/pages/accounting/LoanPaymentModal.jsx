import { useState } from 'react';
import { X, CreditCard } from 'lucide-react';
import accountingService from '../../services/accountingService';
import { formatCurrency as fmt } from '../../utils/currency';
import SearchableSelect from '../../components/shared/SearchableSelect';

const todayLocal = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
};

const formatAmountInput = (value) => {
  const digits = String(value ?? '').replace(/[^0-9]/g, '');
  return digits ? Number(digits).toLocaleString('id-ID') : '';
};

export default function LoanPaymentModal({ loan, options, onClose, onSaved }) {
  const next = loan?.next_installment;
  const [form, setForm] = useState({
    tanggal: todayLocal(),
    pokok: next?.pokok ?? '',
    bunga: next?.bunga ?? '',
    biaya: '',
    coa_bank_id: loan?.coa_bank_id || '',
    catatan: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [amountDisplay, setAmountDisplay] = useState({
    pokok: formatAmountInput(next?.pokok),
    bunga: formatAmountInput(next?.bunga),
    biaya: '',
  });

  const change = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const changeAmount = (key, event) => {
    const digits = event.target.value.replace(/[^0-9]/g, '');
    change(key, digits);
    setAmountDisplay((prev) => ({ ...prev, [key]: formatAmountInput(digits) }));
  };
  const total = Number(form.pokok || 0) + Number(form.bunga || 0) + Number(form.biaya || 0);
  const bankAccountOptions = (options?.bank_accounts?.length
    ? options.bank_accounts
    : (loan?.coa_bank ? [loan.coa_bank] : [])
  ).map((a) => ({ value: a.id, label: `${a.kode_akun} - ${a.nama_akun}` }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (total <= 0) return setError('Total pembayaran harus lebih besar dari nol.');
    if (!form.coa_bank_id) return setError('COA bank wajib dipilih.');

    setSaving(true);
    try {
      await accountingService.payLoan(loan.id, {
        tanggal: form.tanggal,
        pokok: Number(form.pokok || 0),
        bunga: Number(form.bunga || 0),
        biaya: Number(form.biaya || 0),
        coa_bank_id: Number(form.coa_bank_id),
        catatan: form.catatan,
      });
      await onSaved?.();
    } catch (e) {
      const data = e?.response?.data?.data;
      setError(
        (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : null)
          || e?.response?.data?.message
          || e.message
          || 'Gagal memposting pembayaran.',
      );
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm';
  const label = 'mb-1 block text-xs font-medium text-slate-600';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4">
      <div className="my-8 w-full max-w-xl rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-semibold">Pembayaran Pinjaman</h2>
            <p className="text-xs text-slate-500">{loan.kreditur} • Sisa pokok {fmt(loan.outstanding_pokok)}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={submit} className="space-y-4 p-5">
          {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={label}>Tanggal Bayar</label>
              <input type="date" className={field} value={form.tanggal} onChange={(e) => change('tanggal', e.target.value)} />
            </div>
            <div>
              <label className={label}>COA Bank</label>
              <SearchableSelect
                className="w-full"
                options={bankAccountOptions}
                value={form.coa_bank_id ? Number(form.coa_bank_id) : ''}
                onChange={(value) => change('coa_bank_id', value)}
                placeholder="Pilih rekening Kas/Bank"
                isClearable={false}
                accentColor="blue"
              />
              <p className="mt-1 text-xs text-slate-500">Hanya akun Kas/Bank (10xx).</p>
            </div>
            <div>
              <label className={label}>Pokok</label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-slate-500">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label="Pokok pembayaran"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-right text-sm font-semibold tabular-nums outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  value={amountDisplay.pokok}
                  onChange={(e) => changeAmount('pokok', e)}
                  placeholder="0"
                />
              </div>
            </div>
            <div>
              <label className={label}>Bunga</label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-slate-500">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label="Bunga pembayaran"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-right text-sm font-semibold tabular-nums outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  value={amountDisplay.bunga}
                  onChange={(e) => changeAmount('bunga', e)}
                  placeholder="0"
                />
              </div>
            </div>
            <div>
              <label className={label}>Biaya Admin</label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-slate-500">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label="Biaya admin pembayaran"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-right text-sm font-semibold tabular-nums outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  value={amountDisplay.biaya}
                  onChange={(e) => changeAmount('biaya', e)}
                  placeholder="0"
                />
              </div>
            </div>
            <div>
              <label className={label}>Total</label>
              <div className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold">{fmt(total)}</div>
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Catatan</label>
              <input className={field} value={form.catatan} onChange={(e) => change('catatan', e.target.value)} />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <div className="font-medium text-slate-700">Jurnal yang akan diposting</div>
            <div className="mt-1">Dr {loan.coa_hutang?.kode_akun || '2130'} (pokok) {Number(form.bunga) > 0 ? `+ Dr beban bunga ${fmt(form.bunga)}` : ''} {Number(form.biaya) > 0 ? `+ Dr beban admin ${fmt(form.biaya)}` : ''}</div>
            <div>Cr Bank {fmt(total)}</div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50">Batal</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              <CreditCard className="h-4 w-4" /> {saving ? 'Memposting...' : 'Posting Pembayaran'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
