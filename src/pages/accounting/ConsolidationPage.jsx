import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';

const today = new Date().toISOString().slice(0, 10);
const yearStart = `${new Date().getFullYear()}-01-01`;
const money = (value) => Number(value || 0).toLocaleString('id-ID');

export default function ConsolidationPage() {
  const [settings, setSettings] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [from, setFrom] = useState(yearStart);
  const [to, setTo] = useState(today);
  const [asOf, setAsOf] = useState(today);
  const [tab, setTab] = useState('trial-balance');
  const [trialBalance, setTrialBalance] = useState(null);
  const [balanceSheet, setBalanceSheet] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    accountingService.getSettings().then((response) => {
      const list = response?.data ?? [];
      setSettings(list);
      setSelectedIds(list.slice(0, 2).map((setting) => setting.id));
    }).catch((exception) => setError(exception?.message || 'Gagal memuat entitas.'));
  }, []);

  const toggleSetting = (id) => {
    setSelectedIds((current) => (
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    ));
  };

  const load = async () => {
    if (selectedIds.length < 2) {
      setError('Pilih minimal dua entitas untuk konsolidasi.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      if (tab === 'trial-balance') {
        const response = await accountingService.getConsolidatedTrialBalance({
          setting_ids: selectedIds,
          tanggal_from: from || undefined,
          tanggal_to: to || undefined,
        });
        setTrialBalance(response?.data ?? null);
      } else {
        const response = await accountingService.getConsolidatedBalanceSheet({
          setting_ids: selectedIds,
          as_of: asOf || undefined,
        });
        setBalanceSheet(response?.data ?? null);
      }
    } catch (exception) {
      setError(exception?.message || 'Gagal memuat laporan konsolidasi.');
    } finally {
      setLoading(false);
    }
  };

  const accounts = trialBalance?.accounts ?? [];
  const entities = balanceSheet?.entities ?? [];

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Konsolidasi</h1>
        <p className="mt-1 text-sm text-gray-500">Gabungkan neraca saldo atau neraca beberapa entitas. Eliminasi intercompany belum diterapkan (P2-02).</p>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <section className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div>
          <p className="text-sm font-medium text-gray-700">Entitas</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {settings.map((setting) => (
              <label key={setting.id} className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm">
                <input type="checkbox" checked={selectedIds.includes(setting.id)} onChange={() => toggleSetting(setting.id)} />
                <span>{setting.nama_perusahaan} ({setting.entitas})</span>
              </label>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <button type="button" onClick={() => setTab('trial-balance')} className={`rounded-lg px-3 py-2 text-sm ${tab === 'trial-balance' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}>Neraca Saldo</button>
          <button type="button" onClick={() => setTab('balance-sheet')} className={`rounded-lg px-3 py-2 text-sm ${tab === 'balance-sheet' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-700'}`}>Neraca</button>
          {tab === 'trial-balance' ? (
            <>
              <label className="text-sm text-gray-700">Dari<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="ml-1 rounded-lg border p-2" /></label>
              <label className="text-sm text-gray-700">Sampai<input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="ml-1 rounded-lg border p-2" /></label>
            </>
          ) : (
            <label className="text-sm text-gray-700">Per Tanggal<input type="date" value={asOf} onChange={(event) => setAsOf(event.target.value)} className="ml-1 rounded-lg border p-2" /></label>
          )}
          <button type="button" onClick={load} disabled={loading || selectedIds.length < 2} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{loading ? 'Memuat...' : 'Tampilkan'}</button>
        </div>
        <p className="text-xs text-gray-500">Terpilih: {selectedIds.length} entitas.</p>
      </section>
      {tab === 'trial-balance' && trialBalance && (
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
            <h2 className="text-sm font-semibold text-gray-800">Neraca Saldo Konsolidasi</h2>
            <span className={`text-xs font-medium ${trialBalance.is_balanced ? 'text-emerald-700' : 'text-rose-700'}`}>{trialBalance.is_balanced ? 'Balance' : 'Tidak balance'}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-gray-600"><tr><th className="p-3">Kode</th><th className="p-3">Nama Akun</th><th className="p-3 text-right">Debit</th><th className="p-3 text-right">Kredit</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {accounts.map((account) => <tr key={account.kode_akun}><td className="p-3 font-mono text-xs">{account.kode_akun}</td><td className="p-3">{account.nama_akun}</td><td className="p-3 text-right">{money(account.debit)}</td><td className="p-3 text-right">{money(account.credit)}</td></tr>)}
                {accounts.length === 0 && <tr><td colSpan="4" className="p-6 text-center text-gray-400">Tidak ada data.</td></tr>}
              </tbody>
              <tfoot className="border-t bg-gray-50 font-semibold"><tr><td colSpan="2" className="p-3">Total</td><td className="p-3 text-right">{money(trialBalance.total_debit)}</td><td className="p-3 text-right">{money(trialBalance.total_credit)}</td></tr></tfoot>
            </table>
          </div>
        </section>
      )}

      {tab === 'balance-sheet' && balanceSheet && (
        <>
          <section className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium uppercase text-gray-500">Total Aset</p><p className="mt-1 text-xl font-bold">Rp {money(balanceSheet.total_asset)}</p></div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"><p className="text-xs font-medium uppercase text-gray-500">Total Kewajiban + Ekuitas</p><p className="mt-1 text-xl font-bold">Rp {money(balanceSheet.total_liability_equity)}</p></div>
            <div className={`rounded-xl border p-4 shadow-sm ${balanceSheet.is_balanced ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`}><p className="text-xs font-medium uppercase">Status</p><p className={`mt-1 text-xl font-bold ${balanceSheet.is_balanced ? 'text-emerald-700' : 'text-rose-700'}`}>{balanceSheet.is_balanced ? 'Balance' : 'Tidak balance'}</p></div>
          </section>
          <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b bg-gray-50 px-4 py-3"><h2 className="text-sm font-semibold text-gray-800">Kontribusi per Entitas</h2></div>
            <table className="w-full text-left text-sm">
              <thead className="border-b text-gray-600"><tr><th className="p-3">Setting ID</th><th className="p-3 text-right">Total Aset</th><th className="p-3 text-right">Kewajiban + Ekuitas</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {entities.map((entity) => <tr key={entity.setting_id}><td className="p-3">{settings.find((setting) => setting.id === entity.setting_id)?.nama_perusahaan || entity.setting_id}</td><td className="p-3 text-right">{money(entity.total_asset)}</td><td className="p-3 text-right">{money(entity.total_liability_equity)}</td></tr>)}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}

