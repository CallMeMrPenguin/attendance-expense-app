import React, { useState, useMemo } from 'react';
import { Wallet, Edit3, ChevronDown } from 'lucide-react';
import { formatVND, formatDateVN, formatDateTimeVN } from '@/lib/utils';

interface TrangAccountCardProps {
  trangAccountBalance?: number;
  bankReceipts?: any[];
  manualTransactions?: any[];
  chartSelectedMonths: string[];
  onEditBalance: () => void;
}

export const TrangAccountCard: React.FC<TrangAccountCardProps> = ({
  trangAccountBalance = 0,
  bankReceipts = [],
  manualTransactions = [],
  chartSelectedMonths,
  onEditBalance,
}) => {
  const [showTrangTxList, setShowTrangTxList] = useState(false);

  const { trangTxs, trangSpentAmount, trangCurrentBalance, monthLabel } = useMemo(() => {
    const isTrangTx = (item: any) => {
      const sName = (item.sender_name || item.remitter_name || '').toUpperCase();
      const dAcc = (item.debit_account || '').toString();
      return sName.includes('PHAM THI THU TRANG') || dAcc.includes('9981397845');
    };

    const isReceiptInSelectedMonths = (r: any) => {
      if (!chartSelectedMonths || chartSelectedMonths.length === 0) return true;
      const rDate = r.trans_date || r.created_at || '';
      const rMonth = rDate.substring(0, 7);
      return chartSelectedMonths.includes(rMonth);
    };

    const isTxInSelectedMonths = (t: any) => {
      if (!chartSelectedMonths || chartSelectedMonths.length === 0) return true;
      const tMonth = (t.date || '').substring(0, 7);
      return chartSelectedMonths.includes(tMonth);
    };

    const trangResetDates = [
      ...bankReceipts.filter(r => isTrangTx(r) && (r.category === 'Trao đổi (Reset)' || r.isZeroPoint)),
      ...manualTransactions.filter(t => isTrangTx(t) && (t.category === 'Trao đổi (Reset)' || t.isZeroPoint))
    ].map(item => item.trans_date || item.date || '').filter(Boolean);

    const latestTrangReset = trangResetDates.length > 0 ? [...trangResetDates].sort().reverse()[0] : null;

    const receiptsTrang = bankReceipts
      .filter(r => {
        if (r.status !== 'classified') return false;
        if (r.type !== 'expense') return false;
        if (r.category === 'Không xếp loại' || r.category === 'Trao đổi (Reset)') return false;
        if (!isTrangTx(r)) return false;
        if (!isReceiptInSelectedMonths(r)) return false;
        const rDate = r.trans_date || r.created_at || '';
        if (latestTrangReset && rDate < latestTrangReset) return false;
        return true;
      })
      .map(r => ({
        id: r.id,
        desc: r.details,
        amount: Number(r.amount) || 0,
        date: r.trans_date || r.created_at,
        category: r.category || 'Chi tiêu'
      }));

    const manualTrang = manualTransactions
      .filter(t => {
        if (t.type !== 'expense') return false;
        if (t.category === 'Không xếp loại' || t.category === 'Trao đổi (Reset)') return false;
        if (!isTrangTx(t)) return false;
        if (!isTxInSelectedMonths(t)) return false;
        const tDate = t.date || '';
        if (latestTrangReset && tDate < latestTrangReset) return false;
        return true;
      })
      .map(t => ({
        id: t.id,
        desc: t.desc,
        amount: Number(t.amount) || 0,
        date: t.date,
        category: t.category || 'Chi tiêu'
      }));

    const map = new Map();
    [...manualTrang, ...receiptsTrang].forEach(t => {
      const cleanId = String(t.id).replace('tx-receipt-', '').replace('vcb-', '');
      if (!map.has(cleanId)) map.set(cleanId, t);
    });
    const txs = Array.from(map.values()).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const spent = txs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const balance = trangAccountBalance - spent;

    const label = chartSelectedMonths.length === 1
      ? `Tháng ${chartSelectedMonths[0].split('-')[1]}/${chartSelectedMonths[0].split('-')[0]}`
      : chartSelectedMonths.length > 1
      ? `${chartSelectedMonths.length} tháng`
      : '';

    return {
      trangTxs: txs,
      trangSpentAmount: spent,
      trangCurrentBalance: balance,
      monthLabel: label,
    };
  }, [trangAccountBalance, bankReceipts, manualTransactions, chartSelectedMonths]);

  return (
    <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl space-y-4 shadow-sm dark:shadow-none">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Tài khoản Trang</h3>
          {monthLabel && (
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {monthLabel}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onEditBalance}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] text-zinc-700 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
          title="Chỉnh sửa số dư ban đầu"
        >
          <Edit3 className="h-3.5 w-3.5" />
          <span>Sửa số dư</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 dark:divide-white/[0.14] bg-zinc-50 dark:bg-[#0d0e12] rounded-xl border border-zinc-200 dark:border-white/[0.15]">
        <div className="p-3.5 flex flex-col justify-center text-left">
          <span className="text-[11px] font-medium text-zinc-500">Số dư ban đầu</span>
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">{formatVND(trangAccountBalance)}</span>
        </div>
        <button
          type="button"
          onClick={() => setShowTrangTxList(prev => !prev)}
          className="p-3.5 hover:bg-zinc-100 dark:hover:bg-white/[0.03] flex flex-col justify-center text-left transition-colors cursor-pointer select-none"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-[11px] font-medium text-zinc-500">
              Đã chi ({trangTxs.length})
            </span>
            <ChevronDown className={`h-3.5 w-3.5 text-zinc-500 transition-transform duration-200 ${showTrangTxList ? 'rotate-180' : ''}`} />
          </div>
          <span className="text-sm font-semibold text-rose-600 dark:text-rose-400 mt-1 tabular-nums">-{formatVND(trangSpentAmount)}</span>
        </button>
        <div className="p-3.5 flex flex-col justify-center text-left">
          <span className="text-[11px] font-medium text-zinc-500">Số dư hiện tại</span>
          <span className={`text-sm font-bold mt-1 tabular-nums ${trangCurrentBalance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {formatVND(trangCurrentBalance)}
          </span>
        </div>
      </div>

      {showTrangTxList && (
        <div className="pt-1 space-y-2">
          {trangTxs.length === 0 ? (
            <div className="py-4 text-center text-xs text-zinc-500">
              Không có giao dịch chi trả nào trong {monthLabel || 'kỳ đã chọn'}
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto divide-y divide-zinc-200 dark:divide-white/[0.14] pr-1">
              {trangTxs.map((t: any) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between py-2.5 gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">{t.desc || 'Giao dịch chi tiêu'}</div>
                    <div className="text-[11px] text-zinc-500 flex items-center gap-3 mt-0.5">
                      <span>{t.date ? formatDateTimeVN(t.date) : ''}</span>
                      <span className="text-zinc-500 dark:text-zinc-400">{t.category}</span>
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-rose-600 dark:text-rose-400 shrink-0 tabular-nums">
                    -{formatVND(t.amount)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TrangAccountCard;
