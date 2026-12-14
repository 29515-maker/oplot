import React, { useCallback, useEffect, useState } from 'react';
import { Award, LogOut, RefreshCw, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { OrderRecord } from '../types';

interface AuthAndProfileViewProps {
  onTrackOrder: (order: OrderRecord) => void;
  onGoAdmin: () => void;
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'รอรับออเดอร์',
  cooking: 'กำลังปรุงสดใหม่',
  ready: 'พร้อมเสิร์ฟ / รับอาหาร',
  completed: 'เสร็จสิ้น',
  cancelled: 'ยกเลิก',
};

export const AuthAndProfileView: React.FC<AuthAndProfileViewProps> = ({
  onTrackOrder,
  onGoAdmin,
}) => {
  const {
    user,
    loading,
    getAuthHeader,
    signInWithGoogle,
    loginWithPassword,
    registerWithPassword,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const loadMyOrders = useCallback(async () => {
    if (!user) return;
    setOrdersLoading(true);
    try {
      const headers = await getAuthHeader();
      const res = await fetch('/api/orders/my', { headers });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch {
      // ignore
    } finally {
      setOrdersLoading(false);
    }
  }, [user, getAuthHeader]);

  useEffect(() => {
    if (user) {
      loadMyOrders();
      const timer = window.setInterval(() => {
        loadMyOrders();
      }, 6000);
      return () => window.clearInterval(timer);
    } else {
      setOrders([]);
    }
  }, [user, loadMyOrders]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithPassword(identifier, password);
      } else {
        await registerWithPassword({
          name,
          email: email || undefined,
          phone: phone || undefined,
          password,
        });
      }
      setPassword('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ดำเนินการไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-14 text-center text-sm text-[#57534E]">
        กำลังตรวจสอบข้อมูลสมาชิก...
      </div>
    );
  }

  if (!user) {
    return (
      <section className="max-w-md mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-[#E7E1D7] rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-medium text-[#B91C1C]">สมาชิกร้านก๋วยเตี๋ยวไผ่ทอง</p>
          <h1 className="font-display text-2xl font-bold text-[#141210] mt-1">
            {mode === 'login' ? 'เข้าสู่ระบบสมาชิก' : 'สมัครสมาชิกใหม่'}
          </h1>
          <p className="text-sm text-[#57534E] mt-1">
            สะสมแต้มทุกชาม ดูประวัติการสั่งซื้อ และติดตามสถานะแบบเรียลไทม์
          </p>

          {/* Segmented Mode Tabs */}
          <div className="mt-5 grid grid-cols-2 gap-1 p-1 bg-[#EFECE6] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#141210] shadow-xs' : 'text-[#57534E]'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#141210] shadow-xs' : 'text-[#57534E]'
              }`}
            >
              สมัครสมาชิก
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-[#141210] mb-1">
                  ชื่อ-นามสกุล หรือ ชื่อเล่น
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="เช่น คุณสมหญิง ใจดี"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
                />
              </div>
            )}

            {mode === 'login' ? (
              <div>
                <label className="block text-xs font-semibold text-[#141210] mb-1">
                  อีเมล หรือ เบอร์โทรศัพท์
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@email.com หรือ 0812345678"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#141210] mb-1">
                    เบอร์โทรศัพท์
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812345678"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#141210] mb-1">
                    อีเมล (ถ้ามี)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@email.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#141210] mb-1">
                รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-xl transition-colors cursor-pointer"
            >
              {submitting
                ? 'กำลังดำเนินการ...'
                : mode === 'login'
                ? 'เข้าสู่ระบบ'
                : 'สมัครสมาชิกทันที'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-[#78716C]">
            <div className="flex-1 h-px bg-[#E7E1D7]" />
            <span>หรือ</span>
            <div className="flex-1 h-px bg-[#E7E1D7]" />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleLogin}
            className="w-full py-2.5 px-4 text-sm font-semibold bg-white border border-[#E7E1D7] hover:bg-[#FAF8F5] text-[#141210] rounded-xl transition-colors cursor-pointer"
          >
            เข้าสู่ระบบด้วย Google
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      {/* Member Card */}
      <div className="bg-white border border-[#E7E1D7] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#141210] text-[#F59E0B] flex items-center justify-center shrink-0">
            <UserIcon className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs text-[#78716C]">
              {user.role === 'admin' ? 'ผู้ดูแลร้าน / เจ้าของร้าน' : 'สมาชิกร้านก๋วยเตี๋ยวไผ่ทอง'}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#141210]">
              {user.name}
            </h1>
            <p className="text-sm text-[#57534E] mt-0.5">
              {user.email || user.phone || 'ยืนยันตัวตนแล้ว'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl flex items-center gap-2.5">
            <Award className="w-5 h-5 text-[#D97706]" />
            <div>
              <p className="text-xs text-[#78716C]">แต้มสะสม</p>
              <p className="font-mono-num tabular-nums text-lg font-bold text-[#141210]">
                {user.points} แต้ม
              </p>
            </div>
          </div>

          {user.role === 'admin' && (
            <button
              type="button"
              onClick={onGoAdmin}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold bg-[#141210] text-white hover:bg-[#B91C1C] rounded-xl cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>เข้าสู่ระบบหลังบ้าน</span>
            </button>
          )}

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border border-[#E7E1D7] text-[#57534E] hover:text-[#B91C1C] hover:bg-[#FAF8F5] rounded-xl cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </div>

      {/* Order History */}
      <div className="bg-white border border-[#E7E1D7] rounded-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-[#E7E1D7] pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#141210]">
              ประวัติการสั่งซื้อ & สถานะออเดอร์
            </h2>
            <p className="text-xs text-[#78716C] mt-0.5">
              อัปเดตสถานะอัตโนมัติแบบเรียลไทม์
            </p>
          </div>
          <button
            type="button"
            onClick={loadMyOrders}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#E7E1D7] rounded-lg hover:bg-[#FAF8F5] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
            <span>รีเฟรช</span>
          </button>
        </div>

        {orders.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#57534E]">
            ยังไม่มีประวัติการสั่งซื้อในบัญชีนี้
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E7E1D7]">
            {orders.map((order) => (
              <div
                key={order.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#78716C]">
                    <span className="font-mono-num font-semibold text-[#141210]">
                      {order.orderCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(order.createdAt).toLocaleString('th-TH', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#B91C1C]">
                      {STATUS_LABEL[order.status] || order.status}
                    </span>
                  </div>
                  <p className="text-sm text-[#141210] mt-1">
                    {order.items
                      .map((i) => `${i.menuName} (${i.noodleType}) x${i.quantity}`)
                      .join(', ')}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono-num tabular-nums text-base font-bold text-[#141210]">
                    ฿{order.totalAmount}
                  </span>
                  <button
                    type="button"
                    onClick={() => onTrackOrder(order)}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-[#FAF8F5] border border-[#E7E1D7] hover:border-[#141210] rounded-lg cursor-pointer"
                  >
                    ติดตามสถานะ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
