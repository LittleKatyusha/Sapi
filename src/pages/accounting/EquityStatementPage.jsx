import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';

const today = new Date().toISOString().slice(0, 10);
const yearStart = `${new Date().getFullYear()}-01-01`;
const money = (value) => Number(value || 0).toLocaleString('id-ID');

export default function EquityStatementPage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [from, setFrom] = useState(yearStart);
  const [to, setTo] = useState(today);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    accountingService.getSettings().then((response) => {
      const list = response?.data ?? [];
      setSettings(list);
      if (list.length) setSettingId(String(list[0].id));
    }).catch((exception) => setError(exception?.message || 'Gagal memuat entitas.'));
  }, []);

  const load = async () => {
    if (!settingId) return;
    try {
      setLoading(true);
      setError('');
      const response = await accountingService.getEquityStatement({
        setting_id: Number(settingId),
        tanggal_from: from || undefined,
        tanggal_to: to || undefined,
      });
      setReport(response?.data ?? null);
    } catch (exception) {
      setReport(null);
      setError(exception?.message || 'Gagal memuat laporan perubahan ekuitas.');
    } finally {
      setLoading(false);
    }
  };

  const movements = report?.mutasi_modal ?? [];

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Laporan Perubahan Ekuitas</h1>
        <p className="mt-1 text-sm text-gray-500">Saldo awal, laba/rugi periode, mutasi modal, dan tie-out ke neraca.</p>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-5">
        <label className="text-sm text-gray-700 md:col-span-2">
          Entitas
          <select value={settingId} onChange={(event) => setSettingId(event.target.value)} className="mt-1 w-full rounded-lg border p-2">
            <option value="">Pilih entitas</option>
            {settings.map((setting) => (
              <option key={setting.id} value={setting.id}>{setting.nama_perusahaan} ({setting.entitas})</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-gray-700">Dari<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm text-gray-700">Sampai<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
        <div className="flex items-end"><button type="button" onClick={load} disabled={loading || !settingId} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{loading ? 'Memuat...' : 'Tampilkan'}</button></div>
      </section>

      {report && (
        <>
          {!report.is_reconciled && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Saldo akhir perubahan ekuitas belum tie-out dengan ekuitas neraca.
              Selisih: {money(report.saldo_akhir - report.balance_sheet_equity)}.
            </div>
          )}
          <section className="grid gap-4 md:grid-cols-4">
            <AmountCard label="Saldo Awal" value={report.saldo_awal} />
            <AmountCard label="Laba/Rugi Periode" value={report.laba_bersih} />
            <AmountCard label="Mutasi Modal" value={report.total_mutasi_modal} />
            <AmountCard label="Saldo Akhir" value={report.saldo_akhir} highlight />
          </section>
          <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
              <h2 className="text-sm font-semibold text-gray-800">Mutasi Akun Modal</h2>
              <span className="text-xs text-gray-500">Ekuitas neraca: {money(report.balance_sheet_equity)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-gray-600"><tr><th className="p-3">Kode</th><th className="p-3">Nama Akun</th><th className="p-3 text-right">Debit</th><th className="p-3 text-right">Kredit</th><th className="p-3 text-right">Mutasi Neto</th></tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {movements.map((row) => (
                    <tr key={row.coa_id}><td className="p-3 font-mono text-xs">{row.kode_akun}</td><td className="p-3">{row.nama_akun}</td><td className="p-3 text-right">{money(row.debit)}</td><td className="p-3 text-right">{money(row.credit)}</td><td className="p-3 text-right font-medium">{money(row.amount)}</td></tr>
                  ))}
                  {movements.length === 0 && <tr><td colSpan="5" className="p-6 text-center text-gray-400">Tidak ada mutasi akun modal pada periode ini.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function AmountCard({ label, value, highlight = false }) {
  return (
    <div className={`rounded-xl border p-4 shadow-sm ${highlight ? 'border-emerald-200 bg-emerald-50' : 'border-gray-200 bg-white'}`}>
      <p className="text-xs font-medium uppercase text-gray-500">{label}</p>
      <p className={`mt-1 text-lg font-bold ${highlight ? 'text-emerald-700' : 'text-gray-900'}`}>Rp {money(value)}</p>
    </div>
  );
}
