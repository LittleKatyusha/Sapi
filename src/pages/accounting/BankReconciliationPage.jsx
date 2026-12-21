import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';

const today = new Date().toISOString().slice(0, 10);
const money = (value) => Number(value || 0).toLocaleString('id-ID');

export default function BankReconciliationPage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [tanggal, setTanggal] = useState(today);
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
      const response = await accountingService.getBankReconciliation({
        setting_id: Number(settingId),
        tanggal: tanggal || undefined,
      });
      setReport(response?.data ?? null);
    } catch (exception) {
      setReport(null);
      setError(exception?.message || 'Gagal memuat rekonsiliasi bank.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingId]);

  const accounts = report?.accounts ?? [];

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Rekonsiliasi Bank</h1>
        <p className="mt-1 text-sm text-gray-500">Bandingkan saldo bank di GL dengan saldo mutasi/bank statement yang tercatat.</p>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <label className="text-sm text-gray-700">
          Entitas
          <select value={settingId} onChange={(event) => setSettingId(event.target.value)} className="mt-1 w-full rounded-lg border p-2">
            <option value="">Pilih entitas</option>
            {settings.map((setting) => (
              <option key={setting.id} value={setting.id}>{setting.nama_perusahaan} ({setting.entitas})</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-gray-700">
          Posisi Tanggal
          <input type="date" value={tanggal} onChange={(event) => setTanggal(event.target.value)} className="mt-1 w-full rounded-lg border p-2" />
        </label>
        <div className="flex items-end">
          <button type="button" onClick={load} disabled={loading || !settingId} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            {loading ? 'Memuat...' : 'Tampilkan'}
          </button>
        </div>
      </section>

      {report && (
        <>
          <section className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase text-gray-500">Saldo GL Kas/Bank</p>
              <p className="mt-1 text-xl font-bold text-gray-900">Rp {money(report.gl_balance)}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase text-gray-500">Saldo Mutasi Bank</p>
              <p className="mt-1 text-xl font-bold text-gray-900">Rp {money(report.bank_statement_balance)}</p>
            </div>
            <div className={`rounded-xl border p-4 shadow-sm ${report.is_reconciled ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
              <p className="text-xs font-medium uppercase">Selisih</p>
              <p className={`mt-1 text-xl font-bold ${report.is_reconciled ? 'text-emerald-700' : 'text-amber-800'}`}>Rp {money(report.variance)}</p>
              <p className={`mt-1 text-xs ${report.is_reconciled ? 'text-emerald-700' : 'text-amber-700'}`}>
                {report.is_reconciled ? 'Tie-out dengan GL.' : 'Perlu telusuri mutasi bank atau jurnal yang belum tercatat.'}
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b bg-gray-50 px-4 py-3">
              <h2 className="text-sm font-semibold text-gray-800">Akun Bank di GL</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-gray-600"><tr><th className="p-3">Kode</th><th className="p-3">Nama Akun</th><th className="p-3 text-right">Saldo</th></tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {accounts.map((account) => (
                    <tr key={account.id}><td className="p-3 font-mono text-xs">{account.kode_akun}</td><td className="p-3">{account.nama_akun}</td><td className="p-3 text-right">{money(account.saldo)}</td></tr>
                  ))}
                  {accounts.length === 0 && <tr><td colSpan="3" className="p-6 text-center text-gray-400">Mapping akun BANK belum tersedia atau belum ada mutasi.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
