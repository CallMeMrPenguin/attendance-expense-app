import React from 'react';
import { Session } from '@/lib/utils';

export interface DashboardTabProps {
  currentUser: {
    id?: string;
    teacherName: string;
  };
  manualTransactions: any[];
  sessions: Session[];
  allFinanceTransactions?: any[];
  emergencyCurrent: number;
  accumulationCurrent: number;
  categoryBudgets: Record<string, number>;
  categoryTypes?: Record<string, 'income' | 'expense'>;
  chartSelectedMonths: string[];
  toggleChartMonth: (mStr: string) => void;
  chartYear: number;
  setChartYear: React.Dispatch<React.SetStateAction<number>>;
  
  // Finance getters passed from orchestrator
  getWeeklyIncome: (monthStr: string, startDay: number, endDay: number) => number;
  getWeeklyExpense: (monthStr: string, startDay: number, endDay: number) => number;
  getMonthlyIncome: (monthStr: string) => number;
  getMonthlyExpense: (monthStr: string) => number;
  getSelectedMonthsIncome: () => number;
  getSelectedMonthsExpense: () => number;
  getTotalIncome: () => number;
  getTotalExpense: () => number;
  getActualCategoryAmount: (cat: string, targetType?: 'income' | 'expense') => number;
  getPrecedingRollOverBalance?: (monthStr: string) => number;
  
  handleOpenTxModal: (type: 'income' | 'expense' | 'saving' | 'exchange') => void;
  setActiveTab: (tab: 'dashboard' | 'flow' | 'saving' | 'schedule' | 'settings') => void;
}

// Subtle, legible color pairs for dark mode charts
export const COLOR_PAIRS = [
  { income: '#34d399', expense: '#fb7185' },
  { income: '#38bdf8', expense: '#fbbf24' },
  { income: '#818cf8', expense: '#fb923c' },
  { income: '#2dd4bf', expense: '#f472b6' },
  { income: '#60a5fa', expense: '#f87171' },
  { income: '#a78bfa', expense: '#f59e0b' },
  { income: '#22d3ee', expense: '#e11d48' },
  { income: '#4ade80', expense: '#fdba74' },
  { income: '#6366f1', expense: '#f43f5e' },
  { income: '#14b8a6', expense: '#fb923c' },
  { income: '#93c5fd', expense: '#fda4af' },
  { income: '#0ea5e9', expense: '#ef4444' }
];

export const getCategoryColor = (name: string, isExpense: boolean): string => {
  if (isExpense) {
    const colors = ['#f59e0b', '#60a5fa', '#fb7185', '#818cf8', '#f87171', '#94a3b8', '#fb923c', '#38bdf8', '#2dd4bf'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  } else {
    const colors = ['#34d399', '#38bdf8', '#818cf8', '#fbbf24', '#60a5fa', '#2dd4bf'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }
};
