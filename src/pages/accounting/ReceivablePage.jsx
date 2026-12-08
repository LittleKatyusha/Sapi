import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCw, Receipt, Wallet, Search, X, FileText } from 'lucide-react';
import accountingService from '../../services/accountingService';
import { formatCurrency } from '../../utils/currency';
import ReceivableFormModal from './ReceivableFormModal';
import ReceivablePaymentModal from './ReceivablePaymentModal';

const STATUS = {
  draft: 'bg-slate-100 text-slate-700',
  posted: 'bg-amber-100 text-amber-800',
  paid: 'bg-green-100 text-green-700',
  void: 'bg-red-100 text-red-700',
};
const JENIS = { pendapatan: 'Piutang Pendapatan (1230)', lain_lain: 'Piutang Lain-lain (1240)' };
const PIHAK = { customer: 'Pelanggan', employee: 'Karyawan', owner: 'Pemilik', vendor: 'Vendor', other: 'Lainnya' };

const Badge = ({ status }) => <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[status] || STATUS.draft}`}>{status}</span>;

export default function ReceivablePage() {
  const [settings, setSettings] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [options, setOptions] = useState(null);
  const [data, setData] = useState({ items: [], total_nilai: 0, total_outstanding: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState('');
  const [formRow, setFormRow] = useState(undefined);
  const [payRow, setPayRow] = useState(null);
  const [eclOpen, setEclOpen] = useState(false);
  const [ecl, setEcl] = useState({ tanggal: new Date().toISOString().slice(0, 10), nilai: '', keterangan: '' });

  useEffect(() => {
    (async () => {
      try {
        const r = await accountingService.getSettings();
        const list = r?.data ?? [];
        setSettings(list);
        if (list.length) setSettingId(String(list[0].id));
      } catch (e) {
        setError(e?.response?.data?.message || e.message || 'Gagal memuat entitas.');
      }
    })();
  }, []);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!settingId) return;
    if (!silent) setLoading(true);
    setError('');
    try {
      const [listResponse, optionResponse] = await Promise.all([
        accountingService.getReceivables({ setting_id: Number(settingId), search: search || undefined }),
        accountingService.getReceivableOptions({ setting_id: Number(settingId) }),
      ]);
      const payload = listResponse?.data ?? {};
      setData({
        items: payload.items ?? [],
        total_nilai: Number(payload.total_nilai || 0),
        total_outstanding: Number(payload.total_outstanding || 0),
      });
      setOptions(optionResponse?.data ?? null);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Gagal memuat piutang.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [settingId, search]);

  useEffect(() => { load(); }, [load]);

  const refresh = useCallback(() => load({ silent: true }), [load]);

  const action = async (fn, message) => {
    setError(''); setSuccess('');
    setNotice({ type: 'loading', message: 'Memproses aksi piutang...' });
    try {
      await fn();
      setSuccess(message);
      setNotice({ type: 'success', message });
      await refresh();
    } catch (e) {
      const message = e?.response?.data?.message || e.message || 'Aksi gagal.';
      setError(message);
      setNotice({ type: 'error', message });
    }
  };

  const post = (row) => action(() => accountingService.postReceivable(row.id), 'Piutang berhasil diposting.');
  const voidRow = (row) => {
    const reason = window.prompt('Alasan pembatalan piutang:');
    if (reason) action(() => accountingService.voidReceivable(row.id, { reason }), 'Piutang dibatalkan.');
  };
  const openDocument = async (row) => {
    setError('');
    try {
      const r = await accountingService.getReceivableDocumentUrl(row.id);
      const url = r?.data?.url;
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      else setError('Dokumen piutang belum tersedia.');
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Gagal membuka dokumen piutang.');
    }
  };
  const submitEcl = () => action(async () => {
    const nilai = Number(String(ecl.nilai).replace(/[^0-9.-]/g, ''));
    if (!nilai || !ecl.keterangan.trim()) throw new Error('Nilai dan dasar penilaian ECL wajib diisi.');
    await accountingService.postReceivableEcl({
      setting_id: Number(settingId), tanggal: ecl.tanggal, nilai,
      keterangan: ecl.keterangan, idempotency_key: `ECL-${settingId}-${ecl.tanggal}-${nilai}`,
    });
    setEclOpen(false);
  }, 'Penyisihan ECL berhasil diposting.');
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden bg-slate-50 p-3 text-slate-900 md:p-4">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Receipt className="h-5 w-5" /></div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Piutang</h1>
            <p className="text-sm text-slate-500">Piutang Pendapatan (1230) dan Piutang Lain-lain (1240).</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={settingId} onChange={(e) => setSettingId(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
            {settings.map((s) => <option key={s.id} value={s.id}>{s.nama_perusahaan || s.entitas}</option>)}
          </select>
          <button type="button" onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Muat</button>
           <button type="button" onClick={() => setFormRow(null)} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Tambah Piutang</button>
           <button type="button" onClick={() => setEclOpen(true)} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">Input ECL</button>
        </div>
      </header>

      {error && <div className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div>}
      {success && <div className="shrink-0 rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">{success}</div>}
      {notice && <div role="status" className={`fixed right-4 top-4 z-[60] max-w-sm rounded-lg border px-4 py-3 text-sm shadow-lg ${notice.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : notice.type === 'loading' ? 'border-blue-200 bg-blue-50 text-blue-700' : notice.type === 'warning' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-green-200 bg-green-50 text-green-700'}`}>{notice.message}</div>}

      <div className="grid shrink-0 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"><Wallet className="h-4 w-4" /> Total Piutang</div>
          <div className="mt-2 text-xl font-semibold">{formatCurrency(data.total_nilai)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"><Wallet className="h-4 w-4" /> Outstanding</div>
          <div className="mt-2 text-xl font-semibold">{formatCurrency(data.total_outstanding)}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"><Receipt className="h-4 w-4" /> Jumlah Data</div>
          <div className="mt-2 text-xl font-semibold">{data.items.length}</div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} placeholder="Cari pihak, nomor piutang, atau no. dokumen..." className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-9 text-sm" />
          {search && <button type="button" onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400"><X className="h-4 w-4" /></button>}
        </div>
        <button type="button" onClick={load} className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white">Cari</button>
      </div>

      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[1120px] text-left text-sm">
          <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3">No. Piutang / Pihak</th>
              <th className="p-3">Jenis</th>
              <th className="p-3">Office / Dokumen</th>
              <th className="p-3">Tanggal</th>
              <th className="p-3">Jatuh Tempo</th>
              <th className="p-3 text-right">Nilai</th>
              <th className="p-3 text-right">Outstanding</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>

            {loading ? <tr><td colSpan={9} className="p-10 text-center text-slate-400">Memuat data...</td></tr>
              : data.items.length ? data.items.map((row) => (
                <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium">{row.pihak}</span>
                      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                        {row.pihak_type_label || PIHAK[row.pihak_type] || PIHAK.other}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">{row.no_piutang}</div>
                    {row.no_dokumen && <div className="text-xs text-slate-500" title={row.no_dokumen}>Dok: {row.no_dokumen}</div>}
                  </td>
                  <td className="p-3 text-xs">{JENIS[row.jenis] || row.jenis}</td>
                  <td className="p-3 text-xs">
                    <div>{row.office_name || row.office?.name || '-'}</div>
                    {row.dokumen_path && (
                      <button type="button" onClick={() => openDocument(row)} className="mt-1 inline-flex max-w-[180px] items-center gap-1 rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 hover:bg-slate-100" title={row.dokumen_name || 'Buka dokumen'}>
                        <FileText className="h-3 w-3 shrink-0" /> <span className="truncate">{row.dokumen_name || 'Dokumen'}</span>
                      </button>
                    )}
                  </td>
                  <td className="p-3">{row.tanggal}</td>
                  <td className="p-3">{row.jatuh_tempo || '-'}</td>
                  <td className="p-3 text-right tabular-nums">{formatCurrency(row.nilai)}</td>
                  <td className="p-3 text-right font-semibold tabular-nums">{formatCurrency(row.outstanding)}</td>
                  <td className="p-3"><Badge status={row.status} /></td>
                  <td className="p-3">
                    <div className="flex flex-wrap justify-center gap-1">
                      <button type="button" onClick={() => setFormRow(row)} disabled={row.status !== 'draft'} className="rounded border border-indigo-200 px-2 py-1 text-xs text-indigo-700 disabled:opacity-30">Edit</button>
                      {row.status === 'draft' && <button type="button" onClick={() => post(row)} className="rounded border border-amber-200 px-2 py-1 text-xs text-amber-700">Posting</button>}
                      {['posted', 'paid'].includes(row.status) && row.outstanding > 0 && <button type="button" onClick={() => setPayRow(row)} className="rounded border border-blue-200 px-2 py-1 text-xs text-blue-700">Pelunasan</button>}
                      {['draft', 'posted'].includes(row.status) && !row.payments?.length && <button type="button" onClick={() => voidRow(row)} className="rounded border border-red-200 px-2 py-1 text-xs text-red-700">Void</button>}
                    </div>
                  </td>
                </tr>
              )) : <tr><td colSpan={9} className="p-10 text-center text-slate-400">Belum ada piutang.</td></tr>}
          </tbody>
        </table>
      </div>

      {formRow !== undefined && (
        <ReceivableFormModal
          settingId={Number(settingId)}
          options={options}
          row={formRow}
          onClose={() => setFormRow(undefined)}
           onProcessing={() => setNotice({ type: 'loading', message: formRow?.id ? 'Menyimpan perubahan piutang...' : 'Menyimpan piutang...' })}
           onError={(message) => setNotice({ type: 'error', message })}
           onSaved={async (warning) => { const message = warning || 'Piutang berhasil disimpan sebagai draft.'; setFormRow(undefined); setSuccess(message); setNotice({ type: warning ? 'warning' : 'success', message }); await refresh(); }}
        />
      )}
      {payRow && (
        <ReceivablePaymentModal
          row={payRow}
          options={options}
          onClose={() => setPayRow(null)}
           onProcessing={() => setNotice({ type: 'loading', message: 'Memposting penerimaan piutang...' })}
           onError={(message) => setNotice({ type: 'error', message })}
           onSaved={async () => { const message = 'Penerimaan piutang berhasil diposting.'; setPayRow(null); setSuccess(message); setNotice({ type: 'success', message }); await refresh(); }}
        />
      )}
      {eclOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form onSubmit={(event) => { event.preventDefault(); submitEcl(); }} className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Input ECL Piutang</h2><button type="button" onClick={() => setEclOpen(false)}><X className="h-5 w-5" /></button></div>
            <p className="mt-1 text-xs text-slate-500">Nilai positif membentuk penyisihan. Nilai negatif membalik penyisihan. Isi berdasarkan analisis PSAK 71 yang disetujui.</p>
            <label className="mt-4 block text-sm font-medium">Tanggal<input required type="date" value={ecl.tanggal} onChange={(event) => setEcl({ ...ecl, tanggal: event.target.value })} className="mt-1 w-full rounded-lg border p-2" /></label>
            <label className="mt-3 block text-sm font-medium">Nilai ECL<input required type="number" step="0.01" value={ecl.nilai} onChange={(event) => setEcl({ ...ecl, nilai: event.target.value })} className="mt-1 w-full rounded-lg border p-2" placeholder="Positif: provisi, negatif: pembalikan" /></label>
            <label className="mt-3 block text-sm font-medium">Dasar penilaian / keterangan<textarea required value={ecl.keterangan} onChange={(event) => setEcl({ ...ecl, keterangan: event.target.value })} className="mt-1 w-full rounded-lg border p-2" rows={3} placeholder="Contoh: ECL aging piutang per 31-12-2026, disetujui ..." /></label>
            <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setEclOpen(false)} className="rounded-lg border px-3 py-2 text-sm">Batal</button><button type="submit" className="rounded-lg bg-amber-600 px-3 py-2 text-sm font-semibold text-white">Posting ECL</button></div>
          </form>
        </div>
      )}
    </div>
  );
}

