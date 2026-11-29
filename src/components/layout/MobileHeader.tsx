import React from 'react';
import { Menu, Users, Wallet } from 'lucide-react';
import { UserProfile } from '@/types/auth';
import { SyncStatusBadge } from '@/components/sync/SyncStatusBadge';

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
  return (
    <header className="lg:hidden h-14 border-b border-white/[0.07] bg-[#0d0e12] flex items-center justify-between px-4 sm:px-6 sticky top-0 z-40 shrink-0">
      <div className="flex items-center gap-3">
        {/* Hamburger for mobile */}
        <button
          onClick={onOpenMobileMenu}
          className="p-2 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 rounded-xl text-zinc-300 hover:text-white transition-colors cursor-pointer shrink-0"
          title="Mở menu"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 bg-[#181920] border border-white/10 rounded-lg flex items-center justify-center text-indigo-400 shrink-0">
            <Wallet className="h-4 w-4" />
          </div>
          <span className="font-bold text-sm text-zinc-100 leading-none">Finance</span>
        </div>
      </div>

      <div className="flex items-center gap-2 relative">
        <SyncStatusBadge />

        {pendingSavesCount > 0 && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#181920] border border-white/10 text-amber-400 rounded-lg text-[11px] font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            <span>Đang lưu ({pendingSavesCount})</span>
          </div>
        )}

        {/* Quick Scheduler Manage (Admin only & Schedule view) */}
        {currentUser.role === 'admin' && activeTab === 'schedule' && (
          <button
            onClick={onOpenTeachersModal}
            title="Quản lý danh sách giáo viên"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#181920] border border-white/10 hover:border-white/20 text-zinc-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <Users className="h-3.5 w-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Giáo viên</span>
          </button>
        )}
      </div>
    </header>
  );
};

export default MobileHeader;
