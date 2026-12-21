import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';

const emptyForm = { kode_pajak: '', nama_pajak: '', tarif: '', coa_pajak_id: '', is_inclusive: false, is_active: true, keterangan: '' };
const money = (value) => Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });

export default function TaxRulePage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [rules, setRules] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingCode, setEditingCode] = useState(null);
  const [calc, setCalc] = useState({ kode_pajak: '', amount: '' });
  const [calcResult, setCalcResult] = useState(null);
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
      const response = await accountingService.getTaxRules({ setting_id: Number(settingId) });
      setRules(response?.data ?? []);
    } catch (exception) {
      setRules([]);
      setError(exception?.message || 'Gagal memuat aturan pajak.');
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
    setEditingCode(null);
  };

  const save = async (event) => {
    event.preventDefault();
    if (!settingId) return;
    try {
      setSaving(true);
      setError('');
      setNotice('');
      await accountingService.createTaxRule({
        setting_id: Number(settingId),
        kode_pajak: form.kode_pajak.trim().toUpperCase(),
        nama_pajak: form.nama_pajak.trim(),
        tarif: Number(form.tarif),
        coa_pajak_id: Number(form.coa_pajak_id),
        is_inclusive: Boolean(form.is_inclusive),
        is_active: Boolean(form.is_active),
        keterangan: form.keterangan || null,
      });
      setNotice('Aturan pajak disimpan.');
      reset();
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal menyimpan aturan pajak.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (rule) => {
    setEditingCode(rule.kode_pajak);
    setForm({
      kode_pajak: rule.kode_pajak || '',
      nama_pajak: rule.nama_pajak || '',
      tarif: rule.tarif ?? '',
      coa_pajak_id: rule.coa_pajak_id ? String(rule.coa_pajak_id) : '',
      is_inclusive: Boolean(rule.is_inclusive),
      is_active: Boolean(rule.is_active),
      keterangan: rule.keterangan || '',
    });
  };

  const remove = async (rule) => {
    if (!window.confirm(`Hapus aturan pajak ${rule.kode_pajak}?`)) return;
    try {
      setError('');
      await accountingService.deleteTaxRule(rule.id);
      setNotice('Aturan pajak dihapus.');
      await load();
    } catch (exception) {
      setError(exception?.message || 'Gagal menghapus aturan pajak.');
    }
  };

  const calculate = async (event) => {
    event.preventDefault();
    if (!settingId || !calc.kode_pajak) return;
    try {
      setError('');
      const response = await accountingService.calculateTax({
        setting_id: Number(settingId),
        kode_pajak: calc.kode_pajak,
        amount: Number(calc.amount || 0),
      });
      setCalcResult(response?.data ?? null);
    } catch (exception) {
      setCalcResult(null);
      setError(exception?.message || 'Gagal menghitung pajak.');
    }
  };
  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Aturan Pajak</h1>
          <p className="mt-1 text-sm text-gray-500">Konfigurasi tarif pajak dan akun pajak per entitas.</p>
        </div>
        <select value={settingId} onChange={(event) => setSettingId(event.target.value)} className="rounded-lg border p-2 text-sm">
          <option value="">Pilih entitas</option>
          {settings.map((setting) => <option key={setting.id} value={setting.id}>{setting.nama_perusahaan} ({setting.entitas})</option>)}
        </select>
      </header>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

      <form onSubmit={save} className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-7">
        <label className="text-sm text-gray-700">Kode<input required maxLength="30" disabled={Boolean(editingCode)} value={form.kode_pajak} onChange={(event) => setForm({ ...form, kode_pajak: event.target.value })} className="mt-1 w-full rounded-lg border p-2 disabled:bg-gray-100" /></label>
        <label className="text-sm text-gray-700 md:col-span-2">Nama<input required maxLength="150" value={form.nama_pajak} onChange={(event) => setForm({ ...form, nama_pajak: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm text-gray-700">Tarif %<input required type="number" min="0" max="100" step="0.0001" value={form.tarif} onChange={(event) => setForm({ ...form, tarif: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
        <label className="text-sm text-gray-700 md:col-span-2">Akun Pajak<select required value={form.coa_pajak_id} onChange={(event) => setForm({ ...form, coa_pajak_id: event.target.value })} className="mt-1 w-full rounded-lg border p-2"><option value="">Pilih akun</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.kode_akun} {account.nama_akun}</option>)}</select></label>
        <div className="flex items-end gap-2"><button type="submit" disabled={saving || !settingId} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{saving ? 'Menyimpan...' : editingCode ? 'Update' : 'Tambah'}</button>{editingCode && <button type="button" onClick={reset} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">Batal</button>}</div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_inclusive} onChange={(event) => setForm({ ...form, is_inclusive: event.target.checked })} /> Termasuk pajak</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} /> Aktif</label>
        <label className="text-sm text-gray-700 md:col-span-5">Keterangan<input value={form.keterangan} onChange={(event) => setForm({ ...form, keterangan: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
      </form>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-800">Kalkulator Pajak</h2>
        <form onSubmit={calculate} className="mt-3 flex flex-col gap-2 md:flex-row md:items-end">
          <label className="text-sm text-gray-700">Aturan<select required value={calc.kode_pajak} onChange={(event) => setCalc({ ...calc, kode_pajak: event.target.value })} className="mt-1 rounded-lg border p-2"><option value="">Pilih pajak</option>{rules.map((rule) => <option key={rule.id} value={rule.kode_pajak}>{rule.kode_pajak} - {rule.nama_pajak}</option>)}</select></label>
          <label className="text-sm text-gray-700">Nilai<input required type="number" min="0" step="0.01" value={calc.amount} onChange={(event) => setCalc({ ...calc, amount: event.target.value })} className="mt-1 rounded-lg border p-2" /></label>
          <button type="submit" className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700">Hitung</button>
          {calcResult && <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">DPP: Rp {money(calcResult.dpp)} · Pajak: Rp {money(calcResult.tax)} · Total: Rp {money(calcResult.total)}</div>}
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b bg-gray-50 px-4 py-3"><h2 className="text-sm font-semibold text-gray-800">Daftar Aturan Pajak</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-600"><tr><th className="p-3">Kode</th><th className="p-3">Nama</th><th className="p-3 text-right">Tarif</th><th className="p-3">Akun</th><th className="p-3">Inclusive</th><th className="p-3">Status</th><th className="p-3">Aksi</th></tr></thead>
            <tbody className="divide-y divide-gray-100">
              {rules.map((rule) => (
                <tr key={rule.id}><td className="p-3 font-mono text-xs">{rule.kode_pajak}</td><td className="p-3">{rule.nama_pajak}</td><td className="p-3 text-right">{Number(rule.tarif).toLocaleString('id-ID')}%</td><td className="p-3">{accounts.find((account) => account.id === rule.coa_pajak_id)?.kode_akun || rule.coa_pajak_id}</td><td className="p-3">{rule.is_inclusive ? 'Ya' : 'Tidak'}</td><td className="p-3">{rule.is_active ? 'Aktif' : 'Nonaktif'}</td><td className="p-3"><div className="flex gap-2"><button type="button" onClick={() => edit(rule)} className="rounded bg-indigo-50 px-2 py-1 text-xs text-indigo-700">Edit</button><button type="button" onClick={() => remove(rule)} className="rounded bg-rose-50 px-2 py-1 text-xs text-rose-700">Hapus</button></div></td></tr>
              ))}
              {!loading && rules.length === 0 && <tr><td colSpan="7" className="p-6 text-center text-gray-400">Belum ada aturan pajak.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

