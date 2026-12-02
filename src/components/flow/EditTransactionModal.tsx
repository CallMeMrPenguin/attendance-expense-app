import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Trash2, ChevronDown } from 'lucide-react';
import { formatNumberDots, parseNumberDots } from '@/lib/utils';
import CustomDatePicker from '@/components/CustomDatePicker';
import CustomSelect from '@/components/CustomSelect';
import MaterialSymbol from '@/components/MaterialSymbol';

interface EditTransactionModalProps {
  isOpen: boolean;
  tx: any;
  onClose: () => void;
  incomeCats: Array<{ name: string; icon?: string; note?: string }>;
  expenseCats: Array<{ name: string; icon?: string; note?: string }>;
  onSave: (tx: any) => void;
  onDelete?: (id: string) => void;
}

export const EditTransactionModal: React.FC<EditTransactionModalProps> = ({
  isOpen,
  tx,
  onClose,
  incomeCats,
  expenseCats,
  onSave,
  onDelete,
}) => {
  const [editingTx, setEditingTx] = useState<any>(null);

  useEffect(() => {
    if (tx) {
      setEditingTx({ ...tx });
    }
  }, [tx]);

  if (!isOpen || !editingTx) return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/85 z-[99999] flex items-center justify-center p-4 text-zinc-900 dark:text-zinc-100">
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl w-full max-w-md p-6 relative shadow-2xl animate-mac-dropdown">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="text-base font-semibold text-zinc-900 dark:text-white mb-5">Sửa giao dịch</h3>

        <div className="relative flex bg-zinc-100 dark:bg-[#09090b] p-1 rounded-xl border border-zinc-200 dark:border-white/[0.18] text-xs shrink-0 font-medium select-none w-full mb-5">
          <div
            className={`absolute top-1 bottom-1 rounded-lg transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none ${
              editingTx.type === 'expense'
                ? 'bg-rose-600'
                : editingTx.type === 'income'
                ? 'bg-emerald-600'
                : 'bg-sky-600'
            }`}
            style={{
              left: `calc( (100% / 3) * ${editingTx.type === 'expense' ? 0 : editingTx.type === 'income' ? 1 : 2} + 4px )`,
              width: 'calc( (100% / 3) - 8px )',
            }}
          />
          <button
            type="button"
            onClick={() => {
              setEditingTx((prev: any) => prev ? { ...prev, type: 'expense', category: expenseCats[0]?.name || 'Ăn uống' } : null);
            }}
            className={`flex-1 relative z-10 py-1.5 text-center text-xs rounded-lg transition-colors cursor-pointer ${
              editingTx.type === 'expense' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Chi tiêu
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTx((prev: any) => prev ? { ...prev, type: 'income', category: incomeCats[0]?.name || 'Lương' } : null);
            }}
            className={`flex-1 relative z-10 py-1.5 text-center text-xs rounded-lg transition-colors cursor-pointer ${
              editingTx.type === 'income' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Thu nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTx((prev: any) => prev ? { ...prev, type: 'exchange', category: 'Trao đổi' } : null);
            }}
            className={`flex-1 relative z-10 py-1.5 text-center text-xs rounded-lg transition-colors cursor-pointer ${
              editingTx.type === 'exchange' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Trao đổi
          </button>
        </div>

        <div className="space-y-4 text-left">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Mô tả</label>
            <input
              type="text"
              value={editingTx.desc || ''}
              onChange={(e) => setEditingTx((prev: any) => prev ? { ...prev, desc: e.target.value } : null)}
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Số tiền (đ)</label>
              <input
                type="text"
                value={formatNumberDots(editingTx.amount || 0)}
                onChange={(e) => setEditingTx((prev: any) => prev ? { ...prev, amount: parseNumberDots(e.target.value) } : null)}
                className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 tabular-nums"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Ngày ghi nhận</label>
              <CustomDatePicker
                value={editingTx.date}
                onChange={(dateStr) => setEditingTx((prev: any) => prev ? { ...prev, date: dateStr } : null)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Danh mục</label>
            <div>
              {editingTx.type === 'exchange' ? (
                <div className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-sky-700 dark:text-sky-300 rounded-xl px-3.5 py-2.5">
                  {editingTx.isZeroPoint || editingTx.category === 'Trao đổi (Reset)' ? 'Trao đổi (Reset)' : 'Trao đổi'}
                </div>
              ) : (
                <CustomSelect
                  value={editingTx.category}
                  onChange={(val) => setEditingTx((prev: any) => prev ? { ...prev, category: val } : null)}
                  options={(editingTx.type === 'income' ? incomeCats : expenseCats).map((c) => ({
                    value: c.name,
                    label: c.name,
                  }))}
                  placeholder="Chọn danh mục"
                />
              )}
            </div>
            {editingTx.type === 'exchange' && (
              <div className="mt-2">
                <label className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.18] rounded-xl cursor-pointer select-none">
                  <div className="flex items-center gap-2">
                    <MaterialSymbol icon="restart_alt" size={18} className="text-sky-400" />
                    <span className="text-xs font-medium text-sky-300">
                      Trao đổi (Reset)
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={!!editingTx.isZeroPoint || editingTx.category === 'Trao đổi (Reset)'}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setEditingTx((prev: any) => prev ? { 
                        ...prev, 
                        isZeroPoint: checked,
                        category: checked ? 'Trao đổi (Reset)' : 'Trao đổi'
                      } : null);
                    }}
                    className="w-4 h-4 accent-sky-500 rounded cursor-pointer"
                  />
                </label>
              </div>
            )}
          </div>

          <div 
            onClick={() => setEditingTx((prev: any) => prev ? { ...prev, isRecurring: !prev.isRecurring } : null)}
            className={`flex items-center justify-between p-3 rounded-xl border transition-colors cursor-pointer ${
              editingTx.isRecurring 
                ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-white' 
                : 'bg-zinc-50 dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.18] text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-white/[0.32]'
            }`}
          >
            <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">Giao dịch cố định hằng tháng</span>
            <input 
              type="checkbox" 
              checked={!!editingTx.isRecurring} 
              onChange={(e) => setEditingTx((prev: any) => prev ? { ...prev, isRecurring: e.target.checked } : null)} 
              className="h-4 w-4 accent-indigo-500 cursor-pointer shrink-0" 
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            {editingTx.id && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingTx.id);
                  onClose();
                }}
                className="px-3.5 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-medium text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                title="Xóa giao dịch"
              >
                <Trash2 className="h-4 w-4" />
                <span>Xóa</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.08] text-zinc-700 dark:text-zinc-300 font-medium text-xs rounded-xl transition-colors cursor-pointer text-center"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(editingTx);
                onClose();
              }}
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer text-center"
            >
              Lưu thay đổi
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default EditTransactionModal;
