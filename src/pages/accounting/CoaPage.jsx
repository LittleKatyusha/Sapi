import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import accountingService from '../../services/accountingService';
import downloadPdf from '../../utils/downloadPdf';
import SearchableSelect from '../../components/shared/SearchableSelect';

const emptyForm = {
  kode_akun: '',
  nama_akun: '',
  deskripsi: '',
  tipe: 'Aset',
  normal_balance: 'D',
  parent_id: '',
  is_active: true,
  is_posting: true,
  has_history: false,
};

const TIPE_AKUN = ['Aset', 'Kewajiban', 'Modal', 'Pendapatan', 'Beban'];

// Opsi selectbox memakai template aplikasi (SearchableSelect) => format { value, label }.
const TIPE_OPTIONS = TIPE_AKUN.map((tipe) => ({ value: tipe, label: tipe }));
const NORMAL_BALANCE_OPTIONS = [
  { value: 'D', label: 'Debit' },
  { value: 'C', label: 'Kredit' },
];

function buildTree(accounts) {
  const map = {};
  const roots = [];
  accounts.forEach((a) => { map[a.id] = { ...a, children: [] }; });
  accounts.forEach((a) => {
    if (a.parent_id && map[a.parent_id]) {
      map[a.parent_id].children.push(map[a.id]);
    } else {
      roots.push(map[a.id]);
    }
  });
  return roots;
}

function TreeRow({ node, depth, onEdit }) {
  const [open, setOpen] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <>
      <tr className="hover:bg-gray-50">
        <td className="p-3 font-mono font-medium" style={{ paddingLeft: `${12 + depth * 20}px` }}>
          {hasChildren && (
            <button type="button" onClick={() => setOpen(!open)} className="mr-1 text-gray-400 hover:text-gray-700">
              {open ? '\u25BC' : '\u25B6'}
            </button>
          )}
          {!hasChildren && <span className="mr-1 inline-block w-4" />}
          {node.kode_akun}
        </td>
        <td className="p-3">{node.nama_akun}</td>
        <td className="p-3">{node.tipe}</td>
        <td className="p-3 text-center">{node.normal_balance}</td>
        <td className="p-3 text-center">{node.is_posting ? 'Ya' : 'Tidak'}</td>
        <td className="p-3 text-center">
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${node.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
            {node.is_active ? 'Aktif' : 'Nonaktif'}
          </span>
        </td>
        <td className="p-3 text-center">
          <button type="button" onClick={() => onEdit(node)} className="text-xs text-indigo-600 hover:underline">Edit</button>
        </td>
      </tr>
      {open && node.children.map((child) => (
        <TreeRow key={child.id} node={child} depth={depth + 1} onEdit={onEdit} />
      ))}
    </>
  );
}

export default function CoaPage() {
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('tree'); // 'tree' | 'flat'
  const [activeTab, setActiveTab] = useState('aktif'); // 'aktif' | 'nonaktif'
  const [settings, setSettings] = useState([]);
  const [reclassForm, setReclassForm] = useState({
    setting_id: '', from_coa_id: '', to_coa_id: '', tanggal_mulai: '', tanggal_selesai: '',
    tanggal_reclass: new Date().toISOString().slice(0, 10),
    ref_table: '', tipe_jurnal: '', alasan: '',
  });
  const [reclassSaving, setReclassSaving] = useState(false);
  const [reclassMessage, setReclassMessage] = useState('');

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await accountingService.getCoa();
      setAccounts(response?.data ?? []);
    } catch (exception) {
      setError(exception.message || 'Gagal memuat Chart of Accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAccounts(); }, []);

  useEffect(() => {
    Promise.resolve(accountingService.getSettings())
      .then((response) => setSettings(response?.data ?? []))
      .catch(() => setSettings([]));
  }, []);

  const submitReclassification = async (event) => {
    event.preventDefault();
    if (!window.confirm('Sistem akan membuat jurnal reklasifikasi. Baris jurnal lama tidak akan diubah. Lanjutkan?')) return;
    try {
      setReclassSaving(true);
      setReclassMessage('');
      const payload = {
        ...reclassForm,
        setting_id: Number(reclassForm.setting_id),
        from_coa_id: Number(reclassForm.from_coa_id),
        to_coa_id: Number(reclassForm.to_coa_id),
        tanggal_mulai: reclassForm.tanggal_mulai || undefined,
        tanggal_selesai: reclassForm.tanggal_selesai || undefined,
        tanggal_reclass: reclassForm.tanggal_reclass || undefined,
        ref_table: reclassForm.ref_table || undefined,
        tipe_jurnal: reclassForm.tipe_jurnal || undefined,
      };
      const response = await accountingService.reclassifyCoaHistory(payload);
      const result = response?.data;
      setReclassMessage(
        `Jurnal reklasifikasi ${result?.journal?.nomor_jurnal || ''} berhasil diposting. `
        + `${result?.journal_line_count ?? 0} baris historis dianalisis; baris asli tidak diubah.`
      );
      setReclassForm((current) => ({ ...current, from_coa_id: '', to_coa_id: '', alasan: '' }));
    } catch (exception) {
      setReclassMessage(exception.message || 'Gagal melakukan reklasifikasi histori.');
    } finally {
      setReclassSaving(false);
    }
  };

  const handlePrintPdf = async () => {
    try {
      setExporting(true);
      setError('');
      const blob = await accountingService.exportCoa({ stream: 1 }, 'pdf');
      const fileUrl = window.URL.createObjectURL(blob);
      const printWindow = window.open(fileUrl, '_blank');
      if (!printWindow) {
        await downloadPdf(blob, 'chart-of-accounts.pdf');
      }
    } catch (e) {
      setError(e.message || 'Gagal mencetak PDF Chart of Accounts.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setExporting(true);
      setError('');
      const blob = await accountingService.exportCoa({}, 'pdf');
      await downloadPdf(blob, 'chart-of-accounts.pdf');
    } catch (e) {
      setError(e.message || 'Gagal mengunduh cetakan PDF.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadExcel = async () => {
    try {
      setExporting(true);
      setError('');
      const blob = await accountingService.exportCoa({}, 'xlsx');
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'chart-of-accounts.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      setError(e.message || 'Gagal mengunduh file Excel.');
    } finally {
      setExporting(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      const { has_history: _hasHistory, ...editableForm } = form;
      const payload = {
        ...editableForm,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
      };
      if (editingId) {
        await accountingService.updateCoa(editingId, payload);
      } else {
        await accountingService.createCoa(payload);
      }
      setForm(emptyForm);
      setEditingId(null);
      await loadAccounts();
    } catch (exception) {
      setError(exception.message || 'Gagal menyimpan akun.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (account) => {
    setEditingId(account.id);
    setForm({
      kode_akun: account.kode_akun,
      nama_akun: account.nama_akun,
      deskripsi: account.deskripsi || '',
      tipe: account.tipe,
      normal_balance: account.normal_balance,
      parent_id: account.parent_id || '',
      is_active: account.is_active,
      is_posting: account.is_posting,
      has_history: Boolean(account.has_history),
    });
  };

  const cancelEdit = () => { setEditingId(null); setForm(emptyForm); };

  // Akun yang sudah dipakai jurnal/GL: kode, tipe, dan saldo normal dikunci.
  const historyLocked = Boolean(editingId && form.has_history);

  // Tab status akun: akun nonaktif disembunyikan dari tampilan utama.
  const activeAccounts = accounts.filter((a) => a.is_active);
  const inactiveAccounts = accounts.filter((a) => !a.is_active);
  const visibleAccounts = activeTab === 'aktif' ? activeAccounts : inactiveAccounts;

  const tree = buildTree(visibleAccounts);
  // Opsi parent hanya dari akun aktif (agar tidak memilih header nonaktif).
  const headerAccounts = activeAccounts.filter((a) => !a.is_posting);
  // Opsi parent/header untuk SearchableSelect (template selectbox aplikasi).
  const parentOptions = headerAccounts.map((a) => ({
    value: String(a.id),
    label: `${a.kode_akun} - ${a.nama_akun}`,
  }));

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Chart of Accounts</h1>
          <p className="mt-1 text-sm text-gray-500">Master akun untuk pencatatan jurnal dan laporan keuangan.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrintPdf}
            disabled={exporting || loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm disabled:opacity-50"
          >
            <Printer className="h-4 w-4 text-gray-500" />
            <span>{exporting ? 'Memproses...' : 'Cetak PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={exporting || loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-gray-500" />
            <span>{exporting ? 'Mengunduh...' : 'Unduh PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={exporting || loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 shadow-sm disabled:opacity-50"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>{exporting ? 'Mengunduh...' : 'Unduh Excel'}</span>
          </button>
          <div className="ml-2 flex gap-1 rounded-lg border border-gray-200 bg-gray-100 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('tree')}
              className={`rounded-md px-3 py-1 text-sm font-medium ${viewMode === 'tree' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-700 hover:text-gray-900'}`}
            >
              Pohon
            </button>
            <button
              type="button"
              onClick={() => setViewMode('flat')}
              className={`rounded-md px-3 py-1 text-sm font-medium ${viewMode === 'flat' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-700 hover:text-gray-900'}`}
            >
              Daftar
            </button>
          </div>
        </div>
      </header>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <form onSubmit={submit} className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:p-6">
        <h2 className="text-lg font-semibold text-gray-800">{editingId ? 'Edit Akun' : 'Tambah Akun'}</h2>
        {historyLocked && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Akun ini sudah dipakai pada jurnal/buku besar. <b>Kode akun, tipe, dan saldo normal dikunci</b>
            {' '}agar histori tidak berubah. Untuk koreksi, buat akun baru lalu gunakan
            {' '}<b>Reklasifikasi Histori COA</b>.
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <label className="text-sm text-gray-700">
            Kode Akun
            <input
              required
              value={form.kode_akun}
              onChange={(e) => setForm({ ...form, kode_akun: e.target.value })}
              disabled={historyLocked}
              className="mt-1 w-full rounded-lg border p-2 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500"
              placeholder="1010"
            />
          </label>
          <label className="text-sm text-gray-700">
            Nama Akun
            <input required value={form.nama_akun} onChange={(e) => setForm({ ...form, nama_akun: e.target.value })} className="mt-1 w-full rounded-lg border p-2" placeholder="Kas Operasional" />
          </label>
          <div className="text-sm text-gray-700">
            Tipe
            <SearchableSelect
              options={TIPE_OPTIONS}
              value={form.tipe}
              onChange={(val) => setForm({ ...form, tipe: val || 'Aset' })}
              placeholder="Pilih tipe akun"
              isClearable={false}
              isSearchable={false}
              isDisabled={historyLocked}
              accentColor="blue"
              className="mt-1"
            />
          </div>
          <div className="text-sm text-gray-700">
            Saldo Normal
            <SearchableSelect
              options={NORMAL_BALANCE_OPTIONS}
              value={form.normal_balance}
              onChange={(val) => setForm({ ...form, normal_balance: val || 'D' })}
              placeholder="Pilih saldo normal"
              isClearable={false}
              isSearchable={false}
              isDisabled={historyLocked}
              accentColor="blue"
              className="mt-1"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="text-sm text-gray-700">
            Parent (Header)
            <SearchableSelect
              options={parentOptions}
              value={form.parent_id ? String(form.parent_id) : ''}
              onChange={(val) => setForm({ ...form, parent_id: val || '' })}
              placeholder="-- Tanpa parent --"
              isClearable={true}
              isSearchable={true}
              accentColor="blue"
              className="mt-1"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700 pt-6">
            <input type="checkbox" checked={form.is_posting} onChange={(e) => setForm({ ...form, is_posting: e.target.checked })} />
            Akun Posting
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700 pt-6">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Aktif
          </label>
          <div className="flex items-end justify-end gap-2">
            {editingId && <button type="button" onClick={cancelEdit} disabled={saving} className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">Batal</button>}
            <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
              {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Akun'}
            </button>
          </div>
        </div>
      </form>

      <form onSubmit={submitReclassification} className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-sm md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-amber-950">Reklasifikasi Histori COA</h2>
            <p className="mt-1 text-sm text-amber-800">
              Histori tidak diubah. Sistem membuat jurnal reklasifikasi pada tanggal yang dipilih
              untuk memindahkan saldo bersih dari COA lama ke COA baru.
            </p>
          </div>
          <RefreshCw className="h-5 w-5 text-amber-700" />
        </div>
        {reclassMessage && <div className="rounded-lg border border-amber-300 bg-white p-3 text-sm text-amber-900">{reclassMessage}</div>}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="text-sm text-gray-700">Entitas
            <select required value={reclassForm.setting_id} onChange={(e) => setReclassForm({ ...reclassForm, setting_id: e.target.value })} className="mt-1 w-full rounded-lg border bg-white p-2">
              <option value="">Pilih entitas</option>
              {settings.map((setting) => <option key={setting.id} value={setting.id}>{setting.nama_perusahaan || setting.entitas}</option>)}
            </select>
          </label>
          <label className="text-sm text-gray-700">COA Lama
            <select required value={reclassForm.from_coa_id} onChange={(e) => setReclassForm({ ...reclassForm, from_coa_id: e.target.value })} className="mt-1 w-full rounded-lg border bg-white p-2">
              <option value="">Pilih COA lama</option>
              {accounts.filter((account) => account.is_posting).map((account) => <option key={account.id} value={account.id}>{account.kode_akun} - {account.nama_akun}{account.is_active ? '' : ' (nonaktif)'}</option>)}
            </select>
          </label>
          <label className="text-sm text-gray-700">COA Baru
            <select required value={reclassForm.to_coa_id} onChange={(e) => setReclassForm({ ...reclassForm, to_coa_id: e.target.value })} className="mt-1 w-full rounded-lg border bg-white p-2">
              <option value="">Pilih COA baru</option>
              {activeAccounts.filter((account) => account.is_posting).map((account) => <option key={account.id} value={account.id}>{account.kode_akun} - {account.nama_akun}</option>)}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
          <label className="text-sm text-gray-700">Tanggal mulai<input type="date" value={reclassForm.tanggal_mulai} onChange={(e) => setReclassForm({ ...reclassForm, tanggal_mulai: e.target.value })} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm text-gray-700">Tanggal selesai<input type="date" value={reclassForm.tanggal_selesai} onChange={(e) => setReclassForm({ ...reclassForm, tanggal_selesai: e.target.value })} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm text-gray-700">Tanggal jurnal reklasifikasi<input type="date" required value={reclassForm.tanggal_reclass} onChange={(e) => setReclassForm({ ...reclassForm, tanggal_reclass: e.target.value })} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm text-gray-700">Referensi modul<input value={reclassForm.ref_table} onChange={(e) => setReclassForm({ ...reclassForm, ref_table: e.target.value })} className="mt-1 w-full rounded-lg border bg-white p-2" placeholder="tr_pembelian_ho (opsional)" /></label>
          <label className="text-sm text-gray-700">Tipe jurnal<input value={reclassForm.tipe_jurnal} onChange={(e) => setReclassForm({ ...reclassForm, tipe_jurnal: e.target.value })} className="mt-1 w-full rounded-lg border bg-white p-2" placeholder="PURCHASE (opsional)" /></label>
        </div>
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <label className="flex-1 text-sm text-gray-700">Alasan wajib<textarea required minLength={5} value={reclassForm.alasan} onChange={(e) => setReclassForm({ ...reclassForm, alasan: e.target.value })} className="mt-1 w-full rounded-lg border bg-white p-2" rows="2" placeholder="Contoh: penyelarasan COA pembelian sapi" /></label>
          <button type="submit" disabled={reclassSaving} className="rounded-lg bg-amber-700 px-4 py-2 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50">{reclassSaving ? 'Memproses...' : 'Posting Jurnal Reklasifikasi'}</button>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-4 py-3">
          <div className="flex gap-1 rounded-lg border border-gray-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setActiveTab('aktif')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${activeTab === 'aktif' ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-700 hover:text-gray-900'}`}
            >
              Akun Aktif ({activeAccounts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('nonaktif')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${activeTab === 'nonaktif' ? 'bg-gray-700 text-white shadow-sm' : 'text-gray-700 hover:text-gray-900'}`}
            >
              Akun Nonaktif ({inactiveAccounts.length})
            </button>
          </div>
          <p className="text-xs text-gray-500">
            {activeTab === 'aktif'
              ? 'Akun aktif dipakai untuk pencatatan jurnal & laporan.'
              : 'Akun nonaktif tidak ditampilkan pada pilihan akun dan laporan.'}
          </p>
        </div>
        <div className="max-h-[60vh] overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">Kode</th><th className="p-3">Nama Akun</th><th className="p-3">Tipe</th>
                <th className="p-3 text-center">Normal</th><th className="p-3 text-center">Posting</th>
                <th className="p-3 text-center">Status</th><th className="p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {viewMode === 'tree' && tree.map((node) => (
                <TreeRow key={node.id} node={node} depth={0} onEdit={edit} />
              ))}
              {viewMode === 'flat' && visibleAccounts.map((account) => (
                <tr key={account.id} className="hover:bg-gray-50">
                  <td className="p-3 font-mono font-medium">{account.kode_akun}</td>
                  <td className="p-3">{account.nama_akun}</td>
                  <td className="p-3">{account.tipe}</td>
                  <td className="p-3 text-center">{account.normal_balance}</td>
                  <td className="p-3 text-center">{account.is_posting ? 'Ya' : 'Tidak'}</td>
                  <td className="p-3 text-center">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${account.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {account.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <button type="button" onClick={() => edit(account)} className="text-xs text-indigo-600 hover:underline">Edit</button>
                  </td>
                </tr>
              ))}
              {!loading && !visibleAccounts.length && (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-gray-500">
                    {activeTab === 'aktif' ? 'Belum ada akun aktif.' : 'Tidak ada akun nonaktif.'}
                  </td>
                </tr>
              )}
              {loading && <tr><td colSpan="7" className="p-8 text-center text-gray-500">Memuat data...</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
