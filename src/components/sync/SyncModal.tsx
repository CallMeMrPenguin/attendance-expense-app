'use client';

import React, { useState } from 'react';
import { 
  X, 
  RefreshCw, 
  Cloud, 
  CloudOff, 
  CheckCircle2, 
  AlertCircle, 
  Server, 
  HardDrive, 
  ArrowLeftRight,
  ShieldCheck,
  Globe,
  Download,
  Upload
} from 'lucide-react';
import { SyncState, SyncStats } from '@/hooks/useSyncManager';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: SyncState;
  lastSyncTime: string | null;
  message: string;
  stats: SyncStats | null;
  remoteUrl: string;
  tableCounts: Record<string, number>;
  onSyncNow: (forceFullSync?: boolean) => Promise<void>;
  onTestConnection: (url?: string) => Promise<any>;
  onSaveRemoteUrl: (url: string) => Promise<any>;
}

export function SyncModal({
  isOpen,
  onClose,
  status,
  lastSyncTime,
  message,
  stats,
  remoteUrl,
  tableCounts,
  onSyncNow,
  onTestConnection,
  onSaveRemoteUrl
}: SyncModalProps) {
  const [editingUrl, setEditingUrl] = useState(remoteUrl);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [isSavingUrl, setIsSavingUrl] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExportBackup = async () => {
    setIsExporting(true);
    setBackupMessage(null);
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'export_backup' })
      });
      const data = await res.json();
      if (data.success && data.data) {
        const jsonStr = JSON.stringify(data.data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const nowStr = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `chamcong_backup_${nowStr}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setBackupMessage('Đã xuất file sao lưu JSON thành công!');
      } else {
        setBackupMessage(data.error || 'Xuất file sao lưu thất bại.');
      }
    } catch (e: any) {
      setBackupMessage(`Lỗi khi xuất file: ${e.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsImporting(true);
    setBackupMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'import_backup', data: parsed })
      });
      const data = await res.json();
      if (data.success) {
        setBackupMessage(data.message || 'Đã khôi phục dữ liệu thành công!');
        if (typeof window !== 'undefined') {
          setTimeout(() => window.location.reload(), 1200);
        }
      } else {
        setBackupMessage(data.error || 'Khôi phục dữ liệu thất bại.');
      }
    } catch (err: any) {
      setBackupMessage(`Lỗi đọc file JSON: ${err.message}`);
    } finally {
      setIsImporting(false);
      e.target.value = '';
    }
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await onTestConnection(editingUrl);
      setTestResult(res);
    } catch (e: any) {
      setTestResult({ success: false, message: e.message });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSaveUrl = async () => {
    setIsSavingUrl(true);
    try {
      await onSaveRemoteUrl(editingUrl);
      await handleTest();
    } finally {
      setIsSavingUrl(false);
    }
  };

  const handleTriggerSync = async (force: boolean) => {
    setIsSyncing(true);
    try {
      await onSyncNow(force);
    } finally {
      setIsSyncing(false);
    }
  };

  const formatTime = (iso: string | null) => {
    if (!iso) return 'Chưa có thông tin';
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' ' + d.toLocaleDateString('vi-VN');
    } catch (e) {
      return iso;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85">
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white dark:bg-[#111216]">
          <div className="flex items-center gap-3">
            <ArrowLeftRight className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">Đồng bộ hai chiều</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Local — Cloudflare (D1 SQLite)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 pt-2 space-y-5 overflow-y-auto">
          {/* Status Banner */}
          <div className={`p-4 rounded-xl border flex items-start gap-3 ${
            status === 'synced'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300'
              : status === 'syncing'
              ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-700 dark:text-indigo-300'
              : status === 'offline'
              ? 'bg-amber-500/10 border-amber-500/20 text-amber-800 dark:text-amber-300'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-300'
          }`}>
            <div className="mt-0.5 shrink-0">
              {status === 'synced' && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
              {status === 'syncing' && <RefreshCw className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-spin" />}
              {status === 'offline' && <CloudOff className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
              {status === 'error' && <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />}
              {status === 'idle' && <Cloud className="w-5 h-5 text-zinc-500 dark:text-zinc-400" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-sm">
                  {status === 'synced' && 'Đã đồng bộ'}
                  {status === 'syncing' && 'Đang đồng bộ...'}
                  {status === 'offline' && 'Máy chủ ngoại tuyến'}
                  {status === 'error' && 'Lỗi đồng bộ'}
                  {status === 'idle' && 'Chờ đồng bộ'}
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                  {formatTime(lastSyncTime)}
                </span>
              </div>
              <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">{message}</p>
            </div>
          </div>

          {/* Architecture Nodes: Local vs Web */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.15]">
              <div className="flex items-center gap-2 mb-3 text-zinc-800 dark:text-zinc-200 font-semibold text-xs">
                <HardDrive className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <span>Cục bộ (Local)</span>
              </div>
              <div className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                <div className="flex justify-between py-1">
                  <span>Địa chỉ</span>
                  <span className="text-zinc-900 dark:text-zinc-200 font-mono">http://localhost:9000</span>
                </div>
                <div className="flex justify-between py-1">
                  <span>CSDL</span>
                  <span className="text-zinc-900 dark:text-zinc-200 font-mono">SQLite (local.db)</span>
                </div>
                <div className="flex justify-between py-1 tabular-nums">
                  <span>Buổi dạy</span>
                  <span className="text-zinc-900 dark:text-white font-semibold">{tableCounts.sessions || 0}</span>
                </div>
                <div className="flex justify-between py-1 tabular-nums">
                  <span>Giao dịch</span>
                  <span className="text-zinc-900 dark:text-white font-semibold">{tableCounts.manual_transactions || 0}</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.15]">
              <div className="flex items-center gap-2 mb-3 text-zinc-800 dark:text-zinc-200 font-semibold text-xs">
                <Server className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Đám mây (Cloudflare D1)</span>
              </div>
              <div className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                <div className="flex justify-between py-1">
                  <span>Máy chủ</span>
                  <span className="text-zinc-900 dark:text-zinc-200 font-mono truncate max-w-[180px]">{remoteUrl}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Cơ chế</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">LWW + Tombstone</span>
                </div>
                <div className="flex justify-between py-1 tabular-nums">
                  <span>Biên lai</span>
                  <span className="text-zinc-900 dark:text-white font-semibold">{tableCounts.bank_receipts || 0}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Chu kỳ</span>
                  <span className="text-zinc-900 dark:text-zinc-200">45s</span>
                </div>
              </div>
            </div>
          </div>

          {/* Configuration Input for Remote Web URL */}
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.15] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
                <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Remote URL
              </label>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={editingUrl}
                onChange={(e) => setEditingUrl(e.target.value)}
                placeholder="https://chamcong.buiduchung2004.workers.dev"
                className="flex-1 px-3 py-2 bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-white/[0.22] rounded-xl text-zinc-900 dark:text-white text-xs font-mono focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleSaveUrl}
                disabled={isSavingUrl}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSavingUrl ? 'Đang lưu...' : 'Lưu'}
              </button>
              <button
                onClick={handleTest}
                disabled={isTesting}
                className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-800 dark:text-zinc-200 text-xs font-medium rounded-xl border border-zinc-200 dark:border-white/[0.22] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isTesting ? 'Đang kiểm...' : 'Kiểm tra'}
              </button>
            </div>

            {testResult && (
              <div className={`p-2.5 rounded-lg text-xs border ${
                testResult.isOnline 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300' 
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-300'
              }`}>
                {testResult.message}
              </div>
            )}
          </div>

          {/* Sync Stats Summary if available */}
          {stats && (
            <div className="grid grid-cols-4 divide-x divide-zinc-200 dark:divide-white/[0.14] rounded-xl bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/[0.15] py-3 text-center tabular-nums">
              <div>
                <div className="text-zinc-500 dark:text-zinc-400 text-[11px]">Nhận về</div>
                <div className="text-emerald-600 dark:text-emerald-400 font-semibold text-sm mt-0.5">+{stats.appliedRecords}</div>
              </div>
              <div>
                <div className="text-zinc-500 dark:text-zinc-400 text-[11px]">Đẩy lên</div>
                <div className="text-sky-600 dark:text-sky-400 font-semibold text-sm mt-0.5">+{stats.outgoingRecords}</div>
              </div>
              <div>
                <div className="text-zinc-500 dark:text-zinc-400 text-[11px]">Đã xóa</div>
                <div className="text-amber-600 dark:text-amber-400 font-semibold text-sm mt-0.5">{stats.appliedDeletions}</div>
              </div>
              <div>
                <div className="text-zinc-500 dark:text-zinc-400 text-[11px]">Xung đột</div>
                <div className="text-zinc-800 dark:text-zinc-200 font-semibold text-sm mt-0.5">{stats.conflictsResolved}</div>
              </div>
            </div>
          )}
          {/* JSON Backup Export & Import */}
          <div className="space-y-2.5">
            <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Sao lưu & Khôi phục JSON
            </label>
            <div className="flex items-center gap-3">
              <button
                onClick={handleExportBackup}
                disabled={isExporting}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-zinc-50 hover:bg-zinc-100 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-zinc-200 dark:border-white/[0.22] text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isExporting ? 'Đang xuất...' : 'Xuất JSON'}</span>
              </button>
              <label className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-zinc-50 hover:bg-zinc-100 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-zinc-200 dark:border-white/[0.22] text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-medium cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{isImporting ? 'Đang nạp...' : 'Nhập JSON'}</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportBackup}
                  disabled={isImporting}
                  className="hidden"
                />
              </label>
            </div>
            {backupMessage && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs">
                {backupMessage}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 bg-zinc-50 dark:bg-[#111216] border-t border-zinc-200 dark:border-white/[0.15]">
          <button
            onClick={() => handleTriggerSync(true)}
            disabled={isSyncing}
            className="px-4 py-2 bg-white hover:bg-zinc-100 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-300 text-xs font-medium rounded-xl border border-zinc-200 dark:border-white/[0.22] transition-colors disabled:opacity-50 cursor-pointer"
          >
            Đồng bộ lại toàn bộ
          </button>
          <div className="flex items-center gap-2.5">
            <button
              onClick={onClose}
              className="px-4 py-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white text-xs font-medium rounded-xl transition-colors cursor-pointer"
            >
              Đóng
            </button>
            <button
              onClick={() => handleTriggerSync(false)}
              disabled={isSyncing}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
