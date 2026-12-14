import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ChefHat,
  Clock,
  RefreshCw,
  Search,
  Utensils,
} from 'lucide-react';
import { OrderRecord } from '../types';

interface OrderTrackingViewProps {
  initialOrder: OrderRecord | null;
  initialLineStatus?: string | null;
  onBackToMenu: () => void;
}

const STEPS = [
  { key: 'pending', label: 'รอรับออเดอร์', desc: 'ระบบได้รับคำสั่งซื้อแล้ว', icon: Clock },
  { key: 'cooking', label: 'กำลังปรุงสดใหม่', desc: 'เชฟกำลังลวกเส้นและเตรียมน้ำซุป', icon: ChefHat },
  { key: 'ready', label: 'พร้อมเสิร์ฟ / รับอาหาร', desc: 'ก๋วยเตี๋ยวร้อนๆ พร้อมเสิร์ฟแล้ว', icon: Utensils },
  { key: 'completed', label: 'เสร็จสิ้น', desc: 'ส่งมอบเรียบร้อย ขอบคุณที่อุดหนุน', icon: CheckCircle2 },
];

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  initialOrder,
  initialLineStatus,
  onBackToMenu,
}) => {
  const [searchCode, setSearchCode] = useState(initialOrder?.orderCode || '');
  const [order, setOrder] = useState<OrderRecord | null>(initialOrder);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialOrder) {
      setOrder(initialOrder);
      setSearchCode(initialOrder.orderCode);
    }
  }, [initialOrder]);

  const fetchOrderStatus = useCallback(async (code: string, silent = false) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'ไม่พบออเดอร์นี้');
      }
      setOrder(data.order);
    } catch (err: unknown) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'ค้นหาไม่สำเร็จ');
        setOrder(null);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Poll every 4 seconds while order is active
  useEffect(() => {
    if (!order || order.status === 'completed' || order.status === 'cancelled') {
      return;
    }
    const timer = window.setInterval(() => {
      fetchOrderStatus(order.orderCode, true);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [order, fetchOrderStatus]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrderStatus(searchCode);
  };

  const currentStepIdx = order
    ? STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="bg-white border border-[#E7E1D7] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7E1D7] pb-5">
          <div>
            <p className="text-xs font-medium text-[#B91C1C]">ติดตามสถานะแบบเรียลไทม์</p>
            <h1 className="font-display text-2xl font-bold text-[#141210] mt-1">
              ตรวจสอบสถานะออเดอร์
            </h1>
          </div>
          <button
            type="button"
            onClick={onBackToMenu}
            className="px-4 py-2 text-xs sm:text-sm font-semibold border border-[#E7E1D7] hover:bg-[#FAF8F5] rounded-xl text-[#141210] cursor-pointer whitespace-nowrap self-start"
          >
            สั่งอาหารเพิ่ม
          </button>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="mt-5 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
              placeholder="กรอกรหัสออเดอร์ เช่น PT-123456"
              className="w-full pl-10 pr-4 py-2.5 text-sm font-mono-num bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-semibold bg-[#141210] hover:bg-[#B91C1C] text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            {loading ? 'กำลังค้นหา...' : 'ค้นหา'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        {order && (
          <div className="mt-7 space-y-6">
            {/* Order Header Summary */}
            <div className="p-5 bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#78716C]">
                  รหัสออเดอร์ <span aria-hidden="true">·</span>{' '}
                  {order.orderType === 'dine_in'
                    ? `ทานที่ร้าน (โต๊ะ ${order.tableNumber})`
                    : 'รับกลับบ้าน'}
                </p>
                <p className="font-mono-num text-2xl font-bold text-[#141210] mt-0.5">
                  {order.orderCode}
                </p>
                <p className="text-sm text-[#57534E] mt-1">
                  ผู้สั่ง: <span className="font-semibold text-[#141210]">{order.customerName}</span>
                </p>
              </div>
              <div className="flex flex-col sm:items-end gap-1.5">
                <span className="font-mono-num tabular-nums text-xl font-bold text-[#B91C1C]">
                  ฿{order.totalAmount}
                </span>
                <span className="text-xs text-[#57534E]">
                  {order.paymentMethod === 'promptpay' ? 'QR PromptPay' : 'เงินสดหน้าร้าน'}{' '}
                  <span aria-hidden="true">·</span>{' '}
                  {order.paymentStatus === 'paid' ? 'ชำระแล้ว' : 'รอชำระ/ตรวจสอบ'}
                </span>
                <button
                  type="button"
                  onClick={() => fetchOrderStatus(order.orderCode)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#141210] cursor-pointer mt-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>อัปเดตสถานะล่าสุด</span>
                </button>
              </div>
            </div>

            {/* LINE Notification Banner */}
            {(order.lineNotified || initialLineStatus === 'sent') && (
              <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center gap-2.5 text-xs sm:text-sm text-[#166534]">
                <Bell className="w-4 h-4 shrink-0" />
                <span>ส่งแจ้งเตือนออเดอร์เข้า LINE ร้านก๋วยเตี๋ยวไผ่ทองเรียบร้อยแล้ว</span>
              </div>
            )}

            {/* 4-Step Progress */}
            {order.status === 'cancelled' ? (
              <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-sm font-semibold text-[#B91C1C]">
                ออเดอร์นี้ถูกยกเลิกแล้ว กรุณาติดต่อหน้าร้าน
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const done = currentStepIdx >= idx;
                  const active = currentStepIdx === idx;
                  return (
                    <div
                      key={step.key}
                      className={`p-4 rounded-xl border transition-colors ${
                        active
                          ? 'bg-[#141210] text-white border-[#141210]'
                          : done
                          ? 'bg-[#FEF3C7]/50 text-[#141210] border-[#F59E0B]'
                          : 'bg-white text-[#78716C] border-[#E7E1D7]'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 mb-2 ${
                          active
                            ? 'text-[#F59E0B]'
                            : done
                            ? 'text-[#B45309]'
                            : 'text-[#A8A29E]'
                        }`}
                      />
                      <p className="font-display text-sm font-semibold">{step.label}</p>
                      <p
                        className={`text-xs mt-1 ${
                          active ? 'text-[#D6D3CD]' : 'text-[#78716C]'
                        }`}
                      >
                        {step.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Itemized List */}
            <div>
              <h2 className="font-display text-base font-semibold text-[#141210] mb-3">
                รายการก๋วยเตี๋ยวในออเดอร์
              </h2>
              <div className="border border-[#E7E1D7] rounded-xl divide-y divide-[#E7E1D7]">
                {order.items.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-4 flex items-start justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#141210]">
                        {item.menuName}{' '}
                        <span className="font-mono-num text-xs text-[#57534E]">
                          x{item.quantity}
                        </span>
                      </p>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {item.noodleType} <span aria-hidden="true">·</span> {item.spiceLevel}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </p>
                    </div>
                    <span className="font-mono-num tabular-nums font-semibold text-[#141210]">
                      ฿{item.subtotal}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!order && !error && (
          <div className="mt-8 py-10 text-center text-sm text-[#57534E]">
            กรอกรหัสออเดอร์ด้านบนเพื่อติดตามสถานะการปรุงก๋วยเตี๋ยวแบบเรียลไทม์
          </div>
        )}
      </div>
    </section>
  );
};
