import React, { useRef, useState } from 'react';
import { MoreVertical } from 'lucide-react';
import ActionMenu from './ActionMenu';
import { getInventoryAccess, getInventoryOffice } from '../../../../services/inventoryScope';

const ActionButton = ({ row, openMenuId, setOpenMenuId, onEdit, onDelete, onDetail, onOvk, onPotongPaksa, onPotongSapiBiasa, onSapiMati, onOpname, onHistory, deathLabel, isActive, onDownload, downloadLabel, downloading }) => {
  const buttonRef = useRef(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const needsOffice = Boolean(getInventoryAccess() && !getInventoryOffice());

  // Handle click dan keyboard
  const handleAction = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setIsAnimating(true);
    const currentId = row.id || row.encryptedPid;
    if (openMenuId !== currentId) {
      setOpenMenuId(currentId);
    } else {
      setOpenMenuId(null);
    }
    setTimeout(() => setIsAnimating(false), 180);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleAction(e);
    }
  };

  return (
    <div className={`relative ${isActive ? 'active-row' : ''}`}>
      <button
        type="button"
        disabled={needsOffice}
        title={needsOffice ? 'Pilih satu RPH pada dropdown “Pilih RPH” untuk mengaktifkan aksi.' : undefined}
        ref={buttonRef}
        onClick={handleAction}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        className={`p-2.5 text-gray-600 bg-white border border-gray-300 shadow-sm hover:text-blue-600 hover:bg-blue-50 hover:border-blue-300 transition-all duration-150 rounded-lg hover:scale-105 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50 group disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:bg-white disabled:hover:text-gray-600 ${
          openMenuId === (row.id || row.encryptedPid) ? 'bg-blue-50 text-blue-600 border-blue-400 shadow-md scale-105' : ''
        } ${isAnimating ? 'animate-pulse' : ''}`}
        aria-label="Menu Aksi"
        aria-haspopup="menu"
        aria-busy={Boolean(downloading)}
        aria-expanded={openMenuId === (row.id || row.encryptedPid)}
      >
        <MoreVertical
          size={20}
          className={`transition-transform duration-150 ${
            openMenuId === (row.id || row.encryptedPid) ? 'rotate-90' : 'group-hover:rotate-90'
          }`}
        />
      </button>
      {openMenuId === (row.id || row.encryptedPid) && (
        <ActionMenu
          row={row}
          onEdit={onEdit}
          onDelete={onDelete}
          onDetail={onDetail}
          onOvk={onOvk}
          onPotongPaksa={onPotongPaksa}
          onPotongSapiBiasa={onPotongSapiBiasa}
          onSapiMati={onSapiMati}
          onOpname={onOpname}
          onHistory={onHistory}
          deathLabel={deathLabel}
          onDownload={onDownload}
          downloadLabel={downloadLabel}
          downloading={downloading}
          onClose={() => setOpenMenuId(null)}
          buttonRef={buttonRef}
        />
      )}
    </div>
  );
};

export default ActionButton;
