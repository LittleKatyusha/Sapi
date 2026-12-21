import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';

const today = new Date().toISOString().slice(0, 10);
const emptyForm = {
  nama_template: '',
  tipe_jurnal: 'MEMORIAL',
  frequency: 'monthly',
  start_date: today,
  end_date: '',
  keterangan: '',
};
const emptyLine = { coa_id: '', debit: '', credit: '' };

export default function RecurringJournalPage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [lines, setLines] = useState([{ ...emptyLine }, { ...emptyLine }]);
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
      const response = await accountingService.getRecurring({ setting_id: Number(settingId) });
      setTemplates(response?.data ?? []);
    } catch (exception) {
      setTemplates([]);
      setError(exception?.message || 'Gagal memuat jurnal berulang.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingId]);

  const updateLine = (index, key, value) => {
    setLines((current) => current.map((line, lineIndex) => (
      lineIndex === index ? { ...line, [key]: value } : line
    )));
  };

  const addLine = () => setLines((current) => [...current, { ...emptyLine }]);
  const removeLine = (index) => setLines((current) => (
    current.length <= 2 ? current : current.filter((_, lineIndex) => lineIndex !== index)
  ));

  const resetForm = () => {
    setForm(emptyForm);
    setLines([{ ...emptyLine }, { ...emptyLine }]);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!settingId) return;
    const normalizedLines = lines.map((line) => ({
      coa_id: Number(line.coa_id),
      debit: Number(line.debit || 0),
      credit: Number(line.credit || 0),
    }));
    const totalDebit = normalizedLines.reduce((total, line) => total + line.debit, 0);
    const totalCredit = normalizedLines.reduce((total, line) => total + line.credit, 0);
    if (normalizedLines.some((line) => !line.coa_id)) {
      setError('Semua baris wajib memilih akun.');
      return;
    }
    if (Math.abs(totalDebit - totalCredit) > 0.01 || totalDebit <= 0) {
      setError('Total debit dan kredit harus sama dan lebih besar dari nol.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setNotice('');
      await accountingService.createRecurring({
        setting_id: Number(settingId),
        nama_template: form.nama_template.trim(),
        tipe_jurnal: form.tipe_jurnal || 'MEMORIAL',
        frequency: form.frequency,
        start_date: form.start_date,
        end_date: form.end_date || null,
        keterangan: form.keterangan || null,
        lines: normalizedLines,
      });
      setNotice('Template jurnal berulang dibuat.');
      resetForm();
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal menyimpan jurnal berulang.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (template) => {
    try {
      setError('');
      await accountingService.updateRecurring(template.id, {
        nama_template: template.nama_template,
        tipe_jurnal: template.tipe_jurnal,
        keterangan: template.keterangan,
        frequency: template.frequency,
        start_date: String(template.start_date).slice(0, 10),
        end_date: template.end_date ? String(template.end_date).slice(0, 10) : null,
        is_active: !template.is_active,
        lines: (template.lines ?? []).map((line) => ({
          coa_id: Number(line.coa_id),
          debit: Number(line.debit || 0),
          credit: Number(line.credit || 0),
        })),
      });
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal mengubah status template.');
    }
  };

  const remove = async (template) => {
    if (!window.confirm(`Hapus template ${template.nama_template}?`)) return;
    try {
      setError('');
      await accountingService.deleteRecurring(template.id);
      setNotice('Template jurnal berulang dihapus.');
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal menghapus template.');
    }
  };
  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jurnal Berulang</h1>
          <p className="mt-1 text-sm text-gray-500">Template jurnal otomatis untuk sewa, depresiasi, dan biaya berulang lain.</p>
        </div>
        <select value={settingId} onChange={(event) => setSettingId(event.target.value)} className="rounded-lg border p-2 text-sm">
          <option value="">Pilih entitas</option>
          {settings.map((setting) => <option key={setting.id} value={setting.id}>{setting.nama_perusahaan} ({setting.entitas})</option>)}
        </select>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

      <form onSubmit={save} className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-800">Template Baru</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-6">
          <label className="text-sm text-gray-700 md:col-span-2">Nama Template<input required maxLength="150" value={form.nama_template} onChange={(event) => setForm({ ...form, nama_template: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
          <label className="text-sm text-gray-700">Tipe Jurnal<input value={form.tipe_jurnal} onChange={(event) => setForm({ ...form, tipe_jurnal: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
          <label className="text-sm text-gray-700">Frekuensi<select value={form.frequency} onChange={(event) => setForm({ ...form, frequency: event.target.value })} className="mt-1 w-full rounded-lg border p-2"><option value="daily">Harian</option><option value="weekly">Mingguan</option><option value="monthly">Bulanan</option><option value="yearly">Tahunan</option></select></label>
          <label className="text-sm text-gray-700">Mulai<input required type="date" value={form.start_date} onChange={(event) => setForm({ ...form, start_date: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
          <label className="text-sm text-gray-700">Selesai<input type="date" value={form.end_date} onChange={(event) => setForm({ ...form, end_date: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
        </div>
        <label className="block text-sm text-gray-700">Keterangan<input value={form.keterangan} onChange={(event) => setForm({ ...form, keterangan: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>

        <div className="space-y-2">
          <div className="flex items-center justify-between"><h3 className="text-sm font-semibold text-gray-700">Baris Jurnal</h3><button type="button" onClick={addLine} className="rounded border border-gray-300 px-3 py-1 text-xs">Tambah Baris</button></div>
          {lines.map((line, index) => (
            <div key={`line-${index}`} className="grid grid-cols-1 gap-2 rounded-lg border border-gray-100 p-2 md:grid-cols-12">
              <select value={line.coa_id} onChange={(event) => updateLine(index, 'coa_id', event.target.value)} className="rounded border p-2 text-sm md:col-span-5"><option value="">Pilih akun</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.kode_akun} {account.nama_akun}</option>)}</select>
              <input type="number" min="0" step="0.01" placeholder="Debit" value={line.debit} onChange={(event) => updateLine(index, 'debit', event.target.value)} className="rounded border p-2 text-sm md:col-span-3" />
              <input type="number" min="0" step="0.01" placeholder="Kredit" value={line.credit} onChange={(event) => updateLine(index, 'credit', event.target.value)} className="rounded border p-2 text-sm md:col-span-3" />
              <button type="button" onClick={() => removeLine(index)} disabled={lines.length <= 2} className="rounded border border-rose-200 px-2 py-1 text-xs text-rose-700 disabled:opacity-50 md:col-span-1">Hapus</button>
            </div>
          ))}
        </div>
        <div className="flex justify-end"><button type="submit" disabled={saving || !settingId} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{saving ? 'Menyimpan...' : 'Simpan Template'}</button></div>
      </form>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b bg-gray-50 px-4 py-3"><h2 className="text-sm font-semibold text-gray-800">Template Terdaftar</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-600"><tr><th className="p-3">Nama</th><th className="p-3">Frekuensi</th><th className="p-3">Mulai</th><th className="p-3">Next Run</th><th className="p-3">Status</th><th className="p-3">Aksi</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {templates.map((template) => (
                <tr key={template.id}>
                  <td className="p-3"><div className="font-medium">{template.nama_template}</div><div className="text-xs text-gray-500">{template.tipe_jurnal}</div></td>
                  <td className="p-3 capitalize">{template.frequency}</td>
                  <td className="p-3">{String(template.start_date).slice(0, 10)}</td>
                  <td className="p-3">{template.next_run_date ? String(template.next_run_date).slice(0, 10) : '-'}</td>
                  <td className="p-3">{template.is_active ? 'Aktif' : 'Nonaktif'}</td>
                  <td className="p-3"><div className="flex gap-2"><button type="button" onClick={() => toggleActive(template)} className="rounded bg-indigo-50 px-2 py-1 text-xs text-indigo-700">{template.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button><button type="button" onClick={() => remove(template)} className="rounded bg-rose-50 px-2 py-1 text-xs text-rose-700">Hapus</button></div></td>
                </tr>
              ))}
              {!loading && templates.length === 0 && <tr><td colSpan="6" className="p-6 text-center text-gray-400">Belum ada template jurnal berulang.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="border-t bg-gray-50 px-4 py-2 text-xs text-gray-500">Eksekusi template mengikuti scheduler/endpoint proses recurring; template tidak memposting jurnal saat disimpan.</p>
      </section>
    </div>
  );
}

