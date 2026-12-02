'use client';

import React, { useMemo, useState } from 'react';
import { 
  X, 
  Trash2, 
  RotateCcw, 
  Calendar, 
  Clock, 
  Receipt, 
  AlertCircle,
  Sparkles,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/DataTable';
import { TrashItem } from '@/hooks/useTrashBin';
import { formatDateVN } from '@/lib/utils';

interface TrashModalProps {
  isOpen: boolean;
  onClose: () => void;
  trashItems: TrashItem[];
  loading: boolean;
  onRestore: (item: TrashItem) => Promise<boolean>;
  onPermanentDelete: (id: string) => Promise<void>;
  onEmptyTrash: () => Promise<void>;
}

export const TrashModal: React.FC<TrashModalProps> = ({
  isOpen,
  onClose,
  trashItems,
  loading,
  onRestore,
  onPermanentDelete,
  onEmptyTrash
}) => {
  const [filterType, setFilterType] = useState<'all' | 'schedule' | 'session' | 'transaction'>('all');
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredData = useMemo(() => {
    if (filterType === 'all') return trashItems;
    if (filterType === 'schedule') return trashItems.filter(i => i.item_type === 'schedule' || i.item_type === 'session');
    if (filterType === 'transaction') return trashItems.filter(i => i.item_type === 'transaction');
    return trashItems.filter(i => i.item_type === filterType);
  }, [trashItems, filterType]);

  const getRemainingDays = (expiresAtStr: string) => {
    const diff = new Date(expiresAtStr).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days > 0 ? days : 0;
  };

  const columns = useMemo<ColumnDef<TrashItem>[]>(() => [
    {
      id: 'type',
      header: 'Loại',
      accessorKey: 'item_type',
      cell: ({ row }) => {
        const type = row.original.item_type;
        if (type === 'schedule') {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
              <Calendar className="w-3 h-3" />
              Lịch trình
            </span>
          );
        }
        if (type === 'session') {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-sky-500/15 text-sky-700 dark:text-sky-300">
              <Clock className="w-3 h-3" />
              Ca dạy lẻ
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300">
            <Receipt className="w-3 h-3" />
            Giao dịch
          </span>
        );
      }
    },
    {
      id: 'name',
      header: 'Tên Mục Đã Xóa',
      accessorKey: 'item_name',
      cell: ({ row }) => (
        <div className="flex flex-col text-left py-1">
          <span className="font-semibold text-zinc-900 dark:text-white text-xs">{row.original.item_name}</span>
          {row.original.deleted_month && (
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium mt-0.5">
              Tháng {row.original.deleted_month}
            </span>
          )}
        </div>
      )
    },
    {
      id: 'user',
      header: 'Phụ Trách',
      accessorKey: 'related_user',
      cell: ({ row }) => (
        <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
          {row.original.related_user || 'ADMIN'}
        </span>
      )
    },
    {
      id: 'deleted_at',
      header: 'Thời Gian Xóa',
      accessorKey: 'deleted_at',
      cell: ({ row }) => {
        const d = new Date(row.original.deleted_at);
        const dateStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        return <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400">{dateStr}</span>;
      }
    },
    {
      id: 'expiration',
      header: 'Hạn Lưu Trữ',
      accessorKey: 'expires_at',
      cell: ({ row }) => {
        const days = getRemainingDays(row.original.expires_at);
        return (
          <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
            days <= 3 
              ? 'text-rose-700 dark:text-rose-300 bg-rose-500/15' 
              : 'text-amber-700 dark:text-amber-300 bg-amber-500/15'
          }`}>
            Còn {days} ngày
          </span>
        );
      }
    },
    {
      id: 'actions',
      header: 'Thao Tác',
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) => {
        const item = row.original;
        const isRestoring = restoringId === item.id;
        const isDeleting = deletingId === item.id;

        return (
          <div className="flex items-center gap-2 justify-end">
              <button
              type="button"
              disabled={isRestoring || isDeleting}
              onClick={async () => {
                setRestoringId(item.id);
                try {
                  await onRestore(item);
                } finally {
                  setRestoringId(null);
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              title="Khôi phục lại vào hệ thống"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isRestoring ? 'animate-spin' : ''}`} />
              <span>Khôi phục</span>
            </button>

            <button
              type="button"
              disabled={isRestoring || isDeleting}
              onClick={async () => {
                if (confirm(`Bạn có chắc muốn xóa vĩnh viễn mục "${item.item_name}"?`)) {
                  setDeletingId(item.id);
                  try {
                    await onPermanentDelete(item.id);
                  } finally {
                    setDeletingId(null);
                  }
                }
              }}
              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              title="Xóa vĩnh viễn"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      }
    }
  ], [restoringId, deletingId, onRestore, onPermanentDelete]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div 
        className="fixed inset-0 bg-black/85 transition-opacity cursor-pointer"
        onClick={onClose}
      />

      <div className="relative w-full max-w-4xl bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl p-5 sm:p-6 shadow-2xl z-10 max-h-[92vh] flex flex-col text-left animate-mac-dropdown">
        {/* Header Bar */}
        <div className="flex items-start justify-between pb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                Thùng rác
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300">
                  {trashItems.length}
                </span>
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Lưu trữ tối đa 30 ngày trước khi tự động xóa.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {trashItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (confirm('Bạn có chắc muốn dọn sạch toàn bộ Thùng rác vĩnh viễn?')) {
                    onEmptyTrash();
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 hover:text-rose-700 dark:hover:text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Dọn sạch
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.08] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Filters */}
        <div className="flex items-center gap-1.5 mb-4 select-none shrink-0 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'schedule', label: 'Lịch trình & Ca dạy' },
            { id: 'transaction', label: 'Giao dịch thu chi' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                filterType === tab.id
                  ? 'bg-zinc-900 text-white dark:bg-[#27272a]'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.05]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Table Content */}
        <div className="flex-1 overflow-hidden min-h-[320px]">
          <DataTable<TrashItem>
            data={filteredData}
            columns={columns}
            pageSize={20}
            showPagination={true}
            searchPlaceholder="Tìm theo tên mục..."
            emptyMessage={
              <div className="flex flex-col items-center justify-center py-14 text-center">
                <AlertCircle className="w-7 h-7 text-zinc-500 mb-2" />
                <span className="text-sm font-medium text-zinc-400">Thùng rác trống</span>
              </div>
            }
          />
        </div>
      </div>
    </div>
  );
};

export default TrashModal;
