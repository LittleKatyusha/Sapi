import { useMemo, useState } from 'react';
import { X, Save, Upload, FileText } from 'lucide-react';
import accountingService from '../../services/accountingService';
import { formatCurrency } from '../../utils/currency';
import SearchableSelect from '../../components/shared/SearchableSelect';

const today = () => new Date().toISOString().slice(0, 10);
const digits = (value) => String(value ?? '').replace(/[^0-9]/g, '');
const display = (value) => (digits(value) ? Number(digits(value)).toLocaleString('id-ID') : '');
const PIHAK_FALLBACK = [
  { value: 'customer', label: 'Pelanggan' },
  { value: 'employee', label: 'Karyawan' },
  { value: 'owner', label: 'Pemilik' },
  { value: 'vendor', label: 'Vendor / Supplier' },
  { value: 'other', label: 'Lainnya' },
];

export default function ReceivableFormModal({ settingId, options, row, onClose, onSaved, onProcessing, onError }) {
  const lawanOptions = (options?.lawan_accounts ?? []).map((a) => ({ value: a.id, label: `${a.kode_akun} - ${a.nama_akun}` }));
  const bankOptions = (options?.bank_accounts ?? []).map((a) => ({ value: a.id, label: `${a.kode_akun} - ${a.nama_akun}` }));
  const officeOptions = (options?.offices ?? []).map((o) => ({ value: o.id, label: o.name }));
  const pihakOptions = options?.pihak_types?.length ? options.pihak_types : PIHAK_FALLBACK;
  const subjenisOptions = options?.subjenis ?? [
    { value: 'kas_bon', label: 'Kas Bon / Uang Muka Ditagih' },
    { value: 'klaim', label: 'Klaim kepada Pihak Ketiga' },
    { value: 'lainnya', label: 'Piutang Non-Usaha Lainnya' },
  ];
  const defaultBank = options?.coa_lawan_lain?.id || options?.coa_bank?.id || bankOptions[0]?.value || '';
  const defaultPendapatan = options?.coa_lawan_pendapatan?.id || lawanOptions.find((a) => String(a.label).startsWith('4'))?.value || '';
  const [form, setForm] = useState({
    jenis: row?.jenis || 'lain_lain',
    subjenis: row?.subjenis || 'lainnya',
    pihak_type: row?.pihak_type || (row?.jenis === 'pendapatan' ? 'customer' : 'other'),
    pihak: row?.pihak || '',
    no_dokumen: row?.no_dokumen || '',
    id_office: row?.id_office || '',
    tanggal: row?.tanggal || today(),
    jatuh_tempo: row?.jatuh_tempo || '',
    nilai: row?.nilai ?? '',
     coa_lawan_id: row?.coa_lawan_id || (row?.jenis === 'pendapatan' ? defaultPendapatan : defaultBank),
    coa_bank_id: row?.coa_bank_id || defaultBank,
    catatan: row?.catatan || '',
  });
  const [nilaiDisplay, setNilaiDisplay] = useState(display(row?.nilai));
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const lawanTerpilih = useMemo(() => {
    const autoId = form.jenis === 'pendapatan' ? options?.coa_lawan_pendapatan?.id : options?.coa_lawan_lain?.id;
    const found = lawanOptions.find((o) => Number(o.value) === Number(autoId || form.coa_lawan_id));
    if (found) return found;
    const auto = form.jenis === 'pendapatan' ? options?.coa_lawan_pendapatan : options?.coa_lawan_lain;
    return auto ? { value: auto.id, label: `${auto.kode_akun} - ${auto.nama_akun}` } : null;
  }, [lawanOptions, form.coa_lawan_id, form.jenis, options]);
  const change = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const changeJenis = (value) => {
    setForm((prev) => ({
      ...prev,
       jenis: value,
       subjenis: value === 'pendapatan' ? null : (prev.subjenis || 'lainnya'),
      pihak_type: value === 'pendapatan' ? 'customer' : (prev.pihak_type === 'customer' ? 'other' : prev.pihak_type),
      coa_lawan_id: value === 'pendapatan' ? defaultPendapatan : defaultBank,
    }));
  };

  const changeNilai = (event) => {
    const raw = digits(event.target.value);
    setForm((prev) => ({ ...prev, nilai: raw }));
    setNilaiDisplay(display(raw));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.pihak.trim()) return setError('Pihak wajib diisi.');
    if (Number(form.nilai) <= 0) return setError('Nilai piutang harus lebih dari nol.');
    if (!form.coa_bank_id) return setError('Rekening bank penerimaan wajib dipilih.');

    setSaving(true);
    onProcessing?.();
    try {
      const payload = {
        setting_id: settingId,
        jenis: form.jenis,
        subjenis: form.jenis === 'lain_lain' ? form.subjenis : null,
        pihak_type: form.pihak_type || 'other',
        pihak: form.pihak,
        no_dokumen: form.no_dokumen.trim() || null,
        id_office: form.id_office ? Number(form.id_office) : null,
        tanggal: form.tanggal,
        jatuh_tempo: form.jatuh_tempo || null,
        nilai: Number(form.nilai),
        coa_bank_id: Number(form.coa_bank_id),
        catatan: form.catatan,
      };
      const response = row?.id
        ? await accountingService.updateReceivable(row.id, payload)
        : await accountingService.createReceivable(payload);
      const saved = response?.data;

      let warning = '';
      if (file && saved?.id) {
        try {
          const fd = new FormData();
          fd.append('file', file);
          await accountingService.uploadReceivableDocument(saved.id, fd);
        } catch {
          warning = 'Piutang tersimpan, tetapi dokumen gagal diunggah. Silakan unggah ulang dari daftar piutang.';
        }
      }

      await onSaved?.(warning);
    } catch (e) {
      const data = e?.response?.data?.data;
      const message = (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : null) || e?.response?.data?.message || e.message || 'Gagal menyimpan piutang.';
      setError(message);
      onError?.(message);
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';
  const label = 'mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-500';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3">
          <div>
            <h2 className="text-sm font-semibold">{row ? 'Edit Piutang' : 'Tambah Piutang'}</h2>
            <p className="text-xs text-slate-500">Piutang Pendapatan (1230) atau Piutang Lain-lain (1240).</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          {error && <div className="mx-5 mt-3 shrink-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className={label}>Jenis Piutang</label>
                <SearchableSelect
                  className="w-full"
                  options={[{ value: 'pendapatan', label: 'Piutang Pendapatan (1230)' }, { value: 'lain_lain', label: 'Piutang Lain-lain (1240)' }]}
                  value={form.jenis}
                  onChange={changeJenis}
                  isClearable={false}
                  accentColor="blue"
                />
              </div>
              <div>
                <label className={label}>Jenis Pihak</label>
                <SearchableSelect
                  className="w-full"
                  options={pihakOptions}
                  value={form.pihak_type}
                  onChange={(v) => change('pihak_type', v)}
                  isClearable={false}
                  accentColor="blue"
                />
              </div>
              {form.jenis === 'lain_lain' && <div>
                <label className={label}>Subjenis Piutang Lain-lain</label>
                <SearchableSelect className="w-full" options={subjenisOptions} value={form.subjenis} onChange={(v) => change('subjenis', v)} isClearable={false} accentColor="blue" />
              </div>}
              <div>
                <label className={label}>Pihak / Pelanggan</label>
                <input className={field} value={form.pihak} onChange={(e) => change('pihak', e.target.value)} placeholder="Nama pihak" />
              </div>
              <div>
                <label className={label}>No. Dokumen</label>
                <input
                  className={field}
                  value={form.no_dokumen}
                  onChange={(e) => change('no_dokumen', e.target.value)}
                  placeholder={form.jenis === 'pendapatan' ? 'No. invoice / berita acara' : 'No. kas bon / kontrak'}
                />
              </div>
              <div>
                <label className={label}>Tanggal</label>
                <input type="date" className={field} value={form.tanggal} onChange={(e) => change('tanggal', e.target.value)} />
              </div>
              <div>
                <label className={label}>Jatuh Tempo</label>
                <input type="date" className={field} value={form.jatuh_tempo} onChange={(e) => change('jatuh_tempo', e.target.value)} />
              </div>
              <div>
                <label className={label}>Nilai Piutang</label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-xs font-semibold text-slate-500">Rp</span>
                  <input type="text" inputMode="numeric" aria-label="Nilai Piutang" className={`${field} pl-9 text-right font-semibold tabular-nums`} value={nilaiDisplay} onChange={changeNilai} placeholder="0" />
                </div>
              </div>
              <div>
                <label className={label}>Akun Lawan (Otomatis)</label>
                {form.jenis === 'lain_lain' && form.subjenis !== 'kas_bon' ? (
                  <SearchableSelect className="w-full" options={lawanOptions} value={form.coa_lawan_id} onChange={(v) => change('coa_lawan_id', v)} placeholder="Pilih akun lawan" isClearable={false} accentColor="blue" />
                ) : <div className={`${field} bg-slate-100 text-slate-700`}>{lawanTerpilih?.label || 'Otomatis oleh sistem'}</div>}
                <p className="mt-1 text-[10px] text-slate-500">
                   {form.jenis === 'pendapatan' ? 'Dikunci ke akun Pendapatan (4000).' : form.subjenis === 'kas_bon' ? 'Dikunci ke Kas/Bank karena piutang berasal dari pengeluaran.' : 'Pilih akun lawan yang sesuai bukti transaksi; akun piutang dilarang.'}
                </p>
              </div>
              <div>
                <label className={label}>Rekening Penerimaan</label>
                <SearchableSelect className="w-full" options={bankOptions} value={form.coa_bank_id} onChange={(v) => change('coa_bank_id', v)} placeholder="Pilih Kas/Bank" isClearable={false} accentColor="blue" />
              </div>
              <div>
                <label className={label}>Office / Unit</label>
                <SearchableSelect
                  className="w-full"
                  options={officeOptions}
                  value={form.id_office}
                  onChange={(v) => change('id_office', v)}
                  placeholder={officeOptions.length ? 'Pilih office (opsional)' : 'Data office belum tersedia'}
                  isClearable
                  accentColor="blue"
                />
              </div>
              <div>
                <label className={label}>Status</label>
                <div className={`${field} bg-slate-100 text-slate-700`}>Draft</div>
              </div>
              <div>
                <label className={label}>Dokumen Pendukung</label>
                <label className={`${field} flex cursor-pointer items-center gap-2 text-slate-600 hover:bg-slate-50`}>
                  <Upload className="h-4 w-4 shrink-0" />
                  <span className="truncate">{file ? file.name : row?.dokumen_name ? `Ganti: ${row.dokumen_name}` : 'Pilih file PDF/JPG/PNG'}</span>
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => { setFile(e.target.files?.[0] || null); e.target.value = ''; }}
                  />
                </label>
                <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
                  {row?.dokumen_name ? <><FileText className="h-3 w-3" /> {row.dokumen_name}</> : 'Maks. 10 MB. Bisa diunggah saat simpan.'}
                </p>
              </div>
              <div className="md:col-span-2">
                <label className={label}>Catatan</label>
                <textarea className={field} rows={2} value={form.catatan} onChange={(e) => change('catatan', e.target.value)} />
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
              <div className="font-semibold text-slate-700">Jurnal saat diposting</div>
              <div className="mt-1">Dr {form.jenis === 'pendapatan' ? '1230 Piutang Pendapatan' : '1240 Piutang Lain-lain'} {formatCurrency(form.nilai)}</div>
              <div>Cr {lawanTerpilih?.label || 'Akun lawan'} {formatCurrency(form.nilai)}</div>
            </div>
          </div>
          <div className="flex shrink-0 justify-end gap-2 border-t border-slate-200 px-5 py-3">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Batal</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              <Save className="h-4 w-4" /> {saving ? 'Menyimpan...' : 'Simpan Draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

