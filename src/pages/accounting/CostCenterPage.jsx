import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';

const emptyForm = { kode: '', nama: '', tipe: 'cost', parent_id: '', is_active: true };

export default function CostCenterPage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [centers, setCenters] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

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
      const response = await accountingService.getCostCenters({ setting_id: Number(settingId) });
      setCenters(response?.data ?? []);
    } catch (exception) {
      setCenters([]);
      setError(exception?.message || 'Gagal memuat pusat biaya.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingId]);

  const reset = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!settingId) return;
    try {
      setSaving(true);
      setError('');
      setNotice('');
      const payload = {
        kode: form.kode.trim(),
        nama: form.nama.trim(),
        tipe: form.tipe,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
        is_active: Boolean(form.is_active),
      };
      if (editingId) {
        await accountingService.updateCostCenter(editingId, payload);
        setNotice('Pusat biaya diperbarui.');
      } else {
        await accountingService.createCostCenter({ setting_id: Number(settingId), ...payload });
        setNotice('Pusat biaya dibuat.');
      }
      reset();
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal menyimpan pusat biaya.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (center) => {
    setEditingId(center.id);
    setForm({
      kode: center.kode || '',
      nama: center.nama || '',
      tipe: center.tipe || 'cost',
      parent_id: center.parent_id ? String(center.parent_id) : '',
      is_active: center.is_active !== false,
    });
  };

  const remove = async (center) => {
    if (!window.confirm(`Hapus pusat biaya ${center.kode} ${center.nama}?`)) return;
    try {
      setError('');
      await accountingService.deleteCostCenter(center.id);
      setNotice('Pusat biaya dihapus.');
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal menghapus pusat biaya.');
    }
  };
  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pusat Biaya</h1>
          <p className="mt-1 text-sm text-gray-500">Kelola cost/profit center untuk alokasi dan analisis anggaran.</p>
        </div>
        <select value={settingId} onChange={(event) => setSettingId(event.target.value)} className="rounded-lg border p-2 text-sm">
          <option value="">Pilih entitas</option>
          {settings.map((setting) => <option key={setting.id} value={setting.id}>{setting.nama_perusahaan} ({setting.entitas})</option>)}
        </select>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

      <form onSubmit={save} className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-6">
        <label className="text-sm text-gray-700">Kode<input required maxLength="20" value={form.kode} onChange={(event) => setForm({ ...form, kode: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm text-gray-700 md:col-span-2">Nama<input required maxLength="150" value={form.nama} onChange={(event) => setForm({ ...form, nama: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm text-gray-700">Tipe<select value={form.tipe} onChange={(event) => setForm({ ...form, tipe: event.target.value })} className="mt-1 w-full rounded-lg border p-2"><option value="cost">Cost</option><option value="profit">Profit</option></select></label>
        <label className="text-sm text-gray-700">Induk<select value={form.parent_id} onChange={(event) => setForm({ ...form, parent_id: event.target.value })} className="mt-1 w-full rounded-lg border p-2"><option value="">Tanpa induk</option>{centers.filter((center) => center.id !== editingId).map((center) => <option key={center.id} value={center.id}>{center.kode} {center.nama}</option>)}</select></label>
        <div className="flex items-end gap-2">
          <button type="submit" disabled={saving || !settingId} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{saving ? 'Menyimpan...' : editingId ? 'Update' : 'Tambah'}</button>
          {editingId && <button type="button" onClick={reset} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">Batal</button>}
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b bg-gray-50 px-4 py-3"><h2 className="text-sm font-semibold text-gray-800">Daftar Pusat Biaya</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-600"><tr><th className="p-3">Kode</th><th className="p-3">Nama</th><th className="p-3">Tipe</th><th className="p-3">Induk</th><th className="p-3">Status</th><th className="p-3">Aksi</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {centers.map((center) => (
                <tr key={center.id}><td className="p-3 font-mono text-xs">{center.kode}</td><td className="p-3">{center.nama}</td><td className="p-3 uppercase">{center.tipe}</td><td className="p-3">{centers.find((item) => item.id === center.parent_id)?.kode || '-'}</td><td className="p-3">{center.is_active ? 'Aktif' : 'Nonaktif'}</td><td className="p-3"><div className="flex gap-2"><button type="button" onClick={() => edit(center)} className="rounded bg-indigo-50 px-2 py-1 text-xs text-indigo-700">Edit</button><button type="button" onClick={() => remove(center)} className="rounded bg-rose-50 px-2 py-1 text-xs text-rose-700">Hapus</button></div></td></tr>
              ))}
              {!loading && centers.length === 0 && <tr><td colSpan="6" className="p-6 text-center text-gray-400">Belum ada pusat biaya.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

