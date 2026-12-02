import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronDown, Calendar } from 'lucide-react';
import { formatDateVN, formatNumberDots, parseNumberDots } from '@/lib/utils';
import CustomDatePicker from './CustomDatePicker';
import CustomSelect from './CustomSelect';
import { useToast } from '@/context/ToastContext';

const INCOME_CATEGORIES = ['Lương', 'Giáo dục', 'Đầu tư', 'Khác'];
const EXPENSE_CATEGORIES = ['Ăn uống', 'Di chuyển', 'Shopping', 'Hóa đơn', 'Giải trí', 'Khác'];

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: {
    id: string;
  };
  defaultType: 'income' | 'expense' | 'saving' | 'exchange';
  emergencyCurrent: number;
  accumulationCurrent: number;
  manualTransactions: any[];
  savingsHistory: any[];
  categoryBudgets?: Record<string, number>;
  categoryTypes?: Record<string, 'income' | 'expense'>;
  saveTransactions: (userId: string, data: any[]) => void;
  saveEmergencyCurrent: (userId: string, val: number) => void;
  saveAccumulationCurrent: (userId: string, val: number) => void;
  saveSavingsHistory: (userId: string, data: any[]) => void;
}

export default function TransactionModal({
  isOpen,
  onClose,
  currentUser,
  defaultType,
  emergencyCurrent,
  accumulationCurrent,
  manualTransactions,
  savingsHistory,
  categoryBudgets = {},
  categoryTypes = {},
  saveTransactions,
  saveEmergencyCurrent,
  saveAccumulationCurrent,
  saveSavingsHistory
}: TransactionModalProps) {
  const { showToast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [modalTxType, setModalTxType] = useState<'income' | 'expense' | 'saving' | 'exchange'>('expense');
  const [modalDesc, setModalDesc] = useState('');
  const [modalAmount, setModalAmount] = useState('');
  const [modalCategory, setModalCategory] = useState('Ăn uống');
  const [modalDate, setModalDate] = useState('');
  const [modalSavingFund, setModalSavingFund] = useState<'emergency' | 'accumulation'>('emergency');
  const [modalSavingAction, setModalSavingAction] = useState<'deposit' | 'withdraw'>('deposit');
  const [isRecurring, setIsRecurring] = useState(false);
  const [incomeCategories, setIncomeCategories] = useState<string[]>(['Lương', 'Giáo dục', 'Đầu tư', 'Khác']);
  const [expenseCategories, setExpenseCategories] = useState<string[]>(['Ăn uống', 'Di chuyển', 'Shopping', 'Hóa đơn', 'Giải trí', 'Khác']);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('modal-open');
      document.documentElement.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
    }
    return () => {
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setModalTxType(defaultType);
      
      const budgetKeys = Object.keys(categoryBudgets);
      let incCats: string[] = [];
      let expCats: string[] = [];

      if (budgetKeys.length > 0) {
        const defaultIncomeNames = ['Lương', 'Giáo dục', 'Đầu tư', 'Gia Sư', 'Thu Nợ', 'Sai Số'];
        budgetKeys.forEach(cat => {
          if (cat.startsWith('__')) return;
          const type = categoryTypes[cat];
          const isInc = type ? type === 'income' : defaultIncomeNames.includes(cat);
          if (isInc) {
            incCats.push(cat);
          } else {
            expCats.push(cat);
          }
        });
        if (!incCats.includes('Khác')) incCats.push('Khác');
        if (!expCats.includes('Khác')) expCats.push('Khác');
      } else {
        incCats = ['Lương', 'Giáo dục', 'Đầu tư', 'Gia Sư', 'Khác'];
        expCats = ['Ăn uống', 'Di chuyển', 'Shopping', 'Hóa đơn', 'Giải trí', 'Xăng', 'Đi Chợ', 'Khác'];
      }

      setIncomeCategories(incCats);
      setExpenseCategories(expCats);

      if (defaultType === 'income') {
        setModalCategory(incCats[0] || 'Lương');
      } else if (defaultType === 'exchange') {
        setModalCategory('Trao đổi');
      } else {
        setModalCategory(expCats[0] || 'Ăn uống');
      }
      setModalDesc('');
      setModalAmount('');
      setModalDate(new Date().toISOString().split('T')[0]);
      setModalSavingFund('emergency');
      setModalSavingAction('deposit');
      setIsRecurring(false);
    }
  }, [isOpen, defaultType, currentUser, categoryBudgets, categoryTypes]);

  if (!isOpen || !mounted) return null;

  const handleSaveModalTx = (e: React.FormEvent) => {
    e.preventDefault();
    const userId = currentUser.id;
    const amt = Number(modalAmount);

    if (!amt || amt <= 0) {
      showToast('Vui lòng nhập số tiền hợp lệ lớn hơn 0.', 'error');
      return;
    }

    if (modalTxType === 'saving') {
      let currentVal = modalSavingFund === 'emergency' ? emergencyCurrent : accumulationCurrent;
      let newVal = currentVal;
      const isDeposit = modalSavingAction === 'deposit';
      const fundTitle = modalSavingFund === 'emergency' ? 'Quỹ Dự Phòng' : 'Quỹ Tích Lũy';
      
      if (isDeposit) {
        newVal += amt;
      } else {
        if (amt > currentVal) {
          showToast('Số dư quỹ hiện hành không đủ để thực hiện rút tiền.', 'error');
          return;
        }
        newVal -= amt;
      }

      if (modalSavingFund === 'emergency') {
        saveEmergencyCurrent(userId, newVal);
      } else {
        saveAccumulationCurrent(userId, newVal);
      }

      const newHist = {
        id: `sh-${Date.now()}`,
        fund: modalSavingFund,
        type: modalSavingAction,
        amount: amt,
        date: modalDate,
        note: isDeposit ? `Chuyển tiền vào ${fundTitle}` : `Rút tiền từ ${fundTitle}`
      };
      saveSavingsHistory(userId, [newHist, ...savingsHistory]);

      // Fund transfers are recorded as 'exchange' so they do not artificially distort income/expense
      const savingTx = {
        id: `tx-sh-${newHist.id}`,
        desc: isDeposit ? `Chuyển tiền vào ${fundTitle}` : `Rút tiền từ ${fundTitle}`,
        amount: amt,
        type: 'exchange' as const,
        category: 'Trao đổi',
        date: modalDate,
        isRecurring: false,
        is_recurring: false
      };
      saveTransactions(userId, [savingTx, ...manualTransactions]);
      showToast(
        isDeposit
          ? 'Đã chuyển tiền vào quỹ tiết kiệm và trừ thặng dư tháng!'
          : 'Đã rút tiền từ quỹ tiết kiệm về dòng tiền tháng!',
        'success'
      );
    } else {
      if (!modalDesc.trim()) {
        showToast('Vui lòng điền mô tả giao dịch.', 'error');
        return;
      }
      const newTx = {
        id: `tx-${Date.now()}`,
        desc: modalDesc.trim(),
        amount: amt,
        type: modalTxType,
        category: modalTxType === 'exchange' ? (modalCategory || 'Trao đổi') : modalCategory,
        date: modalDate,
        isRecurring: isRecurring,
        is_recurring: isRecurring
      };
      saveTransactions(userId, [newTx, ...manualTransactions]);
      showToast(
        modalTxType === 'exchange'
          ? 'Đã lưu giao dịch trao đổi (không tính thu/chi)!'
          : 'Đã lưu giao dịch tài chính mới!',
        'success'
      );
    }

    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/85 z-[99999] flex items-center justify-center p-4 overflow-hidden pointer-events-auto animate-mac-backdrop text-zinc-900 dark:text-zinc-100">
      <div 
        className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl w-full max-w-md p-6 relative shadow-2xl animate-mac-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="text-base font-semibold text-zinc-900 dark:text-white mb-5">Ghi nhận giao dịch</h3>

        {/* Tab switch inside modal */}
        <div className="relative flex bg-zinc-100 dark:bg-[#09090b] p-1 rounded-xl border border-zinc-200 dark:border-white/[0.18] text-xs shrink-0 font-medium select-none w-full mb-5">
          {/* Sliding pill background */}
          <div
            className={`absolute top-1 bottom-1 rounded-lg transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none ${
              modalTxType === 'expense'
                ? 'bg-rose-600'
                : modalTxType === 'income'
                ? 'bg-emerald-600'
                : modalTxType === 'saving'
                ? 'bg-indigo-600'
                : 'bg-sky-600'
            }`}
            style={{
              left: `calc( (100% / 4) * ${modalTxType === 'expense' ? 0 : modalTxType === 'income' ? 1 : modalTxType === 'saving' ? 2 : 3} + 4px )`,
              width: 'calc( (100% / 4) - 8px )',
            }}
          />
          <button
            type="button"
            onClick={() => {
              setModalTxType('expense');
              setModalCategory(expenseCategories[0] || 'Ăn uống');
            }}
            className={`relative z-10 flex-1 py-1.5 text-[11px] rounded-lg transition-colors cursor-pointer text-center ${
              modalTxType === 'expense' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Chi tiêu
          </button>
          <button
            type="button"
            onClick={() => {
              setModalTxType('income');
              setModalCategory(incomeCategories[0] || 'Lương');
            }}
            className={`relative z-10 flex-1 py-1.5 text-[11px] rounded-lg transition-colors cursor-pointer text-center ${
              modalTxType === 'income' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Thu nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setModalTxType('saving');
              setModalCategory('Khác');
            }}
            className={`relative z-10 flex-1 py-1.5 text-[11px] rounded-lg transition-colors cursor-pointer text-center ${
              modalTxType === 'saving' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Tiết kiệm
          </button>
          <button
            type="button"
            onClick={() => {
              setModalTxType('exchange');
              setModalCategory('Trao đổi');
            }}
            className={`relative z-10 flex-1 py-1.5 text-[11px] rounded-lg transition-colors cursor-pointer text-center ${
              modalTxType === 'exchange' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            Trao đổi
          </button>
        </div>

        <form onSubmit={handleSaveModalTx} className="space-y-4 text-left">
          {/* Row 1: Description Input (for income/expense) OR Saving Fund selection (for saving) */}
          <div className={modalTxType === 'saving' ? 'hidden' : 'block'}>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Mô tả</label>
              <input
                type="text"
                placeholder="Ví dụ: Ăn trưa, Nhận lương tháng..."
                value={modalDesc}
                onChange={(e) => setModalDesc(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600"
                required={modalTxType !== 'saving'}
              />
            </div>
          </div>

          <div className={modalTxType === 'saving' ? 'block' : 'hidden'}>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Quỹ tiết kiệm</label>
                <CustomSelect
                  value={modalSavingFund}
                  onChange={(val) => setModalSavingFund(val as any)}
                  options={[
                    { value: 'emergency', label: 'Quỹ Dự Phòng' },
                    { value: 'accumulation', label: 'Quỹ Tích Lũy' }
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Hành động</label>
                <CustomSelect
                  value={modalSavingAction}
                  onChange={(val) => setModalSavingAction(val as any)}
                  options={[
                    { value: 'deposit', label: 'Nạp tiền' },
                    { value: 'withdraw', label: 'Rút tiền' }
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Amount & Date Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Số tiền (đ)</label>
              <input
                type="text"
                placeholder="Nhập số tiền..."
                value={formatNumberDots(modalAmount)}
                onChange={(e) => setModalAmount(parseNumberDots(e.target.value) ? parseNumberDots(e.target.value).toString() : '')}
                className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600 tabular-nums"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Ngày ghi nhận</label>
              <CustomDatePicker
                value={modalDate}
                onChange={setModalDate}
              />
            </div>
          </div>

          {/* Row 3: Category dropdown (hidden for saving) */}
          <div className={modalTxType !== 'saving' ? 'block space-y-3' : 'hidden'}>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Danh mục</label>
              <CustomSelect
                value={modalCategory}
                onChange={setModalCategory}
                options={modalTxType === 'income' ? incomeCategories : modalTxType === 'exchange' ? ['Trao đổi', ...expenseCategories] : expenseCategories}
              />
            </div>

            {/* Recurring toggle */}
            <div 
              onClick={() => setIsRecurring(!isRecurring)} 
              className={`flex items-center justify-between p-3 rounded-xl border transition-colors cursor-pointer ${
                isRecurring 
                  ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-white' 
                  : 'bg-zinc-50 dark:bg-white/[0.02] border-zinc-200 dark:border-white/[0.18] text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-white/[0.32]'
              }`}
            >
              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200">Giao dịch cố định hằng tháng</span>
              <input 
                type="checkbox" 
                checked={isRecurring} 
                onChange={(e) => setIsRecurring(e.target.checked)} 
                className="h-4 w-4 accent-indigo-500 cursor-pointer shrink-0" 
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer mt-2"
          >
            Lưu giao dịch
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}
