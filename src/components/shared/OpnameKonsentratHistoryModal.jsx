import React from 'react';
import OpnameKonsentratHistoryPanel from './OpnameKonsentratHistoryPanel';

/**
 * P2-2 — Modal pembungkus panel riwayat opname konsentrat.
 * Logika tabel & aksi ada di OpnameKonsentratHistoryPanel (dipakai juga oleh tab).
 */
const OpnameKonsentratHistoryModal = ({ isOpen, onClose, className = '', ...panelProps }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-6xl">
        <OpnameKonsentratHistoryPanel
          {...panelProps}
          onClose={onClose}
          className={`shadow-2xl ${className}`}
        />
      </div>
    </div>
  );
};

export default OpnameKonsentratHistoryModal;
