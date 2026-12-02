import React from 'react';
import { Menu, Users, Wallet, Sun, Moon } from 'lucide-react';
import { UserProfile } from '@/types/auth';
import { SyncStatusBadge } from '@/components/sync/SyncStatusBadge';
import { useTheme } from '@/context/ThemeContext';

interface MobileHeaderProps {
  onOpenMobileMenu: () => void;
  pendingSavesCount: number;
  currentUser: UserProfile;
  activeTab: string;
  onOpenTeachersModal: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  onOpenMobileMenu,
  pendingSavesCount,
  currentUser,
  activeTab,
  onOpenTeachersModal
}) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="lg:hidden h-14 border-b border-zinc-200 dark:border-white/[0.18] bg-white dark:bg-[#0d0e12] flex items-center justify-between px-4 sm:px-6 sticky top-0 z-40 shrink-0">
      <div className="flex items-center gap-3">
        {/* Hamburger for mobile */}
        <button
          onClick={onOpenMobileMenu}
          className="p-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-zinc-200 dark:border-white/[0.22] rounded-xl text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
          title="Mở menu"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 bg-indigo-50 border border-indigo-200 dark:bg-[#181920] dark:border-white/[0.22] rounded-lg flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Wallet className="h-4 w-4" />
          </div>
          <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100 leading-none">Finance</span>
        </div>
      </div>

      <div className="flex items-center gap-2 relative">
        <button
          type="button"
          onClick={toggleTheme}
          className="p-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-[#15171d] dark:hover:bg-[#1c1e26] border border-zinc-200 dark:border-white/[0.18] transition-colors cursor-pointer"
          title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
        </button>

        <SyncStatusBadge />

        {pendingSavesCount > 0 && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-zinc-100 dark:bg-[#181920] border border-zinc-200 dark:border-white/[0.22] text-amber-600 dark:text-amber-400 rounded-lg text-[11px] font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-400" />
            <span>Đang lưu ({pendingSavesCount})</span>
          </div>
        )}

        {/* Quick Scheduler Manage (Admin only & Schedule view) */}
        {currentUser.role === 'admin' && activeTab === 'schedule' && (
          <button
            onClick={onOpenTeachersModal}
            title="Quản lý danh sách giáo viên"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 dark:bg-[#181920] border border-zinc-200 dark:border-white/[0.22] hover:border-zinc-300 dark:hover:border-white/[0.34] text-zinc-800 dark:text-zinc-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <Users className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
            <span className="hidden sm:inline">Giáo viên</span>
          </button>
        )}
      </div>
    </header>
  );
};

export default MobileHeader;
