import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';

const today = new Date().toISOString().slice(0, 10);
const money = (value) => Number(value || 0).toLocaleString('id-ID');
const BUCKETS = [
  ['current', '0-30'],
  ['b31_60', '31-60'],
  ['b61_90', '61-90'],
  ['b91_120', '91-120'],
  ['b120', '>120'],
];

export default function SubledgerPage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [tipe, setTipe] = useState('ar');
  const [asOf, setAsOf] = useState(today);
  const [view, setView] = useState('aging');
  const [aging, setAging] = useState(null);
  const [outstanding, setOutstanding] = useState([]);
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
      const params = { setting_id: Number(settingId), as_of: asOf || undefined };
      if (view === 'aging') {
        const response = tipe === 'ar'
          ? await accountingService.getArAging(params)
          : await accountingService.getApAging(params);
        setAging(response?.data ?? null);
        setOutstanding([]);
      } else {
        const response = tipe === 'ar'
          ? await accountingService.getArOutstanding({ setting_id: Number(settingId) })
          : await accountingService.getApOutstanding({ setting_id: Number(settingId) });
        setOutstanding(response?.data ?? []);
        setAging(null);
      }
    } catch (exception) {
      setAging(null);
      setOutstanding([]);
      setError(exception?.message || 'Gagal memuat buku besar pembantu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingId, tipe, view]);

  const counterparties = aging?.counterparties ?? [];

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Buku Besar Pembantu (AR/AP)</h1>
        <p className="mt-1 text-sm text-gray-500">Aging dan outstanding piutang/usaha per counterparty, dengan alokasi pembayaran FIFO.</p>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-6">
        <label className="text-sm text-gray-700 md:col-span-2">Entitas<select value={settingId} onChange={(event) => setSettingId(event.target.value)} className="mt-1 w-full rounded-lg border p-2"><option value="">Pilih entitas</option>{settings.map((setting) => <option key={setting.id} value={setting.id}>{setting.nama_perusahaan} ({setting.entitas})</option>)}</select></label>
        <label className="text-sm text-gray-700">Tipe<select value={tipe} onChange={(event) => setTipe(event.target.value)} className="mt-1 w-full rounded-lg border p-2"><option value="ar">Piutang (AR)</option><option value="ap">Utang (AP)</option></select></label>
        <label className="text-sm text-gray-700">Tampilan<select value={view} onChange={(event) => setView(event.target.value)} className="mt-1 w-full rounded-lg border p-2"><option value="aging">Aging</option><option value="outstanding">Outstanding</option></select></label>
        <label className="text-sm text-gray-700">Per Tanggal<input type="date" value={asOf} onChange={(event) => setAsOf(event.target.value)} className="mt-1 w-full rounded-lg border p-2" /></label>
        <div className="flex items-end"><button type="button" onClick={load} disabled={loading || !settingId} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{loading ? 'Memuat...' : 'Tampilkan'}</button></div>
      </section>
      {view === 'aging' && aging && (
        <>
          <section className="grid gap-3 md:grid-cols-6">
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3"><p className="text-xs uppercase text-indigo-700">Total Outstanding</p><p className="mt-1 text-lg font-bold text-indigo-900">{money(aging.total_outstanding)}</p></div>
            {BUCKETS.map(([key, label]) => <div key={key} className="rounded-xl border border-gray-200 bg-white p-3"><p className="text-xs uppercase text-gray-500">{label}</p><p className="mt-1 text-lg font-bold">{money(aging.buckets?.[key])}</p></div>)}
          </section>
          <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b bg-gray-50 px-4 py-3"><h2 className="text-sm font-semibold text-gray-800">Aging per Counterparty</h2></div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-gray-600"><tr><th className="p-3">Counterparty</th><th className="p-3">Tipe</th><th className="p-3 text-right">Outstanding</th>{BUCKETS.map(([key, label]) => <th key={key} className="p-3 text-right">{label}</th>)}</tr></thead>
                <tbody className="divide-y divide-gray-100">
                  {counterparties.map((row) => (
                    <tr key={`${row.counterparty_type}-${row.counterparty_id}-${row.counterparty_name}`}><td className="p-3">{row.counterparty_name}</td><td className="p-3">{row.counterparty_type}</td><td className="p-3 text-right font-medium">{money(row.outstanding)}</td>{BUCKETS.map(([key]) => <td key={key} className="p-3 text-right">{money(row.buckets?.[key])}</td>)}</tr>
                  ))}
                  {counterparties.length === 0 && <tr><td colSpan="8" className="p-6 text-center text-gray-400">Tidak ada saldo outstanding.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {view === 'outstanding' && (
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b bg-gray-50 px-4 py-3"><h2 className="text-sm font-semibold text-gray-800">Saldo per Counterparty</h2></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-gray-600"><tr><th className="p-3">Counterparty</th><th className="p-3">Tipe</th><th className="p-3">Aktivitas Terakhir</th><th className="p-3 text-right">Outstanding</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {outstanding.map((row) => <tr key={`${row.counterparty_type}-${row.counterparty_id}-${row.counterparty_name}`}><td className="p-3">{row.counterparty_name}</td><td className="p-3">{row.counterparty_type}</td><td className="p-3">{row.last_activity ? String(row.last_activity).slice(0, 10) : '-'}</td><td className="p-3 text-right font-medium">{money(row.outstanding)}</td></tr>)}
                {!loading && outstanding.length === 0 && <tr><td colSpan="4" className="p-6 text-center text-gray-400">Tidak ada saldo outstanding.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

