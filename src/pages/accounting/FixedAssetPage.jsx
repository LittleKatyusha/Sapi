import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw, Trash2, Pencil, AlertCircle, Sparkles } from 'lucide-react';
import accountingService from '../../services/accountingService';
import CreateAssetModal from './CreateAssetModal';
import EditAssetModal from './EditAssetModal';

const fmt = (v) => Number(v || 0).toLocaleString('id-ID');

const todayLocal = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
};

const previousMonthEnd = () => {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), 0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const STATUS_LABEL = {
  active: 'Aktif',
  fully_depreciated: 'Habis Susut',
  disposed: 'Dilepas',
};

const STATUS_CLASS = {
  active: 'bg-green-100 text-green-700 border border-green-200',
  fully_depreciated: 'bg-amber-100 text-amber-800 border border-amber-200',
  disposed: 'bg-red-100 text-red-700 border border-red-200',
};

const VALUASI_CLASS = {
  depresiasi: 'bg-blue-50 text-blue-700 border border-blue-100',
  apresiasi: 'bg-amber-50 text-amber-700 border border-amber-100',
  tetap: 'bg-gray-50 text-gray-700 border border-gray-100',
};

export default function FixedAssetPage() {
  const [settings, setSettings] = useState([]);
  const [sid, setSid] = useState('');
  const [assets, setAssets] = useState([]);
  const loadSequence = useRef(0);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [running, setRunning] = useState(false);
  const [depDate, setDepDate] = useState(previousMonthEnd);

  const [createModal, setCreateModal] = useState({ open: false, asset: null });
  const [revalueModal, setRevalueModal] = useState({ open: false, asset: null, nilai_baru: '', catatan: '' });
  const [disposeModal, setDisposeModal] = useState({ open: false, asset: null, tanggal: '', nilai_disposal: '', reason: '' });
  const [editModal, setEditModal] = useState({ open: false, asset: null });

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [sr, cr] = await Promise.all([accountingService.getSettings(), accountingService.getCoa()]);
        setSettings(sr?.data ?? []);
        setAccounts((cr?.data ?? []).filter((a) => a.is_posting && a.is_active));
        if (sr?.data?.length) setSid(String(sr.data[0].id));
      } catch (err) {
        setError(err.message || 'Gagal memuat data master akuntansi.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const load = useCallback(async () => {
    if (!sid) return;
    const sequence = ++loadSequence.current;
    setLoading(true);
    try {
      const r = await accountingService.getAssets({ setting_id: Number(sid) });
      if (sequence === loadSequence.current) setAssets(r?.data ?? []);
    } catch (e) {
      if (sequence === loadSequence.current) {
        setAssets([]);
        setError((previous) => [previous, e.message || 'Gagal memuat aset.'].filter(Boolean).join(' '));
      }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [sid]);

  useEffect(() => {
    setError('');
    load();
  }, [load]);

  const showSuccess = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(''), 4000); };

  const depreciate = async (assetId) => {
    if (!sid || !depDate || running) return;
    setError('');
    setSuccess('');
    setRunning(true);
    try {
      const r = await accountingService.runDepreciation({ setting_id: Number(sid), tanggal: depDate, ...(assetId != null && { asset_id: assetId }) });
      const result = r?.data ?? {};
      const posted = result.posted ?? 0;
      const failed = result.failed ?? [];

      if (failed.length) {
        setError(`${posted} jurnal diposting, ${failed.length} aset gagal: ${failed.map((f) => `${f.asset} (${f.reason})`).join('; ')}`);
      } else {
        showSuccess(posted > 0 ? `Penyusutan selesai: ${posted} jurnal diposting.` : 'Tidak ada periode baru yang perlu disusutkan.');
      }
      await load();
    } catch (e) {
      setError(e.message || 'Gagal menjalankan penyusutan.');
    } finally {
      setRunning(false);
    }
  };

  const handleOpenRevalue = (asset) => {
    setRevalueModal({ open: true, asset, nilai_baru: String(asset.nilai_pasar_terkini ?? asset.harga_perolehan), catatan: '' });
  };

  const submitRevalue = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await accountingService.revalueAsset(revalueModal.asset.id, {
        nilai_pasar_terkini: Number(revalueModal.nilai_baru),
        catatan: revalueModal.catatan,
        tanggal: todayLocal(),
      });
      showSuccess(`Nilai pasar aset ${revalueModal.asset.nama_aset} diperbarui.`);
      setRevalueModal({ open: false, asset: null, nilai_baru: '', catatan: '' });
      load();
    } catch (err) {
      setError(err.message || 'Gagal memperbarui nilai pasar.');
    }
  };

  const handleOpenDispose = (asset) => {
    setDisposeModal({ open: true, asset, tanggal: todayLocal(), nilai_disposal: '', reason: '' });
  };

  const submitDispose = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await accountingService.disposeAsset(disposeModal.asset.id, {
        tanggal: disposeModal.tanggal,
        nilai_disposal: Number(disposeModal.nilai_disposal || 0),
        reason: disposeModal.reason,
      });
      showSuccess(`Aset ${disposeModal.asset.nama_aset} berhasil dilepas.`);
      setDisposeModal({ open: false, asset: null, tanggal: '', nilai_disposal: '', reason: '' });
      load();
    } catch (err) {
      setError(err.message || 'Gagal melepas aset.');
    }
  };

  const handleOpenEdit = (asset) => {
    setEditModal({ open: true, asset });
  };

  const totalBookValue = useMemo(
    () =>
      assets
        .filter((a) => a.status !== 'disposed')
        .reduce((sum, a) => {
          const val = Number(
            a.nilai_buku ??
              (a.tipe_valuasi === 'apresiasi'
                ? (a.nilai_pasar_terkini ?? a.harga_perolehan)
                : (!a.tipe_valuasi || a.tipe_valuasi === 'depresiasi'
                    ? a.harga_perolehan - (a.akumulasi_depresiasi || 0)
                    : a.harga_perolehan))
          );
          return sum + (isNaN(val) ? 0 : val);
        }, 0),
    [assets]
  );

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manajemen Aset</h1>
          <p className="text-sm text-gray-500">
            Catat aset tetap, atur penyusutan bulanan, dan lihat nilai buku secara otomatis.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={sid}
            onChange={(e) => { loadSequence.current++; setAssets([]); setSid(e.target.value); }}
            disabled={loading || running}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-50"
          >
            {settings.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama_perusahaan} ({s.entitas})
              </option>
            ))}
          </select>
          <Link
            to="/ho/pembelian-lain-lain"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all"
          >
            <Sparkles className="h-4 w-4" />
            <span>Input dari Pembelian Lain-Lain</span>
          </Link>
          <button
            onClick={() => setCreateModal({ open: true, asset: null })}
            disabled={!sid || loading}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm transition disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Aset Baru</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{success}</span>
        </div>
      )}

      {/* Eksekusi Penyusutan Bulanan */}
      <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-indigo-900 text-sm">Penyusutan Bulanan</h3>
          <p className="text-xs text-indigo-700 mt-1">
            Memposting bulan yang sudah berakhir hingga tanggal yang dipilih, termasuk bulan sebelumnya yang belum diposting. Gunakan tombol pada baris aset untuk satu aset.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Tanggal penyusutan"
            value={depDate}
            onChange={(e) => setDepDate(e.target.value)}
            disabled={running}
            className="border border-gray-300 rounded-lg px-2.5 py-1.5 text-sm bg-white disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            onClick={() => depreciate()}
            disabled={!sid || !depDate || running || loading}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-1.5 rounded-lg transition disabled:opacity-50"
          >
            {running && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
            {running ? 'Memproses...' : 'Jalankan Penyusutan Semua Aset'}
          </button>
        </div>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <p className="text-xs text-gray-400 uppercase font-semibold">Total Aset</p>
          <p className="text-2xl font-bold text-gray-900">{assets.length}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <p className="text-xs text-gray-400 uppercase font-semibold">Nilai Buku Aktif</p>
          <p className="text-2xl font-bold text-gray-900">Rp {fmt(totalBookValue)}</p>
        </div>
        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <p className="text-xs text-gray-400 uppercase font-semibold">Habis Susut</p>
          <p className="text-2xl font-bold text-gray-900">{assets.filter((a) => a.status === 'fully_depreciated').length}</p>
        </div>
      </div>

      {/* Tabel Aset */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-gray-100 flex flex-wrap justify-between items-center gap-2">
          <h2 className="font-semibold text-gray-800 text-base">Daftar Aset</h2>
          <span className="text-xs text-gray-500 font-medium">
            {assets.length} aset pada entitas terpilih
          </span>
        </div>
        {loading ? (
          <p className="p-8 text-sm text-gray-400 text-center">Memuat data aset...</p>
        ) : assets.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <p className="text-sm">Belum ada aset terdaftar.</p>
            <p className="text-xs mt-1">Klik "Tambah Aset Baru" untuk memulai.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1400px] table-fixed text-sm text-left border-collapse">
              <colgroup>
                <col style={{ width: '14%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '7%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '5%' }} />
                <col style={{ width: '3%' }} />
                <col style={{ width: '6%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '8%' }} />
                <col style={{ width: '9%' }} />
                <col style={{ width: '5%' }} />
                <col style={{ width: '7%' }} />
              </colgroup>
              <thead className="bg-gray-50 text-gray-600 font-semibold border-b border-gray-100 sticky top-0 z-10">
                <tr>
                  <th className="p-3 text-left">Aset</th>
                  <th className="p-3 text-left">Kategori</th>
                  <th className="p-3 text-left">Kode Inventaris</th>
                  <th className="p-3 text-left">Lokasi</th>
                  <th className="p-3 text-left">Penanggung Jawab</th>
                  <th className="p-3 text-center">Kondisi</th>
                  <th className="p-3 text-center">Jml</th>
                  <th className="p-3 text-left">Tipe Valuasi</th>
                  <th className="p-3 text-right">Harga Beli</th>
                  <th className="p-3 text-right">Akum. Susut</th>
                  <th className="p-3 text-right">Nilai Buku</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {assets.map((a) => {
                  const isSusut = !a.tipe_valuasi || a.tipe_valuasi === 'depresiasi';
                  const isNaik = a.tipe_valuasi === 'apresiasi';
                  const currentVal = Number(
                    a.nilai_buku ??
                      (isNaik
                        ? (a.nilai_pasar_terkini ?? a.harga_perolehan)
                        : (isSusut ? a.harga_perolehan - (a.akumulasi_depresiasi || 0) : a.harga_perolehan))
                  );

                  return (
                    <tr key={a.id} className="hover:bg-gray-50/60 transition border-b border-gray-50 last:border-0">
                      <td className="p-3">
                        <div className="font-medium text-gray-900">{a.nama_aset}</div>
                        <div className="text-xs text-gray-500 flex items-center gap-1.5">
                          <span className="font-mono">{a.kode_aset}</span>
                          {a.ref_table === 'tr_pembelian_ho_lainlain' && (
                            <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Auto dari Pembelian
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3 capitalize text-gray-600">{a.kategori || 'Lainnya'}</td>
                      <td className="p-3 text-xs font-mono text-gray-500">{a.kode_inventaris || '-'}</td>
                      <td className="p-3 text-xs text-gray-600">{a.lokasi || '-'}</td>
                      <td className="p-3 text-xs text-gray-600">{a.penanggung_jawab || '-'}</td>
                      <td className="p-3 text-center text-xs capitalize">{a.kondisi ? String(a.kondisi).replace('_', ' ') : '-'}</td>
                      <td className="p-3 text-center text-xs">{a.jumlah ?? 1}</td>
                      <td className="p-3">
                        {isSusut && (
                          a.umur_bulan && Number(a.umur_bulan) > 0 ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                              Susut ({a.umur_bulan} bln)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-100">
                              ⚠️ Belum Diatur
                            </span>
                          )
                        )}
                        {isNaik && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 border border-amber-100">
                            Naik
                          </span>
                        )}
                        {a.tipe_valuasi === 'tetap' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-50 text-gray-700 border border-gray-100">
                            Tetap
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-medium text-gray-700">{fmt(a.harga_perolehan)}</td>
                      <td className="p-3 text-right text-gray-500">
                        {isSusut ? fmt(a.akumulasi_depresiasi) : '-'}
                      </td>
                      <td className="p-3 text-right font-semibold text-gray-900">
                        {fmt(currentVal)}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded ${STATUS_CLASS[a.status] || 'bg-gray-100 text-gray-700'}`}>
                          {STATUS_LABEL[a.status] || a.status}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        {a.status === 'disposed' ? (
                          <span className="text-xs text-gray-400">-</span>
                        ) : (
                          <div className="flex flex-wrap items-center justify-center gap-1">
                            {a.status === 'active' && isSusut && Number(a.umur_bulan) > 0 && (
                              <button
                                onClick={() => depreciate(a.id)}
                                disabled={!sid || !depDate || running || loading}
                                aria-label={`Jalankan penyusutan ${a.nama_aset}`}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs px-2.5 py-1 rounded-lg transition disabled:opacity-50"
                              >
                                Susutkan
                              </button>
                            )}
                            <button
                              onClick={() => handleOpenEdit(a)}
                              className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg transition cursor-pointer font-medium border ${
                                (!a.umur_bulan || Number(a.umur_bulan) <= 0) && isSusut
                                  ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200 font-semibold shadow-xs'
                                  : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-200'
                              }`}
                              title="Atur parameter aset"
                            >
                              <Pencil className="h-3 w-3" />
                              {(!a.umur_bulan || Number(a.umur_bulan) <= 0) && isSusut ? 'Atur Umur' : 'Edit'}
                            </button>
                            {isNaik && (
                              <button
                                onClick={() => handleOpenRevalue(a)}
                                className="bg-amber-500 hover:bg-amber-600 text-white text-xs px-2.5 py-1 rounded-lg transition cursor-pointer"
                              >
                                Nilai Pasar
                              </button>
                            )}
                            <button
                              onClick={() => handleOpenDispose(a)}
                              className="inline-flex items-center gap-1 bg-gray-50 hover:bg-red-50 text-red-600 border border-gray-200 hover:border-red-200 text-xs px-2.5 py-1 rounded-lg transition cursor-pointer"
                              title="Lepas aset"
                            >
                              <Trash2 className="h-3 w-3" />
                              Lepas
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah Aset Baru */}
      <CreateAssetModal
        isOpen={createModal.open}
        onClose={() => setCreateModal({ open: false, asset: null })}
        onSuccess={() => {
          setCreateModal({ open: false, asset: null });
          showSuccess('Aset baru berhasil ditambahkan.');
          load();
        }}
        selectedSettingId={sid ? Number(sid) : null}
        settingName={settings.find((s) => String(s.id) === sid)?.nama_perusahaan}
        accounts={accounts}
      />

      {/* Modal Edit */}
      <EditAssetModal
        isOpen={editModal.open}
        onClose={() => setEditModal({ open: false, asset: null })}
        onSuccess={() => {
          setEditModal({ open: false, asset: null });
          showSuccess('Parameter aset diperbarui.');
          load();
        }}
        asset={editModal.asset}
        accounts={accounts}
      />

      {/* Modal Revaluasi */}
      {revalueModal.open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">Nilai Pasar Baru</h3>
            <p className="text-sm text-gray-600">
              Aset: <strong className="text-gray-800">{revalueModal.asset?.nama_aset}</strong>
            </p>
            <form onSubmit={submitRevalue} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Harga Beli Awal</label>
                <input
                  type="text"
                  disabled
                  value={fmt(revalueModal.asset?.harga_perolehan)}
                  className="bg-gray-100 border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-full text-gray-500 font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Nilai Pasar Baru (Rp)</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  value={revalueModal.nilai_baru}
                  onChange={(e) => setRevalueModal({ ...revalueModal, nilai_baru: e.target.value })}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-full font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Catatan</label>
                <textarea
                  rows="2"
                  value={revalueModal.catatan}
                  onChange={(e) => setRevalueModal({ ...revalueModal, catatan: e.target.value })}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="Alasan penyesuaian nilai"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRevalueModal({ open: false, asset: null, nilai_baru: '', catatan: '' })}
                  className="px-4 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-1.5 rounded-lg transition"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pelepasan */}
      {disposeModal.open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-5 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">Lepas Aset</h3>
            <p className="text-sm text-gray-600">
              Aset: <strong className="text-gray-800">{disposeModal.asset?.nama_aset}</strong>
            </p>
            <p className="text-xs text-gray-500">
              Nilai buku saat ini: Rp {fmt(disposeModal.asset?.nilai_buku)}
            </p>
            <form onSubmit={submitDispose} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Tanggal Pelepasan</label>
                <input
                  type="date"
                  required
                  value={disposeModal.tanggal}
                  onChange={(e) => setDisposeModal({ ...disposeModal, tanggal: e.target.value })}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Nilai Jual / Disposal (Rp)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={disposeModal.nilai_disposal}
                  onChange={(e) => setDisposeModal({ ...disposeModal, nilai_disposal: e.target.value })}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-full font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Alasan *</label>
                <textarea
                  rows="2"
                  required
                  value={disposeModal.reason}
                  onChange={(e) => setDisposeModal({ ...disposeModal, reason: e.target.value })}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  placeholder="Misal: Dijual / rusak berat"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDisposeModal({ open: false, asset: null, tanggal: '', nilai_disposal: '', reason: '' })}
                  className="px-4 py-1.5 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-1.5 rounded-lg transition"
                >
                  Proses Pelepasan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
