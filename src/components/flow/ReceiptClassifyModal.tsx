import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, RotateCcw } from 'lucide-react';
import { formatVND, isHungTrangVcbTransfer, formatDateTimeVN } from '@/lib/utils';
import MaterialSymbol from '@/components/MaterialSymbol';
import CustomSelect from '@/components/CustomSelect';
import { useToast } from '@/context/ToastContext';
import { isDefaultTransferDetails } from './flow-constants';
import { cleanString } from '@/lib/constants/categories';

interface ReceiptClassifyModalProps {
  isOpen: boolean;
  receipt: any;
  onClose: () => void;
  incomeCats: Array<{ name: string; note?: string }>;
  expenseCats: Array<{ name: string; note?: string }>;
  onClassify: (
    receiptId: string,
    type: 'income' | 'expense' | 'saving' | 'exchange',
    category: string,
    createRule: boolean,
    matchField: string,
    matchValue: string,
    note?: string,
    isZeroPoint?: boolean
  ) => Promise<void> | void;
  onUnclassify?: (receiptId: string) => Promise<void> | void;
}

export const ReceiptClassifyModal: React.FC<ReceiptClassifyModalProps> = ({
  isOpen,
  receipt,
  onClose,
  incomeCats,
  expenseCats,
  onClassify,
  onUnclassify,
}) => {
  const { showToast } = useToast();
  const [selectedType, setSelectedType] = useState<'income' | 'expense' | 'saving' | 'exchange'>('expense');
  const [selectedCat, setSelectedCat] = useState<string>('Ăn uống');
  const [createRule, setCreateRule] = useState<boolean>(false);
  const [matchField, setMatchField] = useState<'credit_account' | 'sender_name' | 'remitter_name' | 'details' | 'remitter_beneficiary_details'>('details');
  const [matchValue, setMatchValue] = useState<string>('');
  const [receiptNote, setReceiptNote] = useState<string>('');
  const [isZeroPoint, setIsZeroPoint] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (receipt) {
      setIsZeroPoint(false);
      const isInternal = isHungTrangVcbTransfer(receipt);
      const initialType: 'income' | 'expense' | 'saving' | 'exchange' = 
        receipt.type || (isInternal ? 'exchange' : 'expense');
      
      setSelectedType(initialType);
      
      if (receipt.category) {
        setSelectedCat(receipt.category);
      } else if (initialType === 'exchange') {
        setSelectedCat('Trao đổi');
      } else if (initialType === 'income') {
        setSelectedCat(incomeCats[0]?.name || 'Lương');
      } else if (initialType === 'saving') {
        setSelectedCat('Tiết kiệm khẩn cấp');
      } else {
        setSelectedCat(expenseCats[0]?.name || 'Ăn uống');
      }

      setReceiptNote(receipt.note || '');
      setCreateRule(false);

      if (isInternal) {
        setMatchField('remitter_beneficiary_details');
        setMatchValue(receipt.details || '');
      } else if (receipt.details) {
        setMatchField('details');
        setMatchValue(receipt.details);
      } else if (receipt.credit_account) {
        setMatchField('credit_account');
        setMatchValue(receipt.credit_account);
      } else {
        setMatchField('sender_name');
        setMatchValue(receipt.sender_name || receipt.remitter_name || '');
      }
    }
  }, [receipt, incomeCats, expenseCats]);

  if (!isOpen || !receipt) return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/85 z-[99999] flex items-center justify-center p-4 text-zinc-900 dark:text-zinc-100">
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl w-full max-w-md p-6 relative shadow-2xl animate-mac-dropdown">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="text-base font-semibold text-zinc-900 dark:text-white mb-1">
          Phân loại biên lai
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
          {(receipt.sender_name || receipt.remitter_name || (receipt.debit_account?.includes('9981397845') ? 'PHAM THI THU TRANG' : 'BUI DUC HUNG'))} {'->'} {receipt.beneficiary_name || 'Vietcombank'}
        </p>

        <div className="bg-zinc-50 dark:bg-white/[0.02] p-3 rounded-xl border border-zinc-200 dark:border-white/[0.15] space-y-1.5 mb-4 text-xs tabular-nums">
          <div className="flex justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Số tiền</span>
            <span className="text-amber-400 font-semibold">{formatVND(receipt.amount)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-zinc-400 shrink-0">Nội dung</span>
            <span className="text-zinc-800 dark:text-zinc-200 truncate">{receipt.details}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Mã lệnh</span>
            <span className="text-zinc-700 dark:text-zinc-300 font-mono">{receipt.order_number}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Thời gian</span>
            <span className="text-zinc-800 dark:text-zinc-200">{formatDateTimeVN(receipt.trans_date)}</span>
          </div>
        </div>

        <div className="space-y-4 text-left">

          {/* Type selection with 4-way animated sliding tab toggle */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400 block">Loại giao dịch</label>
            <div className="relative flex bg-zinc-100 dark:bg-[#09090b] p-1 rounded-xl border border-zinc-200 dark:border-white/[0.18] text-xs shrink-0 font-medium select-none w-full">
              <div
                className={`absolute top-1 bottom-1 rounded-lg transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none ${
                  selectedType === 'expense'
                    ? 'bg-rose-600'
                    : selectedType === 'income'
                    ? 'bg-emerald-600'
                    : selectedType === 'saving'
                    ? 'bg-indigo-600'
                    : 'bg-sky-600'
                }`}
                style={{
                  left: `calc( (100% / 4) * ${selectedType === 'expense' ? 0 : selectedType === 'income' ? 1 : selectedType === 'saving' ? 2 : 3} + 4px )`,
                  width: 'calc( (100% / 4) - 8px )',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setSelectedType('expense');
                  if (!expenseCats.some(c => c.name === selectedCat)) {
                    setSelectedCat(expenseCats[0]?.name || 'Ăn uống');
                  }
                }}
                className={`flex-1 relative z-10 py-1.5 text-center text-[11px] rounded-lg transition-colors cursor-pointer ${
                  selectedType === 'expense' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                Chi tiêu
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedType('income');
                  if (!incomeCats.some(c => c.name === selectedCat)) {
                    setSelectedCat(incomeCats[0]?.name || 'Lương');
                  }
                }}
                className={`flex-1 relative z-10 py-1.5 text-center text-[11px] rounded-lg transition-colors cursor-pointer ${
                  selectedType === 'income' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                Thu nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedType('saving');
                  setSelectedCat('Tiết kiệm khẩn cấp');
                }}
                className={`flex-1 relative z-10 py-1.5 text-center text-[11px] rounded-lg transition-colors cursor-pointer ${
                  selectedType === 'saving' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                Tiết kiệm
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedType('exchange');
                  setSelectedCat('Trao đổi');
                }}
                className={`flex-1 relative z-10 py-1.5 text-center text-[11px] rounded-lg transition-colors cursor-pointer ${
                  selectedType === 'exchange' ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                Trao đổi
              </button>
            </div>
          </div>

          {/* Category selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400 block">Danh mục</label>
            {selectedType === 'exchange' ? (
              <div className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-sky-700 dark:text-sky-300 rounded-xl px-3.5 py-2.5">
                {isZeroPoint || selectedCat === 'Trao đổi (Reset)' ? 'Trao đổi (Reset)' : 'Trao đổi'}
              </div>
            ) : (
              <CustomSelect
                value={selectedCat}
                onChange={(val) => setSelectedCat(val)}
                options={
                  selectedType === 'saving'
                    ? [
                        { value: 'Tiết kiệm khẩn cấp', label: 'Tiết kiệm khẩn cấp' },
                        { value: 'Tích lũy dài hạn', label: 'Tích lũy dài hạn' },
                        { value: 'Tiết kiệm khác', label: 'Tiết kiệm khác' },
                      ]
                    : selectedType === 'income'
                    ? Array.from(new Map(incomeCats.map(cat => [cleanString(cat.name), cat])).values()).map(cat => ({
                        value: cat.name,
                        label: cat.name,
                      }))
                    : Array.from(new Map(expenseCats.map(cat => [cleanString(cat.name), cat])).values()).map(cat => ({
                        value: cat.name,
                        label: cat.name,
                      }))
                }
                placeholder="Chọn danh mục"
              />
            )}
            {selectedType === 'exchange' && (
              <div className="mt-2 p-3 bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.18] rounded-xl">
                <label className="flex items-center justify-between cursor-pointer select-none">
                  <span className="text-xs font-medium text-sky-300">
                    Trao đổi (Reset)
                  </span>
                  <input
                    type="checkbox"
                    checked={isZeroPoint}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setIsZeroPoint(val);
                      setSelectedCat(val ? 'Trao đổi (Reset)' : 'Trao đổi');
                    }}
                    className="w-4 h-4 accent-sky-500 rounded cursor-pointer"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Note input */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400 block">Ghi chú</label>
            <input
              type="text"
              value={receiptNote}
              onChange={(e) => setReceiptNote(e.target.value)}
              placeholder="Ghi chú tùy chọn..."
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600"
            />
          </div>

          {/* Auto-classification Rule Settings */}
          <div className="p-3 bg-zinc-50 dark:bg-white/[0.02] rounded-xl border border-zinc-200 dark:border-white/[0.15] space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="chkCreateRule"
                checked={createRule}
                onChange={(e) => setCreateRule(e.target.checked)}
                className="h-4 w-4 accent-indigo-500 rounded cursor-pointer"
              />
              <label htmlFor="chkCreateRule" className="text-xs font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer select-none">
                Tự động phân loại biên lai tương tự
              </label>
            </div>

            {createRule && (
              <div className="space-y-2 pt-1">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">Khớp theo trường</label>
                  <CustomSelect
                    value={matchField}
                    onChange={(val) => {
                      const f = val as any;
                      setMatchField(f);
                      if (f === 'credit_account') setMatchValue(receipt.credit_account || '');
                      else if (f === 'details' || f === 'remitter_beneficiary_details') setMatchValue(receipt.details || '');
                      else if (f === 'remitter_name') setMatchValue(receipt.remitter_name || '');
                    }}
                    options={[
                      { value: 'credit_account', label: 'Số tài khoản nhận (Credit Account Number)' },
                      { value: 'sender_name', label: 'Tên / STK Người gửi (Sender Name)' },
                      { value: 'remitter_beneficiary_details', label: 'BÙI ĐỨC HÙNG -> PHẠM THỊ THU TRANG (Khớp theo Nội dung)' },
                      { value: 'details', label: 'Nội dung chuyển tiền (Details of Payment)' },
                    ]}
                    placeholder="Chọn trường khớp"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">Từ khóa nhận diện</label>
                  <input
                    type="text"
                    value={matchValue}
                    onChange={(e) => setMatchValue(e.target.value)}
                    placeholder="Nhập từ khóa khớp..."
                    className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-2.5 pt-2">
            {(receipt.status === 'classified' || receipt.category) && onUnclassify && (
              <button
                type="button"
                disabled={isSaving}
                onClick={async () => {
                  if (onUnclassify && receipt) {
                    setIsSaving(true);
                    await onUnclassify(receipt.id);
                    setIsSaving(false);
                    onClose();
                  }
                }}
                className="px-3.5 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-medium text-xs rounded-xl transition-colors cursor-pointer text-center disabled:opacity-50 flex items-center justify-center gap-1.5 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Bỏ phân loại</span>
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
              disabled={isSaving}
              onClick={async () => {
                if (onClassify && receipt) {
                  setIsSaving(true);
                  const isDefaultMatch = (matchField === 'details' || matchField === 'remitter_beneficiary_details') && isDefaultTransferDetails(matchValue);
                  const willCreateRule = createRule && !isDefaultMatch;

                  if (createRule && isDefaultMatch) {
                    showToast('Không tạo quy tắc tự động cho nội dung mặc định!', 'info');
                  }

                  await onClassify(
                    receipt.id,
                    selectedType,
                    selectedCat,
                    willCreateRule,
                    matchField,
                    matchValue,
                    receiptNote,
                    selectedType === 'exchange' && isZeroPoint
                  );
                  setIsSaving(false);
                  onClose();
                }
              }}
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer text-center disabled:opacity-50"
            >
              {isSaving ? 'Đang lưu...' : 'Lưu phân loại'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ReceiptClassifyModal;
