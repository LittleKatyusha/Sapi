import { useEffect, useState } from 'react';
import accountingService from '../../services/accountingService';
import BaseModal from '../../components/shared/modals/BaseModal';
import { useNotification } from '../../components/shared/Notification';

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

const months = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const ACTION_CONFIG = {
  close: {
    title: 'Tutup Periode Akunting',
    description: 'Periode yang ditutup tidak dapat menerima jurnal baru. Pastikan seluruh jurnal sudah diposting.',
    label: 'Catatan penutupan periode (opsional)',
    placeholder: 'Contoh: Tutup buku bulanan setelah rekonsiliasi',
    required: false,
    confirmLabel: 'Tutup Periode',
    confirmClass: 'bg-red-600 hover:bg-red-700',
  },
  closing: {
    title: 'Posting Jurnal Penutup',
    description: 'Seluruh akun pendapatan dan beban tahun buku ini akan dinolkan, lalu laba/rugi neto dipindahkan ke Laba Ditahan. Jurnal tidak dapat dihapus, hanya bisa di-void.',
    label: 'Catatan jurnal penutup tahun buku (opsional)',
    placeholder: 'Contoh: Jurnal penutup tahun buku 2026',
    required: false,
    confirmLabel: 'Posting Jurnal Penutup',
    confirmClass: 'bg-amber-600 hover:bg-amber-700',
  },
  'close-year': {
    title: 'Tutup Tahun Buku',
    description: 'Tutup tahun akan menutup seluruh periode tahun buku dan membuka Januari tahun berikutnya. Jurnal Penutup harus sudah diposting terlebih dahulu.',
    label: 'Catatan tutup tahun (opsional)',
    placeholder: 'Contoh: Tutup tahun buku 2026 setelah review',
    required: false,
    confirmLabel: 'Tutup Tahun',
    confirmClass: 'bg-red-600 hover:bg-red-700',
  },
  reopen: {
    title: 'Reopen Periode',
    description: 'Periode akan dibuka kembali agar dapat menerima koreksi. Tindakan ini membutuhkan alasan dan mengikuti aturan two-man rule.',
    label: 'Alasan reopen periode (wajib)',
    placeholder: 'Contoh: Koreksi jurnal yang belum tercatat',
    required: true,
    confirmLabel: 'Reopen Periode',
    confirmClass: 'bg-indigo-600 hover:bg-indigo-700',
  },
};

export default function PeriodPage() {
  const { showSuccess } = useNotification();
  const [settings, setSettings] = useState([]);
  const [selectedSettingId, setSelectedSettingId] = useState('');
  const [periods, setPeriods] = useState([]);
  const [form, setForm] = useState({
    tahun_buku: currentYear,
    bulan: currentMonth,
    catatan: '',
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [action, setAction] = useState(null);

  const loadSettings = async () => {
    try {
      setError('');
      const response = await accountingService.getSettings();
      const loadedSettings = response?.data ?? [];
      setSettings(loadedSettings);
      if (loadedSettings.length) setSelectedSettingId(String(loadedSettings[0].id));
    } catch (exception) {
      setError(exception.message || 'Gagal memuat entitas akunting.');
    }
  };

  const loadPeriods = async (settingId) => {
    if (!settingId) return;
    try {
      setLoading(true);
      setError('');
      const response = await accountingService.getPeriods({ setting_id: Number(settingId) });
      setPeriods(response?.data ?? []);
    } catch (exception) {
      setError(exception.message || 'Gagal memuat periode akunting.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSettings(); }, []);
  useEffect(() => { loadPeriods(selectedSettingId); }, [selectedSettingId]);

  const submit = async (event) => {
    event.preventDefault();
    if (!selectedSettingId) { setError('Pilih entitas akunting terlebih dahulu.'); return; }
    try {
      setSaving(true);
      setError('');
      const response = await accountingService.createPeriod({
        setting_id: Number(selectedSettingId),
        tahun_buku: Number(form.tahun_buku),
        bulan: Number(form.bulan),
        catatan: form.catatan || null,
      });
      setForm({ tahun_buku: currentYear, bulan: currentMonth, catatan: '' });
      showSuccess(response?.message || 'Periode akunting berhasil dibuat.');
      await loadPeriods(selectedSettingId);
    } catch (exception) {
      setError(exception.message || 'Gagal membuat periode akunting.');
    } finally {
      setSaving(false);
    }
  };

  const openAction = (type, period) => {
    setError('');
    setAction({ type, period, text: '' });
  };

  const submitAction = async (event) => {
    event.preventDefault();
    if (!action || saving) return;

    const text = action.text.trim();

    if (action.type === 'reopen' && !text) {
      setError('Alasan reopen periode wajib diisi.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      let response;

      if (action.type === 'close') {
        response = await accountingService.closePeriod(action.period.id, { catatan: text || null });
      } else if (action.type === 'closing') {
        response = await accountingService.postClosingEntries(action.period.id, { catatan: text || null });
      } else if (action.type === 'reopen') {
        response = await accountingService.reopenPeriod(action.period.id, { reason: text });
      } else if (action.type === 'close-year') {
        response = await accountingService.closeYear(action.period.id, { catatan: text || null });
      }

      setAction(null);
      showSuccess(response?.message || 'Aksi periode berhasil diproses.');
      await loadPeriods(selectedSettingId);
    } catch (exception) {
      setError(exception.message || 'Aksi periode gagal diproses.');
    } finally {
      setSaving(false);
    }
  };

  const hasEarlierOpenPeriod = (period) => periods.some(
    (candidate) => candidate.status === 'open' && candidate.tanggal_mulai < period.tanggal_mulai
  );

  const isLatestPeriod = (period) => !periods.some(
    (candidate) => candidate.tanggal_mulai > period.tanggal_mulai
  );

  const actionMeta = action ? ACTION_CONFIG[action.type] : null;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Periode Akunting</h1>
          <p className="mt-1 text-sm text-gray-500">Kelola periode buku untuk pencatatan jurnal.</p>
        </div>
        <select value={selectedSettingId} onChange={(e) => setSelectedSettingId(e.target.value)} className="rounded-lg border p-2 text-sm">
          <option value="">Pilih entitas</option>
          {settings.map((s) => <option key={s.id} value={s.id}>{s.nama_perusahaan} ({s.entitas})</option>)}
        </select>
      </header>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        Periode <b>tidak dibuat otomatis</b> saat posting. Buka periode terlebih dahulu di halaman ini.
        Penutupan harus berurutan dari periode paling awal yang masih open. Untuk Desember, posting
        <b> Jurnal Penutup</b> terlebih dahulu, lalu jalankan <b>Tutup Tahun</b>.
      </div>

      <form onSubmit={submit} className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:p-6">
        <h2 className="text-lg font-semibold text-gray-800">Buka Periode Baru</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="text-sm text-gray-700">
            Tahun Buku
            <input type="number" required min="2020" max="2099" value={form.tahun_buku}
              onChange={(e) => setForm({ ...form, tahun_buku: e.target.value })}
              className="mt-1 w-full rounded-lg border p-2" />
          </label>
          <label className="text-sm text-gray-700">
            Bulan
            <select value={form.bulan} onChange={(e) => setForm({ ...form, bulan: e.target.value })} className="mt-1 w-full rounded-lg border p-2">
              {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </label>
          <label className="text-sm text-gray-700">
            Catatan
            <input value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })}
              className="mt-1 w-full rounded-lg border p-2" placeholder="Catatan periode" />
          </label>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={saving || !selectedSettingId} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {saving ? 'Menyimpan...' : 'Buka Periode'}
          </button>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">Kode</th>
                <th className="p-3">Nama Periode</th>
                <th className="p-3">Rentang Tanggal</th>
                <th className="p-3">Catatan</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3">Waktu Tutup</th>
                <th className="p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {periods.map((period) => (
                <tr key={period.id} className="hover:bg-gray-50">
                  <td className="p-3 font-mono">{period.kode_periode}</td>
                  <td className="p-3 font-medium">{period.nama_periode}</td>
                  <td className="p-3">{period.tanggal_mulai} s.d. {period.tanggal_selesai}</td>
                  <td className="p-3">{period.catatan || '-'}</td>
                  <td className="p-3 text-center">
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold uppercase ${period.status === 'open' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                      {period.status}
                    </span>
                  </td>
                  <td className="p-3">{period.closed_at || '-'}</td>
                  <td className="p-3 text-center space-x-2">
                    {period.status === 'open' && Number(period.bulan) !== 12 && (
                      <button type="button" onClick={() => openAction('close', period)}
                        disabled={saving || hasEarlierOpenPeriod(period)}
                        title={hasEarlierOpenPeriod(period) ? 'Tutup periode secara berurutan dari periode paling awal' : 'Tutup periode'}
                        className="text-xs font-medium text-red-600 hover:underline disabled:opacity-40 disabled:cursor-not-allowed">Tutup</button>
                    )}
                    {period.status === 'open' && (Number(period.bulan) === 12 || String(period.kode_periode ?? '').endsWith('12')) && (
                      <button type="button" onClick={() => openAction('closing', period)}
                        disabled={saving || hasEarlierOpenPeriod(period)}
                        title={hasEarlierOpenPeriod(period)
                          ? 'Tutup periode Januari–November terlebih dahulu'
                          : 'Nolkan akun pendapatan/beban tahun buku dan pindahkan laba ke Laba Ditahan'}
                        className="text-xs font-medium text-amber-700 hover:underline disabled:opacity-40 disabled:cursor-not-allowed">Jurnal Penutup</button>
                    )}
                    {period.status === 'open' && (Number(period.bulan) === 12 || String(period.kode_periode ?? '').endsWith('12')) && (
                      <button type="button" onClick={() => openAction('close-year', period)}
                        disabled={saving || hasEarlierOpenPeriod(period)}
                        title={hasEarlierOpenPeriod(period)
                          ? 'Tutup periode Januari–November terlebih dahulu'
                          : 'Tutup seluruh periode tahun buku dan buka Januari tahun berikutnya'}
                        className="text-xs font-medium text-red-700 hover:underline disabled:opacity-40 disabled:cursor-not-allowed">Tutup Tahun</button>
                    )}
                    {period.status === 'closed' && (
                      <button type="button" onClick={() => openAction('reopen', period)}
                        disabled={saving || !isLatestPeriod(period)}
                        title={isLatestPeriod(period) ? 'Buka kembali periode' : 'Hanya periode terakhir yang dapat dibuka kembali'}
                        className="text-xs font-medium text-indigo-600 hover:underline disabled:opacity-40 disabled:cursor-not-allowed">Reopen</button>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && !periods.length && <tr><td colSpan="7" className="p-8 text-center text-gray-500">Belum ada periode.</td></tr>}
              {loading && <tr><td colSpan="7" className="p-8 text-center text-gray-500">Memuat data...</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <BaseModal
        isOpen={Boolean(action)}
        onClose={() => { if (!saving) setAction(null); }}
        title={actionMeta?.title || ''}
        loading={saving}
        maxWidth="max-w-lg"
      >
        {action && actionMeta && (
          <form onSubmit={submitAction} className="space-y-4">
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
              <div className="font-semibold text-gray-800">{action.period?.nama_periode}</div>
              <div className="text-gray-500">
                {action.period?.tanggal_mulai} s.d. {action.period?.tanggal_selesai}
              </div>
            </div>

            <p className="text-sm text-gray-600">{actionMeta.description}</p>

            <label className="block text-sm text-gray-700">
              {actionMeta.label}
              <textarea
                autoFocus
                required={actionMeta.required}
                rows={3}
                value={action.text}
                onChange={(event) => setAction((current) => (
                  current ? { ...current, text: event.target.value } : current
                ))}
                disabled={saving}
                placeholder={actionMeta.placeholder}
                className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-100"
              />
            </label>

            {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

            <div className="flex justify-end gap-2 border-t border-gray-200 pt-4">
              <button
                type="button"
                onClick={() => setAction(null)}
                disabled={saving}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving || (actionMeta.required && !action.text.trim())}
                className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${actionMeta.confirmClass}`}
              >
                {saving ? 'Memproses...' : actionMeta.confirmLabel}
              </button>
            </div>
          </form>
        )}
      </BaseModal>
    </div>
  );
}
