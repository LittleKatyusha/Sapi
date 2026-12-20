import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2, Save, Send, RotateCcw, Lock, CheckCircle2, AlertTriangle } from 'lucide-react';
import accountingService from '../../services/accountingService';
import SearchableSelect from '../../components/shared/SearchableSelect';

const today = new Date().toISOString().slice(0, 10);

const emptyRow = () => ({
  coa_id: '',
  debit: '',
  credit: '',
  keterangan: '',
});

const normalizeRows = (lines = []) => {
  if (!lines.length) return [emptyRow(), emptyRow()];

  return lines.map((line) => ({
    coa_id: String(line.coa_id ?? ''),
    debit: line.debit ? String(line.debit) : '',
    credit: line.credit ? String(line.credit) : '',
    keterangan: line.keterangan ?? '',
  }));
};

const formatNumber = (value) => Number(value || 0).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function OpeningBalancePage() {
  const [settings, setSettings] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [header, setHeader] = useState(null);
  const [tanggal, setTanggal] = useState(today);
  const [catatan, setCatatan] = useState('');
  const [rows, setRows] = useState([emptyRow(), emptyRow()]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const readOnly = header?.status === 'posted';

  const settingOptions = useMemo(
    () => settings.map((s) => ({ value: String(s.id), label: `${s.nama_perusahaan} (${s.entitas})` })),
    [settings]
  );

  const accountOptions = useMemo(
    () => accounts.map((a) => ({ value: String(a.id), label: `${a.kode_akun} - ${a.nama_akun}` })),
    [accounts]
  );

  const totals = useMemo(() => {
    let debit = 0;
    let credit = 0;
    rows.forEach((row) => {
      debit += Number(row.debit || 0);
      credit += Number(row.credit || 0);
    });
    return { debit, credit, balanced: Math.abs(debit - credit) < 0.01 && debit > 0 };
  }, [rows]);

  const applyPayload = (payload) => {
    const data = payload?.opening_balance ?? payload ?? null;
    setHeader(data);
    setTanggal(data?.tanggal || today);
    setCatatan(data?.catatan || '');
    setRows(normalizeRows(data?.lines ?? []));
  };

  useEffect(() => {
    const loadBootstrap = async () => {
      try {
        setError('');
        const [settingsRes, coaRes] = await Promise.all([
          accountingService.getSettings(),
          accountingService.getCoa({ is_posting: 1, is_active: 1 }),
        ]);
        const loadedSettings = settingsRes?.data ?? [];
        const loadedAccounts = coaRes?.data ?? [];
        setSettings(loadedSettings);
        setAccounts(loadedAccounts);
        if (loadedSettings.length) setSettingId(String(loadedSettings[0].id));
      } catch (exception) {
        setError(exception.message || 'Gagal memuat data saldo awal.');
      }
    };
    loadBootstrap();
  }, []);

  useEffect(() => {
    if (!settingId) return;

    const load = async () => {
      try {
        setLoading(true);
        setError('');
        setMessage('');
        const response = await accountingService.getOpeningBalance({ setting_id: Number(settingId) });
        applyPayload(response?.data);
      } catch (exception) {
        setError(exception.message || 'Gagal memuat saldo awal.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [settingId]);

  const updateRow = (index, field, value) => {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };

  const addRow = () => setRows((current) => [...current, emptyRow()]);

  const removeRow = (index) => {
    setRows((current) => (current.length <= 2 ? current : current.filter((_, i) => i !== index)));
  };

  const buildPayload = () => ({
    setting_id: Number(settingId),
    tanggal,
    catatan: catatan || null,
    lines: rows
      .filter((row) => row.coa_id)
      .map((row) => ({
        coa_id: Number(row.coa_id),
        debit: Number(row.debit || 0),
        credit: Number(row.credit || 0),
        keterangan: row.keterangan || null,
      })),
  });

  const save = async () => {
    try {
      setSaving(true);
      setError('');
      setMessage('');
      const response = await accountingService.saveOpeningBalance(buildPayload());
      applyPayload(response?.data);
      setMessage('Saldo awal disimpan sebagai draft.');
    } catch (exception) {
      setError(exception.message || 'Gagal menyimpan saldo awal.');
    } finally {
      setSaving(false);
    }
  };

  const post = async () => {
    if (!window.confirm('Posting saldo awal? Jurnal OPENING akan dibuat dan tidak dapat diubah.')) return;

    try {
      setSaving(true);
      setError('');
      setMessage('');

      // Simpan draft terbaru lebih dulu agar perubahan yang terlihat di layar
      // tidak tertinggal saat posting.
      await accountingService.saveOpeningBalance(buildPayload());

      const response = await accountingService.postOpeningBalance({ setting_id: Number(settingId) });
      applyPayload(response?.data);
      setMessage(`Saldo awal diposting${response?.data?.journal?.nomor_jurnal ? ` (${response.data.journal.nomor_jurnal})` : ''}.`);
    } catch (exception) {
      setError(exception.message || 'Gagal memposting saldo awal.');
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!window.confirm('Hapus draft saldo awal?')) return;

    try {
      setSaving(true);
      setError('');
      setMessage('');
      const response = await accountingService.resetOpeningBalance({ setting_id: Number(settingId) });
      applyPayload(response?.data);
      setMessage('Draft saldo awal direset.');
    } catch (exception) {
      setError(exception.message || 'Gagal mereset saldo awal.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Saldo Awal</h1>
          <p className="mt-1 text-sm text-gray-500">
            Input saldo awal per akun. Total debit harus sama dengan total kredit sebelum posting.
          </p>
        </div>
        {readOnly ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            <Lock className="h-3.5 w-3.5" /> POSTED
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            DRAFT
          </span>
        )}
      </header>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{message}</div>}

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-4 md:items-end md:p-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Entitas Akunting</label>
          <SearchableSelect
            options={settingOptions}
            value={settingId}
            onChange={(val) => setSettingId(val ?? '')}
            placeholder="Pilih entitas"
            isSearchable
            isClearable={false}
            accentColor="blue"
            className="text-sm"
          />
        </div>
        <label className="text-sm text-gray-700">
          Tanggal Saldo Awal
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            disabled={readOnly}
            className="mt-1 w-full rounded-lg border p-2 disabled:bg-gray-100 disabled:text-gray-500"
          />
        </label>
        <label className="text-sm text-gray-700 md:col-span-2">
          Catatan
          <input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            disabled={readOnly}
            className="mt-1 w-full rounded-lg border p-2 disabled:bg-gray-100 disabled:text-gray-500"
            placeholder="Contoh: Saldo awal migrasi per 1 Januari 2026"
          />
        </label>
      </section>

      {header?.journal?.nomor_jurnal && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          Jurnal saldo awal: <b>{header.journal.nomor_jurnal}</b> ({header.journal.status})
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3 min-w-[260px]">Akun</th>
                <th className="p-3 w-40 text-right">Debit</th>
                <th className="p-3 w-40 text-right">Kredit</th>
                <th className="p-3 min-w-[200px]">Keterangan</th>
                <th className="p-3 w-16 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y">

              {rows.map((row, index) => (
                <tr key={`row-${index}`} className="hover:bg-gray-50">
                  <td className="p-3">
                    <SearchableSelect
                      options={accountOptions}
                      value={row.coa_id}
                      onChange={(val) => updateRow(index, 'coa_id', val ?? '')}
                      placeholder="Pilih akun"
                      isSearchable
                      isClearable={false}
                      isDisabled={readOnly}
                      accentColor="blue"
                      className="text-sm"
                    />
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.debit}
                      onChange={(e) => updateRow(index, 'debit', e.target.value)}
                      disabled={readOnly}
                      className="w-full rounded-lg border p-2 text-right disabled:bg-gray-100 disabled:text-gray-500"
                      placeholder="0.00"
                    />
                  </td>
                  <td className="p-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.credit}
                      onChange={(e) => updateRow(index, 'credit', e.target.value)}
                      disabled={readOnly}
                      className="w-full rounded-lg border p-2 text-right disabled:bg-gray-100 disabled:text-gray-500"
                      placeholder="0.00"
                    />
                  </td>
                  <td className="p-3">
                    <input
                      value={row.keterangan}
                      onChange={(e) => updateRow(index, 'keterangan', e.target.value)}
                      disabled={readOnly}
                      className="w-full rounded-lg border p-2 disabled:bg-gray-100 disabled:text-gray-500"
                      placeholder="Keterangan baris"
                    />
                  </td>
                  <td className="p-3 text-center">
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => removeRow(index)}
                        disabled={rows.length <= 2 || saving}
                        title="Hapus baris"
                        className="rounded-md p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
              <tr>
                <td className="p-3">TOTAL</td>
                <td className="p-3 text-right">{formatNumber(totals.debit)}</td>
                <td className="p-3 text-right">{formatNumber(totals.credit)}</td>
                <td className="p-3" colSpan="2">
                  {totals.balanced ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Seimbang
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5" /> Selisih {formatNumber(Math.abs(totals.debit - totals.credit))}
                    </span>
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>


        {!readOnly && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-white p-4">
            <button
              type="button"
              onClick={addRow}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Tambah Baris
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={reset}
                disabled={saving || loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" /> Reset Draft
              </button>
              <button
                type="button"
                onClick={save}
                disabled={saving || loading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" /> {saving ? 'Menyimpan...' : 'Simpan Draft'}
              </button>
              <button
                type="button"
                onClick={post}
                disabled={saving || loading || !totals.balanced}
                title={!totals.balanced ? 'Total debit dan kredit harus sama' : 'Posting saldo awal'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" /> Posting
              </button>
            </div>
          </div>
        )}
      </section>

      {loading && <div className="text-sm text-gray-500">Memuat saldo awal...</div>}
    </div>
  );
}

