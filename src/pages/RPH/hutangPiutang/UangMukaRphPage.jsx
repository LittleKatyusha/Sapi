import React, { useState, useEffect, useCallback, useMemo } from 'react';
import DataTable from 'react-data-table-component';
import { Loader2, RefreshCw, Search, Plus, ArrowRightLeft, Wallet, CheckCircle2, Clock } from 'lucide-react';
import CustomerAdvanceRphService from '../../../services/customerAdvanceRphService';

const money = (v) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(v || 0));

const statusBadge = (status) => {
  const map = {
    available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    partial: 'bg-amber-50 text-amber-700 border-amber-200',
    allocated: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  const label = {
    available: 'Tersedia',
    partial: 'Sebagian',
    allocated: 'Lunas Offset',
  };
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${map[status] || map.available}`}>
      {label[status] || status || '-'}
    </span>
  );
};

const emptyForm = () => ({
  customer_name: '',
  customer_type: 'pedagang',
  received_at: new Date().toISOString().slice(0, 10),
  amount: '',
  payment_method: 'transfer_bca',
  reference: '',
  notes: '',
});

const emptyAllocate = () => ({
  amount: '',
  allocated_at: new Date().toISOString().slice(0, 10),
  target_type: 'pendapatan',
  reference: '',
  notes: '',
});

export default function UangMukaRphPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [allocTarget, setAllocTarget] = useState(null);
  const [allocForm, setAllocForm] = useState(emptyAllocate);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await CustomerAdvanceRphService.list();
      setData(res?.data ?? []);
    } catch (e) {
      setError(e.message || 'Gagal memuat data uang muka pelanggan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((row) => {
      const matchStatus = statusFilter === 'all' || row.status === statusFilter;
      const matchQuery =
        !q ||
        String(row.customer_name || '').toLowerCase().includes(q) ||
        String(row.reference || '').toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [data, search, statusFilter]);

  const summary = useMemo(() => {
    return data.reduce(
      (acc, r) => {
        acc.total += Number(r.amount || 0);
        acc.allocated += Number(r.allocated_amount || 0);
        acc.outstanding += Number(r.outstanding_amount || 0);
        return acc;
      },
      { total: 0, allocated: 0, outstanding: 0 }
    );
  }, [data]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await CustomerAdvanceRphService.receive({
        ...form,
        amount: Number(form.amount),
      });
      setShowCreate(false);
      setForm(emptyForm());
      setNotice('Uang muka pelanggan berhasil dicatat & dijurnal.');
      await fetchData();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan uang muka');
    } finally {
      setSubmitting(false);
    }
  };

  const openAllocate = (row) => {
    setAllocTarget(row);
    setAllocForm({
      ...emptyAllocate(),
      amount: String(row.outstanding_amount ?? ''),
    });
  };

  const handleAllocate = async (e) => {
    e.preventDefault();
    if (!allocTarget) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      await CustomerAdvanceRphService.allocate(allocTarget.id, {
        ...allocForm,
        amount: Number(allocForm.amount),
      });
      setAllocTarget(null);
      setNotice('Alokasi uang muka berhasil diposting (PSAK 72).');
      await fetchData();
    } catch (err) {
      setError(err.message || 'Gagal mengalokasikan uang muka');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = useMemo(
    () => [
      { name: 'Tanggal', selector: (r) => String(r.received_at || '-').slice(0, 10), width: '115px' },
      { name: 'Pelanggan', selector: (r) => r.customer_name ?? '-', grow: 1.4 },
      { name: 'Referensi', selector: (r) => r.reference || '-', grow: 1 },
      { name: 'Metode', selector: (r) => r.payment_method || '-', width: '130px' },
      { name: 'Diterima', selector: (r) => money(r.amount), grow: 1 },
      { name: 'Terpakai', selector: (r) => money(r.allocated_amount), grow: 1 },
      { name: 'Sisa DP', selector: (r) => money(r.outstanding_amount), grow: 1 },
      { name: 'Status', width: '130px', cell: (r) => statusBadge(r.status) },
      {
        name: 'Aksi',
        width: '120px',
        cell: (r) =>
          Number(r.outstanding_amount || 0) > 0 ? (
            <button
              type="button"
              onClick={() => openAllocate(r)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" /> Offset
            </button>
          ) : (
            <span className="text-xs text-gray-400">Selesai</span>
          ),
      },
    ],
    []
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl p-6 shadow-xl border border-gray-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Uang Muka Pelanggan RPH (PSAK 72)</h1>
            <p className="text-sm text-gray-600 mt-1">Liabilitas kontrak: penerimaan DP dan offset otomatis ke pendapatan/piutang.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchData}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-sm font-semibold hover:bg-blue-100"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Terima Uang Muka
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-blue-50 text-blue-600"><Wallet className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-medium text-gray-500">Total DP Diterima</p>
              <p className="text-lg font-bold text-gray-800">{money(summary.total)}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600"><CheckCircle2 className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-medium text-gray-500">Sudah Di-offset</p>
              <p className="text-lg font-bold text-gray-800">{money(summary.allocated)}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 shadow-lg border border-gray-100 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-amber-50 text-amber-600"><Clock className="w-6 h-6" /></div>
            <div>
              <p className="text-xs font-medium text-gray-500">Sisa Liabilitas Kontrak</p>
              <p className="text-lg font-bold text-gray-800">{money(summary.outstanding)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-lg border border-gray-100 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative max-w-md w-full">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari pelanggan atau referensi..."
                className="w-full pl-12 pr-4 py-2.5 border border-gray-300 rounded-xl text-sm"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2.5 border border-gray-300 rounded-xl text-sm bg-white"
            >
              <option value="all">Semua Status</option>
              <option value="available">Tersedia</option>
              <option value="partial">Sebagian</option>
              <option value="allocated">Lunas Offset</option>
            </select>
          </div>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          {notice && <p className="text-emerald-700 text-sm font-medium">{notice}</p>}
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <DataTable
            columns={columns}
            data={filtered}
            progressPending={loading}
            progressComponent={
              <div className="py-12 flex items-center gap-2 text-blue-600">
                <Loader2 className="w-5 h-5 animate-spin" /> Memuat...
              </div>
            }
            noDataComponent={<div className="py-10 text-sm text-gray-500">Belum ada transaksi uang muka pelanggan.</div>}
            pagination
            highlightOnHover
            responsive
          />
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/50 z-[9998] flex items-center justify-center p-4" onClick={() => setShowCreate(false)}>
          <form onSubmit={handleCreate} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-800">Terima Uang Muka Pelanggan</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="text-sm space-y-1 md:col-span-2">
                <span className="font-medium text-gray-700">Nama Pelanggan</span>
                <input required value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
              </label>
              <label className="text-sm space-y-1">
                <span className="font-medium text-gray-700">Tanggal Terima</span>
                <input required type="date" value={form.received_at} onChange={(e) => setForm({ ...form, received_at: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
              </label>
              <label className="text-sm space-y-1">
                <span className="font-medium text-gray-700">Nominal (Rp)</span>
                <input required type="number" min="1" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
              </label>
              <label className="text-sm space-y-1">
                <span className="font-medium text-gray-700">Metode Pembayaran</span>
                <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white">
                  <option value="tunai">Tunai</option>
                  <option value="transfer_bca">Transfer BCA</option>
                  <option value="transfer_bni">Transfer BNI</option>
                  <option value="transfer_bri">Transfer BRI</option>
                  <option value="transfer_mandiri">Transfer Mandiri</option>
                  <option value="transfer_bank">Transfer Bank</option>
                </select>
              </label>
              <label className="text-sm space-y-1">
                <span className="font-medium text-gray-700">Referensi / No. SO</span>
                <input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
              </label>
              <label className="text-sm space-y-1 md:col-span-2">
                <span className="font-medium text-gray-700">Catatan</span>
                <textarea rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
              </label>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50">Batal</button>
              <button type="submit" disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50">
                {submitting ? 'Menyimpan...' : 'Simpan & Jurnal'}
              </button>
            </div>
          </form>
        </div>
      )}

      {allocTarget && (
        <div className="fixed inset-0 bg-black/50 z-[9998] flex items-center justify-center p-4" onClick={() => setAllocTarget(null)}>
          <form onSubmit={handleAllocate} className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-800">Offset Uang Muka</h2>
            <p className="text-sm text-gray-600">
              Pelanggan: <strong>{allocTarget.customer_name}</strong> | Sisa: <strong>{money(allocTarget.outstanding_amount)}</strong>
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="text-sm space-y-1">
                <span className="font-medium text-gray-700">Tanggal Offset</span>
                <input required type="date" value={allocForm.allocated_at} onChange={(e) => setAllocForm({ ...allocForm, allocated_at: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
              </label>
              <label className="text-sm space-y-1">
                <span className="font-medium text-gray-700">Nominal Offset (Rp)</span>
                <input required type="number" min="1" max={allocTarget.outstanding_amount} step="0.01" value={allocForm.amount} onChange={(e) => setAllocForm({ ...allocForm, amount: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
              </label>
              <label className="text-sm space-y-1">
                <span className="font-medium text-gray-700">Akun Tujuan (Kredit)</span>
                <select value={allocForm.target_type} onChange={(e) => setAllocForm({ ...allocForm, target_type: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white">
                  <option value="pendapatan">Pendapatan RPH</option>
                  <option value="piutang">Potong Piutang Pedagang</option>
                </select>
              </label>
              <label className="text-sm space-y-1">
                <span className="font-medium text-gray-700">No. Invoice / Referensi</span>
                <input value={allocForm.reference} onChange={(e) => setAllocForm({ ...allocForm, reference: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
              </label>
              <label className="text-sm space-y-1 md:col-span-2">
                <span className="font-medium text-gray-700">Catatan</span>
                <textarea rows="2" value={allocForm.notes} onChange={(e) => setAllocForm({ ...allocForm, notes: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm" />
              </label>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setAllocTarget(null)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50">Batal</button>
              <button type="submit" disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50">
                {submitting ? 'Memposting...' : 'Posting Offset'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
