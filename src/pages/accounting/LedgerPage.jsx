import { useEffect, useMemo, useState } from 'react';
import accountingService from '../../services/accountingService';
import SearchableSelect from '../../components/shared/SearchableSelect';
import BaseModal from '../../components/shared/modals/BaseModal';

const journalStatusClass = (status) => {
  switch (status) {
    case 'posted': return 'bg-emerald-100 text-emerald-700';
    case 'void': return 'bg-red-100 text-red-700';
    case 'submitted': return 'bg-blue-100 text-blue-700';
    case 'draft': return 'bg-yellow-100 text-yellow-700';
    default: return 'bg-gray-100 text-gray-600';
  }
};

const triggerDownload = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export default function LedgerPage() {
  const [settings, setSettings] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [coaId, setCoaId] = useState('');
  const [tanggalFrom, setTanggalFrom] = useState('');
  const [tanggalTo, setTanggalTo] = useState('');
  const [nomorJurnal, setNomorJurnal] = useState('');
  const [refTable, setRefTable] = useState('');
  const [refId, setRefId] = useState('');
  const [periodId, setPeriodId] = useState('');
  const [journalStatus, setJournalStatus] = useState('');
  const [hideVoid, setHideVoid] = useState(false);
  const [periods, setPeriods] = useState([]);
  const [ledger, setLedger] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const [journalDetail, setJournalDetail] = useState(null);
  const [journalLoading, setJournalLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  // Opsi entitas untuk SearchableSelect (template selectbox aplikasi).
  const settingOptions = useMemo(() => {
    const options = [];
    if (settings.length > 1) {
      options.push({ value: 'all', label: '★ Semua Entitas (Konsolidasi)' });
    }
    settings.forEach((s) => {
      options.push({ value: String(s.id), label: `${s.nama_perusahaan} (${s.entitas})` });
    });
    return options;
  }, [settings]);

  // Opsi akun COA untuk SearchableSelect (template selectbox aplikasi).
  const accountOptions = useMemo(
    () => accounts.map((a) => ({ value: String(a.id), label: `${a.kode_akun} - ${a.nama_akun}` })),
    [accounts]
  );

  const periodOptions = useMemo(
    () => periods.map((p) => ({ value: String(p.id), label: p.nama_periode })),
    [periods]
  );

  const statusOptions = [
    { value: '', label: 'Semua status' },
    { value: 'posted', label: 'Posted' },
    { value: 'void', label: 'Void' },
  ];

  useEffect(() => {
    const loadBootstrap = async () => {
      try {
        setError('');
        const [settingsRes, coaRes] = await Promise.all([
          accountingService.getSettings(),
          accountingService.getCoa(),
        ]);
        const s = settingsRes?.data ?? [];
        const a = (coaRes?.data ?? []).filter((acc) => acc.is_posting);
        setSettings(s);
        setAccounts(a);
        if (s.length) setSettingId(String(s[0].id));
        if (a.length) setCoaId(String(a[0].id));
      } catch (e) {
        setError(e.message || 'Gagal memuat master akunting.');
      }
    };
    loadBootstrap();
  }, []);

  useEffect(() => {
    if (!settingId || settingId === 'all') {
      setPeriods([]);
      setPeriodId('');
      return;
    }

    let cancelled = false;
    accountingService.getPeriods({ setting_id: Number(settingId) })
      .then((response) => {
        if (!cancelled) setPeriods(response?.data ?? []);
      })
      .catch(() => {
        if (!cancelled) setPeriods([]);
      });

    return () => {
      cancelled = true;
    };
  }, [settingId]);

  const buildParams = (targetPage = page, targetPerPage = perPage, includePagination = true) => ({
    setting_id: settingId === 'all' ? 'all' : Number(settingId),
    coa_id: Number(coaId),
    tanggal_from: tanggalFrom || undefined,
    tanggal_to: tanggalTo || undefined,
    nomor_jurnal: nomorJurnal.trim() || undefined,
    ref_table: refTable.trim() || undefined,
    ref_id: refId ? Number(refId) : undefined,
    period_id: periodId ? Number(periodId) : undefined,
    journal_status: journalStatus || undefined,
    hide_void: hideVoid ? 1 : undefined,
    ...(includePagination ? { page: targetPage, per_page: targetPerPage } : {}),
  });

  const loadLedger = async (targetPage = page, targetPerPage = perPage) => {
    if (!settingId || !coaId) return;
    try {
      setLoading(true);
      setError('');
      const response = await accountingService.getGeneralLedger(
        buildParams(targetPage, targetPerPage, true)
      );
      const nextLedger = response?.data ?? null;
      setLedger(nextLedger);
      setPage(Number(nextLedger?.pagination?.page ?? targetPage));
      setPerPage(Number(nextLedger?.pagination?.per_page ?? targetPerPage));
    } catch (e) {
      setLedger(null);
      setError(e.message || 'Gagal memuat buku besar.');
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async (format) => {
    if (!settingId || !coaId) return;
    try {
      setExporting(true);
      setError('');
      const blob = await accountingService.exportGeneralLedger(
        buildParams(page, perPage, false),
        format
      );
      const ext = { csv: 'csv', pdf: 'pdf', xlsx: 'xlsx' }[format] || format;
      triggerDownload(blob, `general-ledger.${ext}`);
    } catch (e) {
      setError(e.message || `Gagal export ${format.toUpperCase()}.`);
    } finally {
      setExporting(false);
    }
  };

  const openJournal = async (journalId) => {
    if (!journalId) return;

    try {
      setJournalLoading(true);
      setError('');
      const response = await accountingService.getJournal(journalId);
      setJournalDetail(response?.data ?? null);
    } catch (e) {
      setError(e.message || 'Gagal memuat detail jurnal.');
    } finally {
      setJournalLoading(false);
    }
  };

  const formatNumber = (value) => Number(value || 0).toLocaleString('id-ID');
  const pagination = ledger?.pagination ?? {};
  const currentPage = Number(pagination.page ?? page ?? 1);
  const totalPages = Math.max(1, Number(pagination.total_pages ?? 1));
  const totalRows = Number(pagination.total ?? (ledger?.rows?.length ?? 0));
  const pageFrom = totalRows > 0 ? (currentPage - 1) * perPage + 1 : 0;
  const pageTo = totalRows > 0 ? Math.min(currentPage * perPage, totalRows) : 0;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Buku Besar</h1>
        <p className="mt-1 text-sm text-gray-500">Mutasi debit, kredit, dan saldo berjalan dari jurnal yang telah diposting.</p>
      </header>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-5 md:items-end md:p-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Entitas Akunting</label>
          <SearchableSelect
            options={settingOptions}
            value={settingId}
            onChange={(val) => setSettingId(val ?? '')}
            placeholder="Pilih entitas"
            isSearchable={true}
            isClearable={true}
            accentColor="blue"
            className="text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Akun COA</label>
          <SearchableSelect
            options={accountOptions}
            value={coaId}
            onChange={(val) => setCoaId(val ?? '')}
            placeholder="Pilih akun"
            isSearchable={true}
            isClearable={true}
            accentColor="blue"
            className="text-sm"
          />
        </div>
        <label className="text-sm text-gray-700">
          Dari Tanggal
          <input type="date" value={tanggalFrom} onChange={(e) => setTanggalFrom(e.target.value)} className="mt-1 w-full rounded-lg border p-2" />
        </label>
        <label className="text-sm text-gray-700">
          Sampai Tanggal
          <input type="date" value={tanggalTo} onChange={(e) => setTanggalTo(e.target.value)} className="mt-1 w-full rounded-lg border p-2" />
        </label>
        <button type="button" onClick={() => loadLedger(1)} disabled={loading || !settingId || !coaId} className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
          {loading ? 'Memuat...' : 'Tampilkan'}
        </button>
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-6 md:items-end md:p-6">
        <label className="text-sm text-gray-700">
          Nomor Jurnal
          <input
            value={nomorJurnal}
            onChange={(e) => setNomorJurnal(e.target.value)}
            placeholder="Cari nomor jurnal"
            className="mt-1 w-full rounded-lg border p-2"
          />
        </label>
        <label className="text-sm text-gray-700">
          Referensi Tabel (opsional)
          <input
            value={refTable}
            onChange={(e) => setRefTable(e.target.value)}
            placeholder="Opsional, mis. tr_po_rph"
            className="mt-1 w-full rounded-lg border p-2"
          />
        </label>
        <label className="text-sm text-gray-700">
          Referensi ID
          <input
            type="number"
            min="1"
            value={refId}
            onChange={(e) => setRefId(e.target.value)}
            placeholder="ID dokumen"
            className="mt-1 w-full rounded-lg border p-2"
          />
        </label>
        <div className="text-sm text-gray-700">
          Periode
          <SearchableSelect
            options={periodOptions}
            value={periodId}
            onChange={(val) => setPeriodId(val ?? '')}
            placeholder="Semua periode"
            isSearchable
            isClearable
            accentColor="blue"
            className="mt-1 text-sm"
          />
        </div>
        <div className="text-sm text-gray-700">
          Status Jurnal
          <SearchableSelect
            options={statusOptions}
            value={journalStatus}
            onChange={(val) => setJournalStatus(val ?? '')}
            placeholder="Semua status"
            isSearchable={false}
            isClearable={false}
            accentColor="blue"
            className="mt-1 text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={hideVoid}
            onChange={(e) => setHideVoid(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300"
          />
          Sembunyikan void
        </label>
      </section>

      {ledger && (
        <>
          <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase text-gray-500">Saldo Awal</p>
              <p className="mt-1 text-xl font-bold text-gray-800">{formatNumber(ledger.opening_balance)}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase text-gray-500">Mutasi Debit / Kredit</p>
              <p className="mt-1 text-xl font-bold text-gray-800">{formatNumber(ledger.total_debit)} / {formatNumber(ledger.total_credit)}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase text-gray-500">Saldo Akhir</p>
              <p className="mt-1 text-xl font-bold text-indigo-600">{formatNumber(ledger.ending_balance)}</p>
            </div>
          </section>

          {/* Export Buttons */}
          <div className="flex gap-2">
            {['csv', 'pdf', 'xlsx'].map((fmt) => (
              <button key={fmt} type="button" onClick={() => exportReport(fmt)} disabled={exporting}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                {exporting ? '...' : `Export ${fmt.toUpperCase()}`}
              </button>
            ))}
          </div>

          <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Nomor Jurnal</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Referensi</th>
                    <th className="p-3">Keterangan</th>
                    <th className="p-3 text-right">Debit</th>
                    <th className="p-3 text-right">Kredit</th>
                    <th className="p-3 text-right">Saldo Berjalan</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(ledger.rows ?? []).map((line, index) => (
                    <tr key={`${line.journal_id ?? 'x'}-${index}`} className="hover:bg-gray-50">
                      <td className="p-3">{line.tanggal}</td>
                      <td className="p-3 font-mono">
                        <button
                          type="button"
                          onClick={() => openJournal(line.journal_id)}
                          className="text-indigo-600 hover:underline"
                          title="Buka detail jurnal"
                        >
                          {line.nomor_jurnal}
                        </button>
                      </td>
                      <td className="p-3">
                        <span className={`rounded-full px-2 py-1 text-xs font-medium uppercase ${journalStatusClass(line.journal_status)}`}>
                          {line.journal_status || 'posted'}
                        </span>
                        {line.is_reversal && <span className="ml-1 rounded bg-purple-100 px-1.5 py-1 text-[10px] font-semibold text-purple-700">REVERSAL</span>}
                      </td>
                      <td className="p-3 text-xs text-gray-600">
                        {line.ref_table ? `${line.ref_table}${line.ref_id ? ` #${line.ref_id}` : ''}` : '-'}
                      </td>
                      <td className="p-3">{line.keterangan || '-'}</td>
                      <td className="p-3 text-right">{formatNumber(line.debit)}</td>
                      <td className="p-3 text-right">{formatNumber(line.credit)}</td>
                      <td className="p-3 text-right font-medium">{formatNumber(line.saldo_berjalan)}</td>
                    </tr>
                  ))}
                  {!loading && !(ledger.rows ?? []).length && <tr><td colSpan="8" className="p-8 text-center text-gray-500">Tidak ada mutasi pada filter/rentang tanggal ini.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm md:flex-row md:items-center md:justify-between">
            <p className="text-gray-600">
              Menampilkan <span className="font-semibold">{pageFrom}-{pageTo}</span> dari{' '}
              <span className="font-semibold">{totalRows}</span> baris
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-gray-600">
                Baris/halaman
                <select
                  aria-label="Baris per halaman"
                  value={perPage}
                  onChange={(event) => {
                    const nextPerPage = Number(event.target.value);
                    setPerPage(nextPerPage);
                    loadLedger(1, nextPerPage);
                  }}
                  disabled={loading}
                  className="rounded border bg-white px-2 py-1 text-xs disabled:opacity-50"
                >
                  {[25, 50, 100, 250].map((size) => <option key={size} value={size}>{size}</option>)}
                </select>
              </label>
              <button
                type="button"
                onClick={() => loadLedger(1)}
                disabled={loading || currentPage <= 1}
                className="rounded border px-2 py-1 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                « Awal
              </button>
              <button
                type="button"
                onClick={() => loadLedger(currentPage - 1)}
                disabled={loading || currentPage <= 1}
                className="rounded border px-2 py-1 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                ‹ Sebelumnya
              </button>
              <span className="px-1 text-xs text-gray-500">
                Halaman {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => loadLedger(currentPage + 1)}
                disabled={loading || currentPage >= totalPages}
                className="rounded border px-2 py-1 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Berikutnya ›
              </button>
              <button
                type="button"
                onClick={() => loadLedger(totalPages)}
                disabled={loading || currentPage >= totalPages}
                className="rounded border px-2 py-1 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Akhir »
              </button>
            </div>
          </div>
        </>
      )}

      {!ledger && !loading && !error && (
        <div className="rounded-xl border-2 border-dashed border-gray-200 p-12 text-center text-gray-400">
          Pilih entitas dan akun, lalu klik Tampilkan untuk melihat buku besar.
        </div>
      )}

      <BaseModal
        isOpen={Boolean(journalDetail) || journalLoading}
        onClose={() => { if (!journalLoading) setJournalDetail(null); }}
        title="Detail Jurnal"
        loading={journalLoading}
        maxWidth="max-w-4xl"
      >
        {journalLoading && <div className="p-6 text-center text-sm text-gray-500">Memuat detail jurnal...</div>}

        {!journalLoading && journalDetail && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm sm:grid-cols-3">
              <div>
                <div className="text-xs text-gray-500">Nomor Jurnal</div>
                <div className="font-mono font-semibold">{journalDetail.nomor_jurnal || '-'}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Tanggal / Tipe</div>
                <div>{journalDetail.tanggal} • {journalDetail.tipe_jurnal}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Status</div>
                <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium uppercase ${journalStatusClass(journalDetail.status)}`}>
                  {journalDetail.status}
                </span>
                {journalDetail.approval && (
                  <span className="ml-2 text-xs text-gray-500">Approval: {journalDetail.approval.status}</span>
                )}
              </div>
              <div className="sm:col-span-3">
                <div className="text-xs text-gray-500">Referensi Dokumen</div>
                <div>{journalDetail.ref_table ? `${journalDetail.ref_table}${journalDetail.ref_id ? ` #${journalDetail.ref_id}` : ''}` : '-'}</div>
              </div>
              <div className="sm:col-span-3">
                <div className="text-xs text-gray-500">Keterangan</div>
                <div>{journalDetail.keterangan || '-'}</div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-3">Akun</th>
                    <th className="p-3 text-right">Debit</th>
                    <th className="p-3 text-right">Kredit</th>
                    <th className="p-3">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(journalDetail.details ?? []).map((detail) => (
                    <tr key={detail.id}>
                      <td className="p-3 font-mono">
                        {detail.coa ? `${detail.coa.kode_akun} - ${detail.coa.nama_akun}` : '-'}
                      </td>
                      <td className="p-3 text-right">{formatNumber(detail.debit)}</td>
                      <td className="p-3 text-right">{formatNumber(detail.credit)}</td>
                      <td className="p-3">{detail.keterangan || '-'}</td>
                    </tr>
                  ))}
                  {!(journalDetail.details ?? []).length && (
                    <tr><td colSpan="4" className="p-6 text-center text-gray-500">Tidak ada baris jurnal.</td></tr>
                  )}
                </tbody>
                <tfoot className="border-t bg-gray-50 font-semibold">
                  <tr>
                    <td className="p-3">Total</td>
                    <td className="p-3 text-right">{formatNumber(journalDetail.total_debit)}</td>
                    <td className="p-3 text-right">{formatNumber(journalDetail.total_credit)}</td>
                    <td className="p-3" />
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setJournalDetail(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </BaseModal>
    </div>
  );
}
