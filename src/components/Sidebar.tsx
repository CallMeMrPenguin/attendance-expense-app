'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Wallet,
  Plus,
  LayoutDashboard,
  PiggyBank,
  Calendar as CalendarIcon,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  Key,
  Sun,
  Moon,
} from 'lucide-react';

import MaterialSymbol from './MaterialSymbol';
import { SyncStatusBadge } from './sync/SyncStatusBadge';
import { useTheme } from '@/context/ThemeContext';
import { Dock, DockItem, DockIcon, DockLabel } from './ui/dock';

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
  setMobileMenuOpen,
  currentUser,
  handleLogout,
  handleOpenTxModal,
  isMobile = false,
  onChangePassword,
  collapsed = false,
  setCollapsed,
  onToggleCollapse,
}: SidebarProps) {
  const tabs = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, materialIcon: null },
    { id: 'flow', label: 'Dòng tiền', icon: null, materialIcon: 'currency_exchange' },
    { id: 'saving', label: 'Tiết kiệm', icon: PiggyBank, materialIcon: null },
    { id: 'schedule', label: 'Lịch trình', icon: CalendarIcon, materialIcon: null },
    { id: 'settings', label: 'Cài đặt', icon: Settings, materialIcon: null },
  ] as const;

  const visibleTabs =
    currentUser.role === 'admin' ? tabs : tabs.filter((t) => t.id === 'schedule');
  const displayName =
    currentUser.teacherName === 'ADMIN' ? 'Hùng' : currentUser.teacherName;
  const isExpanded = isMobile || !collapsed;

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

  const handleToggle = () => {
    if (onToggleCollapse) {
      onToggleCollapse();
    } else {
      setCollapsed?.(!collapsed);
    }
  };

  return (
    <div className="flex flex-col h-full w-full select-none text-left relative">
      {/* Floating Edge Collapse / Expand Pill (Desktop Only — matches Center Manager) */}
      {!isMobile && (
        <button
          type="button"
          onClick={handleToggle}
          className="absolute -right-3 top-6 w-6 h-6 rounded-full bg-white dark:bg-[#1c1c21] hover:bg-indigo-600 text-zinc-600 dark:text-zinc-300 hover:text-white border border-zinc-200 dark:border-white/[0.18] shadow-md flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer z-50 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-events-none group-hover:pointer-events-auto focus-visible:pointer-events-auto"
          title={isExpanded ? 'Thu gọn thanh điều hướng' : 'Mở rộng thanh điều hướng'}
          aria-label={isExpanded ? 'Thu gọn thanh điều hướng' : 'Mở rộng thanh điều hướng'}
        >
          {isExpanded ? (
            <ChevronLeft size={13} strokeWidth={2.5} />
          ) : (
            <ChevronRight size={13} strokeWidth={2.5} />
          )}
        </button>
      )}

      {/* Brand Header */}
      <div
        className={`flex items-center ${
          isExpanded ? 'px-3 justify-between' : 'justify-center px-0'
        } py-3.5 shrink-0 border-b border-zinc-100 dark:border-white/[0.08] min-w-0`}
      >
        <div className={`flex items-center min-w-0 ${isExpanded ? '' : 'justify-center'}`}>
          <div className="h-8.5 w-8.5 bg-indigo-50 border border-indigo-200/80 dark:bg-[#181920] dark:border-white/[0.2] rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
            <Wallet className="h-4.5 w-4.5" />
          </div>
          <div
            className={`whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
              isExpanded
                ? 'opacity-100 max-w-[9.5rem] ml-2.5 translate-x-0'
                : 'opacity-0 max-w-0 ml-0 -translate-x-3 pointer-events-none'
            }`}
          >
            <span className="font-bold text-xs tracking-tight text-zinc-900 dark:text-zinc-100 block leading-none">
              Finance
            </span>
            <span className="font-medium text-[10.5px] text-zinc-500 block mt-1 leading-none">
              Lịch dạy & Thu chi
            </span>
          </div>
        </div>

        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
            title="Đóng thanh điều hướng"
            aria-label="Đóng thanh điều hướng"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        )}
      </div>

      {/* Navigation Body */}
      <div
        className={`flex-1 overflow-y-auto min-h-0 ${
          isExpanded ? 'px-2.5 py-3' : 'px-1 py-2.5 overflow-x-visible'
        } flex flex-col gap-1`}
      >
        {isExpanded ? (
          /* EXPANDED SIDEBAR VIEW */
          <>
            {currentUser.role === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  handleOpenTxModal('expense');
                  if (isMobile) setMobileMenuOpen(false);
                }}
                className="mb-2.5 w-full h-9 px-3 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white font-semibold text-xs rounded-xl transition-all cursor-pointer shrink-0 shadow-sm shadow-indigo-500/20"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Thêm giao dịch</span>
              </button>
            )}

            <nav className="flex flex-col gap-1 flex-1">
              {visibleTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      if (isMobile) setMobileMenuOpen(false);
                    }}
                    className={`group/item flex items-center w-full h-9 px-2.5 gap-2.5 rounded-xl text-xs transition-all duration-150 ease-out cursor-pointer text-left shrink-0 active:scale-[0.98] ${
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold shadow-sm shadow-indigo-500/25'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white font-medium'
                    }`}
                  >
                    {tab.materialIcon ? (
                      <MaterialSymbol
                        icon={tab.materialIcon}
                        size={17}
                        className={`shrink-0 transition-colors ${
                          isActive
                            ? 'text-white'
                            : 'text-zinc-500 dark:text-zinc-400 group-hover/item:text-zinc-900 dark:group-hover/item:text-white'
                        }`}
                      />
                    ) : Icon ? (
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          isActive
                            ? 'text-white'
                            : 'text-zinc-500 dark:text-zinc-400 group-hover/item:text-zinc-900 dark:group-hover/item:text-white'
                        }`}
                      />
                    ) : null}
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Theme & Sync Controls (Expanded) */}
            <div className="pt-2 mt-auto space-y-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full h-9 px-2.5 flex items-center gap-2.5 rounded-xl text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100 transition-colors cursor-pointer"
                title={isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-amber-400 shrink-0" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-600 shrink-0" />
                )}
                <span className="truncate">{isDark ? 'Giao diện tối' : 'Giao diện sáng'}</span>
              </button>

              <SyncStatusBadge collapsed={false} />
            </div>
          </>
        ) : (
          /* COLLAPSED SIDEBAR VIEW — MACOS VERTICAL DOCK MAGNIFICATION */
          <Dock
            orientation="vertical"
            magnification={52}
            distance={85}
            className="w-full bg-transparent border-0 shadow-none p-0 gap-1.5"
          >
            {currentUser.role === 'admin' && (
              <>
                <DockItem
                  variant="primary"
                  onClick={() => handleOpenTxModal('expense')}
                >
                  <DockIcon isActive>
                    <Plus size={18} />
                  </DockIcon>
                  <DockLabel>Thêm giao dịch</DockLabel>
                </DockItem>
                <div className="w-7 h-[1.5px] bg-zinc-200 dark:bg-white/[0.14] mx-auto my-0.5 shrink-0 rounded-full" />
              </>
            )}

            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <DockItem
                  key={tab.id}
                  isActive={isActive}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <DockIcon isActive={isActive}>
                    {tab.materialIcon ? (
                      <MaterialSymbol
                        icon={tab.materialIcon}
                        size={18}
                        className={isActive ? 'text-white' : ''}
                      />
                    ) : Icon ? (
                      <Icon size={18} />
                    ) : null}
                  </DockIcon>
                  <DockLabel>{tab.label}</DockLabel>
                </DockItem>
              );
            })}

            <div className="w-7 h-[1.5px] bg-zinc-200 dark:bg-white/[0.14] mx-auto my-0.5 shrink-0 rounded-full" />

            <DockItem onClick={toggleTheme}>
              <DockIcon>
                {isDark ? (
                  <Sun size={18} className="text-amber-400" />
                ) : (
                  <Moon size={18} className="text-indigo-600" />
                )}
              </DockIcon>
              <DockLabel>{isDark ? 'Chuyển giao diện sáng' : 'Chuyển giao diện tối'}</DockLabel>
            </DockItem>
          </Dock>
        )}
      </div>

      {/* Footer: Sync (collapsed) + User Profile */}
      <div
        className={`shrink-0 mt-auto border-t border-zinc-100 dark:border-white/[0.08] relative ${
          isExpanded ? 'p-2' : 'p-1.5 flex flex-col items-center gap-1.5'
        }`}
        ref={profileRef}
      >
        {!isExpanded && <SyncStatusBadge collapsed={true} />}

        <button
          type="button"
          onClick={() => setProfileOpen((prev) => !prev)}
          className={`flex items-center rounded-xl hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors text-left cursor-pointer ${
            isExpanded ? 'w-full px-2 py-1.5 gap-2.5 justify-start' : 'w-10 h-10 p-0 justify-center'
          }`}
          title={displayName}
        >
          <div className="h-7.5 w-7.5 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/20 rounded-lg flex items-center justify-center font-bold text-xs shrink-0">
            {displayName.charAt(0).toUpperCase()}
          </div>
          {isExpanded && (
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate leading-tight">
                {displayName}
              </span>
              <span className="text-[10.5px] font-medium text-zinc-500 leading-none mt-0.5">
                {currentUser.role === 'admin' ? 'Quản trị' : 'Giáo viên'}
              </span>
            </div>
          )}
        </button>

        {/* Profile Popover Menu */}
        {profileOpen && (
          <div
            className={`absolute z-[250] bg-white dark:bg-[#14151a] border border-zinc-200 dark:border-white/[0.22] rounded-xl shadow-2xl p-1.5 animate-mac-dropdown ${
              !isExpanded
                ? 'left-full bottom-1.5 ml-2.5 w-48 origin-left'
                : 'bottom-full left-2 right-2 mb-2 origin-bottom'
            }`}
          >
            <div className="px-3 py-2 border-b border-zinc-100 dark:border-white/[0.08] select-none mb-1 text-left">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {displayName}
              </p>
              <p className="text-[10.5px] font-mono text-indigo-600 dark:text-indigo-400 truncate mt-0.5">
                @{currentUser.username}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                onChangePassword?.();
                setProfileOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] hover:text-zinc-900 dark:hover:text-white rounded-lg transition-colors cursor-pointer text-left"
            >
              <Key className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
              <span>Đổi mật khẩu</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleLogout();
                setProfileOpen(false);
              }}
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
