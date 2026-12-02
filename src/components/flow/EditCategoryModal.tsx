import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, Sparkles } from 'lucide-react';
import { formatNumberDots, parseNumberDots } from '@/lib/utils';
import { CategoryIcon } from './flow-constants';
import IconPickerPopover from './IconPickerPopover';

interface EditCategoryModalProps {
  isOpen: boolean;
  category: any;
  onClose: () => void;
  onSave: (cat: any) => void;
  onDelete: (type: 'income' | 'expense', index: number, name: string) => void;
}

export const EditCategoryModal: React.FC<EditCategoryModalProps> = ({
  isOpen,
  category,
  onClose,
  onSave,
  onDelete,
}) => {
  const [editingCat, setEditingCat] = useState<any>(null);
  const [showIconPicker, setShowIconPicker] = useState(false);

  useEffect(() => {
    if (category) {
      setEditingCat({ ...category });
    }
  }, [category]);

  if (!isOpen || !editingCat) return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/85 z-[99999] flex items-center justify-center p-4 text-zinc-900 dark:text-zinc-100">
      <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl w-full max-w-md p-6 relative shadow-2xl animate-mac-dropdown">
        <h3 className="text-base font-semibold text-zinc-900 dark:text-white mb-5">
          Sửa danh mục ({editingCat.type === 'income' ? 'Thu nhập' : 'Chi tiêu'})
        </h3>

        <div className="space-y-4 text-left">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Tên danh mục</label>
            <input
              type="text"
              value={editingCat.name || ''}
              onChange={(e) => setEditingCat((prev: any) => prev ? { ...prev, name: e.target.value } : null)}
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Ghi chú phụ</label>
            <input
              type="text"
              value={editingCat.note || ''}
              onChange={(e) => setEditingCat((prev: any) => prev ? { ...prev, note: e.target.value } : null)}
              placeholder="Ví dụ: Điện, nước, internet..."
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              {editingCat.type === 'income' ? 'Mục tiêu (đ)' : 'Hạn mức (đ)'}
            </label>
            <input
              type="text"
              value={formatNumberDots(editingCat.budget || 0)}
              onChange={(e) => setEditingCat((prev: any) => prev ? { ...prev, budget: parseNumberDots(e.target.value) } : null)}
              className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Từ khóa tự động (phân cách bằng dấu phẩy)</label>
            <input
              type="text"
              value={editingCat.keywords || ''}
              onChange={(e) => setEditingCat((prev: any) => prev ? { ...prev, keywords: e.target.value } : null)}
              placeholder="xang, grab, an uong..."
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
                value={editingCat.icon || ''}
                onChange={(e) => setEditingCat((prev: any) => prev ? { ...prev, icon: e.target.value } : null)}
                className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] text-xs font-medium text-zinc-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-indigo-500 placeholder-zinc-400 dark:placeholder-zinc-600"
              />
              <button
                type="button"
                onClick={() => setShowIconPicker(true)}
                className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-white/[0.04] border border-zinc-300 dark:border-white/[0.22] hover:border-zinc-400 dark:hover:border-white/[0.34] flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 transition-colors cursor-pointer"
                title="Chọn icon"
              >
                <CategoryIcon iconName={editingCat.icon} className="h-5 w-5" />
              </button>
            </div>
          </div>

          {showIconPicker && (
            <IconPickerPopover
              selectedIcon={editingCat.icon || ''}
              onSelect={(icon) => setEditingCat((prev: any) => prev ? { ...prev, icon } : null)}
              onClose={() => setShowIconPicker(false)}
            />
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onDelete(editingCat.type, editingCat.index, editingCat.name)}
              className="px-3.5 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-medium text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
              title="Xóa danh mục"
            >
              <Trash2 className="h-4 w-4" />
              <span>Xóa</span>
            </button>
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
                onSave(editingCat);
                onClose();
              }}
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer text-center"
            >
              Cập nhật
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default EditCategoryModal;
