import React, { useState, useEffect, useRef } from 'react';
import { 
  Wallet, 
  Plus, 
  LayoutDashboard, 
  PiggyBank, 
  Calendar as CalendarIcon, 
  Settings, 
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Key,
  Sun,
  Moon
} from 'lucide-react';

import MaterialSymbol from './MaterialSymbol';
import { SyncStatusBadge } from './sync/SyncStatusBadge';
import { useTheme } from '@/context/ThemeContext';

interface SidebarProps {
  activeTab: 'dashboard' | 'flow' | 'saving' | 'schedule' | 'settings';
  setActiveTab: (tab: 'dashboard' | 'flow' | 'saving' | 'schedule' | 'settings') => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  currentUser: {
    username: string;
    teacherName: string;
    role: 'admin' | 'teacher' | 'user';
  };
  handleLogout: () => Promise<void>;
  handleOpenTxModal: (type: 'income' | 'expense' | 'saving' | 'exchange') => void;
  isMobile?: boolean;
  onChangePassword?: () => void;
  collapsed?: boolean;
  setCollapsed?: (val: boolean) => void;
  onToggleCollapse?: () => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  mobileMenuOpen,
  setMobileMenuOpen,
  currentUser,
  handleLogout,
  handleOpenTxModal,
  isMobile = false,
  onChangePassword,
  collapsed = false,
  setCollapsed,
  onToggleCollapse
}: SidebarProps) {
  const tabs = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, materialIcon: null },
    { id: 'flow', label: 'Dòng tiền', icon: null, materialIcon: 'currency_exchange' },
    { id: 'saving', label: 'Tiết kiệm', icon: PiggyBank, materialIcon: null },
    { id: 'schedule', label: 'Lịch trình', icon: CalendarIcon, materialIcon: null },
    { id: 'settings', label: 'Cài đặt', icon: Settings, materialIcon: null },
  ] as const;

  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const { isDark, toggleTheme } = useTheme();

  // Close profile popover when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  return (
    <div className="flex flex-col h-full select-none text-left relative">
      {/* Brand Header */}
      <div className={`flex items-center py-2 mb-4 transition-all duration-300 ${collapsed ? 'flex-col gap-2 px-0 justify-center' : 'px-1.5 gap-2.5 justify-between'}`}>
        <div className={`flex items-center min-w-0 ${collapsed ? 'justify-center' : 'gap-2.5'}`}>
          <div className={`bg-indigo-50 border border-indigo-200/80 dark:bg-[#181920] dark:border-white/[0.22] rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 transition-all ${
            collapsed ? 'h-9 w-9' : 'h-10 w-10'
          }`}>
            <Wallet className={`transition-all ${collapsed ? 'h-4.5 w-4.5' : 'h-5 w-5'}`} />
          </div>
          {!collapsed && (
            <div className="flex flex-col min-w-0 whitespace-nowrap">
              <span className="font-bold text-sm tracking-tight text-zinc-900 dark:text-zinc-100 leading-none">Finance</span>
              <span className="font-medium text-[11px] text-zinc-500 mt-1 leading-none">Lịch dạy & Thu chi</span>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
            title="Đóng thanh điều hướng"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (onToggleCollapse) {
                onToggleCollapse();
              } else {
                setCollapsed?.(!collapsed);
              }
            }}
            className={`flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0 ${
              collapsed ? 'w-9 h-8' : 'p-1.5'
            }`}
            title={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Primary Add CTA */}
      {currentUser.role === 'admin' && (
        <button
          onClick={() => handleOpenTxModal('expense')}
          className={`mb-5 flex items-center justify-center bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-colors cursor-pointer select-none shrink-0 ${
            collapsed ? 'w-10 h-10 p-0 mx-auto' : 'w-full py-2.5 text-xs gap-2'
          }`}
          title="Thêm giao dịch"
        >
          <Plus className="h-4 w-4" />
          <span className={`transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
            collapsed ? 'w-0 opacity-0 max-w-0' : 'w-auto opacity-100 max-w-40'
          }`}>
            Thêm giao dịch
          </span>
        </button>
      )}

      {/* Navigation list */}
      <nav className="flex flex-col gap-1 flex-1">
        {(currentUser.role === 'admin' ? tabs : tabs.filter(t => t.id === 'schedule')).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (isMobile) setMobileMenuOpen(false);
              }}
              className={`group flex items-center rounded-xl text-[13px] font-medium transition-colors cursor-pointer text-left ${
                collapsed ? 'justify-center p-2.5' : 'px-3 py-2.5 gap-3'
              } ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 font-semibold dark:bg-white/[0.08] dark:text-white'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.04] dark:hover:text-zinc-200'
              }`}
              title={tab.label}
            >
              {tab.materialIcon ? (
                <MaterialSymbol
                  icon={tab.materialIcon}
                  size={18}
                  className={`shrink-0 transition-colors ${
                    isActive
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-300'
                  }`}
                />
              ) : Icon ? (
                <Icon className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-zinc-500 group-hover:text-zinc-700 dark:group-hover:text-zinc-300'
                }`} />
              ) : null}
              <span className={`transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
                collapsed ? 'w-0 opacity-0 max-w-0 pointer-events-none' : 'w-auto opacity-100 max-w-40'
              }`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Light / Dark Theme Toggle */}
      <div className="pt-2">
        <button
          type="button"
          onClick={toggleTheme}
          className={`w-full flex items-center rounded-xl text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100 transition-colors cursor-pointer ${
            collapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
          }`}
          title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
        >
          <span className="flex items-center gap-2.5">
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-600 shrink-0" />
            )}
            <span className={`transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
              collapsed ? 'w-0 opacity-0 max-w-0 pointer-events-none' : 'w-auto opacity-100 max-w-36'
            }`}>
              {isDark ? 'Giao diện tối' : 'Giao diện sáng'}
            </span>
          </span>
        </button>
      </div>

      {/* Real-time Bidirectional Sync Status Badge */}
      <div className={`pt-2 ${collapsed ? 'flex justify-center' : 'px-0.5'}`}>
        <SyncStatusBadge collapsed={collapsed} />
      </div>

      {/* User profile section with popup dropdown menu */}
      <div className="pt-2 flex flex-col shrink-0 relative" ref={profileRef}>
        <button
          onClick={() => setProfileOpen(!profileOpen)}
          className={`flex items-center py-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-white/[0.04] transition-colors text-left w-full cursor-pointer ${collapsed ? 'justify-center px-0' : 'gap-2.5 px-2'}`}
          title={currentUser.teacherName === 'ADMIN' ? 'Hùng' : currentUser.teacherName}
        >
          <div className="h-8 w-8 bg-zinc-100 border border-zinc-200 dark:bg-[#181920] dark:border-white/[0.22] rounded-lg flex items-center justify-center text-zinc-800 dark:text-zinc-200 font-semibold text-xs shrink-0">
            {(currentUser.teacherName === 'ADMIN' ? 'H' : currentUser.teacherName.charAt(0)).toUpperCase()}
          </div>
          <div className={`flex flex-col min-w-0 transition-all duration-300 ease-in-out overflow-hidden whitespace-nowrap ${
            collapsed ? 'w-0 opacity-0 max-w-0 pointer-events-none' : 'w-auto opacity-100 max-w-40 ml-0.5'
          }`}>
            <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate leading-tight">
              {currentUser.teacherName === 'ADMIN' ? 'Hùng' : currentUser.teacherName}
            </span>
            <span className="text-[11px] font-medium text-zinc-500 leading-none mt-0.5">
              {currentUser.role === 'admin' ? 'Quản trị' : 'Giáo viên'}
            </span>
          </div>
        </button>

        {/* Profile Popover Menu */}
        {profileOpen && (
          <div className={`absolute z-[250] bg-white dark:bg-[#14151a] border border-zinc-200 dark:border-white/[0.22] rounded-xl shadow-2xl p-1.5 animate-mac-dropdown transition-all ${
            collapsed
              ? 'left-full bottom-2 ml-3 w-44 origin-left'
              : 'bottom-full left-0 mb-2 w-full origin-bottom'
          }`}>
            {!collapsed && (
              <div className="px-3 py-2 select-none mb-1 text-left">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">{currentUser.username}</p>
              </div>
            )}

            <button
              onClick={() => { onChangePassword?.(); setProfileOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white rounded-lg transition-colors cursor-pointer text-left"
            >
              <Key className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
              <span>Đổi mật khẩu</span>
            </button>

            <button
              onClick={() => { handleLogout(); setProfileOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer text-left mt-0.5"
            >
              <LogOut className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>Đăng xuất</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
