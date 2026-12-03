import React, { useState, useCallback, useEffect } from 'react';
import { Package, ClipboardList, Scale, AlertTriangle, Wheat, Plus, Beef } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useDocumentTitle from '../../../hooks/useDocumentTitle';
import { InventoryOfficeSelector, useInventoryOffice } from '../../../components/InventoryScopeGate';
import { getInventoryAccess } from '../../../services/inventoryScope';
import StokRingkasTab from './components/StokRingkasTab';
import StokDetailTab from './components/StokDetailTab';
import PotongPaksaTab from './components/PotongPaksaTab';
import SapiMatiTab from './components/SapiMatiTab';
import PotongSapiBiasaTab from './components/PotongSapiBiasaTab';
import PotongPaksaModal from './modals/PotongPaksaModal';
import SapiMatiModal from './modals/SapiMatiModal';
import PotongSapiBiasaModal from './modals/PotongSapiBiasaModal';
import BeriPakanKonsentratModal from './modals/BeriPakanKonsentratModal';
import OpnameKandangModal from './modals/OpnameKandangModal';
import OpnameStokModal from '../Persediaan/PersediaanHasilPotongRph/modals/OpnameStokModal';
import OpnameHasilPotongHistoryModal from '../Persediaan/PersediaanHasilPotongRph/modals/OpnameHasilPotongHistoryModal';
import PersediaanHasilPotongService from '../../../services/persediaanHasilPotongService';

const TABS = [
  { id: 'ringkas', label: 'Ringkas', icon: Package },
  { id: 'detail', label: 'Detail', icon: ClipboardList },
  { id: 'potongsapi', label: 'Potong Sapi', icon: Beef },
  { id: 'potongpaksa', label: 'Potong Paksa', icon: Scale },
  { id: 'sapimati', label: 'Sapi Mati', icon: AlertTriangle },
];

const StokSapiPage = () => {
  useDocumentTitle('Stok Sapi RPH');
  const navigate = useNavigate();
  const office = useInventoryOffice();
  const needsOffice = Boolean(getInventoryAccess() && !office);
  const officeSelector = <InventoryOfficeSelector />;

  const [activeTab, setActiveTab] = useState('detail');

  const [potongPaksaModalOpen, setPotongPaksaModalOpen] = useState(false);
  const [sapiMatiModalOpen, setSapiMatiModalOpen] = useState(false);
  const [potongSapiBiasaModalOpen, setPotongSapiBiasaModalOpen] = useState(false);
  const [beriPakanModalOpen, setBeriPakanModalOpen] = useState(false);
  const [stokDetailRefreshKey, setStokDetailRefreshKey] = useState(0);
  const [selectedCowForAction, setSelectedCowForAction] = useState(null);

  // P3.1 — opname ternak per eartag.
  const [opnameItem, setOpnameItem] = useState(null);
  const [opnameModalOpen, setOpnameModalOpen] = useState(false);
  const [historyItem, setHistoryItem] = useState(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  // P3.2 — opname ekor per kandang (mati/hilang).
  const [kandangModalOpen, setKandangModalOpen] = useState(false);
  const [kandangHistoryModalOpen, setKandangHistoryModalOpen] = useState(false);
  // P3.3 — badge sesi opname ternak/kandang yang masih menunggu keputusan.
  const [opnamePending, setOpnamePending] = useState({ ternak: 0, kandang: 0 });

  useEffect(() => {
    let active = true;

    const loadPending = async () => {
      const [ternak, kandang] = await Promise.all([
        PersediaanHasilPotongService.opnameSummary('ternak'),
        PersediaanHasilPotongService.opnameSummary('ternak_kandang'),
      ]);

      if (!active) return;

      setOpnamePending({
        ternak: Number(ternak?.data?.pending || 0),
        kandang: Number(kandang?.data?.pending || 0),
      });
    };

    loadPending();

    return () => { active = false; };
  }, [office, stokDetailRefreshKey]);

  useEffect(() => {
    setPotongPaksaModalOpen(false);
    setSapiMatiModalOpen(false);
    setPotongSapiBiasaModalOpen(false);
    setBeriPakanModalOpen(false);
    setOpnameModalOpen(false);
    setHistoryModalOpen(false);
    setKandangModalOpen(false);
    setKandangHistoryModalOpen(false);
    setOpnameItem(null);
    setHistoryItem(null);
    setSelectedCowForAction(null);
  }, [office]);

  const handlePotongPaksa = useCallback((cow) => {
    setSelectedCowForAction(cow);
    setPotongPaksaModalOpen(true);
  }, []);

  const handleSapiMati = useCallback((cow) => {
    setSelectedCowForAction(cow);
    setSapiMatiModalOpen(true);
  }, []);

  const handlePotongPaksaClose = useCallback(() => {
    setPotongPaksaModalOpen(false);
    setSelectedCowForAction(null);
  }, []);

  const handleSapiMatiClose = useCallback(() => {
    setSapiMatiModalOpen(false);
    setSelectedCowForAction(null);
  }, []);

  const handlePotongSapiBiasa = useCallback((cow) => {
    setSelectedCowForAction(cow);
    setPotongSapiBiasaModalOpen(true);
  }, []);

  const handlePotongSapiBiasaClose = useCallback(() => {
    setPotongSapiBiasaModalOpen(false);
    setSelectedCowForAction(null);
  }, []);

  const handlePotongSapiBiasaSuccess = useCallback(() => {
    setPotongSapiBiasaModalOpen(false);
    setSelectedCowForAction(null);
    setStokDetailRefreshKey((prev) => prev + 1);
  }, []);

  const handleBeriPakan = useCallback(() => {
    setBeriPakanModalOpen(true);
  }, []);

  const handleOpenOpname = useCallback((row) => {
    setOpnameItem(row);
    setOpnameModalOpen(true);
  }, []);

  const handleOpnameClose = useCallback(() => {
    setOpnameModalOpen(false);
    setOpnameItem(null);
  }, []);

  const handleOpnameSuccess = useCallback(() => {
    setOpnameModalOpen(false);
    setOpnameItem(null);
    setStokDetailRefreshKey((prev) => prev + 1);
  }, []);

  const handleOpenHistory = useCallback((row) => {
    setHistoryItem(row);
    setHistoryModalOpen(true);
  }, []);

  const handleHistoryClose = useCallback(() => {
    setHistoryModalOpen(false);
    setHistoryItem(null);
  }, []);

  const handleHistoryChanged = useCallback(() => {
    setStokDetailRefreshKey((prev) => prev + 1);
  }, []);

  const handleKandangSuccess = useCallback(() => {
    setKandangModalOpen(false);
    setKandangHistoryModalOpen(true);
    setStokDetailRefreshKey((prev) => prev + 1);
  }, []);

  const handleBeriPakanClose = useCallback(() => {
    setBeriPakanModalOpen(false);
  }, []);

  const handleBeriPakanSuccess = useCallback(() => {
    setBeriPakanModalOpen(false);
    setStokDetailRefreshKey((prev) => prev + 1);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-[1600px] space-y-4 p-3 sm:p-4">
        {/* Header */}
        <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-emerald-600 p-2.5 text-white">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">Stok Sapi</h1>
                <p className="text-sm text-gray-500">Manajemen stok sapi di RPH</p>
              </div>
              {opnamePending.ternak + opnamePending.kandang > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-800">
                  {opnamePending.ternak + opnamePending.kandang} sesi opname menunggu
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!!needsOffice}
                onClick={() => navigate('/rph/stok-sapi/tambah-anakan')}
                className="inline-flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Tambah Anakan
              </button>
              <button
                type="button"
                disabled={!!needsOffice}
                onClick={() => setKandangModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-50"
              >
                <ClipboardList className="h-4 w-4" />
                Opname Kandang
              </button>
              <button
                type="button"
                disabled={!!needsOffice}
                onClick={() => setKandangHistoryModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <ClipboardList className="h-4 w-4" />
                Riwayat Opname Kandang
              </button>
              <button
                type="button"
                disabled={!!needsOffice}
                onClick={handleBeriPakan}
                className="inline-flex items-center gap-2 rounded-md border border-amber-300 bg-amber-500 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-amber-600"
              >
                <Wheat className="h-4 w-4" />
                Beri Pakan Konsentrat
              </button>
              <button
                type="button"
                disabled={!!needsOffice}
                onClick={() => navigate('/rph/pemberian-ovk-sapi')}
                className="inline-flex items-center gap-2 rounded-md border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-medium text-teal-700 hover:bg-teal-100"
              >
                <Package className="h-4 w-4" />
                OVK
              </button>
            </div>
          </div>
        </div>

        {/* Main Tabbed Card */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {/* Tab Bar */}
          <div className="flex border-b border-gray-200 bg-gray-50/50">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex-1 px-4 py-3 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-white text-emerald-700'
                      : 'text-gray-600 hover:bg-white/70 hover:text-gray-900'
                  }`}
                >
                  <span className="flex items-center justify-center gap-2">
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </span>
                  {active && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div className="p-4" key={office || 'all'}>
            {needsOffice && <p role="status" className="mb-3 text-sm text-slate-600">Menampilkan semua RPH. Pilih satu RPH untuk tindakan, riwayat detail, atau unduhan.</p>}
            {activeTab === 'ringkas' && (
              <StokRingkasTab officeSelector={officeSelector} />
            )}
            {activeTab === 'detail' && (
              <StokDetailTab
                officeSelector={officeSelector}
                refreshTrigger={stokDetailRefreshKey}
                onOvk={(cow) => navigate('/rph/pemberian-ovk-sapi/add', { state: { cow } })}
                onPotongPaksa={handlePotongPaksa}
                onPotongSapiBiasa={handlePotongSapiBiasa}
                onSapiMati={handleSapiMati}
                onOpenOpname={handleOpenOpname}
                onOpenHistory={handleOpenHistory}
              />
            )}
            {activeTab === 'potongsapi' && (
              <PotongSapiBiasaTab officeSelector={officeSelector} />
            )}
            {activeTab === 'potongpaksa' && (
              <PotongPaksaTab officeSelector={officeSelector} />
            )}
            {activeTab === 'sapimati' && (
              <SapiMatiTab animalGroup="sapi" officeSelector={officeSelector} />
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      {!needsOffice && <>
      <PotongPaksaModal
        isOpen={potongPaksaModalOpen}
        onClose={handlePotongPaksaClose}
        onSuccess={() => setStokDetailRefreshKey(value => value + 1)}
        cowData={selectedCowForAction}
      />
      <SapiMatiModal
        isOpen={sapiMatiModalOpen}
        onClose={handleSapiMatiClose}
        onSuccess={handleSapiMatiClose}
        cowData={selectedCowForAction}
      />
      <PotongSapiBiasaModal
        isOpen={potongSapiBiasaModalOpen}
        onClose={handlePotongSapiBiasaClose}
        onSuccess={handlePotongSapiBiasaSuccess}
        cowData={selectedCowForAction}
      />
      <BeriPakanKonsentratModal
        isOpen={beriPakanModalOpen}
        onClose={handleBeriPakanClose}
        onSuccess={handleBeriPakanSuccess}
      />
      <OpnameStokModal
        isOpen={opnameModalOpen}
        onClose={handleOpnameClose}
        onSuccess={handleOpnameSuccess}
        type="ternak"
        item={opnameItem}
      />
      <OpnameHasilPotongHistoryModal
        isOpen={historyModalOpen}
        onClose={handleHistoryClose}
        type="ternak"
        item={historyItem}
        onChanged={handleHistoryChanged}
      />
      <OpnameKandangModal
        isOpen={kandangModalOpen}
        onClose={() => setKandangModalOpen(false)}
        onSuccess={handleKandangSuccess}
      />
      <OpnameHasilPotongHistoryModal
        isOpen={kandangHistoryModalOpen}
        onClose={() => setKandangHistoryModalOpen(false)}
        type="ternak_kandang"
        item={null}
        onChanged={handleHistoryChanged}
      />
      </>}
    </div>
  );
};

export default StokSapiPage;


