import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Wallet, Loader2, AlertCircle, Banknote, CheckCircle, Clock, FileText, X, Eye, Upload
} from 'lucide-react';
import usePenjualanSapiUtuh from '../../../../../hooks/usePenjualanSapiUtuh';
import PenjualanBoningService from '../../../../../services/penjualanBoningService';
import PenjualanKarkasService from '../../../../../services/penjualanKarkasService';
import PenjualanKulitService from '../../../../../services/penjualanKulitService.js';
import { useNotification } from '../../../../../components/shared/Notification';
import SearchableSelect from '../../../../../components/shared/SearchableSelect';
import DataTable from 'react-data-table-component';
import HttpClient from '../../../../../services/httpClient';

const METODE_OPTIONS = [
  { value: 'tunai', label: 'Tunai' },
  { value: 'transfer_bank', label: 'Transfer Bank' },
  { value: 'transfer_bca', label: 'Transfer BCA' },
  { value: 'transfer_bni', label: 'Transfer BNI' },
  { value: 'transfer_bri', label: 'Transfer BRI' },
  { value: 'transfer_mandiri', label: 'Transfer Mandiri' },
];

const formatRupiah = (val) => 'Rp ' + (val || 0).toLocaleString('id-ID');
const parseNumber = (str) => parseFloat((str || '').replace(/[^0-9]/g, '')) || 0;
const formatBankLabel = (data) => {
  if (!data?.nama_bank) return '-';
  return data.kode_bank ? `${data.nama_bank} (${data.kode_bank})` : data.nama_bank;
};
const resolveBoningMetode = (data) => {
  if (String(data?.tipe_pembayaran) !== '2') return 'tunai';

  const bankRef = `${data?.kode_bank || ''} ${data?.nama_bank || ''}`.toLowerCase();
  if (bankRef.includes('bca')) return 'transfer_bca';
  if (bankRef.includes('bni')) return 'transfer_bni';
  if (bankRef.includes('bri')) return 'transfer_bri';
  if (bankRef.includes('mandiri')) return 'transfer_mandiri';

  return 'transfer_bank';
};
const resolveRphMetode = (data) => {
  if (String(data?.tipe_pembayaran) !== '2') return 'tunai';
  const bankRef = `${data?.kode_bank || ''} ${data?.nama_bank || ''}`.toLowerCase();
  if (bankRef.includes('bca')) return 'transfer_bca';
  if (bankRef.includes('bni')) return 'transfer_bni';
  if (bankRef.includes('bri')) return 'transfer_bri';
  if (bankRef.includes('mandiri')) return 'transfer_mandiri';
  return 'transfer_bank';
};

const BayarPage = () => {
  const { pid } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loading, error, bayar, fetchPembayaranHistory } = usePenjualanSapiUtuh();
  const { showSuccess, showError } = useNotification();
  const jenis = searchParams.get('jenis');
  const mode = searchParams.get('mode');
  const isBoning = jenis === 'boning';
  const isKarkas = jenis === 'karkas';
  const isKulit = jenis === 'kulit';
  const isDetailOnly = mode === 'detail';
  const isAdvance = searchParams.get('type') === 'customer_advance';

  const [penjualan, setPenjualan] = useState(null);
  const [history, setHistory] = useState([]);
  const [nominal, setNominal] = useState('');
  const [useDiskon, setUseDiskon] = useState(false);
  const [nominalDiskon, setNominalDiskon] = useState('');
  const [catatanDiskon, setCatatanDiskon] = useState('');
  const [metode, setMetode] = useState('');
  const [namaPembayar, setNamaPembayar] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);
  const [pageError, setPageError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [advanceForm, setAdvanceForm] = useState({ customer_name: '', amount: '', received_at: new Date().toISOString().slice(0, 10), reference: '', notes: '' });

  const loadHistory = async () => {
    setPageError(null);
    const result = isBoning
      ? await PenjualanBoningService.getPembayaranHistory(pid)
      : isKarkas
      ? await PenjualanKarkasService.getPembayaranHistory(pid)
      : isKulit
      ? await PenjualanKulitService.getPembayaranHistory(pid)
      : await fetchPembayaranHistory(pid);
    if (result.success && result.data) {
      setPenjualan(result.data.penjualan);
      setHistory(result.data.history || []);
      setNamaPembayar(result.data.penjualan?.nama_pembeli || '');
      if (isBoning || isKarkas || isKulit) {
        setMetode(isBoning ? resolveBoningMetode(result.data.penjualan) : resolveRphMetode(result.data.penjualan));
      }
    } else {
      setPageError(result.message || 'Gagal memuat detail pembayaran');
    }
  };

  useEffect(() => {
    if (pid && !isAdvance) loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pid, isAdvance, isBoning, isKarkas, isKulit]);

  const grandTotal = (penjualan?.total_harga || 0) + (penjualan?.biaya_kirim || 0) + (penjualan?.biaya_potong || 0);
  const sisa = penjualan?.sisa_pembayaran || 0;
  const pageTitle = useMemo(() => {
    if (isAdvance) return 'Uang Muka Pelanggan';
    if (isBoning) {
      return isDetailOnly ? 'Detail Penerimaan Boning' : 'Pembayaran Penerimaan Boning';
    }
    if (isKarkas) {
      return isDetailOnly ? 'Detail Penerimaan Karkas' : 'Pembayaran Penerimaan Karkas';
    }
    if (isKulit) {
      return isDetailOnly ? 'Detail Penerimaan Kulit' : 'Pembayaran Penerimaan Kulit';
    }
    return 'Pembayaran / Pelunasan';
  }, [isAdvance, isBoning, isKarkas, isKulit, isDetailOnly]);

  const handleNominalChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    setNominal(raw ? parseInt(raw, 10).toLocaleString('id-ID') : '');
    if (formErrors.nominal) setFormErrors((p) => ({ ...p, nominal: '' }));
  };

  const handleDiskonChange = (e) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    setNominalDiskon(raw ? parseInt(raw, 10).toLocaleString('id-ID') : '');
    if (formErrors.diskon) setFormErrors((p) => ({ ...p, diskon: '' }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setFileError('');
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setFileError('File harus bertipe: JPG, JPEG, PNG, atau PDF');
      setSelectedFile(null);
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setFileError('Ukuran file maksimal 15MB');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (isAdvance) {
      const amount = parseNumber(advanceForm.amount);
      if (!advanceForm.customer_name.trim()) newErrors.customer_name = 'Nama pelanggan wajib diisi';
      if (amount <= 0) newErrors.nominal = 'Nominal harus lebih besar dari nol';
      if (!metode) newErrors.metode = 'Pilih metode pembayaran';
      if (Object.keys(newErrors).length) { setFormErrors(newErrors); return; }
      setSubmitLoading(true);
      try {
        const storedUser = JSON.parse(localStorage.getItem('user') || 'null');
        const officeId = penjualan?.id_rph || penjualan?.id_office || Number(searchParams.get('office_id')) || JSON.parse(sessionStorage.getItem('inventoryOffice') || 'null')?.id || storedUser?.id_office;
        const offices = officeId ? null : await HttpClient.get('/api/auth/inventory-offices', { cache: false });
        const resolvedOfficeId = officeId || offices?.data?.[0]?.id;
        if (!resolvedOfficeId) throw new Error('Pilih RPH sebelum mencatat uang muka.');
        await HttpClient.post('/api/rph/payment/customer-advances', {
          office_id: resolvedOfficeId,
          customer_name: advanceForm.customer_name.trim(), amount,
          received_at: advanceForm.received_at, payment_method: metode,
          reference: advanceForm.reference || undefined, notes: advanceForm.notes || undefined,
        });
        showSuccess('Uang muka pelanggan berhasil dicatat');
        setAdvanceForm((current) => ({ ...current, customer_name: '', amount: '', reference: '', notes: '' }));
      } catch (exception) { showError(exception?.response?.data?.message || exception?.message || 'Gagal mencatat uang muka'); }
      finally { setSubmitLoading(false); }
      return;
    }
    const nominalValue = parseNumber(nominal);
    const diskonValue = useDiskon ? parseNumber(nominalDiskon) : 0;

    if (nominalValue <= 0 && diskonValue <= 0) {
      newErrors.nominal = 'Nominal pembayaran atau diskon wajib diisi';
    }

    if (diskonValue > 0) {
      if (!catatanDiskon.trim()) {
        newErrors.catatan_diskon = 'Alasan / izin diskon wajib diisi (mis. ACC Owner via WA)';
      }
    }

    const totalPenyelesaian = nominalValue + diskonValue;
    if (totalPenyelesaian > sisa) {
      newErrors.nominal = `Total bayar + potongan (${formatRupiah(totalPenyelesaian)}) melebihi sisa (${formatRupiah(sisa)})`;
    }

    if (!metode) newErrors.metode = (isBoning || isKarkas || isKulit)
      ? `Metode pembayaran belum bisa ditentukan dari data penjualan ${isKarkas ? 'karkas' : (isKulit ? 'kulit' : 'boning')}.`
      : 'Pilih metode pembayaran';

    if (Object.keys(newErrors).length > 0) {
      setFormErrors(newErrors);
      return;
    }

    setSubmitLoading(true);
    const payload = {
      pid,
      nominal_pembayaran: nominalValue,
      diskon: diskonValue > 0 ? diskonValue : undefined,
      catatan_diskon: diskonValue > 0 ? catatanDiskon.trim() : undefined,
      metode_pembayaran: metode,
      nama_pembayar: namaPembayar || undefined,
    };

    const result = isBoning
      ? await PenjualanBoningService.bayar(payload)
      : isKarkas
      ? await PenjualanKarkasService.bayar(payload)
      : isKulit
      ? await PenjualanKulitService.bayar(payload)
      : await bayar({
        ...payload,
        file: selectedFile || undefined,
      });
    setSubmitLoading(false);

    if (result.success) {
      showSuccess('Pembayaran berhasil dicatat');
      setNominal('');
      setNominalDiskon('');
      setCatatanDiskon('');
      setUseDiskon(false);
      setMetode('');
      setSelectedFile(null);
      const input = document.getElementById('file-penerimaan-rph');
      if (input) input.value = '';
      loadHistory();
    } else {
      showError(result.message || 'Gagal mencatat pembayaran');
    }
  };

  if (isAdvance) {
    return <div className="min-h-screen bg-slate-50 p-4 sm:p-6"><div className="mx-auto max-w-xl space-y-5">
      <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm text-slate-600"><ArrowLeft className="h-4 w-4" /> Kembali</button>
      <div className="rounded-xl border bg-white p-5 shadow-sm"><h1 className="text-xl font-bold text-gray-800">Uang Muka Pelanggan</h1><p className="mt-1 text-xs text-slate-500">Penerimaan sebelum invoice. Dicatat sebagai COA 2170, bukan pelunasan piutang.</p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block text-sm font-medium">Nama pelanggan/pedagang<input required value={advanceForm.customer_name} onChange={(e) => setAdvanceForm({ ...advanceForm, customer_name: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" /></label>
          <label className="block text-sm font-medium">Tanggal penerimaan<input required type="date" value={advanceForm.received_at} onChange={(e) => setAdvanceForm({ ...advanceForm, received_at: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" /></label>
          <label className="block text-sm font-medium">Nominal<input required inputMode="numeric" value={advanceForm.amount} onChange={(e) => setAdvanceForm({ ...advanceForm, amount: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" placeholder="Rp" /></label>
          <label className="block text-sm font-medium">Metode pembayaran<select required value={metode} onChange={(e) => setMetode(e.target.value)} className="mt-1 w-full rounded-lg border p-2.5"><option value="">Pilih metode</option>{METODE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
          <label className="block text-sm font-medium">Referensi transfer<input value={advanceForm.reference} onChange={(e) => setAdvanceForm({ ...advanceForm, reference: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" /></label>
          <label className="block text-sm font-medium">Catatan<textarea value={advanceForm.notes} onChange={(e) => setAdvanceForm({ ...advanceForm, notes: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" rows={3} /></label>
          <button disabled={submitLoading} className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-white disabled:opacity-50">{submitLoading ? 'Menyimpan...' : 'Simpan Uang Muka'}</button>
        </form>
      </div></div></div>;
  }

  const historyColumns = [
    { name: 'No.', width: '50px', center: true, cell: (_, idx) => <span className="text-xs text-gray-400">{idx + 1}</span> },
    {
      name: 'Tanggal',
      selector: (r) => r.created_at,
      sortable: true,
      cell: (r) => <span className="text-sm text-gray-700">{r.created_at}</span>,
    },
    {
      name: 'Nominal Bayar',
      selector: (r) => r.nominal_pembayaran,
      sortable: true,
      right: true,
      cell: (r) => <span className="text-sm font-bold text-emerald-600">{formatRupiah(r.nominal_pembayaran)}</span>,
    },
    {
      name: 'Potongan / Diskon',
      selector: (r) => r.diskon,
      sortable: true,
      right: true,
      cell: (r) => Number(r.diskon || 0) > 0 ? (
        <span className="text-sm font-bold text-rose-600">
          - {formatRupiah(r.diskon)}
        </span>
      ) : (
        <span className="text-xs text-gray-400">-</span>
      ),
    },
    {
      name: 'Metode',
      selector: (r) => r.metode_pembayaran,
      sortable: true,
      center: true,
      cell: (r) => (
        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-bold">
          {r.metode_pembayaran?.replace('_', ' ')?.toUpperCase()}
        </span>
      ),
    },
    {
      name: 'Pembayar',
      selector: (r) => r.nama_pembayar,
      cell: (r) => <span className="text-sm text-gray-600">{r.nama_pembayar || '-'}</span>,
    },
    {
      name: 'Bukti',
      selector: (r) => r.bukti_pembayaran,
      center: true,
      cell: (r) => r.bukti_pembayaran_url ? (
        <a href={r.bukti_pembayaran_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition" title="Lihat bukti pembayaran">
          <Eye className="w-4 h-4" />
        </a>
      ) : <span className="text-xs text-gray-300">-</span>,
    },
  ];

  const customStyles = {
    headRow: { style: { backgroundColor: '#f8fafc', borderBottom: '2px solid #e2e8f0', minHeight: '40px' } },
    headCells: { style: { fontSize: '11px', fontWeight: '700', color: '#64748b', padding: '8px 12px', textAlign: 'center', textTransform: 'uppercase', letterSpacing: '0.03em' } },
    rows: { style: { minHeight: '44px', borderBottom: '1px solid #f1f5f9' } },
    cells: { style: { padding: '8px 12px', fontSize: '13px', color: '#334155' } },
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="max-w-[1400px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg text-gray-500 hover:bg-white hover:text-gray-800 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Banknote className="w-6 h-6 text-emerald-600" />
              {pageTitle}
            </h1>
            <p className="text-gray-500 text-xs mt-0.5">{penjualan?.no_transaksi || '...'}</p>
          </div>
        </div>

        {/* Info Cards */}
        {penjualan && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-medium uppercase">Pembeli</p>
              <p className="text-sm font-bold text-gray-800 truncate">{penjualan.nama_pembeli || '-'}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-medium uppercase">Total Tagihan</p>
              <p className="text-sm font-bold text-gray-800">{formatRupiah(grandTotal)}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-medium uppercase">Sudah Dibayar</p>
              <p className="text-sm font-bold text-emerald-600">{formatRupiah(penjualan.nominal_pembayaran)}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-medium uppercase">Total Diskon</p>
              <p className="text-sm font-bold text-rose-600">{formatRupiah(penjualan.total_diskon || 0)}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-medium uppercase">Sisa Tagihan</p>
              <p className={`text-sm font-bold ${sisa > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                {formatRupiah(sisa)}
              </p>
            </div>
          </div>
        )}

        {(isBoning || isKarkas || isKulit) && penjualan && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-medium uppercase">Tipe Pembayaran Penjualan</p>
              <p className="text-sm font-bold text-gray-800">{penjualan.tipe_pembayaran_label || '-'}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <p className="text-xs text-gray-500 font-medium uppercase">Bank Dipilih</p>
              <p className="text-sm font-bold text-gray-800">{String(penjualan.tipe_pembayaran) === '2' ? formatBankLabel(penjualan) : 'Cash / Tunai'}</p>
            </div>
            <div className="bg-sky-50 rounded-xl border border-sky-100 p-4 shadow-sm">
              <p className="text-xs text-sky-700 font-medium uppercase">Saldo Pedagang Digunakan</p>
              <p className="text-sm font-bold text-sky-800">{formatRupiah(Number(penjualan.penggunaan_saldo || 0))}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {!isDetailOnly && (
            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-emerald-600" />
                  Input Pembayaran
                </h2>

                <form onSubmit={handleSubmit}>
                  <div className="mb-4">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Nominal Pembayaran</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">Rp</span>
                        <input
                          type="text"
                          value={nominal}
                          onChange={handleNominalChange}
                          placeholder="0"
                          disabled={submitLoading || sisa <= 0}
                          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (sisa > 0) {
                            const diskonVal = useDiskon ? parseNumber(nominalDiskon) : 0;
                            const maxBayar = Math.max(0, sisa - diskonVal);
                            setNominal(maxBayar.toLocaleString('id-ID'));
                            if (formErrors.nominal) setFormErrors((p) => ({ ...p, nominal: '' }));
                          }
                        }}
                        disabled={submitLoading || sisa <= 0}
                        className="px-3 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold hover:bg-emerald-100 transition disabled:opacity-50"
                      >
                        Maks
                      </button>
                    </div>
                    {formErrors.nominal && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {formErrors.nominal}</p>}
                  </div>

                  {/* Toggle Potongan / Diskon Pelunasan */}
                  <div className="mb-4 p-3 bg-rose-50/60 rounded-xl border border-rose-100">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={useDiskon}
                        onChange={(e) => {
                          setUseDiskon(e.target.checked);
                          if (!e.target.checked) {
                            setNominalDiskon('');
                            setCatatanDiskon('');
                          }
                        }}
                        disabled={submitLoading || sisa <= 0}
                        className="w-4 h-4 text-rose-600 border-gray-300 rounded focus:ring-rose-500"
                      />
                      <span className="text-xs font-bold text-rose-900">
                        Beri Potongan / Diskon Pelunasan
                      </span>
                    </label>

                    {useDiskon && (
                      <div className="mt-3 space-y-3 pt-3 border-t border-rose-200/60">
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <label className="block text-xs font-medium text-rose-900">
                              Nominal Diskon (Rp) *
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const bayarVal = parseNumber(nominal);
                                const sisaDiskon = Math.max(0, sisa - bayarVal);
                                setNominalDiskon(sisaDiskon.toLocaleString('id-ID'));
                                if (formErrors.diskon) setFormErrors((p) => ({ ...p, diskon: '' }));
                              }}
                              className="text-[11px] text-rose-700 hover:underline font-semibold"
                            >
                              Sisa Tagihan
                            </button>
                          </div>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">Rp</span>
                            <input
                              type="text"
                              value={nominalDiskon}
                              onChange={handleDiskonChange}
                              placeholder="0"
                              disabled={submitLoading || sisa <= 0}
                              className="w-full pl-10 pr-4 py-2 bg-white border border-rose-300 rounded-lg text-sm font-semibold text-rose-700 focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                            />
                          </div>
                          {formErrors.diskon && <p className="text-red-500 text-xs mt-1">{formErrors.diskon}</p>}
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-rose-900 mb-1">
                            Alasan / Izin Diskon *
                          </label>
                          <input
                            type="text"
                            value={catatanDiskon}
                            onChange={(e) => {
                              setCatatanDiskon(e.target.value);
                              if (formErrors.catatan_diskon) setFormErrors((p) => ({ ...p, catatan_diskon: '' }));
                            }}
                            placeholder="Contoh: ACC Owner via WA, toleransi timbangan, dll."
                            disabled={submitLoading || sisa <= 0}
                            className="w-full px-3 py-2 bg-white border border-rose-300 rounded-lg text-xs focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                          />
                          {formErrors.catatan_diskon && <p className="text-red-500 text-xs mt-1">{formErrors.catatan_diskon}</p>}
                          <p className="text-[11px] text-rose-600/80 mt-1">
                            Diskon akan dicatat ke akun Potongan Penjualan (4020) & GL tetap seimbang.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Metode</label>
                    <SearchableSelect
                      options={METODE_OPTIONS}
                      value={metode}
                      onChange={(val) => { setMetode(val || ''); if (formErrors.metode) setFormErrors((p) => ({ ...p, metode: '' })); }}
                      placeholder={(isBoning || isKarkas || isKulit) ? `Metode diambil dari penjualan ${isKarkas ? 'karkas' : (isKulit ? 'kulit' : 'boning')}` : 'Pilih metode'}
                      isClearable={false}
                      isDisabled={submitLoading || sisa <= 0 || isBoning || isKarkas || isKulit}
                    />
                    {formErrors.metode && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {formErrors.metode}</p>}
                    {(isBoning || isKarkas || isKulit) && !formErrors.metode && (
                      <p className="text-xs text-gray-500 mt-1">
                        Metode pembayaran mengikuti data penjualan awal.
                      </p>
                    )}
                  </div>

                  <div className="mb-5">
                    <label className="block text-xs font-medium text-gray-600 mb-1">Nama Pembayar <span className="text-gray-400 font-normal">(opsional)</span></label>
                    <input
                      type="text"
                      value={namaPembayar}
                      onChange={(e) => setNamaPembayar(e.target.value)}
                      placeholder="Nama orang yang membayar"
                      disabled={submitLoading || sisa <= 0}
                      className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                    />
                  </div>

                  {!isBoning && !isKarkas && !isKulit && (
                    <div className="mb-5">
                      <label className="flex items-center gap-2 text-xs font-medium text-gray-600 mb-1">
                        <Upload className="w-3.5 h-3.5" />
                        Bukti Pembayaran <span className="text-gray-400 font-normal">(opsional)</span>
                      </label>
                      <div className="relative">
                        <input
                          type="file"
                          id="file-penerimaan-rph"
                          accept="image/jpeg,image/jpg,image/png,application/pdf"
                          onChange={handleFileChange}
                          className="hidden"
                          disabled={submitLoading || sisa <= 0}
                        />
                        <label
                          htmlFor="file-penerimaan-rph"
                          className={`flex items-center justify-center w-full px-4 py-5 border-2 border-dashed rounded-lg cursor-pointer hover:border-emerald-500 hover:bg-emerald-50 transition-all duration-200 ${
                            submitLoading || sisa <= 0 ? 'opacity-50 cursor-not-allowed border-gray-200' : 'border-gray-300'
                          }`}
                        >
                          <div className="text-center">
                            <div className="text-gray-600 mb-1 text-sm">
                              {selectedFile ? (
                                <span className="inline-flex items-center gap-2 font-medium text-emerald-600">
                                  <FileText className="w-4 h-4" />
                                  {selectedFile.name}
                                </span>
                              ) : (
                                <span>Klik untuk upload file</span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500">Format: JPG, JPEG, PNG, PDF (Maks. 15MB)</p>
                          </div>
                        </label>
                      </div>
                      {selectedFile && (
                        <button
                          type="button"
                          onClick={() => { setSelectedFile(null); const input = document.getElementById('file-penerimaan-rph'); if (input) input.value = ''; }}
                          className="mt-2 text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
                        >
                          <X className="w-3 h-3" /> Hapus file
                        </button>
                      )}
                      {fileError && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {fileError}</p>}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitLoading || sisa <= 0}
                    className="w-full px-4 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {submitLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                    {submitLoading ? 'Menyimpan...' : 'Simpan Pembayaran'}
                  </button>

                  {sisa <= 0 && penjualan && (
                    <p className="text-center text-xs text-emerald-600 mt-3 font-medium flex items-center justify-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Transaksi sudah lunas
                    </p>
                  )}
                </form>
              </div>
            </div>
          )}

          {/* History */}
          <div className={isDetailOnly ? 'lg:col-span-3' : 'lg:col-span-2'}>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <h2 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" />
                Riwayat Pembayaran
                <span className="ml-auto text-xs font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                  {history.length} record
                </span>
              </h2>

              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <DataTable
                  columns={historyColumns}
                  data={history}
                  pagination
                  paginationPerPage={10}
                  progressPending={loading && !penjualan}
                  noDataComponent={
                    <div className="py-10 text-center">
                      <Wallet className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                      <p className="text-gray-500 text-sm">Belum ada pembayaran</p>
                    </div>
                  }
                  customStyles={customStyles}
                  highlightOnHover
                  responsive
                />
              </div>
            </div>
          </div>
        </div>

        {(error || pageError) && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {error || pageError}
          </div>
        )}
      </div>
    </div>
  );
};

export default BayarPage;
