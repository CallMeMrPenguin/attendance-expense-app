import React, { useState } from 'react';
import { useToast } from '@/context/ToastContext';
import { UserCircle, Settings, FileText } from 'lucide-react';
import ConfirmModal from './ConfirmModal';

interface SettingsTabProps {
  currentUser: {
    id: string;
    username: string;
    role: string;
    teacherName: string;
  };
  manualTransactions: any[];
  emergencyCurrent: number;
  emergencyTarget: number;
  accumulationCurrent: number;
  accumulationTarget: number;
  savingsHistory: any[];
  categoryBudgets: Record<string, number>;
  isSidebarPinned?: boolean;
  setIsSidebarPinned?: (pinned: boolean) => void;
  
  // Setters/savers to update parent state
  saveTransactions: (userId: string, data: any[]) => void;
  saveEmergencyCurrent: (userId: string, val: number) => void;
  saveEmergencyTarget: (userId: string, val: number) => void;
  saveAccumulationCurrent: (userId: string, val: number) => void;
  saveAccumulationTarget: (userId: string, val: number) => void;
  saveSavingsHistory: (userId: string, data: any[]) => void;
  saveBudgets: (userId: string, budgets: Record<string, number>, keywords?: Record<string, string>) => void;
  
  // Local state update callbacks
  setManualTransactions: React.Dispatch<React.SetStateAction<any[]>>;
  setEmergencyCurrent: React.Dispatch<React.SetStateAction<number>>;
  setEmergencyTarget: React.Dispatch<React.SetStateAction<number>>;
  setAccumulationCurrent: React.Dispatch<React.SetStateAction<number>>;
  setAccumulationTarget: React.Dispatch<React.SetStateAction<number>>;
  setSavingsHistory: React.Dispatch<React.SetStateAction<any[]>>;
  setCategoryBudgets: React.Dispatch<React.SetStateAction<Record<string, number>>>;

  setPasswordModalOpen: (open: boolean) => void;
  handleLogout: () => Promise<void>;
}

import { Pin, Sun, Moon } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';

export default function SettingsTab({
  currentUser,
  manualTransactions,
  emergencyCurrent,
  emergencyTarget,
  accumulationCurrent,
  accumulationTarget,
  savingsHistory,
  categoryBudgets,
  isSidebarPinned = true,
  setIsSidebarPinned,
  
  saveTransactions,
  saveEmergencyCurrent,
  saveEmergencyTarget,
  saveAccumulationCurrent,
  saveAccumulationTarget,
  saveSavingsHistory,
  saveBudgets,
  setManualTransactions,
  setEmergencyCurrent,
  setEmergencyTarget,
  setAccumulationCurrent,
  setAccumulationTarget,
  setSavingsHistory,
  setCategoryBudgets,
  setPasswordModalOpen,
  handleLogout
}: SettingsTabProps) {
  const { showToast } = useToast();
  const { theme, setTheme } = useTheme();
  const [importStr, setImportStr] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleExportData = () => {
    const data = {
      transactions: manualTransactions,
      emergency: { current: emergencyCurrent, target: emergencyTarget },
      accumulation: { current: accumulationCurrent, target: accumulationTarget },
      history: savingsHistory,
      budgets: categoryBudgets
    };
    const jsonStr = JSON.stringify(data, null, 2);
    navigator.clipboard.writeText(jsonStr);
    showToast('Đã sao chép chuỗi sao lưu vào Clipboard!', 'success');
  };

  const handleImportData = () => {
    const userId = currentUser.id;
    try {
      const parsed = JSON.parse(importStr);
      if (parsed.transactions) {
        saveTransactions(userId, parsed.transactions);
        setManualTransactions(parsed.transactions);
      }
      if (parsed.emergency) {
        saveEmergencyCurrent(userId, parsed.emergency.current);
        setEmergencyCurrent(parsed.emergency.current);
        saveEmergencyTarget(userId, parsed.emergency.target);
        setEmergencyTarget(parsed.emergency.target);
      }
      if (parsed.accumulation) {
        saveAccumulationCurrent(userId, parsed.accumulation.current);
        setAccumulationCurrent(parsed.accumulation.current);
        saveAccumulationTarget(userId, parsed.accumulation.target);
        setAccumulationTarget(parsed.accumulation.target);
      }
      if (parsed.history) {
        saveSavingsHistory(userId, parsed.history);
        setSavingsHistory(parsed.history);
      }
      if (parsed.budgets) {
        saveBudgets(userId, parsed.budgets);
        setCategoryBudgets(parsed.budgets);
      }
      showToast('Khôi phục dữ liệu sao lưu thành công!', 'success');
      setImportStr('');
    } catch (err) {
      showToast('Cú pháp chuỗi khôi phục lỗi. Hãy kiểm tra lại định dạng JSON.', 'error');
    }
  };

  const executeResetData = () => {
    const userId = currentUser.id;
    const defaultBudgets = {
      'Lương': 15000000,
      'Giáo dục': 10000000,
      'Đầu tư': 5000000,
      'Khác': 1000000,
      'Ăn uống': 4000000,
      'Di chuyển': 1500000,
      'Shopping': 3000000,
      'Hóa đơn': 3000000,
      'Giải trí': 2000000
    };

    saveTransactions(userId, []);
    saveEmergencyCurrent(userId, 0);
    saveEmergencyTarget(userId, 30000000);
    saveAccumulationCurrent(userId, 0);
    saveAccumulationTarget(userId, 150000000);
    saveSavingsHistory(userId, []);
    saveBudgets(userId, defaultBudgets);

    setManualTransactions([]);
    setEmergencyCurrent(0);
    setEmergencyTarget(30000000);
    setAccumulationCurrent(0);
    setAccumulationTarget(150000000);
    setSavingsHistory([]);
    setCategoryBudgets(defaultBudgets);
    showToast('Đã đặt lại dữ liệu tài chính về mặc định!', 'info');
    setResetConfirmOpen(false);
  };

  return (
    <div className="space-y-6 animate-mac-dropdown text-left">
      <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">Cài đặt</h2>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Theme Selector Card */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-indigo-500 shrink-0" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500 shrink-0" />
            )}
            <div>
              <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 block">Chế độ hiển thị</span>
              <span className="text-xs text-zinc-500">Chuyển giữa nền Sáng và Tối</span>
            </div>
          </div>

          <div className="relative flex bg-zinc-200/70 dark:bg-[#09090b] p-1 rounded-xl border border-zinc-200 dark:border-white/[0.18] text-xs font-medium select-none w-36 shrink-0">
            <div
              className="absolute top-1 bottom-1 rounded-lg bg-white shadow-sm dark:bg-[#27272a] dark:shadow-none transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none"
              style={{
                left: theme === 'light' ? '4px' : 'calc(50% + 1px)',
                width: 'calc(50% - 4px)',
              }}
            />
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`relative z-10 flex-1 py-1 text-center cursor-pointer transition-colors ${
                theme === 'light' ? 'text-zinc-900 font-semibold' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              Sáng
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`relative z-10 flex-1 py-1 text-center cursor-pointer transition-colors ${
                theme === 'dark' ? 'text-white font-semibold' : 'text-zinc-500'
              }`}
            >
              Tối
            </button>
          </div>
        </div>

        {/* Sidebar Pin Setting */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Pin className="h-4 w-4 text-zinc-500 dark:text-zinc-400 shrink-0" />
            <div>
              <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 block">Ghim thanh điều hướng</span>
              <span className="text-xs text-zinc-500">Giữ sidebar luôn mở rộng</span>
            </div>
          </div>

          <button
            onClick={() => {
              if (setIsSidebarPinned) {
                setIsSidebarPinned(!isSidebarPinned);
                showToast(!isSidebarPinned ? 'Đã mở rộng thanh điều hướng' : 'Đã thu gọn thanh điều hướng', 'info');
              }
            }}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
              isSidebarPinned ? 'bg-indigo-600' : 'bg-zinc-300 dark:bg-zinc-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isSidebarPinned ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Account Profile Card */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl space-y-4">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Tài khoản</h3>

          <div className="divide-y divide-zinc-200 dark:divide-white/[0.14] text-xs">
            <div className="flex justify-between py-2.5">
              <span className="text-zinc-500 dark:text-zinc-400">Tên người dùng</span>
              <span className="text-zinc-900 dark:text-zinc-100 font-semibold">{currentUser.username}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-zinc-500 dark:text-zinc-400">Vai trò</span>
              <span className="text-zinc-800 dark:text-zinc-200 font-semibold">{currentUser.role === 'admin' ? 'Quản trị' : 'Giáo viên'}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-zinc-500 dark:text-zinc-400">Giáo viên đồng bộ</span>
              <span className="text-zinc-900 dark:text-zinc-100 font-semibold">{currentUser.teacherName}</span>
            </div>
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              onClick={() => setPasswordModalOpen(true)}
              className="flex-1 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-200 font-semibold text-xs rounded-xl transition-colors cursor-pointer text-center"
            >
              Đổi mật khẩu
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-semibold text-xs rounded-xl transition-colors cursor-pointer text-center"
            >
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Delete data card */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Đặt lại dữ liệu tài chính</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Xóa toàn bộ giao dịch dòng tiền và số dư tiết kiệm. Lịch dạy vẫn được giữ nguyên.
            </p>
          </div>
          <button
            onClick={() => setResetConfirmOpen(true)}
            className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Xóa dữ liệu tài chính
          </button>
        </div>

        {/* Backup Restores */}
        <div className="p-5 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] rounded-2xl space-y-4 xl:col-span-2">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Sao lưu & khôi phục (JSON)</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 block">Dữ liệu hiện tại</label>
              <textarea
                readOnly
                value={JSON.stringify({
                  transactions: manualTransactions,
                  emergency: { current: emergencyCurrent, target: emergencyTarget },
                  history: savingsHistory,
                  budgets: categoryBudgets
                }, null, 2)}
                className="w-full h-32 bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-white/[0.18] rounded-xl p-3 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 focus:outline-none scrollbar-thin resize-none"
              />
              <button
                type="button"
                onClick={handleExportData}
                className="w-full py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-200 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Sao chép JSON
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-zinc-500 dark:text-zinc-400 block">Khôi phục từ chuỗi JSON</label>
              <textarea
                value={importStr}
                onChange={(e) => setImportStr(e.target.value)}
                placeholder="Dán chuỗi JSON vào đây..."
                className="w-full h-32 bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-white/[0.18] rounded-xl p-3 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-indigo-500 scrollbar-thin resize-none"
              />
              <button
                type="button"
                onClick={handleImportData}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Khôi phục
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirm Data Reset Modal */}
      {resetConfirmOpen && (
        <ConfirmModal
          isOpen={resetConfirmOpen}
          title="Xóa Toàn Bộ Dữ Liệu"
          message="CẢNH BÁO: Xóa bỏ vĩnh viễn toàn bộ giao dịch dòng tiền và tiết kiệm? Hành động này không thể hoàn tác."
          confirmLabel="Xóa Vĩnh Viễn"
          cancelLabel="Hủy Bỏ"
          variant="danger"
          onConfirm={executeResetData}
          onClose={() => setResetConfirmOpen(false)}
        />
      )}
    </div>
  );
}
