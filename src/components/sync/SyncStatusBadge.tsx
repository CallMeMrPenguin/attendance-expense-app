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
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
          label: 'Đã đồng bộ',
          pillClass: 'bg-[#15171d] border-white/[0.08] text-zinc-300 hover:bg-[#1c1e26]',
          dotClass: 'bg-emerald-400',
        };
      case 'syncing':
        return {
          icon: <RefreshCw className="w-3.5 h-3.5 text-indigo-400 animate-spin" />,
          label: 'Đang sync...',
          pillClass: 'bg-[#15171d] border-white/[0.08] text-zinc-300 hover:bg-[#1c1e26]',
          dotClass: 'bg-indigo-400',
        };
      case 'offline':
        return {
          icon: <CloudOff className="w-3.5 h-3.5 text-amber-400" />,
          label: 'Ngoại tuyến',
          pillClass: 'bg-[#15171d] border-amber-500/25 text-amber-300 hover:bg-[#1c1e26]',
          dotClass: 'bg-amber-400',
        };
      case 'error':
        return {
          icon: <AlertCircle className="w-3.5 h-3.5 text-rose-400" />,
          label: 'Lỗi đồng bộ',
          pillClass: 'bg-[#15171d] border-rose-500/25 text-rose-300 hover:bg-[#1c1e26]',
          dotClass: 'bg-rose-400',
        };
      default:
        return {
          icon: <Cloud className="w-3.5 h-3.5 text-zinc-400" />,
          label: 'Chờ sync',
          pillClass: 'bg-[#15171d] border-white/[0.08] text-zinc-400 hover:bg-[#1c1e26]',
          dotClass: 'bg-zinc-500',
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
          className="p-1.5 rounded-xl bg-[#15171d] border border-white/[0.08] text-zinc-400 hover:text-white hover:bg-[#1c1e26] transition-colors disabled:opacity-40 cursor-pointer"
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
