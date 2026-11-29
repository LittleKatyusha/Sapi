import { useEffect, useMemo, useState } from 'react';
import { X, Save, FileText, Lock, Hash } from 'lucide-react';
import accountingService from '../../services/accountingService';
import { formatCurrency } from '../../utils/currency';
import SearchableSelect from '../../components/shared/SearchableSelect';

const todayLocal = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
};

const findCoa = (list, codes) => list.find((a) => codes.includes(String(a.kode_akun)))?.id ?? '';

const formatPokok = (value) => {
  if (value === null || value === undefined || value === '') return '';
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return '';
  return numeric.toLocaleString('id-ID', { maximumFractionDigits: 2 });
};

function PreviewScheduleModal({ data, onClose }) {
  const rows = data?.schedules ?? [];
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-label="Preview jadwal angsuran">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700"><FileText className="h-4 w-4" /></div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Preview Jadwal Angsuran</h3>
              <p className="text-xs text-slate-500">Pastikan total bunga dan angsuran sebelum menyimpan.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100" title="Tutup">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="text-xs text-slate-500">Total Pokok</div><div className="mt-1 font-semibold text-slate-900">{formatCurrency(data?.total_pokok)}</div></div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="text-xs text-slate-500">Total Bunga</div><div className="mt-1 font-semibold text-indigo-700">{formatCurrency(data?.total_bunga)}</div></div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="text-xs text-slate-500">Total Pembayaran</div><div className="mt-1 font-semibold text-slate-900">{formatCurrency(data?.total_pembayaran)}</div></div>
          </div>

          {rows.length ? (
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-600">
                  <tr><th className="p-2.5">Ke</th><th className="p-2.5">Jatuh Tempo</th><th className="p-2.5 text-right">Pokok</th><th className="p-2.5 text-right">Bunga</th><th className="p-2.5 text-right">Total</th></tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.ke} className="border-t border-slate-100">
                      <td className="p-2.5">{row.ke}</td>
                      <td className="p-2.5">{row.tanggal_jatuh_tempo}</td>
                      <td className="p-2.5 text-right">{formatCurrency(row.pokok)}</td>
                      <td className="p-2.5 text-right">{formatCurrency(row.bunga)}</td>
                      <td className="p-2.5 text-right">{formatCurrency(row.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="mt-3 rounded-xl border border-slate-200 p-4 text-xs text-slate-500">Tidak ada jadwal (cerukan / tenor 0).</div>}
        </div>

        <div className="flex shrink-0 justify-end border-t border-slate-200 px-5 py-3">
          <button type="button" onClick={onClose} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Tutup</button>
        </div>
      </div>
    </div>
  );
}

export default function LoanFormModal({ settingId, coa, options, initial, pageMode = false, onClose, onSaved }) {
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState({
    jenis: 'pinjaman_bank', kreditur: '', no_perjanjian: '',
    tanggal_mulai: todayLocal(), tanggal_jatuh_tempo_pertama: '', tanggal_jatuh_tempo: '',
    pokok: '', bunga_persen: 0, tenor_bulan: 12, metode_bunga: 'flat',
    coa_bank_id: '', coa_lawan_id: '', coa_hutang_id: '', coa_bunga_id: '', coa_admin_id: '',
    catatan: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [pokokDisplay, setPokokDisplay] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('data');
  const [previewing, setPreviewing] = useState(false);

  const defaults = useMemo(() => ({
    bank: options?.coa_bank?.id || findCoa(coa.bank, ['1111', '1112', '1120', '1010', '1020']) || coa.bank[0]?.id || '',
    hutang: options?.coa_hutang?.id || findCoa(coa.hutang, ['2130']) || coa.hutang[0]?.id || '',
    hutangPanjang: options?.coa_hutang_panjang?.id || findCoa(coa.hutang, ['2510']) || '',
    utangLain: options?.coa_hutang_lain?.id || findCoa(coa.hutang, ['2140']) || '',
    bunga: options?.coa_bunga?.id || findCoa(coa.beban, ['7220', '7900']) || '',
    admin: options?.coa_admin?.id || findCoa(coa.beban, ['7210']) || '',
  }), [coa, options]);

  const allCoa = useMemo(() => [...coa.bank, ...coa.hutang, ...coa.beban], [coa]);
  const lawanOptions = useMemo(() => allCoa
    .filter((a) => a.tipe !== 'Kewajiban')
    .map((a) => ({ value: a.id, label: `${a.kode_akun} - ${a.nama_akun}` })), [allCoa]);
  const coaText = (id, fallback = null) => {
    const found = allCoa.find((a) => Number(a.id) === Number(id)) || fallback;
    return found ? `${found.kode_akun} - ${found.nama_akun}` : '-';
  };
  const bankAccountOptions = useMemo(() => {
    const source = options?.bank_accounts?.length
      ? options.bank_accounts
      : coa.bank.filter((a) => String(a.kode_akun).startsWith('10'));
    return source.map((a) => ({ value: a.id, label: `${a.kode_akun} - ${a.nama_akun}` }));
  }, [options, coa.bank]);

  const jenisOptions = [
    { value: 'pinjaman_bank', label: 'Pinjaman Bank Jangka Pendek (2130)' },
    { value: 'pinjaman_panjang', label: 'Pinjaman Bank Jangka Panjang (2510)' },
    { value: 'utang_lain', label: 'Utang Lain-lain / Pemilik (2140)' },
    { value: 'cerukan', label: 'Cerukan Bank (2130)' },
  ];
  const metodeOptions = [
    { value: 'flat', label: 'Flat' },
    { value: 'annuity', label: 'Anuitas' },
    { value: 'none', label: 'Tanpa Bunga' },
  ];

  useEffect(() => {
    if (initial) {
      const initialLongTerm = initial.jenis === 'pinjaman_panjang';
      setForm({
        jenis: initial.jenis || 'pinjaman_bank',
        kreditur: initial.kreditur || '',
        no_perjanjian: initial.no_perjanjian || '',
        tanggal_mulai: initial.tanggal_mulai || todayLocal(),
        tanggal_jatuh_tempo: initial.tanggal_jatuh_tempo || '',
        pokok: initial.pokok ?? '',
        bunga_persen: initial.bunga_persen ?? 0,
        tenor_bulan: initial.tenor_bulan ?? 12,
        metode_bunga: initial.metode_bunga || 'flat',
        coa_bank_id: initial.coa_bank_id ? Number(initial.coa_bank_id) : defaults.bank,
        coa_lawan_id: initial.coa_lawan_id ? Number(initial.coa_lawan_id) : defaults.bank,
        coa_hutang_id: initial.coa_hutang_id
          ? Number(initial.coa_hutang_id)
          : (initialLongTerm ? defaults.hutangPanjang : defaults.hutang),
        coa_bunga_id: initial.coa_bunga_id ? Number(initial.coa_bunga_id) : defaults.bunga,
        coa_admin_id: initial.coa_admin_id ? Number(initial.coa_admin_id) : defaults.admin,
        catatan: initial.catatan || '',
        tanggal_jatuh_tempo_pertama: initial.tanggal_jatuh_tempo_pertama || '',
      });
      setPokokDisplay(formatPokok(initial.pokok));
    } else {
      setForm((prev) => ({
        ...prev,
        coa_bank_id: prev.coa_bank_id || defaults.bank,
        coa_lawan_id: prev.coa_lawan_id || defaults.bank,
        coa_hutang_id: prev.jenis === 'pinjaman_panjang'
          ? (defaults.hutangPanjang || prev.coa_hutang_id)
          : (prev.coa_hutang_id || defaults.hutang),
        coa_bunga_id: prev.coa_bunga_id || defaults.bunga,
        coa_admin_id: prev.coa_admin_id || defaults.admin,
      }));
    }
  }, [initial, defaults]);

  const change = (key, value) => setForm((prev) => {
    const next = { ...prev, [key]: value };
    if (key === 'jenis') {
      if (value === 'cerukan') {
        next.tenor_bulan = 0;
        next.coa_hutang_id = defaults.hutang;
      } else if (value === 'utang_lain') {
        next.tenor_bulan = 0;
        next.coa_hutang_id = defaults.utangLain || prev.coa_hutang_id;
        next.coa_lawan_id = prev.coa_lawan_id || defaults.bank;
      } else if (value === 'pinjaman_panjang') {
        next.tenor_bulan = Math.max(13, Number(prev.tenor_bulan) || 13);
        next.coa_hutang_id = defaults.hutangPanjang || prev.coa_hutang_id;
      } else {
        next.coa_hutang_id = defaults.hutang || prev.coa_hutang_id;
      }
    }
    return next;
  });

  const changePokok = (event) => {
    const digits = event.target.value.replace(/[^0-9]/g, '');
    change('pokok', digits);
    setPokokDisplay(digits ? Number(digits).toLocaleString('id-ID') : '');
  };

  const buildPayload = () => ({
    ...form,
    setting_id: settingId,
    pokok: Number(form.pokok),
    bunga_persen: Number(form.bunga_persen || 0),
    tenor_bulan: form.jenis === 'cerukan' ? 0 : Number(form.tenor_bulan || 0),
    coa_bank_id: form.coa_bank_id ? Number(form.coa_bank_id) : null,
    coa_lawan_id: form.coa_lawan_id ? Number(form.coa_lawan_id) : null,
    coa_hutang_id: form.coa_hutang_id ? Number(form.coa_hutang_id) : null,
    coa_bunga_id: form.coa_bunga_id ? Number(form.coa_bunga_id) : null,
    coa_admin_id: form.coa_admin_id ? Number(form.coa_admin_id) : null,
    tanggal_jatuh_tempo_pertama: form.tanggal_jatuh_tempo_pertama || null,
    tanggal_jatuh_tempo: form.tanggal_jatuh_tempo || null,
  });

  const previewSchedule = async () => {
    setError('');
    if (Number(form.pokok) <= 0) return setError('Pokok pinjaman harus lebih besar dari nol.');
    if (form.jenis === 'pinjaman_bank' && Number(form.tenor_bulan) < 1) return setError('Tenor minimal 1 bulan.');
    if (form.jenis === 'pinjaman_panjang' && Number(form.tenor_bulan) < 13) return setError('Pinjaman jangka panjang minimal 13 bulan.');
    if (form.jenis === 'utang_lain' && !form.coa_lawan_id) return setError('Akun lawan utang lain-lain wajib dipilih.');

    setPreviewing(true);
    try {
      const r = await accountingService.previewLoan(buildPayload());
      setPreview(r?.data ?? null);
      setPreviewOpen(true);
    } catch (e) {
      const data = e?.response?.data?.data;
      setError(
        (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : null)
          || e?.response?.data?.message
          || e.message
          || 'Gagal menghitung preview jadwal.',
      );
    } finally {
      setPreviewing(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    const invalid = (message) => {
      setActiveTab('data');
      setError(message);
    };
    if (!form.kreditur.trim()) return invalid('Kreditur wajib diisi.');
    if (!form.coa_bank_id) return invalid('Rekening bank wajib dipilih.');
    if (!form.coa_hutang_id) return invalid('COA hutang wajib dipilih.');
    if (Number(form.pokok) <= 0) return invalid('Pokok pinjaman harus lebih besar dari nol.');
    if (form.jenis === 'pinjaman_bank' && Number(form.tenor_bulan) < 1) return invalid('Tenor minimal 1 bulan.');
    if (form.jenis === 'pinjaman_panjang' && Number(form.tenor_bulan) < 13) return invalid('Pinjaman jangka panjang minimal 13 bulan.');
    if (form.jenis === 'utang_lain' && !form.coa_lawan_id) return invalid('Akun lawan utang lain-lain wajib dipilih.');

    setSaving(true);
    try {
      const payload = buildPayload();
      const response = isEdit
        ? await accountingService.updateLoan(initial.id, payload)
        : await accountingService.createLoan(payload);
      const savedLoan = response?.data;

      let warning = '';
      if (file && savedLoan?.id) {
        try {
          const fd = new FormData();
          fd.append('file', file);
          await accountingService.uploadLoanDocument(savedLoan.id, fd);
        } catch {
          warning = 'Pinjaman tersimpan, tetapi dokumen gagal diunggah. Silakan upload dari detail pinjaman.';
        }
      }

      await onSaved?.(warning, savedLoan);
    } catch (e) {
      const data = e?.response?.data?.data;
      setError(
        (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : null)
          || e?.response?.data?.message
          || e.message
          || 'Gagal menyimpan pinjaman.',
      );
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[13px] shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';
  const label = 'mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500';

  return (
    <>
      <div className={pageMode
        ? 'h-full min-h-0 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm'
        : 'fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4'}>
        <div className={pageMode ? 'flex h-full min-h-0 w-full flex-col' : 'flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl'}>
          <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 md:px-5">
            <div>
              <h2 className="text-sm font-semibold md:text-base">{isEdit ? 'Edit Pinjaman' : 'Tambah Pinjaman / Cerukan'}</h2>
              <p className="text-[11px] text-slate-500">Field bertanda * wajib diisi. COA akuntansi dikunci sistem.</p>
            </div>
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100" title={pageMode ? 'Kembali' : 'Tutup'}>
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            {error && <div className="mx-4 mt-3 shrink-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 md:mx-5">{error}</div>}

            <div className="flex shrink-0 items-center gap-1 border-b border-slate-200 bg-slate-50 px-3 py-2">
              <button type="button" onClick={() => setActiveTab('data')} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${activeTab === 'data' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/70'}`}>
                Data &amp; Bunga
              </button>
              <button type="button" onClick={() => setActiveTab('akun')} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${activeTab === 'akun' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/70'}`}>
                Akun &amp; Dokumen
              </button>
              <span className="ml-auto hidden text-[10px] font-medium text-slate-400 sm:block">COA dikunci sistem</span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">
              <div data-testid="loan-tab-data" aria-hidden={activeTab !== 'data'} className={activeTab === 'data' ? 'space-y-3' : 'hidden'}>
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700"><FileText className="h-4 w-4" /></div>
                <div>
                  <h3 className="text-[13px] font-semibold text-slate-900">Informasi Perjanjian &amp; Pembiayaan</h3>
                  <p className="text-[11px] text-slate-500">Data utama pinjaman, rekening pencairan, dan struktur bunga.</p>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className={label}>Jenis</label>
              <SearchableSelect
                className="w-full"
                options={jenisOptions}
                value={form.jenis}
                onChange={(value) => change('jenis', value)}
                placeholder="Pilih jenis pinjaman"
                isClearable={false}
                accentColor="blue"
              />
            </div>
            <div>
              <label className={label}>Kreditur / Bank</label>
              <input className={field} value={form.kreditur} onChange={(e) => change('kreditur', e.target.value)} placeholder="Nama bank / kreditur" />
            </div>
            <div>
              <label className={label}>No. Perjanjian (Otomatis)</label>
              <div className={`${field} flex items-center gap-1.5 bg-slate-100 font-medium text-slate-700`} title="Nomor identitas dibuat otomatis oleh sistem">
                <Hash className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{isEdit ? (form.no_perjanjian || '-') : 'Dibuat otomatis oleh sistem'}</span>
              </div>
              <p className="mt-0.5 text-[10px] leading-tight text-slate-500">Identitas otomatis · contoh PJM/HO/202611/00001</p>
            </div>
            <div>
              <label className={label}>Tanggal Pencairan</label>
              <input type="date" className={field} value={form.tanggal_mulai} onChange={(e) => change('tanggal_mulai', e.target.value)} />
            </div>
            <div>
              <label className={label}>Tanggal Jatuh Tempo Pertama</label>
              <input
                type="date"
                className={field}
                value={form.tanggal_jatuh_tempo_pertama}
                disabled={form.jenis === 'cerukan'}
                onChange={(e) => change('tanggal_jatuh_tempo_pertama', e.target.value)}
              />
              <p className="mt-0.5 text-[10px] leading-tight text-slate-500">Kosongkan = otomatis 1 bulan setelah pencairan.</p>
            </div>
            <div>
              <label className={label}>Pokok Pinjaman</label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-slate-500">Rp</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label="Pokok Pinjaman"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-right text-[13px] font-semibold tabular-nums shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  value={pokokDisplay}
                  onChange={changePokok}
                  placeholder="0"
                />
              </div>
              <p className="mt-0.5 text-[10px] leading-tight text-slate-500">Pemisah ribuan otomatis · contoh 12.000.000</p>
            </div>
            <div>
              <label className={label}>Bunga % / Tahun</label>
              <input type="number" min="0" step="0.0001" className={field} value={form.bunga_persen} onChange={(e) => change('bunga_persen', e.target.value)} />
            </div>
            <div>
              <label className={label}>Tenor (bulan)</label>
              <input type="number" min="0" className={field} value={form.tenor_bulan} disabled={form.jenis === 'cerukan'} onChange={(e) => change('tenor_bulan', e.target.value)} />
              {form.jenis === 'pinjaman_panjang' && <p className="mt-0.5 text-[10px] leading-tight text-indigo-600">Jangka panjang: minimal 13 bulan, COA 2510.</p>}
            </div>
            <div>
              <label className={label}>Metode Bunga</label>
              <SearchableSelect
                className="w-full"
                options={metodeOptions}
                value={form.metode_bunga}
                onChange={(value) => change('metode_bunga', value)}
                placeholder="Pilih metode bunga"
                isClearable={false}
                accentColor="blue"
              />
            </div>
            <div>
              <label className={label}>{form.jenis === 'utang_lain' ? 'Rekening Bank Pembayaran' : 'Rekening Bank Pencairan'}</label>
              <SearchableSelect
                className="w-full"
                options={bankAccountOptions}
                value={form.coa_bank_id ? Number(form.coa_bank_id) : ''}
                onChange={(value) => change('coa_bank_id', value)}
                placeholder="Pilih rekening Kas/Bank"
                isClearable={false}
                accentColor="blue"
              />
              <p className="mt-1 text-xs text-slate-500">
                {form.jenis === 'utang_lain' ? 'Dipakai saat pembayaran utang.' : 'Hanya akun Kas/Bank (10xx).'}
              </p>
            </div>
            {form.jenis === 'utang_lain' && (
              <div>
                <label className={label}>Akun Lawan (Dana / Beban / Aset)</label>
                <SearchableSelect
                  className="w-full"
                  options={lawanOptions}
                  value={form.coa_lawan_id ? Number(form.coa_lawan_id) : ''}
                  onChange={(value) => change('coa_lawan_id', value)}
                  placeholder="Pilih akun lawan"
                  isClearable={false}
                  accentColor="blue"
                />
                <p className="mt-1 text-xs text-slate-500">Contoh: Bank saat menerima dana, Beban saat pemilik membayar biaya perusahaan.</p>
              </div>
            )}
            <div>
              <label className={label}>COA Hutang ({form.jenis === 'pinjaman_panjang' ? '2510' : form.jenis === 'utang_lain' ? '2140' : '2130'})</label>
              <div className={`${field} bg-slate-100 text-slate-700`} title="COA dikunci oleh sistem">
                {coaText(
                  form.coa_hutang_id,
                  form.jenis === 'pinjaman_panjang'
                    ? options?.coa_hutang_panjang
                    : (form.jenis === 'utang_lain' ? options?.coa_hutang_lain : options?.coa_hutang),
                )}
              </div>
            </div>
          </div>
                </div>
              <div data-testid="loan-tab-akun" aria-hidden={activeTab !== 'akun'} className={activeTab === 'akun' ? 'space-y-3' : 'hidden'}>

              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><Lock className="h-4 w-4" /></div>
                <div>
                  <h3 className="text-[13px] font-semibold text-slate-900">Akun, Beban &amp; Dokumen</h3>
                  <p className="text-[11px] text-slate-500">COA mengikuti mapping dan dikunci sistem. Lampirkan dokumen perjanjian jika ada.</p>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className={label}>COA Beban Bunga</label>
              <div className={`${field} bg-slate-100 text-slate-700`} title="COA dikunci oleh sistem">
                {coaText(form.coa_bunga_id, options?.coa_bunga)}
              </div>
            </div>
            <div>
              <label className={label}>COA Beban Admin</label>
              <div className={`${field} bg-slate-100 text-slate-700`} title="COA dikunci oleh sistem">
                {coaText(form.coa_admin_id, options?.coa_admin)}
              </div>
            </div>
            <div>
              <label className={label}>Jatuh Tempo Terakhir (opsional)</label>
              <input type="date" className={field} value={form.tanggal_jatuh_tempo} onChange={(e) => change('tanggal_jatuh_tempo', e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <label className={label}>Dokumen Perjanjian (opsional)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-[13px] file:mr-3 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-1 file:text-xs file:shadow-sm"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              {file && <p className="mt-1 text-xs text-slate-500">{file.name}</p>}
            </div>
            <div className="md:col-span-2">
              <label className={label}>Catatan</label>
              <textarea className={field} rows={2} value={form.catatan} onChange={(e) => change('catatan', e.target.value)} />
            </div>
          </div>

              <p className="text-[11px] text-slate-500">
                COA hutang, bunga, dan beban admin dikunci oleh sistem. Rekening bank hanya boleh akun Kas/Bank (10xx).
              </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3 md:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={previewSchedule} disabled={previewing} className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50">
                  <FileText className="h-3.5 w-3.5" /> {previewing ? 'Menghitung...' : 'Preview Jadwal'}
                </button>
                <span className="text-[11px] text-slate-500">
                  Pokok {formatCurrency(form.pokok)} · Bunga {Number(form.bunga_persen || 0)}% · {form.jenis === 'cerukan' ? 'Cerukan' : `${Number(form.tenor_bulan || 0)} bln`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Batal</button>
                <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50">
                  <Save className="h-4 w-4" /> {saving ? 'Menyimpan...' : 'Simpan Pinjaman'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
      {previewOpen && preview && <PreviewScheduleModal data={preview} onClose={() => setPreviewOpen(false)} />}
    </>
  );
}
