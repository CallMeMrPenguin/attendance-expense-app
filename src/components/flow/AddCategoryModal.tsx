import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles } from 'lucide-react';
import { formatNumberDots, parseNumberDots } from '@/lib/utils';
import { CategoryIcon } from './flow-constants';
import IconPickerPopover from './IconPickerPopover';

interface AddCategoryModalProps {
  isOpen: boolean;
  type: 'income' | 'expense' | null;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    type: 'income' | 'expense';
    budget: number;
    keywords: string;
    icon: string;
    note: string;
  }) => void;
}

export const AddCategoryModal: React.FC<AddCategoryModalProps> = ({
  isOpen,
  type,
  onClose,
  onSubmit,
}) => {
  const [newCatName, setNewCatName] = useState('');
  const [newCatBudget, setNewCatBudget] = useState('');
  const [newCatKeywords, setNewCatKeywords] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('');
  const [newCatNote, setNewCatNote] = useState('');
  const [showIconPicker, setShowIconPicker] = useState(false);

  if (!isOpen || !type) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const cleanBudget = parseNumberDots(newCatBudget) || 0;
    onSubmit({
      name: newCatName.trim(),
      type,
      budget: cleanBudget,
      keywords: newCatKeywords.trim(),
      icon: newCatIcon.trim(),
      note: newCatNote.trim(),
    });
    setNewCatName('');
    setNewCatBudget('');
    setNewCatKeywords('');
    setNewCatIcon('');
    setNewCatNote('');
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 bg-black/85 z-[99999] flex items-center justify-center p-4 text-zinc-900 dark:text-zinc-100">
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl w-full max-w-md p-6 relative shadow-2xl animate-mac-dropdown">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="text-base font-semibold text-zinc-900 dark:text-white mb-5">
          Thêm danh mục {type === 'income' ? 'thu nhập' : 'chi tiêu'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Tên danh mục *</label>
            <input
              type="text"
              placeholder="Ví dụ: Thưởng dự án, Tiền điện..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600"
              required
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Ghi chú phụ</label>
            <input
              type="text"
              placeholder="Mô tả ngắn..."
              value={newCatNote}
              onChange={(e) => setNewCatNote(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              {type === 'income' ? 'Mục tiêu tháng (VND)' : 'Hạn mức tháng (VND)'}
            </label>
            <input
              type="text"
              placeholder="0"
              value={newCatBudget}
              onChange={(e) => setNewCatBudget(formatNumberDots(parseNumberDots(e.target.value)))}
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Từ khóa tự động (phân cách bằng dấu phẩy)</label>
            <input
              type="text"
              placeholder="xang, grab, an uong..."
              value={newCatKeywords}
              onChange={(e) => setNewCatKeywords(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-400 block">Biểu tượng</label>
              <button
                type="button"
                onClick={() => setShowIconPicker(true)}
                className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Sparkles className="h-3 w-3" />
                <span>Chọn icon</span>
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Tên icon..."
                value={newCatIcon || ''}
                onChange={(e) => setNewCatIcon(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600"
              />
              <button
                type="button"
                onClick={() => setShowIconPicker(true)}
                className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-white/[0.04] border border-zinc-300 dark:border-white/[0.22] hover:border-zinc-400 dark:hover:border-white/[0.34] flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 transition-colors cursor-pointer"
                title="Chọn icon"
              >
                <CategoryIcon iconName={newCatIcon} className="h-5 w-5" />
              </button>
            </div>
          </div>

          {showIconPicker && (
            <IconPickerPopover
              selectedIcon={newCatIcon}
              onSelect={(icon) => setNewCatIcon(icon)}
              onClose={() => setShowIconPicker(false)}
            />
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.05] dark:hover:bg-white/[0.08] text-zinc-700 dark:text-zinc-300 font-medium text-xs rounded-xl transition-colors cursor-pointer text-center"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer text-center"
            >
              Tạo danh mục
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default AddCategoryModal;
