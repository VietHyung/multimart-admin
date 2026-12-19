import React from 'react';
import { FileText, Banknote, PackageCheck, Truck, Star, XCircle } from 'lucide-react';

const formatShortDate = (dateStr) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return (
      d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' ' +
      d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    );
  } catch (e) {
    return dateStr;
  }
};

/**
 * Thanh tiến trình trạng thái đơn hàng theo phong cách Shopee (Line Status Stepper).
 */
export const OrderTimelineStepper = ({ order }) => {
  if (!order) return null;

  if (order.status === 'CANCELLED') {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-11 h-11 rounded-full bg-red-100 border-2 border-red-500 text-red-600 flex items-center justify-center shrink-0">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-red-800">Đơn hàng đã bị hủy</p>
            <p className="text-xs text-red-600">
              Cập nhật lúc: {formatShortDate(order.updatedAt)} • Tồn kho đã được hoàn trả
            </p>
          </div>
        </div>
      </div>
    );
  }

  const shipments = (order.shipments || []).filter((s) => s.status !== 'CANCELLED');
  const hasPacked = shipments.some((s) =>
    ['READY_TO_SHIP', 'IN_TRANSIT', 'DELIVERED'].includes(s.status)
  );
  const hasShipped = shipments.some((s) => ['IN_TRANSIT', 'DELIVERED'].includes(s.status));
  const isCompleted = order.status === 'COMPLETED';
  const isPaidOrConfirmed =
    order.paymentStatus === 'PAID' || order.status !== 'PENDING';

  let activeStepIndex = 0; // 0: Đặt hàng
  if (isPaidOrConfirmed) activeStepIndex = 1;
  if (hasPacked || (shipments.length === 0 && ['SHIPPING', 'PARTIALLY_DELIVERED'].includes(order.status))) {
    activeStepIndex = 2;
  }
  if (hasShipped || (shipments.length === 0 && ['SHIPPING', 'PARTIALLY_DELIVERED'].includes(order.status))) {
    activeStepIndex = 3;
  }
  if (isCompleted) activeStepIndex = 4;

  const steps = [
    {
      label: 'Đặt Hàng',
      sub: formatShortDate(order.createdAt),
      icon: FileText,
    },
    {
      label: order.paymentStatus === 'PAID' ? 'Đã Thanh Toán' : 'Xác Nhận Thanh Toán',
      sub: order.paymentStatus === 'PAID' ? order.paymentMethod : order.paymentMethod === 'COD' && isPaidOrConfirmed ? 'COD đã xác nhận' : 'Chờ thanh toán',
      icon: Banknote,
    },
    {
      label: 'Đã Đóng Gói',
      sub: activeStepIndex >= 3 ? 'Đã bàn giao ĐVVC' : activeStepIndex === 2 ? 'Chờ ĐVVC lấy hàng' : 'Đang chuẩn bị',
      icon: PackageCheck,
    },
    {
      label: 'Đang Giao Hàng',
      sub: isCompleted ? 'Giao thành công' : activeStepIndex >= 3 ? 'Đang vận chuyển' : 'Đang chờ giao',
      icon: Truck,
    },
    {
      label: 'Hoàn Tất',
      sub: isCompleted ? formatShortDate(order.updatedAt) : 'Chờ nhận hàng',
      icon: Star,
    },
  ];

  const progressPct = (activeStepIndex / (steps.length - 1)) * 100;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs overflow-x-auto">
      <div className="min-w-[560px] relative pt-1 pb-1">
        {/* Track nền xám + Track xanh emerald nối các hình tròn */}
        <div className="absolute top-6 left-[10%] right-[10%] h-1 bg-slate-200 rounded-full z-0">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
          />
        </div>

        <div className="grid grid-cols-5 relative z-10">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const reached = idx <= activeStepIndex;
            const current = idx === activeStepIndex;
            return (
              <div key={step.label} className="flex flex-col items-center text-center px-1">
                <div
                  className={`w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all bg-white ${
                    current
                      ? 'border-emerald-500 text-emerald-600 ring-4 ring-emerald-100 shadow-sm'
                      : reached
                      ? 'border-emerald-500 text-emerald-600'
                      : 'border-slate-200 text-slate-300'
                  }`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p
                  className={`mt-2.5 text-xs font-bold leading-tight ${
                    reached ? 'text-slate-900' : 'text-slate-400'
                  }`}>
                  {step.label}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">{step.sub}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
