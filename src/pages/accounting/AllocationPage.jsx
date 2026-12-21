import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';

const today = new Date().toISOString().slice(0, 10);
const emptyTarget = { cost_center_id: '', rasio: '' };

export default function AllocationPage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [centers, setCenters] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [form, setForm] = useState({ nama_alokasi: '', coa_sumber_id: '' });
  const [targets, setTargets] = useState([{ ...emptyTarget }]);
  const [runDates, setRunDates] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    Promise.all([accountingService.getSettings(), accountingService.getCoa({ is_posting: 1 })])
      .then(([settingResponse, coaResponse]) => {
        const list = settingResponse?.data ?? [];
        setSettings(list);
        setAccounts(coaResponse?.data ?? []);
        if (list.length) setSettingId(String(list[0].id));
      })
      .catch((exception) => setError(exception?.message || 'Gagal memuat master akunting.'));
  }, []);

  const load = async () => {
    if (!settingId) return;
    try {
      setLoading(true);
      setError('');
      const [allocationResponse, centerResponse] = await Promise.all([
        accountingService.getAllocations({ setting_id: Number(settingId) }),
        accountingService.getCostCenters({ setting_id: Number(settingId) }),
      ]);
      setAllocations(allocationResponse?.data ?? []);
      setCenters(centerResponse?.data ?? []);
    } catch (exception) {
      setAllocations([]);
      setError(exception?.message || 'Gagal memuat alokasi biaya.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingId]);

  const updateTarget = (index, key, value) => {
    setTargets((current) => current.map((target, targetIndex) => (
      targetIndex === index ? { ...target, [key]: value } : target
    )));
  };

  const addTarget = () => setTargets((current) => [...current, { ...emptyTarget }]);
  const removeTarget = (index) => setTargets((current) => (
    current.length <= 1 ? current : current.filter((_, targetIndex) => targetIndex !== index)
  ));

  const reset = () => {
    setForm({ nama_alokasi: '', coa_sumber_id: '' });
    setTargets([{ ...emptyTarget }]);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!settingId) return;
    const normalizedTargets = targets.map((target) => ({
      cost_center_id: Number(target.cost_center_id),
      rasio: Number(target.rasio || 0),
    }));
    const totalRatio = normalizedTargets.reduce((total, target) => total + target.rasio, 0);
    if (normalizedTargets.some((target) => !target.cost_center_id)) {
      setError('Setiap target wajib memilih pusat biaya.');
      return;
    }
    if (Math.abs(totalRatio - 100) > 0.01) {
      setError('Total rasio alokasi harus 100%.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setNotice('');
      await accountingService.createAllocation({
        setting_id: Number(settingId),
        nama_alokasi: form.nama_alokasi.trim(),
        coa_sumber_id: Number(form.coa_sumber_id),
        targets: normalizedTargets,
      });
      setNotice('Konfigurasi alokasi disimpan.');
      reset();
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal menyimpan alokasi.');
    } finally {
      setSaving(false);
    }
  };

  const run = async (allocation) => {
    const tanggal = runDates[allocation.id] || today;
    if (!window.confirm(`Jalankan alokasi ${allocation.nama_alokasi} per ${tanggal}?`)) return;
    try {
      setError('');
      await accountingService.runAllocation(allocation.id, { tanggal });
      setNotice('Alokasi dijalankan dan jurnal diposting.');
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal menjalankan alokasi.');
    }
  };

  const remove = async (allocation) => {
    if (!window.confirm(`Hapus alokasi ${allocation.nama_alokasi}?`)) return;
    try {
      setError('');
      await accountingService.deleteAllocation(allocation.id);
      setNotice('Alokasi dihapus.');
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal menghapus alokasi.');
    }
  };
  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Alokasi Biaya</h1>
          <p className="mt-1 text-sm text-gray-500">Distribusikan saldo akun sumber ke beberapa pusat biaya berdasarkan rasio.</p>
        </div>
        <select value={settingId} onChange={(event) => setSettingId(event.target.value)} className="rounded-lg border p-2 text-sm">
          <option value="">Pilih entitas</option>
          {settings.map((setting) => <option key={setting.id} value={setting.id}>{setting.nama_perusahaan} ({setting.entitas})</option>)}
        </select>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Catatan: backend eksekusi alokasi masih memakai akun sumber sebagai akun tujuan (temuan P2-01). Konfigurasi di halaman ini siap dipakai setelah target COA alokasi diperbaiki.
      </div>

      <form onSubmit={save} className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <label className="text-sm text-gray-700">Nama Alokasi<input required maxLength="150" value={form.nama_alokasi} onChange={(event) => setForm({ ...form, nama_alokasi: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
          <label className="text-sm text-gray-700">Akun Sumber<select required value={form.coa_sumber_id} onChange={(event) => setForm({ ...form, coa_sumber_id: event.target.value })} className="mt-1 w-full rounded-lg border p-2"><option value="">Pilih akun</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.kode_akun} {account.nama_akun}</option>)}</select></label>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-gray-700">Target Pusat Biaya</h3><button type="button" onClick={addTarget} className="rounded border border-gray-300 px-3 py-1 text-xs">Tambah Target</button></div>
          {targets.map((target, index) => (
            <div key={`target-${index}`} className="grid grid-cols-1 gap-2 rounded-lg border border-gray-100 p-2 md:grid-cols-12">
              <select value={target.cost_center_id} onChange={(event) => updateTarget(index, 'cost_center_id', event.target.value)} className="rounded border p-2 text-sm md:col-span-8"><option value="">Pilih pusat biaya</option>{centers.map((center) => <option key={center.id} value={center.id}>{center.kode} {center.nama}</option>)}</select>
              <input type="number" min="0" max="100" step="0.01" placeholder="Rasio %" value={target.rasio} onChange={(event) => updateTarget(index, 'rasio', event.target.value)} className="rounded border p-2 text-sm md:col-span-3" />
              <button type="button" onClick={() => removeTarget(index)} disabled={targets.length <= 1} className="rounded border border-rose-200 px-2 py-1 text-xs text-rose-700 disabled:opacity-50 md:col-span-1">Hapus</button>
            </div>
          ))}
          <p className="text-xs text-gray-500">Total rasio: {targets.reduce((total, target) => total + Number(target.rasio || 0), 0)}%</p>
        </div>
        <div className="flex justify-end"><button type="submit" disabled={saving || !settingId} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{saving ? 'Menyimpan...' : 'Simpan Alokasi'}</button></div>
      </form>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b bg-gray-50 px-4 py-3"><h2 className="text-sm font-semibold text-gray-800">Daftar Alokasi</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-600"><tr><th className="p-3">Nama</th><th className="p-3">Akun Sumber</th><th className="p-3">Target</th><th className="p-3">Jalankan</th><th className="p-3">Aksi</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {allocations.map((allocation) => (
                <tr key={allocation.id}>
                  <td className="p-3 font-medium">{allocation.nama_alokasi}</td>
                  <td className="p-3">{allocation.coa_sumber ? `${allocation.coa_sumber.kode_akun} ${allocation.coa_sumber.nama_akun}` : allocation.coa_sumber_id}</td>
                  <td className="p-3 text-xs text-gray-600">{(allocation.targets ?? []).map((target) => {
                    const center = centers.find((item) => item.id === target.cost_center_id);
                    return `${center?.kode || target.cost_center_id} (${target.rasio}%)`;
                  }).join(', ') || '-'}</td>
                  <td className="p-3"><div className="flex items-center gap-2"><input type="date" value={runDates[allocation.id] || today} onChange={(event) => setRunDates({ ...runDates, [allocation.id]: event.target.value })} className="rounded border p-1 text-xs" /><button type="button" onClick={() => run(allocation)} className="rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-700">Jalankan</button></div></td>
                  <td className="p-3"><button type="button" onClick={() => remove(allocation)} className="rounded bg-rose-50 px-2 py-1 text-xs text-rose-700">Hapus</button></td>
                </tr>
              ))}
              {!loading && allocations.length === 0 && <tr><td colSpan="5" className="p-6 text-center text-gray-400">Belum ada konfigurasi alokasi.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

