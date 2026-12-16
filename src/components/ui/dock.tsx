'use client';

import React, { createContext, useContext, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useMotionValue, useSpring, useTransform, MotionValue } from 'framer-motion';

interface DockContextType {
  mousePos: MotionValue<number>;
  orientation: 'horizontal' | 'vertical';
  magnification: number;
  distance: number;
}

const DockContext = createContext<DockContextType | null>(null);

interface ItemContextType {
  isHovered: boolean;
  tooltipPos: { top: number; left: number };
}

const ItemContext = createContext<ItemContextType>({
  isHovered: false,
  tooltipPos: { top: 0, left: 0 },
});

export interface DockProps {
  children: React.ReactNode;
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  magnification?: number;
  distance?: number;
}

export const Dock: React.FC<DockProps> = ({
  children,
  orientation = 'vertical',
  className = '',
  magnification = 52,
  distance = 85,
}) => {
  const mousePos = useMotionValue(Infinity);

  const handleMouseMove = (e: React.MouseEvent) => {
    mousePos.set(orientation === 'vertical' ? e.clientY : e.clientX);
  };

  const handleMouseLeave = () => {
    mousePos.set(Infinity);
  };

  return (
    <DockContext.Provider value={{ mousePos, orientation, magnification, distance }}>
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`flex ${
          orientation === 'vertical'
            ? 'flex-col items-center gap-1.5 p-1'
            : 'flex-row items-center gap-2 p-2'
        } ${className}`}
      >
        {children}
      </div>
    </DockContext.Provider>
  );
};

export const DockItem: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  onMouseEnter?: () => void;
  isActive?: boolean;
  variant?: 'default' | 'primary';
}> = ({
  children,
  className = '',
  onClick,
  onMouseEnter,
  isActive = false,
  variant = 'default',
}) => {
  const context = useContext(DockContext);
  const ref = useRef<HTMLDivElement>(null);

  const [isHovered, setIsHovered] = useState(false);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const fallbackMotion = useMotionValue(Infinity);
  const mousePos = context?.mousePos ?? fallbackMotion;
  const orientation = context?.orientation ?? 'vertical';
  const distance = context?.distance ?? 85;

  const centerPos = useRef<number | null>(null);

  const distanceCalc = useTransform(mousePos, (val: number) => {
    if (val === Infinity) {
      centerPos.current = null;
      return Infinity;
    }
    if (centerPos.current === null && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      centerPos.current =
        orientation === 'vertical' ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
    }
    return val - (centerPos.current ?? 0);
  });

  const scaleTransform = useTransform(distanceCalc, [-distance, 0, distance], [1, 1.28, 1]);
  const scale = useSpring(scaleTransform, { mass: 0.1, stiffness: 350, damping: 22 });

  const styles =
    variant === 'primary'
      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-500/25'
      : isActive
      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
      : 'bg-transparent hover:bg-zinc-200/70 dark:hover:bg-white/[0.08] text-zinc-600 dark:text-zinc-300';

  const handleMouseEnter = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setTooltipPos({
        top: rect.top + rect.height / 2,
        left: rect.right + 12,
      });
    }
    setIsHovered(true);
    onMouseEnter?.();
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  return (
    <ItemContext.Provider value={{ isHovered, tooltipPos }}>
      <motion.div
        ref={ref}
        style={{ scale }}
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick?.();
          }
        }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`relative flex items-center justify-center w-10 h-10 mx-auto rounded-xl cursor-pointer shrink-0 transition-colors ${styles} ${className}`}
      >
        {children}
      </motion.div>
    </ItemContext.Provider>
  );
};

export const DockIcon: React.FC<{
  children: React.ReactNode;
  className?: string;
  isActive?: boolean;
}> = ({ children, className = '', isActive = false }) => {
  return (
    <div
      className={`w-full h-full flex items-center justify-center transition-colors [&>svg]:w-[18px] [&>svg]:h-[18px] ${
        isActive ? 'text-white' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const DockLabel: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const { isHovered, tooltipPos } = useContext(ItemContext);

  if (!isHovered || typeof document === 'undefined') return null;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        top: `${tooltipPos.top}px`,
        left: `${tooltipPos.left}px`,
        transform: 'translateY(-50%)',
        zIndex: 99999,
        pointerEvents: 'none',
      }}
      className={`whitespace-nowrap select-none animate-mac-dropdown ${className}`}
    >
      <div className="px-2.5 py-1 rounded-xl bg-white dark:bg-[#14151a] border border-zinc-200 dark:border-white/[0.22] text-zinc-900 dark:text-zinc-100 text-xs font-semibold whitespace-nowrap shadow-xl">
        {children}
      </div>
    </div>,
    document.body
  );
};

export default Dock;
