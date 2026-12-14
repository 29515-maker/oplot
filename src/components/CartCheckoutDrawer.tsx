import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { OrderRecord, ShopPublicInfo } from '../types';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  shopInfo: ShopPublicInfo | null;
  onOrderCreated: (order: OrderRecord, lineStatus: string) => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  shopInfo,
  onOrderCreated,
}) => {
  const { items, totalAmount, totalBowls, updateQuantity, removeItem, clearCart } =
    useCart();
  const { user, getAuthHeader, refreshProfile } = useAuth();

  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway'>('dine_in');
  const [tableNumber, setTableNumber] = useState('1');
  const [paymentMethod, setPaymentMethod] = useState<'promptpay' | 'cash'>('promptpay');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrLoading, setQrLoading] = useState(false);
  const [slipImageUrl, setSlipImageUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerPhone && user.phone) setCustomerPhone(user.phone);
    }
  }, [user, customerName, customerPhone]);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      return;
    }
    if (items.length === 0) {
      setStep('cart');
    }
  }, [isOpen, items.length]);

  useEffect(() => {
    if (isOpen && step === 'checkout' && paymentMethod === 'promptpay' && totalAmount > 0) {
      setQrLoading(true);
      fetch('/api/promptpay-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: totalAmount }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.qrDataUrl) setQrDataUrl(data.qrDataUrl);
        })
        .catch(() => {})
        .finally(() => setQrLoading(false));
    }
  }, [isOpen, step, paymentMethod, totalAmount]);

  if (!isOpen) return null;

  const handleSlipUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('กรุณาอัปโหลดไฟล์รูปภาพ PNG, JPG หรือ WEBP เท่านั้น');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('ขนาดไฟล์สลิปต้องไม่เกิน 3 MB');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSlipImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim()) {
      setError('กรุณากรอกชื่อผู้สั่งอาหาร');
      return;
    }
    if (customerPhone.replace(/[^0-9]/g, '').length < 9) {
      setError('กรุณากรอกเบอร์โทรศัพท์ที่ติดต่อได้ (9-10 หลัก)');
      return;
    }
    if (orderType === 'dine_in' && !tableNumber.trim()) {
      setError('กรุณาระบุเลขโต๊ะสำหรับทานที่ร้าน');
      return;
    }

    setSubmitting(true);
    try {
      const authHeaders = await getAuthHeader();
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          orderType,
          tableNumber: orderType === 'dine_in' ? tableNumber.trim() : null,
          paymentMethod,
          slipImageUrl: paymentMethod === 'promptpay' ? slipImageUrl || null : null,
          items: items.map((item) => ({
            menuItemId: item.menuItem.id,
            quantity: item.quantity,
            noodleType: item.noodleType,
            spiceLevel: item.spiceLevel,
            notes: item.notes,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'สั่งซื้อไม่สำเร็จ');
      }

      clearCart();
      setSlipImageUrl('');
      setStep('cart');
      if (user) {
        refreshProfile().catch(() => {});
      }
      onClose();
      onOrderCreated(data.order, data.lineStatus || 'skipped_unconfigured');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการสั่งซื้อ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="ตะกร้าสินค้าและชำระเงิน"
    >
      <div className="bg-white w-full max-w-md h-full flex flex-col border-l border-[#E7E1D7]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E7E1D7]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#B91C1C]" />
            <h2 className="font-display text-lg font-bold text-[#141210]">
              {step === 'cart' ? `ตะกร้าของคุณ (${totalBowls} ชาม)` : 'ยืนยันคำสั่งซื้อ & ชำระเงิน'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดตะกร้า"
            className="p-2 text-[#57534E] hover:text-[#141210] hover:bg-[#F4F0EA] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-12 h-12 text-[#D6D3CD] mb-3" />
              <p className="font-display text-base font-semibold text-[#141210]">
                ยังไม่มีรายการในตะกร้า
              </p>
              <p className="mt-1 text-sm text-[#57534E]">
                เลือกชามก๋วยเตี๋ยวที่ต้องการจากหน้าเมนูได้เลยครับ
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-5 py-2.5 text-sm font-semibold bg-[#141210] text-white rounded-xl hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                เลือกดูเมนูอาหาร
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.cartItemId}
                  className="p-4 bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#141210]">
                        {item.menuItem.name}
                      </h3>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {item.noodleType} <span aria-hidden="true">·</span> {item.spiceLevel}
                      </p>
                      {item.notes && (
                        <p className="text-xs text-[#92400E] mt-1">
                          หมายเหตุ: {item.notes}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.cartItemId)}
                      aria-label="ลบรายการ"
                      className="p-1.5 text-[#78716C] hover:text-[#B91C1C] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, -1)}
                        className="w-8 h-8 flex items-center justify-center bg-white border border-[#E7E1D7] rounded-lg hover:bg-[#EFECE6] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono-num tabular-nums text-sm font-semibold w-6 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, 1)}
                        className="w-8 h-8 flex items-center justify-center bg-white border border-[#E7E1D7] rounded-lg hover:bg-[#EFECE6] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-mono-num tabular-nums text-sm font-bold text-[#141210]">
                      ฿{item.menuItem.price * item.quantity}
                    </span>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 text-sm font-semibold text-[#141210] bg-white border border-[#E7E1D7] hover:bg-[#FAF8F5] rounded-xl transition-colors cursor-pointer"
              >
                + สั่งเมนูอื่นเพิ่ม
              </button>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-5">
              {/* Member or Guest notice */}
              <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E7E1D7]">
                {user ? (
                  <p className="text-xs sm:text-sm text-[#141210]">
                    สั่งในฐานะสมาชิก <span className="font-semibold">{user.name}</span>{' '}
                    <span aria-hidden="true">·</span>{' '}
                    <span className="text-[#15803D] font-semibold">
                      รับ +{totalBowls} แต้มสะสม
                    </span>
                  </p>
                ) : (
                  <p className="text-xs sm:text-sm text-[#57534E]">
                    สั่งด่วนหน้าร้านแบบ Guest (หรือเข้าสู่ระบบเพื่อสะสมแต้มชามละ 1 แต้ม)
                  </p>
                )}
              </div>

              {/* Customer Info */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#141210] mb-1">
                    ชื่อผู้สั่งอาหาร
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="เช่น น้องมิน / พี่สมชาย"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#141210] mb-1">
                    เบอร์โทรศัพท์ติดต่อ
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0812345678"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
                  />
                </div>
              </div>

              {/* Order Type */}
              <div>
                <label className="block text-xs font-semibold text-[#141210] mb-2">
                  รูปแบบการรับอาหาร
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOrderType('dine_in')}
                    className={`py-2.5 px-3 text-sm font-medium rounded-xl border cursor-pointer ${
                      orderType === 'dine_in'
                        ? 'bg-[#141210] text-white border-[#141210]'
                        : 'bg-white text-[#141210] border-[#E7E1D7]'
                    }`}
                  >
                    ทานที่ร้าน (ระบุโต๊ะ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType('takeaway')}
                    className={`py-2.5 px-3 text-sm font-medium rounded-xl border cursor-pointer ${
                      orderType === 'takeaway'
                        ? 'bg-[#141210] text-white border-[#141210]'
                        : 'bg-white text-[#141210] border-[#E7E1D7]'
                    }`}
                  >
                    รับกลับบ้าน
                  </button>
                </div>

                {orderType === 'dine_in' && (
                  <div className="mt-2.5">
                    <label className="block text-xs text-[#57534E] mb-1">
                      หมายเลขโต๊ะ
                    </label>
                    <input
                      type="text"
                      required
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="เช่น 1, 2, A3"
                      className="w-full px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl focus:outline-none focus:border-[#141210]"
                    />
                  </div>
                )}
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-[#141210] mb-2">
                  วิธีการชำระเงิน
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('promptpay')}
                    className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-xl border cursor-pointer ${
                      paymentMethod === 'promptpay'
                        ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                        : 'bg-white text-[#141210] border-[#E7E1D7]'
                    }`}
                  >
                    <QrCode className="w-4 h-4" />
                    <span>QR PromptPay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-xl border cursor-pointer ${
                      paymentMethod === 'cash'
                        ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                        : 'bg-white text-[#141210] border-[#E7E1D7]'
                    }`}
                  >
                    <Wallet className="w-4 h-4" />
                    <span>เงินสดหน้าร้าน</span>
                  </button>
                </div>

                {paymentMethod === 'promptpay' && (
                  <div className="mt-3 p-4 bg-[#FAF8F5] border border-[#E7E1D7] rounded-xl text-center">
                    <p className="text-xs font-semibold text-[#141210]">
                      สแกน QR PromptPay ยอดชำระ{' '}
                      <span className="font-mono-num tabular-nums text-[#B91C1C]">
                        ฿{totalAmount}
                      </span>
                    </p>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      ชื่อบัญชี: {shopInfo?.promptpayName || 'นายไผ่ทอง ราษีทอง'} ({shopInfo?.promptpayId || '0812345678'})
                    </p>
                    <div className="mt-3 flex justify-center">
                      {qrLoading ? (
                        <div className="w-40 h-40 bg-[#EFECE6] rounded-xl animate-pulse" />
                      ) : qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="PromptPay QR Code"
                          className="w-40 h-40 rounded-xl border border-[#E7E1D7] bg-white p-1"
                        />
                      ) : null}
                    </div>

                    <div className="mt-3 text-left">
                      <label className="block text-xs font-semibold text-[#141210] mb-1.5">
                        แนบสลิปโอนเงิน (ถ้าโอนแล้ว)
                      </label>
                      <label className="flex items-center justify-center gap-2 w-full py-2.5 px-3 bg-white border border-dashed border-[#A8A29E] hover:border-[#141210] rounded-xl text-xs font-medium text-[#141210] cursor-pointer">
                        <Upload className="w-4 h-4 text-[#B91C1C]" />
                        <span>{slipImageUrl ? 'เปลี่ยนรูปสลิป' : 'เลือกรูปสลิปโอนเงิน'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleSlipUpload}
                          className="sr-only"
                        />
                      </label>
                      {slipImageUrl && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-[#15803D]">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>แนบสลิปเรียบร้อยแล้ว</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] font-medium">
                  {error}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-[#E7E1D7] bg-[#FAF8F5] space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#57534E]">ยอดรวมทั้งหมด ({totalBowls} ชาม)</span>
              <span className="font-mono-num tabular-nums text-xl font-bold text-[#141210]">
                ฿{totalAmount}
              </span>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 px-4 text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-xl transition-colors cursor-pointer"
              >
                ดำเนินการชำระเงิน
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 text-sm font-semibold bg-white border border-[#E7E1D7] text-[#141210] rounded-xl hover:bg-[#EFECE6] cursor-pointer"
                >
                  ย้อนกลับ
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 px-4 text-sm font-semibold bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-60 text-white rounded-xl transition-colors cursor-pointer"
                >
                  {submitting ? 'กำลังบันทึกออเดอร์...' : `ยืนยันสั่งซื้อ (฿${totalAmount})`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
