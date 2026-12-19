import React, { useState } from 'react';
import { TrendingUp, PieChart } from 'lucide-react';

const formatVND = (price) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price || 0);

const formatShortRev = (val) => {
  if (val >= 1000000000) return `${(val / 1000000000).toFixed(1)}tỷ`;
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)}tr`;
  if (val >= 1000) return `${Math.round(val / 1000)}k`;
  return `${val}đ`;
};

const PIE_COLORS = ['#4f46e5', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899'];

/**
 * Biểu đồ đường (SVG Line Chart) doanh thu có 3 nút chuyển đổi Theo Ngày / Theo Tháng / Theo Năm.
 */
export const RevenueLineChartCard = ({ analytics }) => {
  const [period, setPeriod] = useState('DAY');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const series =
    period === 'DAY'
      ? analytics?.dailyRevenueLast7Days || []
      : period === 'MONTH'
      ? analytics?.monthlyRevenue || []
      : analytics?.yearlyRevenue || [];

  const maxRev = Math.max(1, ...series.map((d) => Number(d.revenue || 0)));

  const width = 760;
  const height = 220;
  const padL = 56;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const points = series.map((item, idx) => {
    const rev = Number(item.revenue || 0);
    const x = series.length <= 1 ? padL + plotW / 2 : padL + (idx * plotW) / (series.length - 1);
    const y = padT + plotH - (rev / maxRev) * plotH;
    return { ...item, rev, x, y };
  });

  const linePointsStr = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPointsStr =
    points.length > 0
      ? `${points[0].x.toFixed(1)},${padT + plotH} ${linePointsStr} ${points[points.length - 1].x.toFixed(1)},${padT + plotH}`
      : '';

  const hovered = hoveredIdx != null ? points[hoveredIdx] : null;

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <TrendingUp className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-bold text-slate-900">Biểu đồ Đường Doanh Thu</h2>
          {hovered && (
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold">
              {hovered.date}: {formatVND(hovered.rev)} ({hovered.orderCount} đơn)
            </span>
          )}
        </div>

        <div className="inline-flex bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
          {[
            { id: 'DAY', label: 'Theo Ngày' },
            { id: 'MONTH', label: 'Theo Tháng' },
            { id: 'YEAR', label: 'Theo Năm' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setPeriod(opt.id);
                setHoveredIdx(null);
              }}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                period === opt.id ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-slate-400">Chưa có dữ liệu biểu đồ</div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-56 min-w-[540px]">
            <defs>
              <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines + Y Labels */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padT + plotH - ratio * plotH;
              const val = Math.round(maxRev * ratio);
              return (
                <g key={ratio}>
                  <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
                  <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#64748b" fontWeight="600">
                    {formatShortRev(val)}
                  </text>
                </g>
              );
            })}

            {/* Area Fill */}
            {areaPointsStr && <polygon points={areaPointsStr} fill="url(#revAreaGrad)" />}

            {/* Main Line */}
            {points.length > 1 && (
              <polyline
                fill="none"
                stroke="#4f46e5"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={linePointsStr}
              />
            )}

            {/* Data Dots + X Labels */}
            {points.map((p, idx) => {
              const isHover = hoveredIdx === idx;
              return (
                <g
                  key={p.date}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer">
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHover ? 6 : 4}
                    fill={isHover ? '#4338ca' : '#ffffff'}
                    stroke="#4f46e5"
                    strokeWidth="2.5"
                  />
                  {p.rev > 0 && (
                    <text
                      x={p.x}
                      y={p.y - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#4338ca">
                      {formatShortRev(p.rev)}
                    </text>
                  )}
                  <text
                    x={p.x}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#475569">
                    {p.date}
                  </text>
                  <title>{`${p.date}: ${formatVND(p.rev)} (${p.orderCount} đơn)`}</title>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
};

/**
 * Biểu đồ tròn (SVG Donut Chart) thể hiện tỷ trọng sản phẩm bán theo từng Danh mục (HitMall style).
 */
export const CategoryDonutChartCard = ({ categorySales = [] }) => {
  const totalSoldAll = categorySales.reduce((sum, c) => sum + Number(c.totalSold || 0), 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;
  const slices = categorySales.map((cat, idx) => {
    const frac = totalSoldAll > 0 ? Number(cat.totalSold || 0) / totalSoldAll : 0;
    const dash = frac * circumference;
    const offset = -cumulativePct * circumference;
    cumulativePct += frac;
    return {
      ...cat,
      color: PIE_COLORS[idx % PIE_COLORS.length],
      dash,
      offset,
    };
  });

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
      <div className="flex items-center space-x-2">
        <PieChart className="w-4 h-4 text-indigo-600" />
        <h2 className="text-sm font-bold text-slate-900">Tỷ Trọng Loại Hàng Bán (Theo Danh Mục)</h2>
      </div>

      {slices.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-slate-400">
          Chưa có sản phẩm nào được bán ra.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-5 flex items-center justify-center relative">
            <svg viewBox="0 0 160 160" className="w-44 h-44 -rotate-90">
              <circle cx="80" cy="80" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="26" />
              {slices.map((s) => (
                <circle
                  key={s.categoryName}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="26"
                  strokeDasharray={`${s.dash} ${circumference}`}
                  strokeDashoffset={s.offset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-xl font-black text-slate-900">{totalSoldAll}</span>
              <span className="text-[10px] font-bold text-slate-500 uppercase">SP đã bán</span>
            </div>
          </div>

          <div className="sm:col-span-7 space-y-2">
            {slices.map((s) => (
              <div
                key={s.categoryName}
                className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <div className="flex items-center space-x-2 min-w-0">
                  <span
                    style={{ backgroundColor: s.color }}
                    className="w-3 h-3 rounded-full shrink-0"
                  />
                  <span className="font-bold text-slate-800 truncate">{s.categoryName}</span>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <span className="font-black text-indigo-700">{s.percentage}%</span>
                  <span className="text-[11px] text-slate-500 ml-1.5">
                    ({s.totalSold} sp • {formatShortRev(Number(s.totalRevenue || 0))})
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
