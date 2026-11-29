import React, { useMemo } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { TrendingUp, TrendingDown, Plus, GripVertical, ChevronUp, ChevronDown, Edit2 } from 'lucide-react';
import { DataTable } from '@/components/DataTable';
import { formatVND } from '@/lib/utils';
import { CategoryIcon } from './flow-constants';
import TrangAccountCard from './TrangAccountCard';

interface FlowCategoryGridProps {
  currentUser: { id: string };
  incomeCats: any[];
  expenseCats: any[];
  categoryBudgets: Record<string, number>;
  chartSelectedMonths: string[];
  getCategoryActual: (cat: string, isExpense: boolean) => number;
  getCategoryIconName: (cat: string, type: 'income' | 'expense') => string;
  onAddCategory: (type: 'income' | 'expense') => void;
  onEditCategory: (cat: any) => void;
  onReorderCategory: (type: 'income' | 'expense', fromIdx: number, toIdx: number) => void;
  onMoveCategory: (type: 'income' | 'expense', fromIdx: number, direction: 'up' | 'down') => void;
  trangAccountBalance?: number;
  bankReceipts?: any[];
  manualTransactions?: any[];
  onEditTrangBalance: () => void;
}

export const FlowCategoryGrid: React.FC<FlowCategoryGridProps> = ({
  currentUser,
  incomeCats,
  expenseCats,
  categoryBudgets,
  chartSelectedMonths,
  getCategoryActual,
  getCategoryIconName,
  onAddCategory,
  onEditCategory,
  onReorderCategory,
  onMoveCategory,
  trangAccountBalance,
  bankReceipts,
  manualTransactions,
  onEditTrangBalance,
}) => {
  const categoryColumns = useMemo<ColumnDef<any>[]>(() => [
    {
      id: 'reorder',
      header: 'Thứ Tự',
      size: 80,
      enableResizing: false,
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) => {
        const item = row.original;
        const totalCount = item.totalCount || 0;
        return (
          <div className="flex items-center gap-1 justify-center select-none" onClick={(e) => e.stopPropagation()}>
            <span className="text-zinc-400 dark:text-slate-500 hover:text-zinc-700 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing p-1" title="Kéo thả dòng để đổi thứ tự">
              <GripVertical className="h-3.5 w-3.5" />
            </span>
            <button
              type="button"
              disabled={item.idx === 0}
              onClick={() => onMoveCategory(item.type, item.idx, 'up')}
              className="p-1 rounded bg-zinc-100 hover:bg-indigo-500/15 dark:bg-white/5 dark:hover:bg-indigo-500/20 text-zinc-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300 disabled:opacity-20 disabled:pointer-events-none transition cursor-pointer"
              title="Di chuyển lên"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={item.idx === totalCount - 1}
              onClick={() => onMoveCategory(item.type, item.idx, 'down')}
              className="p-1 rounded bg-zinc-100 hover:bg-indigo-500/15 dark:bg-white/5 dark:hover:bg-indigo-500/20 text-zinc-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300 disabled:opacity-20 disabled:pointer-events-none transition cursor-pointer"
              title="Di chuyển xuống"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      }
    },
    {
      id: 'category_info',
      header: 'Danh Mục & Biểu Tượng',
      accessorKey: 'name',
      cell: ({ row }) => {
        const item = row.original;
        const isIncome = item.type === 'income';
        return (
          <div className="flex items-center gap-2.5 text-left">
            <span className={`inline-flex p-2 rounded-lg shrink-0 ${
              isIncome
                ? 'bg-emerald-500/15 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'bg-rose-500/15 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400'
            }`}>
              <CategoryIcon iconName={item.iconName} className="h-3.5 w-3.5" />
            </span>
            <span className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 truncate">
              {item.name}
            </span>
          </div>
        );
      }
    },
    {
      id: 'amount_info',
      header: 'Thực tế / Hạn mức',
      accessorKey: 'actual',
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="flex flex-col justify-center text-left sm:text-center tabular-nums">
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 leading-none">
              {formatVND(item.actual)}
            </span>
            <span className="text-[11px] font-medium text-zinc-500 leading-none mt-1">
              {formatVND(item.budgetVal)}
            </span>
          </div>
        );
      }
    },
    {
      id: 'progress',
      header: 'Tiến độ',
      accessorKey: 'pct',
      cell: ({ row }) => {
        const item = row.original;
        const isIncome = item.type === 'income';
        return (
          <div className="flex items-center gap-2.5 w-full px-1 min-w-[130px]">
            <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 w-8 shrink-0 text-right tabular-nums">{item.pct}%</span>
            <div className="h-1.5 bg-zinc-200/80 dark:bg-white/[0.06] rounded-full w-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${item.pct}%`,
                  backgroundColor: item.glowColor
                }}
              />
            </div>
            {item.rawPct > 100 && (
              <span className={`${isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'} text-[10px] font-semibold shrink-0`}>Vượt</span>
            )}
          </div>
        );
      }
    },
    {
      id: 'actions',
      header: 'Sửa',
      size: 64,
      enableResizing: false,
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <button
            type="button"
            onClick={() => onEditCategory({
              type: item.type,
              index: item.idx,
              name: item.name,
              icon: item.iconName,
              note: item.noteText,
              budget: item.budgetVal,
              keywords: item.keywords || ''
            })}
            className="h-7 w-7 hover:bg-zinc-200/70 dark:hover:bg-white/[0.08] rounded-lg flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer mx-auto"
            title="Chỉnh sửa danh mục"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </button>
        );
      }
    }
  ], [onEditCategory, onMoveCategory]);

  const renderCategoryTable = (type: 'income' | 'expense') => {
    const isIncome = type === 'income';
    const cats = isIncome ? incomeCats : expenseCats;

    const rows = cats.map((catItem, idx) => {
      const cat = catItem.name;
      const budgetVal = (categoryBudgets[cat] || 0) * chartSelectedMonths.length;
      const actual = getCategoryActual(cat, !isIncome);
      const rawPct = budgetVal > 0 ? Math.round((actual / budgetVal) * 100) : 0;
      const pct = Math.min(100, rawPct);
      const isAchieved = isIncome && budgetVal > 0 && rawPct >= 100;
      const isOver = !isIncome && budgetVal > 0 && rawPct >= 100;

      let barGradientClass = '';
      let glowColor = '';
      if (isIncome) {
        if (rawPct <= 40) {
          barGradientClass = 'bg-gradient-to-r from-rose-500 to-red-400';
          glowColor = '#f43f5e';
        } else if (rawPct <= 90) {
          barGradientClass = 'bg-gradient-to-r from-amber-500 to-yellow-400';
          glowColor = '#f59e0b';
        } else {
          barGradientClass = 'bg-gradient-to-r from-emerald-500 to-teal-400';
          glowColor = '#10b981';
        }
      } else {
        if (rawPct <= 40) {
          barGradientClass = 'bg-gradient-to-r from-blue-500 to-cyan-400';
          glowColor = '#06b6d4';
        } else if (rawPct <= 90) {
          barGradientClass = 'bg-gradient-to-r from-amber-500 to-yellow-400';
          glowColor = '#f59e0b';
        } else {
          barGradientClass = 'bg-gradient-to-r from-rose-500 to-pink-400';
          glowColor = '#f43f5e';
        }
      }

      const iconName = getCategoryIconName(cat, type);
      const noteText = catItem.note || (isIncome ? 'Thu nhập khác' : 'Chi phí khác');

      return {
        idx,
        totalCount: cats.length,
        name: cat,
        type,
        iconName,
        noteText,
        actual,
        budgetVal,
        rawPct,
        pct,
        barGradientClass,
        glowColor,
        keywords: catItem.keywords || '',
        isAchieved,
        isOver
      };
    });

    return (
      <DataTable
        tableId={`flow_${type}_categories`}
        userId={currentUser.id}
        data={rows}
        columns={categoryColumns}
        pageSize={20}
        enableRowReorder={true}
        onRowReorder={(fromIdx, toIdx) => onReorderCategory(type, fromIdx, toIdx)}
        exportFilename={`danh_sach_loai_${type}`}
        searchPlaceholder={`Tìm loại ${isIncome ? 'thu nhập' : 'chi tiêu'}...`}
        toolbarRight={
          <button
            type="button"
            onClick={() => onAddCategory(type)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
              isIncome
                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-400'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Thêm</span>
          </button>
        }
        emptyMessage={`Chưa có loại ${isIncome ? 'thu nhập' : 'chi tiêu'} nào.`}
      />
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      {/* Left Column: Income budget block + Trang Account */}
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Danh mục thu nhập</h3>
          </div>
          {renderCategoryTable('income')}
        </div>

        {/* Trang Account Balance Section */}
        <TrangAccountCard
          trangAccountBalance={trangAccountBalance}
          bankReceipts={bankReceipts}
          manualTransactions={manualTransactions}
          chartSelectedMonths={chartSelectedMonths}
          onEditBalance={onEditTrangBalance}
        />
      </div>

      {/* Right Column: Expense budget block */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Danh mục chi tiêu</h3>
        </div>
        {renderCategoryTable('expense')}
      </div>
    </div>
  );
};

export default FlowCategoryGrid;
