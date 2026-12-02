'use client';

import React, { useState } from 'react';
import { RefreshCw, Cloud, CloudOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { useSyncManager } from '@/hooks/useSyncManager';
import { SyncModal } from './SyncModal';

export function SyncStatusBadge() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const syncManager = useSyncManager();
  const { status, lastSyncTime, message, stats, remoteUrl, tableCounts, syncNow, testConnection, saveRemoteUrl } = syncManager;

  const getBadgeConfig = () => {
    switch (status) {
      case 'synced':
        return {
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />,
          label: 'Đã đồng bộ',
          pillClass: 'bg-zinc-100 hover:bg-zinc-200/80 border-zinc-200 text-zinc-700 dark:bg-[#15171d] dark:border-white/[0.18] dark:text-zinc-300 dark:hover:bg-[#1c1e26]',
          dotClass: 'bg-emerald-500 dark:bg-emerald-400',
        };
      case 'syncing':
        return {
          icon: <RefreshCw className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 animate-spin" />,
          label: 'Đang sync...',
          pillClass: 'bg-zinc-100 hover:bg-zinc-200/80 border-zinc-200 text-zinc-700 dark:bg-[#15171d] dark:border-white/[0.18] dark:text-zinc-300 dark:hover:bg-[#1c1e26]',
          dotClass: 'bg-indigo-500 dark:bg-indigo-400',
        };
      case 'offline':
        return {
          icon: <CloudOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />,
          label: 'Ngoại tuyến',
          pillClass: 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800 dark:bg-[#15171d] dark:border-amber-500/25 dark:text-amber-300 dark:hover:bg-[#1c1e26]',
          dotClass: 'bg-amber-500 dark:bg-amber-400',
        };
      case 'error':
        return {
          icon: <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />,
          label: 'Lỗi đồng bộ',
          pillClass: 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700 dark:bg-[#15171d] dark:border-rose-500/25 dark:text-rose-300 dark:hover:bg-[#1c1e26]',
          dotClass: 'bg-rose-500 dark:bg-rose-400',
        };
      default:
        return {
          icon: <Cloud className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />,
          label: 'Chờ sync',
          pillClass: 'bg-zinc-100 hover:bg-zinc-200/80 border-zinc-200 text-zinc-600 dark:bg-[#15171d] dark:border-white/[0.18] dark:text-zinc-400 dark:hover:bg-[#1c1e26]',
          dotClass: 'bg-zinc-400 dark:bg-zinc-500',
        };
    }
  };

  const badge = getBadgeConfig();

  return (
    <>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => setIsModalOpen(true)}
          title={`Trạng thái đồng bộ: ${message}`}
          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${badge.pillClass}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${badge.dotClass}`} />
          <span className="hidden sm:inline">{badge.label}</span>
          {badge.icon}
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            syncNow(false);
          }}
          disabled={status === 'syncing'}
          title="Đồng bộ dữ liệu ngay"
          className="p-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-[#15171d] border border-zinc-200 dark:border-white/[0.18] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white dark:hover:bg-[#1c1e26] transition-colors disabled:opacity-40 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${status === 'syncing' ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <SyncModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        status={status}
        lastSyncTime={lastSyncTime}
        message={message}
        stats={stats}
        remoteUrl={remoteUrl}
        tableCounts={tableCounts}
        onSyncNow={syncNow}
        onTestConnection={testConnection}
        onSaveRemoteUrl={saveRemoteUrl}
      />
    </>
  );
}
