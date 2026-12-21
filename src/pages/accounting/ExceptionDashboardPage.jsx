import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import accountingService from '../../services/accountingService';

const money = (value) => Number(value || 0).toLocaleString('id-ID');

export default function ExceptionDashboardPage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [data, setData] = useState(null);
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
      const response = await accountingService.getExceptionsDashboard({ setting_id: Number(settingId) });
      setData(response?.data ?? null);
    } catch (exception) {
      setData(null);
      setError(exception?.message || 'Gagal memuat dashboard exception.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingId]);

  const oldDrafts = data?.old_drafts ?? [];
  const unbalanced = data?.unbalanced_journals ?? [];
  const closingSoon = data?.closing_soon_periods ?? [];
  const totalIssues = oldDrafts.length + unbalanced.length + closingSoon.length;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Exception</h1>
          <p className="mt-1 text-sm text-gray-500">Temukan jurnal bermasalah dan periode yang mendekati tutup buku.</p>
        </div>
        <div className="flex gap-2">
          <select value={settingId} onChange={(event) => setSettingId(event.target.value)} className="rounded-lg border p-2 text-sm">
            <option value="">Pilih entitas</option>
            {settings.map((setting) => (
              <option key={setting.id} value={setting.id}>{setting.nama_perusahaan} ({setting.entitas})</option>
            ))}
          </select>
          <button type="button" onClick={load} disabled={loading || !settingId} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            {loading ? 'Memuat...' : 'Muat Ulang'}
          </button>
        </div>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <section className="grid gap-4 md:grid-cols-3">
        <SummaryCard label="Draft Lama" value={oldDrafts.length} tone="amber" />
        <SummaryCard label="Jurnal Tidak Balance" value={unbalanced.length} tone="rose" />
        <SummaryCard label="Periode Akan Tutup" value={closingSoon.length} tone="indigo" />
      </section>

      {data && totalIssues === 0 && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          Tidak ada exception pada entitas ini. Tetap lakukan review manual sebelum tutup buku.
        </div>
      )}
      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-800">Draft lebih dari batas</h2>
          <Link to="/akuntansi/jurnal" className="text-xs font-medium text-indigo-600">Buka Jurnal</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-600"><tr><th className="p-3">Nomor</th><th className="p-3">Tanggal</th><th className="p-3">Periode</th><th className="p-3 text-right">Debit</th><th className="p-3 text-right">Kredit</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {oldDrafts.map((journal) => (
                <tr key={journal.id}><td className="p-3 font-mono text-xs">{journal.nomor_jurnal}</td><td className="p-3">{String(journal.tanggal).slice(0, 10)}</td><td className="p-3">{journal.period?.nama_periode || '-'}</td><td className="p-3 text-right">{money(journal.total_debit)}</td><td className="p-3 text-right">{money(journal.total_credit)}</td></tr>
              ))}
              {!loading && oldDrafts.length === 0 && <tr><td colSpan="5" className="p-6 text-center text-gray-400">Tidak ada draft lama.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-800">Jurnal tidak balance</h2>
          <Link to="/akuntansi/jurnal" className="text-xs font-medium text-indigo-600">Buka Jurnal</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-600"><tr><th className="p-3">Nomor</th><th className="p-3">Status</th><th className="p-3">Tanggal</th><th className="p-3 text-right">Debit</th><th className="p-3 text-right">Kredit</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {unbalanced.map((journal) => (
                <tr key={journal.id}><td className="p-3 font-mono text-xs">{journal.nomor_jurnal}</td><td className="p-3 uppercase">{journal.status}</td><td className="p-3">{String(journal.tanggal).slice(0, 10)}</td><td className="p-3 text-right">{money(journal.total_debit)}</td><td className="p-3 text-right">{money(journal.total_credit)}</td></tr>
              ))}
              {!loading && unbalanced.length === 0 && <tr><td colSpan="5" className="p-6 text-center text-gray-400">Semua jurnal balance.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-800">Periode akan tutup dalam 5 hari</h2>
          <Link to="/akuntansi/tutup-tahun" className="text-xs font-medium text-indigo-600">Buka Tutup Tahun</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-600"><tr><th className="p-3">Kode</th><th className="p-3">Periode</th><th className="p-3">Tanggal Selesai</th><th className="p-3">Status</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {closingSoon.map((period) => (
                <tr key={period.id}><td className="p-3 font-mono text-xs">{period.kode_periode}</td><td className="p-3">{period.nama_periode}</td><td className="p-3">{String(period.tanggal_selesai).slice(0, 10)}</td><td className="p-3 uppercase">{period.status}</td></tr>
              ))}
              {!loading && closingSoon.length === 0 && <tr><td colSpan="4" className="p-6 text-center text-gray-400">Tidak ada periode yang akan tutup.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ label, value, tone }) {
  const toneClass = {
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
    rose: 'border-rose-200 bg-rose-50 text-rose-800',
    indigo: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  }[tone] || 'border-gray-200 bg-white text-gray-800';
  return <div className={`rounded-xl border p-4 shadow-sm ${toneClass}`}><p className="text-xs font-medium uppercase">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>;
}

