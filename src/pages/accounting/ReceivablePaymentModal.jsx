import { useState } from 'react';
import { X, Save } from 'lucide-react';
import accountingService from '../../services/accountingService';
import { formatCurrency } from '../../utils/currency';
import SearchableSelect from '../../components/shared/SearchableSelect';

const today = () => new Date().toISOString().slice(0, 10);
const digits = (value) => String(value ?? '').replace(/[^0-9]/g, '');
const display = (value) => (digits(value) ? Number(digits(value)).toLocaleString('id-ID') : '');

export default function ReceivablePaymentModal({ row, options, onClose, onSaved, onProcessing, onError }) {
  const bankOptions = (options?.bank_accounts ?? []).map((a) => ({ value: a.id, label: `${a.kode_akun} - ${a.nama_akun}` }));
  const defaultBank = row?.coa_bank_id || options?.coa_bank?.id || bankOptions[0]?.value || '';
  const [form, setForm] = useState({
    tanggal: today(),
    nilai: row?.outstanding ?? row?.nilai ?? '',
    coa_bank_id: defaultBank,
    catatan: '',
  });
  const [nilaiDisplay, setNilaiDisplay] = useState(display(row?.outstanding ?? row?.nilai));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const change = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const changeNilai = (event) => {
    const raw = digits(event.target.value);
    setForm((prev) => ({ ...prev, nilai: raw }));
    setNilaiDisplay(display(raw));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (Number(form.nilai) <= 0) return setError('Nilai pelunasan harus lebih dari nol.');
    if (!form.coa_bank_id) return setError('Rekening penerimaan wajib dipilih.');
    setSaving(true);
    onProcessing?.();
    try {
      await accountingService.payReceivable(row.id, {
        tanggal: form.tanggal,
        nilai: Number(form.nilai),
        coa_bank_id: Number(form.coa_bank_id),
        catatan: form.catatan,
      });
      await onSaved?.();
    } catch (e) {
      const data = e?.response?.data?.data;
      const message = (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : null) || e?.response?.data?.message || e.message || 'Gagal memposting penerimaan piutang.';
      setError(message);
      onError?.(message);
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';
  const label = 'mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <div>
            <h2 className="text-sm font-semibold">Penerimaan Piutang</h2>
            <p className="text-xs text-slate-500">{row.pihak} • Outstanding {formatCurrency(row.outstanding)}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={submit} className="space-y-3 p-5">
          {error && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div>
            <label className={label}>Tanggal</label>
            <input type="date" className={field} value={form.tanggal} onChange={(e) => change('tanggal', e.target.value)} />
          </div>
          <div>
            <label className={label}>Nilai</label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-slate-500">Rp</span>
              <input type="text" inputMode="numeric" aria-label="Nilai pelunasan" className={`${field} pl-9 text-right font-semibold tabular-nums`} value={nilaiDisplay} onChange={changeNilai} />
            </div>
          </div>
          <div>
            <label className={label}>Rekening Penerimaan</label>
            <SearchableSelect className="w-full" options={bankOptions} value={form.coa_bank_id} onChange={(v) => change('coa_bank_id', v)} placeholder="Pilih Kas/Bank" isClearable={false} accentColor="blue" />
          </div>
          <div>
            <label className={label}>Catatan</label>
            <input className={field} value={form.catatan} onChange={(e) => change('catatan', e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Batal</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              <Save className="h-4 w-4" /> {saving ? 'Memposting...' : 'Posting Penerimaan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
