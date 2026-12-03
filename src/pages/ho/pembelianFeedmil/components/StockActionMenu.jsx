import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ClipboardCheck, History, MoreVertical } from 'lucide-react';

/**
 * Menu titik-3 pada tabel stok: aksi opname bersifat per item.
 * Dirender lewat portal + position fixed agar tidak terpotong overflow tabel.
 */
const StockActionMenu = ({ row, onOpname, onHistory }) => {
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);

  useLayoutEffect(() => {
    if (!open) return;

    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;

    const width = 200;

    setMenuStyle({
      position: 'fixed',
      left: Math.min(rect.left, window.innerWidth - width - 8),
      top: rect.bottom + 6,
      width,
      zIndex: 99999,
    });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (menuRef.current?.contains(event.target)) return;
      if (buttonRef.current?.contains(event.target)) return;
      setOpen(false);
    };

    const close = () => setOpen(false);

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const actions = [
    {
      label: 'Hitung Fisik',
      icon: ClipboardCheck,
      iconClass: 'text-emerald-600',
      bgClass: 'bg-emerald-100',
      onClick: () => onOpname?.(row),
    },
    {
      label: 'Riwayat Opname',
      icon: History,
      iconClass: 'text-sky-600',
      bgClass: 'bg-sky-100',
      onClick: () => onHistory?.(row),
    },
  ];

  return (
    <div className="flex justify-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`rounded-lg border p-1.5 transition-all ${
          open
            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
            : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50 hover:text-gray-700'
        }`}
        aria-label="Menu aksi"
        aria-expanded={open}
        title="Aksi"
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open && menuStyle && createPortal(
        <div ref={menuRef} style={menuStyle} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl" role="menu">
          <div className="space-y-0.5 p-1.5">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  action.onClick?.();
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-slate-50"
                role="menuitem"
              >
                <span className={`rounded-md p-1.5 ${action.bgClass}`}>
                  <action.icon className={`h-4 w-4 ${action.iconClass}`} />
                </span>
                <span className="text-sm font-semibold text-slate-700">{action.label}</span>
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default StockActionMenu;
