'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Session } from '@/lib/utils';
import Sidebar from '@/components/Sidebar';
import MobileHeader from '@/components/layout/MobileHeader';
import AppModals from '@/components/layout/AppModals';
import DashboardTab from '@/components/DashboardTab';
import FlowTab from '@/components/FlowTab';
import SavingTab from '@/components/SavingTab';
import ScheduleTab from '@/components/ScheduleTab';
import SettingsTab from '@/components/SettingsTab';

import { useAuthSession } from '@/hooks/useAuthSession';
import { useBackgroundSave } from '@/hooks/useBackgroundSave';
import { useBankReceipts } from '@/hooks/useBankReceipts';
import { useFinanceData } from '@/hooks/useFinanceData';
import { useScheduleData } from '@/hooks/useScheduleData';
import { useTrashBin } from '@/hooks/useTrashBin';
import { TrashModal } from '@/components/schedule/TrashModal';

export default function Dashboard() {
  const { currentUser, loading: authLoading, handleLogout } = useAuthSession();
  const { pendingSavesCount, runBackgroundSave } = useBackgroundSave();

  // Navigation states
  const [activeTab, setActiveTab] = useState<'dashboard' | 'flow' | 'saving' | 'schedule' | 'settings'>('dashboard');
  const [visitedTabs, setVisitedTabs] = useState<Set<string>>(() => new Set(['dashboard']));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isSidebarPinned, setIsSidebarPinned] = useState<boolean>(true);

  // Multi-month selector states
  const [chartSelectedMonths, setChartSelectedMonths] = useState<string[]>(() => {
    const now = new Date();
    return [`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`];
  });
  const [chartYear, setChartYear] = useState(() => new Date().getFullYear());

  const toggleChartMonth = useCallback((mStr: string) => {
    setChartSelectedMonths(prev => {
      if (prev.includes(mStr)) {
        if (prev.length === 1) return prev;
        return prev.filter(m => m !== mStr);
      } else {
        return [...prev, mStr];
      }
    });
  }, []);

  // Track visited tabs for lazy preservation
  useEffect(() => {
    setVisitedTabs(prev => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);

  // Sidebar pinned state
  useEffect(() => {
    const pinnedVal = localStorage.getItem('sidebar_pinned');
    if (pinnedVal !== null) {
      const isPinned = pinnedVal === 'true';
      setIsSidebarPinned(isPinned);
      if (!isPinned) {
        setSidebarCollapsed(true);
      }
    }
  }, []);

  const handleSetSidebarPinned = (pinned: boolean) => {
    setIsSidebarPinned(pinned);
    localStorage.setItem('sidebar_pinned', pinned ? 'true' : 'false');
    if (!pinned) {
      setSidebarCollapsed(true);
    } else {
      setSidebarCollapsed(false);
    }
  };

  // Close mobile sidebar drawer on Escape key
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  // Enforce role permission on tab switching
  useEffect(() => {
    if (currentUser && currentUser.role !== 'admin' && activeTab !== 'schedule') {
      setActiveTab('schedule');
    }
  }, [currentUser, activeTab]);

  // Schedule Data Hook
  const {
    teachers,
    activeTeacherName,
    setActiveTeacherName,
    sessions,
    allSessions,
    sessionStudentConfigs,
    scheduleTemplates,
    selectedMonth,
    setSelectedMonth,
    currentView,
    setCurrentView,
    scheduleLoading,
    totalSessions,
    completedSessions,
    earnedIncome,
    projectedIncome,
    fetchSessions,
    handleTeacherUpdated,
    handleDeleteSchedule,
    handleDeleteSingleSession,
    handleClearScheduleExclusion,
    handleRenameSchedule,
    saveSessionStudentConfigs,
    saveScheduleTemplates,
    optimisticUpsertSessions
  } = useScheduleData({
    currentUser,
    chartSelectedMonths
  });

  // Modal open states
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [modalTxType, setModalTxType] = useState<'income' | 'expense' | 'saving' | 'exchange'>('expense');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [preSelectedAddDate, setPreSelectedAddDate] = useState<string | null>(null);
  const [preFillScheduleData, setPreFillScheduleData] = useState<any | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [teachersModalOpen, setTeachersModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [trashModalOpen, setTrashModalOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const trash = useTrashBin();

  const handleOpenTxModal = useCallback((type: 'income' | 'expense' | 'saving' | 'exchange') => {
    setModalTxType(type);
    setTxModalOpen(true);
  }, []);

  const handleAddTemporarySession = useCallback((schedule: any) => {
    setPreFillScheduleData(schedule);
    setAddModalOpen(true);
  }, []);

  // Lock background scrolling completely when any modal window is open
  useEffect(() => {
    const isModalActive = txModalOpen || addModalOpen || editModalOpen || teachersModalOpen || passwordModalOpen || trashModalOpen;
    if (isModalActive) {
      document.body.classList.add('modal-open');
      document.documentElement.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
    }
    return () => {
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
    };
  }, [txModalOpen, addModalOpen, editModalOpen, teachersModalOpen, passwordModalOpen, trashModalOpen]);

  // Finance Data Hook
  const [bankReceiptsPlaceholder, setBankReceiptsPlaceholder] = useState<any[]>([]);
  const [, setDeletedTxIdsPlaceholder] = useState<string[]>([]);

  const finance = useFinanceData({
    currentUser,
    runBackgroundSave,
    bankReceipts: bankReceiptsPlaceholder,
    setBankReceipts: setBankReceiptsPlaceholder,
    setDeletedTxIds: setDeletedTxIdsPlaceholder,
    chartSelectedMonths
  });

  // Bank Receipts Hook
  const receipts = useBankReceipts({
    currentUser,
    runBackgroundSave,
    categoryKeywords: finance.categoryKeywords,
    activeTab,
    setManualTransactions: finance.setManualTransactions
  });

  // Link bank receipts state directly to finance data hook
  useEffect(() => {
    setBankReceiptsPlaceholder(receipts.bankReceipts);
  }, [receipts.bankReceipts]);

  // Loading / Auth Guard - wait until auth resolves and currentUser is signed in
  if (authLoading || !currentUser) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f4f4f5] dark:bg-[#09090b] gap-3">
        <div className="h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-zinc-500 dark:text-zinc-400 font-medium text-xs">Đang tải...</span>
      </div>
    );
  }

  return (
    <div className="h-screen w-full transition-colors duration-300 ambient-bg-dark text-zinc-900 dark:text-zinc-100 relative overflow-hidden select-none flex">
      {/* Desktop Docked Sidebar (Center Manager style: w-56 <-> w-16 + floating edge pill + macOS Dock) */}
      <aside
        style={{ overscrollBehaviorX: 'contain' }}
        className={`hidden lg:flex group relative shrink-0 z-30 overflow-visible bg-white dark:bg-[#0e0f14] border-r border-zinc-200 dark:border-white/[0.16] flex-col transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'w-16' : 'w-56'
        }`}
      >
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
          currentUser={currentUser}
          handleLogout={handleLogout}
          handleOpenTxModal={handleOpenTxModal}
          onChangePassword={() => setPasswordModalOpen(true)}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          onToggleCollapse={() => handleSetSidebarPinned(sidebarCollapsed)}
        />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        
        {/* Floating Mobile Header */}
        <MobileHeader
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          pendingSavesCount={pendingSavesCount}
          currentUser={currentUser}
          activeTab={activeTab}
          onOpenTeachersModal={() => setTeachersModalOpen(true)}
        />

        {/* Dynamic page content */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 space-y-6">
          {visitedTabs.has('dashboard') && (
            <div className={activeTab === 'dashboard' ? 'space-y-6' : 'hidden'}>
              <DashboardTab
                currentUser={currentUser}
                manualTransactions={finance.manualTransactions}
                sessions={currentUser.role === 'admin' ? allSessions : sessions}
                allFinanceTransactions={finance.allFinanceTransactions}
                emergencyCurrent={finance.emergencyCurrent}
                accumulationCurrent={finance.accumulationCurrent}
                categoryBudgets={finance.categoryBudgets}
                categoryTypes={finance.categoryTypes}
                chartSelectedMonths={chartSelectedMonths}
                toggleChartMonth={toggleChartMonth}
                chartYear={chartYear}
                setChartYear={setChartYear}
                getWeeklyIncome={finance.getWeeklyIncome}
                getWeeklyExpense={finance.getWeeklyExpense}
                getMonthlyIncome={finance.getMonthlyIncome}
                getMonthlyExpense={finance.getMonthlyExpense}
                getSelectedMonthsIncome={finance.getSelectedMonthsIncome}
                getSelectedMonthsExpense={finance.getSelectedMonthsExpense}
                getTotalIncome={finance.getTotalIncome}
                getTotalExpense={finance.getTotalExpense}
                getActualCategoryAmount={finance.getActualCategoryAmount}
                getPrecedingRollOverBalance={finance.getPrecedingRollOverBalance}
                handleOpenTxModal={handleOpenTxModal}
                setActiveTab={setActiveTab}
              />
            </div>
          )}

          {visitedTabs.has('flow') && (
            <div className={activeTab === 'flow' ? 'space-y-6' : 'hidden'}>
              <FlowTab
                currentUser={currentUser}
                manualTransactions={finance.manualTransactions}
                sessions={currentUser.role === 'admin' ? allSessions : sessions}
                categoryBudgets={finance.categoryBudgets}
                categoryTypes={finance.categoryTypes}
                categoryIcons={finance.categoryIcons}
                categoryNotes={finance.categoryNotes}
                categoryKeywords={finance.categoryKeywords}
                categoryOrder={finance.categoryOrder}
                chartSelectedMonths={chartSelectedMonths}
                bankReceipts={receipts.bankReceipts}
                getActualCategoryAmount={finance.getActualCategoryAmount}
                handleDeleteManualTx={finance.handleDeleteManualTx}
                handleOpenTxModal={handleOpenTxModal}
                saveBudgets={finance.saveBudgets}
                saveCategoryOrder={finance.saveCategoryOrder}
                getMonthlyIncome={finance.getMonthlyIncome}
                getMonthlyExpense={finance.getMonthlyExpense}
                saveTransactions={finance.saveTransactions}
                toggleChartMonth={toggleChartMonth}
                handleClassifyReceipt={receipts.handleClassifyReceipt}
                handleUnclassifyReceipt={receipts.handleUnclassifyReceipt}
                handleSyncReceipts={receipts.handleSyncReceipts}
                trangAccountBalance={finance.trangAccountBalance}
                saveTrangAccountBalance={finance.saveTrangAccountBalance}
              />
            </div>
          )}

          {visitedTabs.has('saving') && (
            <div className={activeTab === 'saving' ? 'space-y-6' : 'hidden'}>
              <SavingTab
                currentUser={currentUser}
                emergencyCurrent={finance.emergencyCurrent}
                emergencyTarget={finance.emergencyTarget}
                accumulationCurrent={finance.accumulationCurrent}
                accumulationTarget={finance.accumulationTarget}
                savingsHistory={finance.savingsHistory}
                manualTransactions={finance.manualTransactions}
                saveEmergencyCurrent={finance.saveEmergencyCurrent}
                saveEmergencyTarget={finance.saveEmergencyTarget}
                saveAccumulationCurrent={finance.saveAccumulationCurrent}
                saveAccumulationTarget={finance.saveAccumulationTarget}
                saveSavingsHistory={finance.saveSavingsHistory}
                saveTransactions={finance.saveTransactions}
              />
            </div>
          )}

          {visitedTabs.has('schedule') && (
            <div className={activeTab === 'schedule' ? 'space-y-6' : 'hidden'}>
              <ScheduleTab
                currentUser={currentUser}
                totalSessions={totalSessions}
                completedSessions={completedSessions}
                earnedIncome={earnedIncome}
                projectedIncome={projectedIncome}
                teachers={teachers}
                activeTeacherName={activeTeacherName}
                setActiveTeacherName={setActiveTeacherName}
                selectedMonth={selectedMonth}
                setSelectedMonth={setSelectedMonth}
                currentView={currentView}
                setCurrentView={setCurrentView}
                loading={scheduleLoading}
                sessions={sessions}
                setAddModalOpen={setAddModalOpen}
                setSelectedSession={setSelectedSession}
                setEditModalOpen={setEditModalOpen}
                onAddSessionOnDate={(dateStr) => {
                  setPreSelectedAddDate(dateStr);
                  setAddModalOpen(true);
                }}
                onDeleteSchedule={handleDeleteSchedule}
                onDeleteSingleSession={handleDeleteSingleSession}
                onRenameSchedule={handleRenameSchedule}
                onAddTemporarySession={handleAddTemporarySession}
                trashCount={trash.trashCount}
                onOpenTrash={() => setTrashModalOpen(true)}
              />
            </div>
          )}

          {visitedTabs.has('settings') && (
            <div className={activeTab === 'settings' ? 'space-y-6' : 'hidden'}>
              <SettingsTab
                currentUser={currentUser}
                manualTransactions={finance.manualTransactions}
                emergencyCurrent={finance.emergencyCurrent}
                emergencyTarget={finance.emergencyTarget}
                accumulationCurrent={finance.accumulationCurrent}
                accumulationTarget={finance.accumulationTarget}
                savingsHistory={finance.savingsHistory}
                categoryBudgets={finance.categoryBudgets}
                isSidebarPinned={isSidebarPinned}
                setIsSidebarPinned={handleSetSidebarPinned}
                saveTransactions={finance.saveTransactions}
                saveEmergencyCurrent={finance.saveEmergencyCurrent}
                saveEmergencyTarget={finance.saveEmergencyTarget}
                saveAccumulationCurrent={finance.saveAccumulationCurrent}
                saveAccumulationTarget={finance.saveAccumulationTarget}
                saveSavingsHistory={finance.saveSavingsHistory}
                saveBudgets={finance.saveBudgets}
                setManualTransactions={finance.setManualTransactions}
                setEmergencyCurrent={finance.setEmergencyCurrent}
                setEmergencyTarget={finance.setEmergencyTarget}
                setAccumulationCurrent={finance.setAccumulationCurrent}
                setAccumulationTarget={finance.setAccumulationTarget}
                setSavingsHistory={finance.setSavingsHistory}
                setCategoryBudgets={finance.setCategoryBudgets}
                setPasswordModalOpen={setPasswordModalOpen}
                handleLogout={handleLogout}
              />
            </div>
          )}
        </main>
      </div>

      {/* Global App Modals */}
      <AppModals
        currentUser={currentUser}
        txModalOpen={txModalOpen}
        setTxModalOpen={setTxModalOpen}
        modalTxType={modalTxType}
        emergencyCurrent={finance.emergencyCurrent}
        accumulationCurrent={finance.accumulationCurrent}
        manualTransactions={finance.manualTransactions}
        savingsHistory={finance.savingsHistory}
        categoryBudgets={finance.categoryBudgets}
        categoryTypes={finance.categoryTypes}
        saveTransactions={finance.saveTransactions}
        saveEmergencyCurrent={finance.saveEmergencyCurrent}
        saveAccumulationCurrent={finance.saveAccumulationCurrent}
        saveSavingsHistory={finance.saveSavingsHistory}
        addModalOpen={addModalOpen}
        setAddModalOpen={setAddModalOpen}
        preSelectedAddDate={preSelectedAddDate}
        setPreSelectedAddDate={setPreSelectedAddDate}
        fetchSessions={fetchSessions}
        activeTeacherName={activeTeacherName}
        selectedMonth={selectedMonth}
        sessions={sessions}
        teachers={teachers}
        onClearScheduleExclusion={handleClearScheduleExclusion}
        sessionStudentConfigs={sessionStudentConfigs}
        onSaveSessionStudentConfigs={saveSessionStudentConfigs}
        scheduleTemplates={scheduleTemplates}
        onSaveScheduleTemplates={saveScheduleTemplates}
        availableIncomeCats={finance.availableIncomeCats}
        initialScheduleData={preFillScheduleData}
        onClearInitialScheduleData={() => setPreFillScheduleData(null)}
        editModalOpen={editModalOpen}
        setEditModalOpen={setEditModalOpen}
        selectedSession={selectedSession}
        setSelectedSession={setSelectedSession}
        onDeleteSchedule={handleDeleteSchedule}
        onDeleteSingleSession={handleDeleteSingleSession}
        optimisticUpsertSessions={optimisticUpsertSessions}
        teachersModalOpen={teachersModalOpen}
        setTeachersModalOpen={setTeachersModalOpen}
        onTeacherUpdated={handleTeacherUpdated}
        passwordModalOpen={passwordModalOpen}
        setPasswordModalOpen={setPasswordModalOpen}
        confirmDeleteTxId={finance.confirmDeleteTxId}
        setConfirmDeleteTxId={finance.setConfirmDeleteTxId}
        executeDeleteManualTx={finance.executeDeleteManualTx}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        handleLogout={handleLogout}
        handleOpenTxModal={handleOpenTxModal}
      />

      {/* Trash / Recently Deleted Modal */}
      <TrashModal
        isOpen={trashModalOpen}
        onClose={() => setTrashModalOpen(false)}
        trashItems={trash.trashItems}
        loading={trash.loading}
        onRestore={(item) => trash.restoreTrashItem(item, () => fetchSessions(true))}
        onPermanentDelete={trash.permanentlyDeleteTrashItem}
        onEmptyTrash={trash.emptyTrash}
      />
    </div>
  );
}
