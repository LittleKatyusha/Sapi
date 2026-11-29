import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import accountingService from '../../services/accountingService';
import LoanFormModal from './LoanFormModal';

export default function LoanFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);

  const [settings, setSettings] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [settingId, setSettingId] = useState('');
  const [initial, setInitial] = useState(null);
  const [options, setOptions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const settingParam = searchParams.get('setting_id');

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [sr, cr] = await Promise.all([accountingService.getSettings(), accountingService.getCoa()]);
        const list = sr?.data ?? [];
        setSettings(list);
        setAccounts((cr?.data ?? []).filter((a) => a.is_posting && a.is_active));

        let sid = settingParam || String(list[0]?.id || '');

        if (isEdit) {
          const r = await accountingService.getLoan(id);
          const loan = r?.data ?? null;
          if (!loan) throw new Error('Pinjaman tidak ditemukan.');
          setInitial(loan);
          if (loan.setting_id) sid = String(loan.setting_id);
        }

        setSettingId(sid);
      } catch (e) {
        setError(e?.response?.data?.message || e.message || 'Gagal memuat data pinjaman.');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isEdit, settingParam]);

  useEffect(() => {
    if (!settingId) return;
    (async () => {
      try {
        const r = await accountingService.getLoanOptions({ setting_id: Number(settingId) });
        setOptions(r?.data ?? null);
      } catch {
        setOptions(null);
      }
    })();
  }, [settingId]);

  const coa = useMemo(() => ({
    bank: accounts.filter((a) => a.tipe === 'Aset'),
    hutang: accounts.filter((a) => a.tipe === 'Kewajiban'),
    beban: accounts.filter((a) => a.tipe === 'Beban'),
  }), [accounts]);

  const back = () => navigate('/akuntansi/pinjaman');
  const entityName = settings.find((s) => String(s.id) === String(settingId))?.nama_perusahaan || '-';

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-slate-50 p-3 text-slate-900 md:p-4">
      <div className="mx-auto flex h-full min-h-0 w-full max-w-[1600px] flex-col gap-3">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={back} className="rounded-lg border border-slate-200 p-2 text-slate-600 shadow-sm hover:bg-slate-50" title="Kembali">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-semibold tracking-tight">{isEdit ? 'Edit Pinjaman / Cerukan' : 'Tambah Pinjaman / Cerukan'}</h1>
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                  {isEdit ? 'Mode Edit' : 'Pinjaman Baru'}
                </span>
              </div>
              <p className="truncate text-xs text-slate-500">
                Akuntansi / Pinjaman &amp; Cerukan / {isEdit ? 'Edit' : 'Tambah'} · Entitas: {entityName}
              </p>
            </div>
          </div>
          <p className="hidden text-xs text-slate-500 lg:block">Jurnal pencairan diposting setelah approval.</p>
        </div>

        {error && <div className="shrink-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div>}

        {loading ? (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500">Memuat data...</div>
        ) : settingId ? (
          <div className="min-h-0 flex-1">
            <LoanFormModal
              pageMode
              settingId={Number(settingId)}
              coa={coa}
              options={options}
              initial={initial}
              onClose={back}
              onSaved={(warning, savedLoan) => navigate('/akuntansi/pinjaman', { replace: true, state: { saved: true, warning, no_perjanjian: savedLoan?.no_perjanjian } })}
            />
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 p-8 text-sm text-amber-800">Belum ada entitas akunting.</div>
        )}
      </div>
    </div>
  );
}
