import React, { useState, useRef, useEffect } from 'react';
import { 
  BarChart3, 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut 
} from 'lucide-react';
import { formatVND, trunc1Dec } from '@/lib/utils';
import { useTheme } from '@/context/ThemeContext';

export interface ChartSeriesItem {
  title: string;
  colorIndex: number;
  incomeColor: string;
  expenseColor: string;
  points: Array<{ label: string; income: number; expense: number }>;
}

export interface ChartDataModel {
  xLabels: string[];
  maxVal: number;
  series: ChartSeriesItem[];
}

interface DashboardTrendChartProps {
  viewMode: 'days' | 'weeks' | 'months' | 'years';
  setViewMode: (mode: 'days' | 'weeks' | 'months' | 'years') => void;
  selectedYears: number[];
  toggleYearSelection: (yr: number) => void;
  chartYear: number;
  chartSelectedMonths: string[];
  toggleChartMonth: (mStr: string) => void;
  chartDataModel: ChartDataModel;
  handleZoomIn: () => void;
  handleZoomOut: () => void;
}

export function DashboardTrendChart({
  viewMode,
  setViewMode,
  selectedYears,
  toggleYearSelection,
  chartYear,
  chartSelectedMonths,
  toggleChartMonth,
  chartDataModel,
  handleZoomIn,
  handleZoomOut,
}: DashboardTrendChartProps) {
  const { isDark } = useTheme();
  const [hoveredNodeInfo, setHoveredNodeInfo] = useState<{
    pointIndex: number;
    svgX: number;
    svgY: number;
  } | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(900);

  useEffect(() => {
    const updateWidth = () => {
      if (chartContainerRef.current) {
        setContainerWidth(Math.max(chartContainerRef.current.clientWidth, 600));
      }
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    if (chartContainerRef.current) observer.observe(chartContainerRef.current);
    return () => observer.disconnect();
  }, []);

  // Dynamic Canvas Dimensions matching container width (560px height per Rule 5)
  const chartHeight = 560;
  const chartWidth = Math.max(chartContainerRef.current?.offsetWidth || containerWidth, 600);
  const paddingLeft = 55;
  const paddingRight = 40;
  const paddingTop = 40;
  const paddingBottom = 60;

  const plotAreaWidth = chartWidth - paddingLeft - paddingRight;
  const plotAreaHeight = chartHeight - paddingTop - paddingBottom;
  const BASE_Y = chartHeight - paddingBottom;
  const TOP_Y = paddingTop;

  const numXPoints = chartDataModel.xLabels.length;

  const getXCoordinate = (pointIndex: number) => {
    if (numXPoints <= 1) return paddingLeft + plotAreaWidth / 2;
    return paddingLeft + pointIndex * (plotAreaWidth / (numXPoints - 1));
  };

  const getYCoordinate = (val: number, maxVal: number) => {
    return BASE_Y - (val / Math.max(1, maxVal)) * plotAreaHeight;
  };

  const getCurvyPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const dx = p1.x - p0.x;
      d += ` C ${p0.x + dx / 2} ${p0.y}, ${p0.x + dx / 2} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const getAreaPath = (pts: { x: number; y: number }[]) => {
    const linePath = getCurvyPath(pts);
    if (!linePath) return '';
    return `${linePath} L ${pts[pts.length - 1].x} ${BASE_Y} L ${pts[0].x} ${BASE_Y} Z`;
  };

  // Precision Mouse Move Handler
  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current || numXPoints === 0 || chartDataModel.series.length === 0) return;
    const rect = svgRef.current.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * chartWidth;
    const mouseY = ((e.clientY - rect.top) / rect.height) * chartHeight;

    let minDistance = Infinity;
    let closestIndex = -1;
    let closestPtX = 0;
    let closestPtY = 0;

    chartDataModel.series.forEach(seriesItem => {
      seriesItem.points.forEach((p, pIdx) => {
        const ptX = getXCoordinate(pIdx);
        const incY = getYCoordinate(p.income, chartDataModel.maxVal);
        const expY = getYCoordinate(p.expense, chartDataModel.maxVal);

        const dInc = Math.hypot(mouseX - ptX, mouseY - incY);
        const dExp = Math.hypot(mouseX - ptX, mouseY - expY);

        if (dInc < minDistance) {
          minDistance = dInc;
          closestIndex = pIdx;
          closestPtX = ptX;
          closestPtY = incY;
        }
        if (dExp < minDistance) {
          minDistance = dExp;
          closestIndex = pIdx;
          closestPtX = ptX;
          closestPtY = expY;
        }
      });
    });

    if (minDistance <= 60 && closestIndex !== -1) {
      setHoveredNodeInfo({
        pointIndex: closestIndex,
        svgX: closestPtX,
        svgY: closestPtY
      });
    } else {
      setHoveredNodeInfo(null);
    }
  };

  return (
    <div className="p-5 sm:p-6 bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.18] flex flex-col justify-between space-y-5 text-left rounded-2xl shadow-sm dark:shadow-none">
      {/* CONTROL HEADER */}
      <div className="space-y-4 select-none">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Thu nhập & Chi tiêu</h3>

          {/* 4 View Modes Animated Sliding Pill Background Switcher */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex bg-zinc-200/70 dark:bg-[#09090b] border border-zinc-200 dark:border-white/[0.18] p-1 rounded-xl w-full sm:w-auto min-w-[300px]">
              <div
                className="absolute top-1 bottom-1 rounded-lg bg-white shadow-sm dark:bg-[#27272a] dark:shadow-none transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] pointer-events-none"
                style={{
                  left: '4px',
                  width: 'calc(25% - 2px)',
                  transform:
                    viewMode === 'days'
                      ? 'translateX(0)'
                      : viewMode === 'weeks'
                      ? 'translateX(100%)'
                      : viewMode === 'months'
                      ? 'translateX(200%)'
                      : 'translateX(300%)',
                }}
              />
              {(['days', 'weeks', 'months', 'years'] as const).map(mode => {
                const labels: Record<string, string> = {
                  days: 'Ngày',
                  weeks: 'Tuần',
                  months: 'Tháng',
                  years: 'Năm'
                };
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    className={`relative z-10 flex-1 py-1.5 text-xs font-medium rounded-lg transition-colors duration-200 cursor-pointer ${
                      viewMode === mode ? 'text-zinc-900 dark:text-white font-semibold' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {labels[mode]}
                  </button>
                );
              })}
            </div>

            {/* Multi-Year Selection Chips */}
            {(viewMode === 'months' || viewMode === 'years') && (
              <div className="flex items-center gap-1 border border-zinc-200 dark:border-white/[0.18] rounded-xl p-1 bg-zinc-100 dark:bg-[#09090b]">
                <button
                  onClick={() => toggleYearSelection(chartYear - 1)}
                  className="p-1 rounded-lg hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="Năm trước"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>

                {[2024, 2025, 2026, 2027].map(yr => {
                  const isYrActive = selectedYears.includes(yr);
                  return (
                    <button
                      key={yr}
                      onClick={() => toggleYearSelection(yr)}
                      className={`px-2 py-0.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        isYrActive
                          ? 'bg-indigo-600 text-white'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}

                <button
                  onClick={() => toggleYearSelection(chartYear + 1)}
                  className="p-1 rounded-lg hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="Năm sau"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Zoom Buttons */}
            <div className="flex items-center gap-0.5 bg-zinc-100 dark:bg-[#09090b] border border-zinc-200 dark:border-white/[0.18] rounded-xl p-1">
              <button
                onClick={handleZoomIn}
                className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="Phóng to"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={handleZoomOut}
                className="p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                title="Thu nhỏ"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Integrated 12-Month Selector Buttons */}
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
            const mStr = `${chartYear}-${String(m).padStart(2, '0')}`;
            const isSelected = chartSelectedMonths.includes(mStr);
            return (
              <button
                key={m}
                onClick={() => toggleChartMonth(mStr)}
                className={`py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900 dark:bg-[#17181d] dark:text-zinc-400 dark:hover:bg-[#1f2027] dark:hover:text-zinc-200'
                }`}
              >
                Tháng {m}
              </button>
            );
          })}
        </div>

        {/* Clean Flat Legend */}
        {chartDataModel.series.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
            {chartDataModel.series.map((s, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.incomeColor }} />
                  <span className="text-zinc-700 dark:text-zinc-300 font-medium">{s.title} Thu</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.expenseColor }} />
                  <span className="text-zinc-500 dark:text-zinc-400 font-medium">Chi</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Responsive Full-Width SVG Visual Canvas (560px Height) */}
      <div ref={chartContainerRef} className="w-full overflow-hidden relative py-2">
        {chartDataModel.series.length === 0 ? (
          <div className="h-[560px] flex items-center justify-center text-xs text-zinc-500 font-medium bg-zinc-50 dark:bg-[#0d0e12] rounded-xl">
            Chọn ít nhất một tháng để hiển thị biểu đồ.
          </div>
        ) : (
          <div className="relative w-full">
            <svg
              ref={svgRef}
              className="w-full overflow-visible"
              style={{ height: `${chartHeight}px` }}
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              onMouseMove={handleSvgMouseMove}
              onMouseLeave={() => setHoveredNodeInfo(null)}
            >
              <defs>
                {/* Expanded Filter Bounds (300% width/height per Rule 5) */}
                <filter id="glow-dash-emerald" x="-100%" y="-100%" width="300%" height="300%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                {chartDataModel.series.map((s, idx) => (
                  <React.Fragment key={idx}>
                    <linearGradient id={`incGrad-${idx}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={s.incomeColor} stopOpacity="0.16" />
                      <stop offset="85%" stopColor={s.incomeColor} stopOpacity="0.02" />
                      <stop offset="100%" stopColor={s.incomeColor} stopOpacity="0.0" />
                    </linearGradient>
                    <linearGradient id={`expGrad-${idx}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={s.expenseColor} stopOpacity="0.14" />
                      <stop offset="85%" stopColor={s.expenseColor} stopOpacity="0.02" />
                      <stop offset="100%" stopColor={s.expenseColor} stopOpacity="0.0" />
                    </linearGradient>
                  </React.Fragment>
                ))}
              </defs>

              {/* Horizontal Grid Guidelines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = BASE_Y - ratio * plotAreaHeight;
                const val = chartDataModel.maxVal * ratio;
                return (
                  <g key={idx}>
                    <line
                      x1={paddingLeft}
                      y1={y}
                      x2={chartWidth - paddingRight}
                      y2={y}
                      stroke={isDark ? "rgba(255, 255, 255, 0.13)" : "rgba(0, 0, 0, 0.06)"}
                      strokeWidth="1"
                      strokeDasharray={ratio === 0 ? "0" : "3 3"}
                    />
                    <text
                      x={paddingLeft - 10}
                      y={y + 4}
                      fill="#71717a"
                      fontSize="11"
                      fontWeight="600"
                      textAnchor="end"
                    >
                      {val >= 1000000 ? `${trunc1Dec(val / 1000000)}M` : formatVND(val)}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Guideline on Hover */}
              {hoveredNodeInfo && (
                <line
                  x1={getXCoordinate(hoveredNodeInfo.pointIndex)}
                  y1={TOP_Y}
                  x2={getXCoordinate(hoveredNodeInfo.pointIndex)}
                  y2={BASE_Y}
                  stroke={isDark ? "rgba(255, 255, 255, 0.32)" : "rgba(0, 0, 0, 0.16)"}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              )}

              {/* Render Series Curves */}
              {chartDataModel.series.map((seriesItem, sIdx) => {
                const incPoints = seriesItem.points.map((p, pIdx) => ({
                  x: getXCoordinate(pIdx),
                  y: getYCoordinate(p.income, chartDataModel.maxVal)
                }));

                const expPoints = seriesItem.points.map((p, pIdx) => ({
                  x: getXCoordinate(pIdx),
                  y: getYCoordinate(p.expense, chartDataModel.maxVal)
                }));

                return (
                  <g key={sIdx}>
                    {chartDataModel.series.length === 1 && (
                      <>
                        <path d={getAreaPath(incPoints)} fill={`url(#incGrad-${sIdx})`} pointerEvents="none" />
                        <path d={getAreaPath(expPoints)} fill={`url(#expGrad-${sIdx})`} pointerEvents="none" />
                      </>
                    )}

                    {/* Clean Smooth Curves */}
                    <path
                      d={getCurvyPath(incPoints)}
                      fill="none"
                      stroke={seriesItem.incomeColor}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={getCurvyPath(expPoints)}
                      fill="none"
                      stroke={seriesItem.expenseColor}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Data Points (Rule 5 center origin) */}
                    {seriesItem.points.map((pt, pIdx) => {
                      const isHovered = hoveredNodeInfo?.pointIndex === pIdx;
                      const incPt = incPoints[pIdx];
                      const expPt = expPoints[pIdx];

                      return (
                        <g key={pIdx}>
                          <circle
                            cx={incPt.x}
                            cy={incPt.y}
                            r={isHovered ? "6" : "3.5"}
                            fill={isDark ? "#111216" : "#ffffff"}
                            stroke={seriesItem.incomeColor}
                            strokeWidth={isHovered ? "2.5" : "2"}
                            className="transition-all duration-150 cursor-pointer"
                            style={{
                              transformBox: 'fill-box',
                              transformOrigin: 'center',
                            }}
                          />
                          <circle
                            cx={expPt.x}
                            cy={expPt.y}
                            r={isHovered ? "6" : "3.5"}
                            fill={isDark ? "#111216" : "#ffffff"}
                            stroke={seriesItem.expenseColor}
                            strokeWidth={isHovered ? "2.5" : "2"}
                            className="transition-all duration-150 cursor-pointer"
                            style={{
                              transformBox: 'fill-box',
                              transformOrigin: 'center',
                            }}
                          />
                        </g>
                      );
                    })}
                  </g>
                );
              })}

              {/* X-Axis Baseline */}
              <line x1={paddingLeft} y1={BASE_Y} x2={chartWidth - paddingRight} y2={BASE_Y} stroke={isDark ? "rgba(255, 255, 255, 0.24)" : "rgba(0, 0, 0, 0.12)"} strokeWidth="1" />

              {/* X-Axis Reference Point Labels */}
              {chartDataModel.xLabels.map((lbl, idx) => {
                const x = getXCoordinate(idx);
                const isHovered = hoveredNodeInfo?.pointIndex === idx;
                return (
                  <text
                    key={idx}
                    x={x}
                    y={BASE_Y + 24}
                    fill={isHovered ? (isDark ? "#f4f4f5" : "#18181b") : "#71717a"}
                    fontSize={viewMode === 'days' && numXPoints > 20 ? "9" : "11"}
                    fontWeight={isHovered ? "700" : "500"}
                    textAnchor="middle"
                  >
                    {lbl}
                  </text>
                );
              })}
            </svg>

            {/* Floating Tooltip Card */}
            {hoveredNodeInfo && chartDataModel.series.length > 0 && (
              <div
                className="absolute top-4 bg-white dark:bg-[#181920] border border-zinc-200 dark:border-white/[0.22] rounded-xl p-3.5 shadow-2xl animate-mac-dropdown text-xs space-y-2.5 z-30 pointer-events-none min-w-[200px]"
                style={{
                  left: `${Math.min(Math.max(hoveredNodeInfo.svgX, 100), chartWidth - 220)}px`
                }}
              >
                <span className="font-semibold text-zinc-800 dark:text-zinc-200 block text-xs">
                  {chartDataModel.xLabels[hoveredNodeInfo.pointIndex]}
                </span>

                <div className="space-y-2.5 max-h-56 overflow-y-auto scrollbar-thin pr-1">
                  {chartDataModel.series.map((sItem, sIdx) => {
                    const pt = sItem.points[hoveredNodeInfo.pointIndex];
                    if (!pt) return null;
                    const surplus = pt.income - pt.expense;
                    return (
                      <div key={sIdx} className="space-y-1 text-xs">
                        {chartDataModel.series.length > 1 && (
                          <span className="text-[11px] font-medium text-zinc-500 block">{sItem.title}</span>
                        )}
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-zinc-500 dark:text-zinc-400">Thu nhập</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">{formatVND(pt.income)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-zinc-500 dark:text-zinc-400">Chi tiêu</span>
                          <span className="text-rose-600 dark:text-rose-400 font-semibold tabular-nums">{formatVND(pt.expense)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 pt-1 border-t border-zinc-200 dark:border-white/[0.15]">
                          <span className="text-zinc-700 dark:text-zinc-300 font-medium">Thặng dư</span>
                          <span className={`font-semibold tabular-nums ${surplus >= 0 ? 'text-zinc-900 dark:text-zinc-100' : 'text-rose-600 dark:text-rose-400'}`}>{formatVND(surplus)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
