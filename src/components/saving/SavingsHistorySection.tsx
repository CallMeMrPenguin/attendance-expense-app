import React, { useState, useMemo } from 'react';
import { Shield, TrendingUp, Filter, Activity } from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/DataTable';
import { formatVND } from '@/lib/utils';
import { SavingHistoryItem } from './saving-types';

interface SavingsHistorySectionProps {
  userId: string;
  savingsHistory: SavingHistoryItem[];
}

export const SavingsHistorySection: React.FC<SavingsHistorySectionProps> = ({
  userId,
  savingsHistory,
}) => {
  const [historyFilter, setHistoryFilter] = useState<'all' | 'emergency' | 'accumulation' | 'deposit' | 'withdraw'>('all');
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);

  // Filtered savings history list
  const filteredHistory = useMemo(() => {
    return (savingsHistory || []).filter(h => {
      if (historyFilter === 'all') return true;
      if (historyFilter === 'emergency') return h.fund === 'emergency';
      if (historyFilter === 'accumulation') return h.fund === 'accumulation';
      if (historyFilter === 'deposit') return h.type === 'deposit';
      if (historyFilter === 'withdraw') return h.type === 'withdraw';
      return true;
    });
  }, [savingsHistory, historyFilter]);

  const historyColumns = useMemo<ColumnDef<any>[]>(() => [
    {
      accessorKey: 'date',
      header: 'Ngày GD',
      size: 120,
      cell: ({ row }) => <span className="font-semibold text-xs text-zinc-600 dark:text-slate-300">{row.original.date}</span>
    },
    {
      accessorKey: 'fund',
      header: 'Tên Quỹ',
      size: 160,
      cell: ({ row }) => {
        const h = row.original;
        const isEmergency = h.fund === 'emergency';
        const fundTitle = isEmergency ? 'Quỹ Dự Phòng' : 'Quỹ Tích Lũy';
        return (
          <div className="flex items-center gap-2">
            {isEmergency ? <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" /> : <TrendingUp className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" />}
            <span className="font-medium text-xs text-zinc-900 dark:text-zinc-100">{fundTitle}</span>
          </div>
        );
      }
    },
    {
      accessorKey: 'type',
      header: 'Loại',
      size: 110,
      cell: ({ row }) => {
        const isDep = row.original.type === 'deposit';
        return (
          <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
            isDep
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
          }`}>
            {isDep ? 'Nạp quỹ' : 'Rút quỹ'}
          </span>
        );
      }
    },
    {
      accessorKey: 'note',
      header: 'Ghi Chú',
      cell: ({ row }) => <span className="text-xs text-zinc-500 dark:text-zinc-400">{row.original.note || '—'}</span>
    },
    {
      accessorKey: 'amount',
      header: 'Số Tiền',
      size: 140,
      cell: ({ row }) => {
        const h = row.original;
        const isDep = h.type === 'deposit';
        return (
          <span className={`font-semibold text-xs sm:text-sm tabular-nums ${
            isDep ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
          }`}>
            {isDep ? '+' : '-'}{formatVND(h.amount)}
          </span>
        );
      }
    }
  ], []);

  return (
    <div className="lg:col-span-2 space-y-3">
      <div className="flex items-center justify-between gap-3 px-1">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Lịch sử tiết kiệm
        </h3>

        <div className="relative">
          <button
            onClick={() => setFilterDropdownOpen(o => !o)}
            className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] hover:border-zinc-300 dark:hover:border-white/[0.34] text-xs font-medium text-zinc-700 dark:text-zinc-300 rounded-xl cursor-pointer transition-colors shadow-sm dark:shadow-none"
          >
            <span>
              {historyFilter === 'all' && 'Tất cả'}
              {historyFilter === 'emergency' && 'Quỹ Dự Phòng'}
              {historyFilter === 'accumulation' && 'Quỹ Tích Lũy'}
              {historyFilter === 'deposit' && 'Nạp quỹ'}
              {historyFilter === 'withdraw' && 'Rút quỹ'}
            </span>
            <Filter className="h-3.5 w-3.5 text-zinc-400" />
          </button>

          {filterDropdownOpen && (
            <div className="absolute top-full right-0 mt-1.5 z-50 bg-white dark:bg-[#14151a] border border-zinc-200 dark:border-white/[0.22] rounded-xl p-1.5 w-44 shadow-2xl space-y-0.5 animate-mac-dropdown origin-top-right">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'emergency', label: 'Quỹ Dự Phòng' },
                { id: 'accumulation', label: 'Quỹ Tích Lũy' },
                { id: 'deposit', label: 'Nạp quỹ' },
                { id: 'withdraw', label: 'Rút quỹ' }
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setHistoryFilter(item.id as any);
                    setFilterDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    historyFilter === item.id
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* History DataTable */}
      <DataTable
        tableId="saving_history"
        userId={userId}
        data={filteredHistory}
        columns={historyColumns}
        pageSize={20}
        exportFilename="lich_su_tiet_kiem"
        searchPlaceholder="Tìm kiếm lịch sử..."
        emptyMessage="Chưa ghi nhận lịch sử nạp / rút tiết kiệm nào."
      />
    </div>
  );
};

export default SavingsHistorySection;
