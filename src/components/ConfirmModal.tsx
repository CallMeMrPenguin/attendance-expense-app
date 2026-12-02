import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X, Trash2 } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onClose: () => void;
}

export default function ConfirmModal({
  isOpen,
  title = 'Xác Nhận Thao Tác',
  message,
  confirmLabel = 'Xác Nhận',
  cancelLabel = 'Hủy Bỏ',
  variant = 'danger',
  onConfirm,
  onClose
}: ConfirmModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  return createPortal(
    <div className="fixed inset-0 bg-black/85 z-[999999] flex items-center justify-center p-4 overflow-hidden pointer-events-auto animate-mac-backdrop text-zinc-900 dark:text-zinc-100 select-none">
      <div 
        className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl w-full max-w-sm p-6 relative shadow-2xl animate-mac-modal text-center space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex justify-center pt-1">
          {isDanger ? (
            <Trash2 className="h-7 w-7 text-rose-600 dark:text-rose-400" />
          ) : (
            <AlertTriangle className={`h-7 w-7 ${isWarning ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-600 dark:text-indigo-400'}`} />
          )}
        </div>

        {/* Title & Message */}
        <div className="space-y-1.5">
          <h3 className={`text-sm font-semibold ${
            isDanger ? 'text-rose-600 dark:text-rose-400' : isWarning ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-900 dark:text-white'
          }`}>
            {title}
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed px-2">
            {message}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.08] text-zinc-700 dark:text-zinc-300 font-medium text-xs rounded-xl transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`flex-1 py-2.5 px-4 font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
              isDanger
                ? 'bg-rose-600 hover:bg-rose-500 text-white'
                : isWarning
                ? 'bg-amber-600 hover:bg-amber-500 text-white'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
